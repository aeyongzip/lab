"use strict";

const studio = document.querySelector("#studio");
const fields = document.querySelector("#studio-fields");
const sourceA = document.querySelector("#studio-source");
const sourceB = document.querySelector("#studio-source-b");
const compareDrafts = document.querySelector("#studio-compare");
const titleField = document.querySelector("#studio-title");
const subtitleField = document.querySelector("#studio-subtitle");
const durationField = document.querySelector("#studio-duration");
const formatField = document.querySelector("#studio-ratio");
const positionField = document.querySelector("#studio-position");
const accentField = document.querySelector("#studio-color");
const outputField = document.querySelector("#studio-output");
const previewArea = document.querySelector("#studio-previews");
const studioPlay = document.querySelector("#studio-play");
const seekBar = document.querySelector("#studio-seek");
const clock = document.querySelector("#studio-time");
const exportButton = document.querySelector("#studio-export");
const download = document.querySelector("#studio-download");
const cancelExport = document.querySelector("#studio-cancel");
const studioStatus = document.querySelector("#studio-status");
const accents = {
  ...Object.fromEntries(window.longformStyles.map(item => [item.id, item.accent])),
  ink: "#df3842", "clean-info": "#ff4d1a", "soft-flat": "#ff6f61", "pixel-quest": "#ffd23f",
  "vintage-engraving": "#a3241a", "clay-diorama": "#f0745c", "noir-cinematic": "#f3b35a"
};
const frameSizes = { "16:9": [1280, 720], "9:16": [720, 1280], "1:1": [720, 720] };
// Keep each half at the chosen aspect ratio. Reserve 64px below for the two source names.
const pairSizes = { "16:9": [1920, 604], "9:16": [1440, 1344], "1:1": [1440, 784] };
const styles = archive.items.filter(item => item.kind === "direct");
const sourceGroups = [
  ["새로 그리는 화풍", styles],
  ["롱폼 화풍", window.longformStyles],
  ["카탈로그 화풍 · 기존 영상", archiveClips],
  ["카탈로그 모션", archive.items.filter(item => item.kind === "reference")],
  ["실험 · 원본", earlierExperiments],
  ["실험 · 닷 6.2", [...versionsByOriginal.values()].map(group => group.dot)],
  ["실험 · 코덱스 6.3", [...versionsByOriginal.values()].map(group => group.codex)]
];
for (const [label, items] of sourceGroups) {
  const group = element("optgroup");
  group.label = label;
  for (const item of items) group.append(new Option(selectionTitle(item), item.id));
  sourceA.append(group);
  sourceB.append(group.cloneNode(true));
}

let comparing = false;
let customAccent = null;
let previews = [];
let position = 0.62;
let playback;
let exportRun;
let previewFailed = false;
let sampleText = true;

function loadSampleText() {
  const item = recordById.get(sourceA.value).item;
  const [title, subtitle] = item.sample ?? (item.kind === "direct"
    ? ["바람을 읽는 여행", "낯선 풍경을 만나는 아침"] : ["", ""]);
  titleField.value = title;
  subtitleField.value = subtitle;
}

function activeIds() {
  return comparing ? [sourceA.value, sourceB.value] : [sourceA.value];
}

function draft() {
  return {
    ids: activeIds(), title: titleField.value, subtitle: subtitleField.value,
    accent: customAccent, ratio: formatField.value, duration: Number(durationField.value),
    position: positionField.value, sampleText
  };
}

function invalidateMovie() {
  if (download.hasAttribute("href")) {
    URL.revokeObjectURL(download.href);
    download.removeAttribute("href");
  }
  download.hidden = true;
  exportButton.hidden = false;
}

function sourceRenderer(id) {
  const { item, name } = recordById.get(id);
  const canvas = element("canvas");
  [canvas.width, canvas.height] = frameSizes[formatField.value];
  const ctx = canvas.getContext("2d", { alpha: false });
  const clip = Object.hasOwn(accents, id) ? null : window.createStudioClip(mediaUrl(item.video, name));
  function draw(settings, progress) {
    const options = { ...settings, style: id, progress };
    if (clip) return clip.draw(ctx, options);
    window.drawStudioTemplate(ctx, options);
  }
  return { canvas, draw, dispose: () => clip?.dispose() };
}

function pairRenderer(settings) {
  const canvas = element("canvas");
  const [width, height] = pairSizes[settings.ratio];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  const sources = settings.ids.map(sourceRenderer);
  ctx.fillStyle = "#181923";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 25px "Noto Sans KR", "Malgun Gothic", sans-serif';
  ctx.fillStyle = "#fff";
  settings.ids.forEach((id, index) => {
    const label = (index ? "B" : "A") + "   ·   " + selectionTitle(recordById.get(id).item);
    ctx.fillText(label, width * (index ? .75 : .25), height - 32, width / 2 - 48);
  });
  async function draw(options, progress) {
    await Promise.all(sources.map(source => source.draw(options, progress)));
    sources.forEach(({ canvas }, i) => ctx.drawImage(canvas, i * width / 2, 0, width / 2, height - 64));
  }
  return { canvas, draw, dispose: () => sources.forEach(source => source.dispose()) };
}

