import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {win32} from 'node:path';

const maxBytes = 16 * 1024 * 1024;
const maxDiagnostics = 20;
const pathToken = /(?:https?:\/\/|(?<fileUri>file:[\\/]))[^\s"'`“”‘’<>]*|(?:[a-z]:(?=[\\/]))?[^\s"'`“”‘’()\[\]{}<,;:：]+/gi;

const isString = (value) => typeof value === 'string';
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isNonEmptyString = (value) => isString(value) && value.trim() !== '';

async function readBeats(file) {
  const input = await stat(file);
  if (!input.isFile()) throw new Error('The input path must point to a regular JSON file.');

  const sizeError = 'The input exceeds 16 MiB; supply only the beat manifest.';
  if (input.size > maxBytes) throw new Error(sizeError);
  const chunks = [];
  for await (const chunk of createReadStream(file, {end: maxBytes})) chunks.push(chunk);
  const bytes = Buffer.concat(chunks);
  if (bytes.length > maxBytes) throw new Error(sizeError);

  try {
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
  } catch {
    throw new Error('The input must be valid UTF-8 JSON; check the file encoding and JSON syntax.');
  }
}

function hasAbsolutePath(text) {
  const trimmed = text.trim();
  for (const [token, fileUri] of trimmed.matchAll(pathToken)) {
    if (fileUri || (win32.isAbsolute(token) && (token.length > 1 || token === trimmed))) return true;
  }
  return false;
}

function containsMachinePath(value) {
  const pending = [value];
  while (pending.length > 0) {
    const item = pending.pop();
    if (isString(item) && hasAbsolutePath(item)) return true;
    if (item === null || typeof item !== 'object') continue;
    for (const key in item) {
      if (hasAbsolutePath(key)) return true;
      const child = item[key];
      if (child !== null && (isString(child) || typeof child === 'object')) pending.push(child);
    }
  }
  return false;
}

function checkBeats(beats) {
  if (!Array.isArray(beats) || beats.length === 0) {
    throw new Error('Expected a non-empty JSON array of beat objects.');
  }

  let errorCount = 0;
  function report(location, message) {
    if (++errorCount <= maxDiagnostics) console.error(`${location}: ${message}`);
  }

  const ids = new Set();
  let expectedStart = 0;
  for (let index = 0; index < beats.length; index++) {
    const beat = beats[index];
    const location = `beats[${index}]`;
    if (containsMachinePath(beat)) {
      report(location, 'Contains an absolute filesystem path or local file URI; replace it with a project-relative path.');
    }
    if (!isRecord(beat)) {
      report(location, 'Expected a beat object.');
      expectedStart = undefined;
      continue;
    }

    const {id, startFrame, endFrame, wordTriggers} = beat;
    if (!isNonEmptyString(id)) report(`${location}.id`, 'Use a non-empty string.');
    else if (ids.has(id)) report(`${location}.id`, 'Duplicate ID; give each beat a unique ID.');
    else ids.add(id);

    for (const field of ['narration', 'status']) {
      if (!isString(beat[field])) report(`${location}.${field}`, 'Provide a string; use "" if not applicable.');
    }
    for (const field of ['labels', 'numbers']) {
      const entries = beat[field];
      if (!Array.isArray(entries) || !entries.every(isString)) {
        report(`${location}.${field}`, 'Provide an array of strings; use [] if there are no entries.');
      }
    }

    const validRange = Number.isSafeInteger(startFrame) && Number.isSafeInteger(endFrame)
      && startFrame >= 0 && startFrame < endFrame;
    if (!validRange) {
      report(location, 'Use safe integers with 0 <= startFrame < endFrame.');
    } else if (expectedStart !== undefined && startFrame !== expectedStart) {
      const problem = startFrame > expectedStart ? 'gap' : 'overlap';
      report(`${location}.startFrame`, `Frame ${problem}: expected ${expectedStart}, got ${startFrame}. Start at 0 and match the preceding endFrame.`);
    }
    expectedStart = validRange ? endFrame : undefined;

    if (!Array.isArray(wordTriggers)) {
      report(`${location}.wordTriggers`, 'Use an array of {word, frame} records, or [] when there are no triggers.');
      continue;
    }

    let previousFrame;
    for (let triggerIndex = 0; triggerIndex < wordTriggers.length; triggerIndex++) {
      const trigger = wordTriggers[triggerIndex];
      const triggerLocation = `${location}.wordTriggers[${triggerIndex}]`;
      if (!isRecord(trigger) || !isNonEmptyString(trigger.word) || !Number.isSafeInteger(trigger.frame)) {
        report(triggerLocation, 'Use a non-empty word string and a safe integer frame.');
        continue;
      }
      const {frame} = trigger;
      if (validRange && (frame < startFrame || frame >= endFrame)) {
        report(`${triggerLocation}.frame`, `Use a frame in [${startFrame}, ${endFrame}); the end frame is excluded.`);
      }
      if (previousFrame !== undefined && frame < previousFrame) {
        report(`${triggerLocation}.frame`, `Order triggers by frame; this frame is before the preceding frame ${previousFrame}.`);
      }
      previousFrame = frame;
    }
  }

  if (errorCount > 0) {
    console.error(`FAIL: ${errorCount} contract error(s).${errorCount > maxDiagnostics ? ` Showing the first ${maxDiagnostics}.` : ''}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: ${beats.length} beat(s), ${expectedStart} frames.`);
  }
}

try {
  const file = process.argv[2];
  if (process.argv.length !== 3 || !isNonEmptyString(file)) {
    throw new Error('Usage: node check-beats-contract.mjs <path-to-beats.json>');
  }
  checkBeats(await readBeats(file));
} catch (error) {
  console.error(error.code
    ? `Cannot read the input file (${error.code}); check the path and permissions.`
    : error.message);
  process.exitCode = 1;
}
