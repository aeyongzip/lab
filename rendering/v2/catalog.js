"use strict";

const paths = {
  link: "M9 15l6-6M7 11l-2 2a5 5 0 0 0 7 7l3-3m2-4 2-2a5 5 0 0 0-7-7L9 7",
  reel: "M3 5h8v6H3zM13 5h8v6h-8zM3 15h18M3 19h12",
  open: "M3 10V5h7l2 2h8v3M3 19l-1-9h20l-2 9Z",
  trash: "M3 6h18m-13 0V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7",
  pen: "m4 20 4-1L21 6l-3-3L5 16zM14 7l3 3",
  up: "m6 15 6-6 6 6",
  upRight: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  stepBack: "M5 5v14M19 5 8 12l11 7Z",
  stepNext: "M19 5v14M5 5l11 7-11 7Z",
  loop: "M20 11V8q0-3-3-3H4m4-3L4 5l4 3M4 13v3q0 3 3 3h13m-4 3 4-3-4-3",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  back: "M20 12H4m7 7-7-7 7-7",
  menu: "M4 6h16M4 12h16M4 18h16",
  script: "M6 3h8l5 5v13H5V3h1m8 0v6h5M9 13h6m-6 4h5",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  sliders: "M4 7h6m5 0h5M4 17h10m5 0h1M13 4v6M16 14v6",
  undo: "M8 4 3 9l5 5M3 9h11a6 6 0 1 1 0 12",
  redo: "M16 4l5 5-5 5m5-5H10a6 6 0 1 0 0 12",
  sound: "M3 9h4l5-5v16l-5-5H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  silent: "M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6",
  focus: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  music: "M9 17V6l11-3v12m-11 2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12",
  reset: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  film: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm-2 6h18M9 3 6 9m10-6-3 6m-2 4 4 2-4 2Z",
  bookmark: "M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z",
  spark: "M10 4c1.2 6.1 2.5 7.2 8 8.5-5.5 1.2-6.8 2.5-8 8.5-1.2-6-2.5-7.3-8-8.5C7.5 11.2 8.8 10.1 10 4ZM19 2v6m-3-3h6",
  play: "M6 4v16l14-8Z",
  pause: "M7 5h3v14H7zM15 5h3v14h-3z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  compare: "M4 4h5v16H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5ZM12 2v20",
  close: "M5 5l14 14M5 19 19 5",
  check: "m4 12 5 5L20 6",
  left: "m15 5-7 7 7 7",
  right: "m9 5 7 7-7 7",
  download: "M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5",
  plus: "M4 12h16M12 4v16"
};

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "icon icon-" + name);
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
document.querySelectorAll("[data-icon]").forEach(node => node.replaceWith(icon(node.dataset.icon)));

function action(className, glyph, text, handler) {
  const button = element("button", className);
  button.type = "button";
  if (glyph) button.append(icon(glyph));
  if (text) button.append(text);
  button.addEventListener("click", handler);
  return button;
}

