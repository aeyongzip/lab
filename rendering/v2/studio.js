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
  ...Object.fromEntries(archive.items.filter(item => item.kind === "graphic").map(item => [item.id, item.accent])),
  "mv-remix": "#ff4764",
  afterglow: "#ffb35c",
  ...Object.fromEntries(window.longformStyles.map(item => [item.id, item.accent])),
  ink: "#df3842", "clean-info": "#ff4d1a", "soft-flat": "#ff6f61", "pixel-quest": "#ffd23f",
  "vintage-engraving": "#a3241a", "clay-diorama": "#f0745c", "noir-cinematic": "#f3b35a"
};
const frameSizes = { "16:9": [1280, 720], "9:16": [720, 1280], "1:1": [720, 720] };
// Keep each half at the chosen aspect ratio. Reserve 64px below for the two source names.
const pairSizes = { "16:9": [1920, 604], "9:16": [1440, 1344], "1:1": [1440, 784] };
const styles = archive.items.filter(item => item.kind === "direct");
const sourceGroups = [
  ["모션 그래픽", archive.items.filter(item => item.kind === "graphic")],
  ["새로 그리는 화풍", styles],
  ["따라 만들기", [starterScene]],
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
let untouched = true;
let exportRun;
let previewFailed = false;
let sampleText = true;
let guided = false;
let lesson = 0;
const tutorial = document.querySelector("#tutorial");
const lessonActions = document.querySelector(".guide-actions");
const nextButton = document.querySelector("#lesson-next");
const prevButton = document.querySelector("#lesson-back");
const fullEditor = document.querySelector("#full-editor");
const guidedEditor = document.querySelector("#guided-editor");
const saveState = document.querySelector("#saved-state");
const recent = document.querySelector("#recent-download");
const progressMeter = document.querySelector("#export-progress");
const exportLabel = document.querySelector("#export-label");
const resetCopy = document.querySelector("#restore-copy");
const openLabel = document.querySelector("#studio-open-label");
const guideSteps = [
  ["어떤 이야기를 담을까요?", "아래 문구를 바꿔 보세요. 미리보기에 바로 반영됩니다. 예시 그대로 시작해도 좋아요."],
  ["어디에 올릴 영상인가요?", "유튜브 본편은 가로, 쇼츠와 릴스는 세로, 정사각형 피드는 1:1을 골라 보세요."],
  ["영상을 저장해 보세요", "재생 버튼으로 움직임을 확인하세요. 영상을 다 만들면 다운로드 버튼이 나타납니다."]
];

function refreshLesson() {
  studio.classList.toggle("guided", guided);
  tutorial.hidden = lessonActions.hidden = fullEditor.hidden = !guided;
  compareDrafts.hidden = guided;
  guidedEditor.hidden = guided || comparing;
  document.querySelector("#studio-heading").textContent = guided ? "따라 만들기" : "모션 편집";
  document.querySelector("#scene-fields").hidden = guided;
  document.querySelector("#copy-fields").hidden = guided && lesson !== 0;
  document.querySelector("#mv-fields").hidden = !activeIds().includes("mv-remix") || (guided && lesson !== 0);
  document.querySelector("#design-fields").hidden = guided && lesson !== 1;
  document.querySelector(".studio-export").hidden = guided && lesson !== 2;
  studioStatus.hidden = guided && lesson !== 2;
  if (!guided) return;
  document.querySelectorAll("#lesson-steps li").forEach((step, i) => {
    if (i === lesson) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
    step.classList.toggle("done", i < lesson);
    step.querySelector("b").textContent = i < lesson ? "✓" : i + 1;
  });
  const complete = lesson === 2 && !download.hidden;
  document.querySelector("#lesson-title").textContent = complete ? "영상이 완성됐어요" : guideSteps[lesson][0];
  document.querySelector("#lesson-hint").textContent = complete
    ? "아래 다운로드 버튼을 눌러 파일을 기기에 저장하세요." : guideSteps[lesson][1];
  if (!lesson && !recordById.get(sourceA.value).item.sample && !styles.some(item => item.id === sourceA.value)) {
    document.querySelector("#lesson-hint").textContent = "영상 위에 올릴 제목을 입력해 보세요. 문구를 비우면 원래 장면만 담깁니다.";
  }
  prevButton.hidden = lesson === 0;
  nextButton.hidden = lesson === 2;
  nextButton.querySelector("span").textContent = lesson === 0 ? "화면 설정하기" : "저장 단계로";
}
function moveLesson(diff) {
  if (exportRun) return;
  lesson = Math.max(0, Math.min(2, lesson + diff));
  refreshLesson();
  studio.scrollTop = 0;
  const target = [titleField, document.querySelector('#ratio-buttons [aria-pressed="true"]'), download.hidden ? exportButton : download][lesson];
  target?.focus({ preventScroll: true });
}
prevButton.addEventListener("click", () => moveLesson(-1));
nextButton.addEventListener("click", () => moveLesson(1));
guidedEditor.addEventListener("click", () => {
  guided = true;
  lesson = 0;
  updateDraft();
  studio.scrollTop = 0;
  document.querySelector(".studio-panel").scrollTop = 0;
});
fullEditor.addEventListener("click", () => {
  guided = false;
  refreshLesson();
  updateDraft();
  studio.scrollTop = 0;
});
resetCopy.addEventListener("click", () => {
  sampleText = true;
  loadSampleText();
  updateDraft();
});

const ratioPicks = [...formatField.options].map((option, index) => {
  const pick = action("ratio-pick", "", option.value, () => {
    if (formatField.value === option.value) return;
    formatField.value = option.value;
    formatField.dispatchEvent(new Event("input", { bubbles: true }));
  });
  pick.title = ["가로 영상", "세로 영상", "정사각형 영상"][index];
  pick.setAttribute("aria-label", pick.title + " " + option.value);
  document.querySelector("#ratio-buttons").append(pick);
  return pick;
});
formatField.classList.add("visually-hidden");
formatField.tabIndex = -1;
const swatches = [
  ["다홍", "#e3493f"], ["해바라기", "#ffb635"], ["옥색", "#25b99b"],
  ["파랑", "#3478ed"], ["보라", "#7952dd"]
].map(([name, color]) => {
  const swatch = action("swatch", "", "", () => {
    accentField.value = color;
    accentField.dispatchEvent(new Event("input", { bubbles: true }));
  });
  swatch.style.setProperty("--swatch", color);
  swatch.dataset.color = color;
  swatch.title = name;
  swatch.setAttribute("aria-label", name);
  document.querySelector("#color-swatches").append(swatch);
  return swatch;
});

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
    position: positionField.value, sampleText, cut:cutDesk.read()
  };
}