function updatePosition(value) {
  position = Math.max(0, Math.min(1, value));
  seekBar.value = position;
  const duration = Number(durationField.value);
  clock.textContent = (position * duration).toFixed(1) + " / " + duration + ".0초";
  seekBar.setAttribute("aria-valuetext", clock.textContent);
  const settings = draft();
  for (const preview of previews) {
    preview.next = { settings, position };
    if (!preview.drawing) paintPreview(preview);
  }
}

// While an MP4 seek is pending, keep only the newest requested frame.
async function paintPreview(preview) {
  preview.drawing = true;
  try {
    while (preview.next && previews.includes(preview)) {
      const frame = preview.next;
      preview.next = null;
      await preview.draw(frame.settings, frame.position);
    }
  } catch (error) {
    if (error.name !== "AbortError" && previews.includes(preview)) {
      previewFailed = true;
      stopPreview();
      studioStatus.textContent = "영상이 열리지 않았습니다. 다른 영상을 선택하거나 다시 열어 주세요.";
    }
  } finally {
    preview.drawing = false;
  }
}

function stopPreview() {
  cancelAnimationFrame(playback);
  playback = undefined;
  studioPlay.replaceChildren(icon("play"));
  studioPlay.setAttribute("aria-label", "시안 재생");
}

function startPreview() {
  if (playback !== undefined) return stopPreview();
  if (position >= 0.999) position = 0;
  const ms = Number(durationField.value) * 1000;
  const from = performance.now() - position * ms;
  studioPlay.replaceChildren(icon("pause"));
  studioPlay.setAttribute("aria-label", "시안 일시 정지");
  function tick(time) {
    updatePosition((time - from) / ms);
    if (position === 1) stopPreview();
    else playback = requestAnimationFrame(tick);
  }
  playback = requestAnimationFrame(tick);
}

function disposePreviews() {
  stopPreview();
  previews.forEach(preview => preview.dispose());
  previews = [];
  previewArea.replaceChildren();
}

function refreshSetup() {
  disposePreviews();
  previewFailed = false;
  studio.classList.toggle("pair-mode", comparing);
  studio.dataset.format = formatField.value;
  compareDrafts.setAttribute("aria-pressed", String(comparing));
  compareDrafts.querySelector("span").textContent = comparing ? "한 개만 보기" : "시안 비교";
  document.querySelector("#source-heading").textContent = comparing ? "시안 A" : "화풍 또는 영상";
  document.querySelector("#second-source").hidden = !comparing;
  document.querySelector("#output-field").hidden = !comparing;
  if (!comparing) outputField.value = "0";
  const ids = activeIds();
  const hasClip = ids.some(id => !Object.hasOwn(accents, id));
  document.querySelector("#position-field").hidden = !hasClip;
  const hasLongform = ids.some(id => recordById.get(id).name === "longform");
  document.querySelector("#studio-mode").textContent = hasClip
    ? "영상은 선택한 길이로 재생됩니다. 문구를 비우면 원래 화면만 담깁니다."
    : hasLongform ? "문구와 강조색을 바꿔 보세요. 제목과 부제를 지우면 그림이 화면 가운데로 옵니다."
    : "같은 열기구 장면을 선택한 화풍으로 그립니다.";
  accentField.value = customAccent ?? accents[sourceA.value] ?? "#ffba84";
  previews = ids.map((id, index) => {
    const renderer = sourceRenderer(id);
    const figure = element("figure");
    const label = selectionTitle(recordById.get(id).item);
    const prefix = comparing ? ["A  ·  ", "B  ·  "][index] : "";
    renderer.canvas.setAttribute("aria-label", prefix + label);
    figure.append(renderer.canvas, element("figcaption", "", prefix + label));
    previewArea.append(figure);
    return renderer;
  });
}

function updateDraft(rebuild = false) {
  invalidateMovie();
  if (rebuild) refreshSetup();
  const [width, height] = (outputField.value === "pair" ? pairSizes : frameSizes)[formatField.value];
  const stored = writeLocal("draft", draft());
  if (!previewFailed) {
    studioStatus.textContent = width + " × " + height + "  ·  30fps  ·  무음" +
      (stored ? "  ·  이 브라우저에 설정 저장됨" : "");
  }
  updatePosition(position);
}

function selectValue(field, value) {
  if ([...field.options].some(option => option.value === String(value))) field.value = value;
}