function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("aeyong.lab." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem("aeyong.lab." + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

let noticeTimeout;
function notifyUser(text) {
  const notice = document.querySelector(".notice");
  const container = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
  container.append(notice);
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { notice.hidden = true; }, 2600);
}

const saved = readLocal("saved", []);
const allCards = [...archive.items, starterScene, ...window.longformStyles, ...studies.research, ...earlierExperiments, ...window.motionTools];
const savedIds = new Set(Array.isArray(saved) ? saved.filter(id => allCards.some(item => item.id === id)) : []);
libraries.saved = {
  title: "보관함",
  topics: { ...archive.topics, ...libraries.longform.topics, ...studies.researchTopics, ...libraries.experiments.topics },
  description: "",
  groups: [["original", "템플릿"], ["longform", "롱폼"], ["experiments", "렌더 실험"], ["research", "레퍼런스"], ["tools", "도구"]],
  items: []
};

function updateSaved() {
  libraries.saved.items = [...savedIds].reverse().map(id => recordById.get(id).item);
  const count = document.querySelector("#saved-count");
  const total = savedIds.size + Number(count.dataset.scenes || 0);
  count.hidden = !total;
  count.textContent = String(total);
  if (activeLibrary === "saved") {
    renderFilters(libraries.saved, "saved");
    refineGrid();
  }
  for (const button of document.querySelectorAll(".save-card")) {
    const marked = savedIds.has(button.dataset.save);
    const title = recordById.get(button.dataset.save).item.title;
    button.setAttribute("aria-pressed", String(marked));
    button.title = marked ? "보관함에서 빼기" : "보관함에 담기";
    button.setAttribute("aria-label", title + " " + button.title);
  }
}

function saveButton(item) {
  const button = action("save-card", "bookmark", "", () => {
    if (savedIds.has(item.id)) savedIds.delete(item.id);
    else savedIds.add(item.id);
    updateSaved();
    if (!writeLocal("saved", [...savedIds])) notifyUser("이 창을 열어 둔 동안만 보관할 수 있습니다.");
    else notifyUser(savedIds.has(item.id) ? "보관함에 담았습니다." : "보관함에서 뺐습니다.");
  });
  button.dataset.save = item.id;
  const marked = savedIds.has(item.id);
  button.title = marked ? "보관함에서 빼기" : "보관함에 담기";
  button.setAttribute("aria-pressed", String(marked));
  button.setAttribute("aria-label", item.title + " " + button.title);
  return button;
}

function showEmptyGrid() {
  const empty = element("div", "empty-state");
  if (activeLibrary === "saved" && !savedIds.size) {
    empty.append(icon("bookmark"), element("h3", "", "아직 북마크한 카드가 없어요"),
      element("p", "", "카드의 책갈피를 누르면 이 브라우저에서 다시 볼 수 있어요."));
    const link = element("a", "primary", "카탈로그로 이동");
    link.href = "#original";
    empty.append(link);
  } else {
    empty.append(element("h3", "", "조건에 맞는 카드가 없습니다"),
      action("small-button", "", "검색과 필터 초기화", () => {
        activeGroup = "all";
        search.value = "";
        topicSelect.value = "all";
        renderFilters(libraries[activeLibrary], activeLibrary);
        refineGrid();
      }));
  }
  grid.append(empty);
}

const selection = [];
const selectionDialog = document.querySelector("#selection-dialog");
const styleNotes = {
  "mv-remix": "별빛 레코드 위에서 두 배달부가 하이파이브를 합니다. 내 그림 두 장으로 주인공을 바꿔 보세요.",
  ink: "종이에 펜으로 그린 듯한 산등성이 너머로 빨간 줄무늬 열기구가 떠오릅니다.",
  "clean-info": "모눈종이에 그린 가는 선과 주황색 줄무늬로 열기구의 움직임을 또렷하게 보여 줍니다.",
  "soft-flat": "둥근 볼에 미소를 띤 열기구가 파스텔빛 도시 위를 천천히 건넙니다.",
  "pixel-quest": "달빛이 비친 호수와 도시의 불빛을 작은 픽셀로 쌓아 올렸습니다.",
  "vintage-engraving": "오래된 여행 책처럼 누런 종이 위에 촘촘한 선을 겹쳐 산과 하늘을 그렸습니다.",
  "clay-diorama": "손으로 빚은 듯 둥근 열기구와 구름을 작은 무대에 띄웠습니다.",
  "noir-cinematic": "짙은 청록빛 밤하늘에서 바구니에 켜진 작은 불빛을 따라갑니다."
};

function previewImage(item, name, lazy = true) {
  return item.kind === "direct"
    ? makeImage("media/styles/" + item.id + ".webp", "experiments", "", lazy)
    : makeImage(item.poster, name, "", lazy);
}

function versionName(item) {
  if (item.kind === "codex") return "코덱스 6.3";
  if (item.kind === "astra") return "닷 6.2";
  return versionsByOriginal.has(item.id) ? "원본" : "";
}

function localSample(item) {
  const record = recordById.get(item.id);
  if (record.name === "research") return recordById.get(testBySource.get(item.id)).item;
  return item;
}

function selectionTitle(item) {
  const label = versionName(item);
  return label ? item.title + " · " + label : item.title;
}

function toggleSelection(id) {
  const index = selection.indexOf(id);
  if (index >= 0) selection.splice(index, 1);
  else if (selection.length === 2) {
    notifyUser("두 편이 선택됐어요. 한 편을 빼고 다시 선택해 주세요.");
    return;
  } else selection.push(id);
  updateSelection();
}

function syncPick(button) {
  const picked = selection.includes(button.dataset.pick);
  const item = recordById.get(button.dataset.pick).item;
  button.setAttribute("aria-pressed", String(picked));
  button.setAttribute("aria-label", selectionTitle(item) + (picked ? " 비교 선택 해제" : " 비교 선택"));
  button.replaceChildren(icon(picked ? "check" : "compare"), picked ? "선택됨" : "비교");
}

function pickButton(item) {
  const button = action("pick-card", "", "", () => toggleSelection(item.id));
  button.dataset.pick = item.id;
  syncPick(button);
  return button;
}

function updateSelection() {
  const tray = document.querySelector("#selection-tray");
  tray.hidden = selection.length === 0;
  const items = selection.map(id => {
    const { item, name } = recordById.get(id);
    const title = selectionTitle(item);
    const row = element("div", "chosen");
    const remove = action("", "close", "", () => toggleSelection(id));
    remove.setAttribute("aria-label", title + " 선택 해제");
    row.append(previewImage(item, name), element("span", "", title), remove);
    return row;
  });
  if (items.length === 1) items.push(element("p", "chosen-empty", "비교할 영상을 한 편 더 선택하세요"));
  document.querySelector("#selection-items").replaceChildren(...items);
  const compare = document.querySelector("#compare-selection");
  compare.disabled = selection.length !== 2;
  compare.textContent = "비교하기 " + selection.length + "/2";
  document.querySelectorAll(".pick-card").forEach(syncPick);
}
document.querySelector("#clear-selection").addEventListener("click", () => {
  selection.length = 0;
  updateSelection();
});

function createFromSelection() {
  if (selectionDialog.open) selectionDialog.close();
  openStudio(selection);
}
document.querySelector("#create-selection").addEventListener("click", createFromSelection);
document.querySelector("#make-pair").addEventListener("click", createFromSelection);
document.querySelector("#compare-selection").addEventListener("click", () => {
  const selected = selection.map(id => {
    const item = recordById.get(id).item;
    return [item, selectionTitle(item)];
  });
  const player = window.createAstraComparison({
    selected,
    makeVideo: item => previewVideo(item)
  });
  document.querySelector("#selected-movies").replaceChildren(player);
  selectionDialog.showModal();
});
selectionDialog.addEventListener("close", () => {
  if (selectionDialog.open) return;
  const media = document.querySelector("#selected-movies");
  media.querySelectorAll("video").forEach(video => video.pause());
  media.replaceChildren();
});

function makeButton(item, text = "시안 만들기") {
  const button = action("create-card", "plus", text, () => openStudio([item.id]));
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", selectionTitle(item) + " " + text);
  return button;
}

function renderDetailTools(item, name, sample = localSample(item)) {
  const controls = document.querySelector("#detail-tools");
  controls.replaceChildren();
  const original = recordById.get(item.originalId ?? item.id).item;
  if (!allCards.includes(original)) return;
  controls.append(saveButton(original));
  if (item.kind === "compare") {
    const versions = versionsByOriginal.get(item.originalId);
    controls.append(action("create-card", "plus", "두 버전으로 만들기", () => {
      const pair = detailMedia.querySelector("select").selectedIndex;
      const options = [[versions.dot, versions.codex], [original, versions.dot], [original, versions.codex]];
      openStudio(options[pair].map(version => version.id));
    }));
  } else {
    controls.append(pickButton(sample), makeButton(sample, name === "research" ? "재현 영상으로 만들기" : "시안 만들기"));
  }
}

function previewVideo(item) {
  if (item.kind !== "direct") return makeVideo(item, recordById.get(item.id).name);
  const stem = "media/styles/" + item.id;
  return makeVideo({ ...item, video: stem + ".mp4", poster: stem + ".webp" }, "experiments");
}

function makeCard(item, name, index) {
  const card = element("article", "card");
  card.dataset.id = item.id;
  const media = element("div", "card-media");
  if (item.fit) media.dataset.fit = item.fit;
  const versions = versionsByOriginal.get(item.id);
  const cover = versions?.[previewVersion.value] ?? item;
  card.dataset.previewId = cover.id;
  const sample = localSample(cover);
  const image = previewImage(cover, name, index >= 6);
  if (name === "research") {
    image.addEventListener("error", () => {
      image.src = mediaUrl(sample.poster, "experiments");
      const caption = media.querySelector(".card-media-caption");
      if (caption) caption.textContent = "재현 영상";
    }, { once: true });
  }
  media.append(image);
  if (item.visual) media.append(element("span", "card-media-caption", item.visual));
  if (name !== "research") {
    const seconds = cover.seconds ?? (cover.kind === "ultra" ? 6 : 5);
    media.append(element("span", "duration", versions ? versionName(cover) + " · " + seconds + "초" : "0:" + String(seconds).padStart(2, "0")));
  }
  const play = element("span", "card-action");
  play.append(icon(item.video || item.embed ? "play" : "right"));
  media.append(play);
  const body = element("div", "card-content");
  const heading = element("h3");
  const button = element("button", "card-title", item.title);
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", () => openDetail(cover, name, button, true));
  heading.append(button);
  body.append(heading);
  if (versions) {
    const recommendation = element("p", "card-review");
    recommendation.append(element("strong", "", "롱폼 추천 · " + versions.codex.preferred), " " + versions.codex.reason);
    body.append(recommendation);
  } else {
    body.append(element("p", "card-description", styleNotes[item.id] ?? item.summary));
  }
  const tools = element("div", "card-tools");
  if (versions) {
    const link = element("a", "card-compare", "닷과 코덱스");
    link.setAttribute("aria-label", item.title + " 닷과 코덱스 비교");
    link.setAttribute("aria-haspopup", "dialog");
    link.href = "#item-" + versions.comparison.id;
    tools.append(link);
  } else {
    tools.append(element("span", "card-category", name === "research" ? item.source : labelFor(item, name)));
  }
  tools.append(pickButton(sample), makeButton(sample, name === "research" ? "재현 시안" : "만들기"));
  body.append(tools);
  card.append(media, body, saveButton(item));
  return card;
}

function setCardView(list) {
  grid.classList.toggle("list-view", list);
  document.querySelector("#view-grid").setAttribute("aria-pressed", String(!list));
  document.querySelector("#view-list").setAttribute("aria-pressed", String(list));
}
for (const key of ["grid", "list"]) {
  document.querySelector("#view-" + key).addEventListener("click", () => {
    setCardView(key === "list");
    writeLocal("view", key);
  });
}
setCardView(readLocal("view", "grid") === "list");