function invalidateMovie() {
  if (download.hasAttribute("href")) {
    // Retain the most recent result until the next successful render or page unload.
    download.removeAttribute("href");
  }
  download.hidden = true;
  exportButton.hidden = false;
  recent.hidden = guided || !recent.hasAttribute("href");
  studio.classList.remove("download-ready");
}

function dimensions(ratio,full=false) {
  return frameSizes[ratio].map(n=>full?n*1.5:n);
}

function sourceRenderer(id,full=false,ratio=formatField.value,useDefaults=false) {
  const { item, name } = recordById.get(id);
  const canvas = element("canvas");
  [canvas.width, canvas.height] = dimensions(ratio,full);
  const ctx = canvas.getContext("2d", { alpha: false });
  if (id === "mv-remix" && !useDefaults) return cutDesk.decorate(window.mvInputs.renderer(canvas, ctx));
  const clip = Object.hasOwn(accents, id) ? null : window.createStudioClip(mediaUrl(item.video, name));
  function draw(settings, progress) {
    const options = { ...settings, style: id, progress };
    if (clip) return clip.draw(ctx, options);
    window.drawStudioTemplate(ctx, options);
  }
  return cutDesk.decorate({ canvas, draw, dispose: () => clip?.dispose() });
}

function pairRenderer(settings) {
  const canvas = element("canvas");
  const [width, height] = pairSizes[settings.ratio];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  const sources = settings.ids.map(id=>sourceRenderer(id));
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
  cutDesk.setTime(position);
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
  cutDesk.silence();
  cancelAnimationFrame(playback);
  playback = undefined;
  studioPlay.replaceChildren(icon("play"));
  studioPlay.setAttribute("aria-label", "시안 재생");
}