function openStudio(requested) {
  if (studio.open) return;
  pauseDetailVideos();
  const cached = readLocal("draft", {});
  const ids = requested ?? (Array.isArray(cached.ids) ? cached.ids : []);
  selectValue(sourceA, ids[0] ?? styles[0].id);
  comparing = ids.length === 2;
  outputField.value = "0";
  selectValue(sourceB, ids[1] ?? (sourceA.value === "pixel-quest" ? "ink" : "pixel-quest"));
  selectValue(formatField, cached.ratio);
  selectValue(durationField, cached.duration ?? (recordById.get(sourceA.value).name === "longform" ? 6 : 5));
  selectValue(positionField, cached.position);
  sampleText = cached.sampleText ?? (cached.title === undefined ||
    (cached.title === "바람을 읽는 여행" && cached.subtitle === "낯선 풍경을 만나는 아침"));
  if (sampleText) loadSampleText();
  else {
    titleField.value = String(cached.title ?? "").slice(0, 36);
    subtitleField.value = String(cached.subtitle ?? "").slice(0, 64);
  }
  customAccent = /^#[a-f0-9]{6}$/i.test(cached.accent) ? cached.accent : null;
  position = 0.62;
  studio.showModal();
  studio.scrollTop = 0;
  updateDraft(true);
  document.fonts.ready.then(() => { if (studio.open) updatePosition(position); });
}

function setExportState(busy) {
  fields.disabled = compareDrafts.disabled = busy;
  exportButton.disabled = busy;
  cancelExport.hidden = !busy;
}

async function exportDraft() {
  if (exportRun) return;
  stopPreview();
  const settings = draft();
  const pair = outputField.value === "pair";
  const index = Number(outputField.value);
  const id = pair ? settings.ids.join("-vs-") : settings.ids[index];
  const controller = new AbortController();
  exportRun = controller;
  setExportState(true);
  studioStatus.textContent = "영상 준비 중…";
  let renderer;
  try {
    await document.fonts.ready;
    controller.signal.throwIfAborted();
    renderer = pair ? pairRenderer(settings) : sourceRenderer(id);
    const blob = await window.exportStudioVideo({
      canvas: renderer.canvas,
      duration: settings.duration,
      drawFrame: seconds => renderer.draw(settings, seconds / settings.duration),
      signal: controller.signal,
      onProgress: progress => {
        if (!controller.signal.aborted) studioStatus.textContent = "영상 만드는 중  " + Math.floor(progress * 100) + "%";
      }
    });
    controller.signal.throwIfAborted();
    const extension = blob.type.startsWith("video/mp4") ? "mp4" : "webm";
    download.href = URL.createObjectURL(blob);
    download.download = "aeyong-" + id + "-" + settings.duration + "s." + extension;
    download.hidden = false;
    exportButton.hidden = true;
    const choice = pair ? "A와 B 비교 · " : settings.ids.length > 1 ? ["시안 A · ", "시안 B · "][index] : "";
    studioStatus.textContent = choice + extension.toUpperCase() + " · " + (blob.size / 1048576).toFixed(1) + " MB · " + settings.duration + "초";
  } catch (error) {
    if (exportRun === controller) studioStatus.textContent = controller.signal.aborted
      ? "영상 만들기를 중단했습니다." : error.message;
  } finally {
    renderer?.dispose();
    if (exportRun === controller) {
      exportRun = null;
      setExportState(false);
    }
  }
}

document.querySelector("#studio-open").addEventListener("click", () => openStudio());
compareDrafts.addEventListener("click", () => {
  comparing = !comparing;
  if (comparing && sourceA.value === sourceB.value) sourceB.value = sourceA.value === "ink" ? "pixel-quest" : "ink";
  updateDraft(true);
});
fields.addEventListener("input", event => {
  const field = event.target;
  if (field === titleField || field === subtitleField) sampleText = false;
  if (field === sourceA && sampleText) loadSampleText();
  if (field === accentField) customAccent = field.value;
  if (field === durationField) stopPreview();
  updateDraft([sourceA, sourceB, formatField].includes(field));
});
document.querySelector("#studio-reset").addEventListener("click", () => {
  customAccent = null;
  accentField.value = accents[sourceA.value] ?? "#ffba84";
  updateDraft();
});
seekBar.addEventListener("input", () => {
  stopPreview();
  updatePosition(Number(seekBar.value));
});
studioPlay.addEventListener("click", startPreview);
exportButton.addEventListener("click", exportDraft);
cancelExport.addEventListener("click", () => exportRun?.abort());
studio.addEventListener("close", () => {
  exportRun?.abort();
  exportRun = null;
  setExportState(false);
  disposePreviews();
  invalidateMovie();
  if (location.hash === "#studio") history.replaceState(null, "", "#" + activeLibrary);
});

function openStudioLink() {
  if (location.hash === "#studio") openStudio();
  else if (studio.open) studio.close();
}
window.addEventListener("hashchange", openStudioLink);
openStudioLink();
