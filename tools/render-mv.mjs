// Build the two synthetic catalog fixtures using exactly the studio renderer.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { soundtrack } from './mv-beat.mjs';

const folder = new URL('../rendering/v2/media/styles/', import.meta.url);
await mkdir(folder, { recursive: true });
await mkdir('test-output', { recursive: true });
await writeFile('test-output/mv.pcm', soundtrack());
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage();
  await page.setContent('<canvas width="1280" height="720"></canvas>');
  await page.addScriptTag({path:fileURLToPath(new URL('../rendering/v2/mv-remix.js',import.meta.url))});
  for (const layout of [false, true]) {
    const stem = 'mv-remix' + (layout ? '-base' : '');
    const dest = suffix => fileURLToPath(new URL(stem+suffix, folder));
    const ffmpeg = spawn(process.env.FFMPEG || 'ffmpeg', [
      '-v','error','-y','-f','image2pipe','-framerate','30','-i','pipe:0',
      '-f','s16le','-ar','48000','-ac','1','-i','test-output/mv.pcm','-c:a','aac','-b:a','128k',
      '-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',dest('.mp4')
    ], {stdio:['pipe','inherit','inherit'],windowsHide:true});
    const done = once(ffmpeg,'close');
    done.catch(() => {});
    ffmpeg.stdin.on('error', () => {}); // Report the encoder exit instead of a second pipe error.
    try {
      for (let frame=0; frame<180; frame++) {
        const [png, webp] = await page.evaluate(({layout,frame}) => {
          const canvas = document.querySelector('canvas');
          window.drawMvRemix(canvas.getContext('2d'), {progress:frame/180,layout});
          return [canvas.toDataURL().split(',')[1],frame===12 ? canvas.toDataURL('image/webp',.92).split(',')[1] : null];
        }, {layout,frame});
        if (webp) await writeFile(dest('.webp'), Buffer.from(webp,'base64'));
        if (ffmpeg.stdin.destroyed) break;
        if (!ffmpeg.stdin.write(Buffer.from(png,'base64'))) await Promise.race([once(ffmpeg.stdin,'drain'),done]);
      }
    } finally { ffmpeg.stdin.end(); }
    if ((await done)[0] !== 0) throw new Error('Could not encode ' + stem);
    console.log(stem + '  1280×720  180 frames');
  }
} finally { await browser.close(); }