function startPreview() {
  if (playback !== undefined) return stopPreview();
  if (untouched || position >= 0.999) position = 0;
  untouched = false;
  const ms = Number(durationField.value) * 1000;
  const from = performance.now() - position * ms;
  const audioTime = cutDesk.startAudio(draft(),position);
  studioPlay.replaceChildren(icon("pause"));
  studioPlay.setAttribute("aria-label", "시안 일시 정지");
  function tick(time) {
    const progress=audioTime?audioTime():(time-from)/ms;
    updatePosition(cutDesk.loop?progress%1:progress);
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
  window.syncStudioPicker?.();
  document.querySelector("#output-field").hidden = !comparing;
  if (!comparing) outputField.value = "0";
  const ids = activeIds();
  const hasClip = ids.some(id => !Object.hasOwn(accents, id));
  document.querySelector("#position-field").hidden = !hasClip;
  const hasLongform = ids.some(id => id === starterScene.id || recordById.get(id).name === "longform");
  const graphic = ids.map(id => recordById.get(id).item).find(item => item.kind === "graphic");
  document.querySelector("#studio-mode").textContent = ids.includes("mv-remix")
    ? "두 캐릭터가 정해진 박자에 맞춰 움직여요. 내 그림으로 바꾸거나 기본 배역으로 시작해 보세요."
    : hasClip
    ? "영상은 선택한 길이로 재생됩니다. 문구를 비우면 원래 화면만 담깁니다."
    : graphic ? graphic.detail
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
  const settings=draft();
  const [width, height] = outputField.value==="pair"?pairSizes[settings.ratio]:dimensions(settings.ratio,settings.cut.quality==="1080");
  const audioLabel=cutDesk.sync(settings);
  const stored = writeLocal(guided ? "practice" : "draft", settings);
  if (stored && !guided) openLabel.textContent = "이어서 편집";
  saveState.textContent = stored ? (activeIds().includes("mv-remix")||settings.cut.song==="local" ? "파일 제외 저장" : "자동 저장됨") : "이 창에서만 유지";
  saveState.title = stored ? (guided ? "연습용 설정을 따로 저장했습니다." : "현재 브라우저에 편집 설정을 저장했습니다.") : "";
  saveState.hidden = guided;
  ratioPicks.forEach((pick, index) => pick.setAttribute("aria-pressed", String(index === formatField.selectedIndex)));
  swatches.forEach(pick => pick.setAttribute("aria-pressed", String(pick.dataset.color === accentField.value)));
  document.querySelector("#preview-info").textContent = formatField.value + "  ·  " + durationField.value + "초  ·  " + audioLabel;
  resetCopy.textContent = (recordById.get(sourceA.value).item.sample || styles.some(item => item.id === sourceA.value)) ? "예시 문구" : "문구 지우기";
  refreshLesson();
  if (!previewFailed) {
    studioStatus.textContent = width + " × " + height + "  ·  30fps  ·  " + audioLabel;
  }
  updatePosition(position);
}

function selectValue(field, value) {
  if ([...field.options].some(option => option.value === String(value))) field.value = value;
}

function openStudio(requested, practice = false, initial) {
  if (studio.open) return;
  // A close event from the previous session may still be queued when the dialog is reopened.
  if (exportRun) {
    exportRun.abort();
    exportRun = null;
    setExportState(false);
  }
  pauseDetailVideos();
  guided = practice;
  lesson = 0;
  const previous = initial ?? readLocal(guided ? "practice" : "draft", {});
  const cached = guided && previous.ids?.[0] !== requested?.[0] ? {} : previous;
  const ids = requested ?? (Array.isArray(cached.ids) ? cached.ids : []);
  loadDraft(cached,ids);
  cutDesk.init(cached.cut);
  untouched = true;
  position = sourceA.value === "mv-remix" ? 0.51 : 0.5;
  updateDraft(true);
  studio.showModal();
  studio.scrollTop = 0;
  document.fonts.ready.then(() => { if (studio.open) updatePosition(position); });
}

function loadDraft(cached,ids) {
  selectValue(sourceA, ids[0] ?? "prism-loop");
  comparing = !guided && ids.length === 2;
  outputField.value = "0";
  selectValue(sourceB, ids[1] ?? (sourceA.value === "pixel-quest" ? "ink" : "pixel-quest"));
  selectValue(formatField, cached.ratio ?? "16:9");
  const sixSeconds = guided || sourceA.value === "mv-remix" || sourceA.value === starterScene.id ||
    recordById.get(sourceA.value).name === "longform" || recordById.get(sourceA.value).item.kind === "graphic";
  selectValue(durationField, cached.duration ?? (sixSeconds ? 6 : 5));
  selectValue(positionField, cached.position ?? "bottom");
  sampleText = cached.sampleText ?? (cached.title === undefined ||
    (cached.title === "바람을 읽는 여행" && cached.subtitle === "낯선 풍경을 만나는 아침"));
  if (sampleText) loadSampleText();
  else {
    titleField.value = String(cached.title ?? "").slice(0, 36);
    subtitleField.value = String(cached.subtitle ?? "").slice(0, 64);
  }
  customAccent = /^#[a-f0-9]{6}$/i.test(cached.accent) ? cached.accent : null;
}

function setExportState(busy) {
  cutDesk.busy(busy);
  fields.disabled = compareDrafts.disabled = prevButton.disabled = nextButton.disabled = fullEditor.disabled = guidedEditor.disabled = busy;
  exportButton.disabled = busy;
  cancelExport.hidden = !busy;
  progressMeter.hidden = !busy;
  progressMeter.value = 0;
  exportLabel.textContent = busy ? "만드는 중…" : "영상 만들기";
  studio.setAttribute("aria-busy", String(busy));
}

async function exportDraft() {
  if (exportRun || window.mvInputs?.pending || cutDesk.pending) return;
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
    renderer = pair ? pairRenderer(settings) : sourceRenderer(id,settings.cut.quality==="1080");
    const blob = await window.exportStudioVideo({
      canvas: renderer.canvas,
      pcm:cutDesk.soundtrack(settings),
      duration: settings.duration,
      drawFrame: seconds => renderer.draw(settings, seconds / settings.duration),
      signal: controller.signal,
      onProgress: progress => {
        if (controller.signal.aborted) return;
        progressMeter.value = Math.floor(progress * 100);
        studioStatus.textContent = "영상 만드는 중  " + progressMeter.value + "%";
      }
    });
    controller.signal.throwIfAborted();
    const extension = blob.type.startsWith("video/mp4") ? "mp4" : "webm";
    download.href = URL.createObjectURL(blob);
    download.download = "aeyong-" + id + "-" + settings.duration + "s." + extension;
    document.querySelector("#download-label").textContent = extension.toUpperCase() + " 다운로드";
    if (recent.hasAttribute("href")) URL.revokeObjectURL(recent.href);
    recent.href = download.href;
    recent.download = download.download;
    recent.querySelector("span").textContent = "최근 영상 저장 · " + (pair ? "비교 영상" : recordById.get(id).item.title) + " · " + settings.duration + "초";
    recent.hidden = true;
    download.hidden = false;
    exportButton.hidden = true;
    document.querySelector("#video-review").hidden = false;
    document.querySelector("#studio-quality").hidden = true;
    studio.classList.add("download-ready");
    recordUsage(pair ? settings.ids : [id], "export");
    refreshLesson();
    download.focus({ preventScroll: true });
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

if (readLocal("draft", {}).ids?.length) openLabel.textContent = "이어서 편집";
document.querySelector("#studio-open").addEventListener("click", () => openStudio());
compareDrafts.addEventListener("click", () => {
  comparing = !comparing;
  if (comparing && sourceA.value === sourceB.value) sourceB.value = sourceA.value === "ink" ? "pixel-quest" : "ink";
  updateDraft(true);
});
fields.addEventListener("input", event => {
  const field = event.target;
  if (field.type === "file" || ["cut-in","cut-out"].includes(field.id)) return;
  if (field === titleField || field === subtitleField) sampleText = false;
  if (field === sourceA && sampleText) loadSampleText();
  if (field === accentField) customAccent = field.value;
  if (field === durationField || field.closest("#sound-fields")) stopPreview();
  updateDraft([sourceA, sourceB, formatField].includes(field));
});
document.querySelector("#studio-reset").addEventListener("click", () => {
  customAccent = null;
  accentField.value = accents[sourceA.value] ?? "#ffba84";
  updateDraft();
});
seekBar.addEventListener("input", () => {
  stopPreview();
  untouched = false;
  updatePosition(Number(seekBar.value));
});
studioPlay.addEventListener("click", startPreview);
exportButton.addEventListener("click", exportDraft);
cancelExport.addEventListener("click", () => exportRun?.abort());
studio.addEventListener("close", () => {
  if (studio.open) return;
  exportRun?.abort();
  exportRun = null;
  setExportState(false);
  disposePreviews();
  invalidateMovie();
  if (["#studio", "#start"].includes(location.hash)) history.replaceState(null, "", "#" + activeLibrary);
});

function openStudioLink() {
  if (location.hash === "#studio") openStudio();
  else if (location.hash === "#start") openStudio([starterScene.id], true);
  else if (studio.open) studio.close();
}
window.addEventListener("hashchange", openStudioLink);
document.addEventListener("DOMContentLoaded", openStudioLink, { once: true });
