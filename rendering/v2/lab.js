"use strict";

const archive = window.renderingArchive;
const studies = window.renderingStudies;
const testBatch = window.renderingTestBatch;
const astraBatch = window.renderingAstraBatch;
const codexBatch = window.renderingCodexBatch;
const renderTests = testBatch.items.map(item => ({
  ...item,
  model: testBatch.model,
  specs: testBatch.specs,
  seconds: testBatch.seconds,
  video: "media/" + (item.mediaStem ?? item.id) + ".mp4",
  poster: "media/" + (item.mediaStem ?? item.id) + ".webp"
}));
const earlierExperiments = [...renderTests, ...studies.experiments];
const earlierById = new Map(earlierExperiments.map(item => [item.id, item]));
function rerender(original, item, batch, kind, folder) {
  return {
    ...item,
    originalId: original.id,
    id: kind + "-" + original.id,
    title: original.title,
    topics: original.topics,
    kind,
    model: batch.model,
    seconds: 5,
    specs: batch.specs,
    video: "media/" + folder + "/" + original.id + ".mp4",
    poster: "media/" + folder + "/" + original.id + ".webp"
  };
}
const versionsByOriginal = new Map();
for (const item of astraBatch.items) {
  const original = earlierById.get(item.originalId);
  const dot = rerender(original, item, astraBatch, "astra", "astra");
  const codex = rerender(original, codexBatch.items[original.id], codexBatch, "codex", "codex63");
  const comparison = {
    id: "compare-" + original.id,
    originalId: original.id,
    title: original.title,
    kind: "compare"
  };
  versionsByOriginal.set(original.id, { original, dot, codex, comparison });
}
const reviewsByOriginal = astraBatch.reviews ?? {};
const grid = document.querySelector("#card-grid");
const dialog = document.querySelector("#card-detail");
const detailMedia = document.querySelector("#detail-media");
const astraActions = document.querySelector("#astra-actions");
const detailBody = document.querySelector("#detail-body");
const catalogNav = document.querySelector(".site-header");
const filters = document.querySelector(".filter-buttons");
const topicSelect = document.querySelector("#topic");
const search = document.querySelector("#search");
const loopPreview = document.querySelector("#loop-preview");
const previewVersion = document.querySelector("#preview-version");
const originalFolder = new URL(archive.originalPage);
const catalogFolder = /\/rendering\/v2\/(?:index\.html)?$/.test(location.pathname)
  ? new URL("../", location.href)
  : originalFolder;

const libraries = {
  original: {
    title: "템플릿",
    description: "모션 그래픽, 화풍, 연출 기법을 고르고 짧은 영상을 만들어 보세요.",
    topics: archive.topics,
    items: archive.items,
    groups: [["graphic", "그래픽"], ["direct", "화풍"], ["reference", "클립"]]
  },
  longform: {
    title: "롱폼 화풍",
    description: "여섯 가지 화풍을 6초씩 직접 그렸습니다. 카드를 열면 추천 장면과 편집 요령, 참고한 작품을 볼 수 있습니다.",
    topics: { opening: "도입", narrative: "사건 전개", explanation: "원리 설명", transition: "장면 전환", ending: "마무리" },
    groups: [["documentary", "역사·다큐"], ["story", "여행·이야기"], ["explainer", "과학·기술"]],
    items: window.longformStyles
  },
  tools: {
    title: "모션 도구 모음",
    description: "장면 설계부터 사운드와 출력까지, 작업에 맞는 도구 20개를 골라 보세요. 각 카드에 GitHub 링크와 바로 쓸 수 있는 요청문을 담았어요.",
    topics: {},
    groups: [["plan", "기획"], ["assets", "소재"], ["video", "영상"], ["space", "3D"],
      ["motion", "모션"], ["sound", "사운드"], ["output", "출력"]],
    items: window.motionTools
  },
  research: {
    title: "외부 연구",
    description: "X 게시물과 제작 사례에서 실제 장면을 골랐습니다. 카드를 열면 볼 구간과 편집에 적용할 방법이 나옵니다.",
    topics: studies.researchTopics,
    items: studies.research,
    groups: [["x", "X 게시물"], ["web", "웹·공식 자료"]]
  },
  experiments: {
    title: "직접 렌더 실험",
    description: "닷의 GPT-6.2 Astra Max와 코덱스의 GPT-6.3 Astra Max가 같은 주제를 5초씩 다시 그렸습니다. 코드와 연출도 달라 장면별 가독성과 움직임을 중심으로 비교했습니다.",
    topics: { ...studies.experimentTopics, ...testBatch.topics },
    items: earlierExperiments,
    groups: [
      ["popup", "팝업 연출"],
      ["catalog-test", "화풍 테스트"],
      ["research-test", "연구 기법 테스트"],
      ["ultra", "이전 A/B"],
      ["previous", "초기 샘플"]
    ]
  }
};

const recordById = new Map();
const testBySource = new Map(renderTests.map(item => [item.sourceId, item.id]));
for (const [name, library] of Object.entries(libraries)) {
  for (const item of library.items) {
    if (name === "original") item.seconds = 6;
    recordById.set(item.id, { item, name });
  }
}

const starterScene = {
  id: "afterglow", kind: "starter", title: "해 질 녘의 등대", topics: ["style", "immersive"],
  sample: ["해 질 녘의 등대", "하루의 끝에서 바다를 만나다"],
  summary: "빛이 번지는 바다와 절벽 위 등대를 그렸습니다. 짧은 제목을 넣어 여행기나 에세이의 첫 장면을 만들어 보세요.",
  placement: "여행 영상의 오프닝이나 하루를 마무리하는 장면에 어울립니다.",
  video: "v2/media/afterglow.mp4", poster: "v2/media/afterglow.webp", seconds: 6,
  specs: "1280 × 720 · 6초 · 30fps"
};
recordById.set(starterScene.id, { item: starterScene, name: "original" });
recordById.set(window.longformReel.id, { item: window.longformReel, name: "longform" });
for (const { dot, codex, comparison } of versionsByOriginal.values()) {
  for (const item of [dot, codex, comparison]) {
    recordById.set(item.id, { item, name: "experiments" });
  }
}
for (const item of [astraBatch.overview, astraBatch.popupOverview, codexBatch.overview]) {
  recordById.set(item.id, { item, name: "experiments" });
}
const archiveClips = archive.items.filter(item => item.kind === "direct").map(item => ({
  ...item, id: "archive-" + item.id, title: item.title + " · 기존 영상", kind: "archive-clip"
}));
for (const item of archiveClips) recordById.set(item.id, { item, name: "original", clipOnly: true });

let activeLibrary;
let activeGroup = "all";
let returnFocus;
let openItemId;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function labelFor(item, name) {
  if (item === starterScene) return "따라 만들기";
  if (item === window.longformReel) return "롱폼 화풍 · 36초";
  if (item === codexBatch.overview) return "통합 비교 · 닷과 코덱스";
  if (item.kind === "compare") return "나란히 비교";
  if (item.kind === "codex") return "코덱스 · GPT-6.3 Astra Max";
  if (item.kind === "astra") return "닷 · GPT-6.2 Astra Max";
  return libraries[name].groups.find(([kind]) => kind === item.kind)[1];
}

function mediaUrl(path, name) {
  return new URL(path, name === "original" ? catalogFolder : location.href).href;
}

function applyMediaSource(node, path, name) {
  if (name === "original" && catalogFolder.href !== originalFolder.href) {
    node.addEventListener("error", () => {
      node.src = new URL(path, originalFolder).href;
    }, { once: true });
  }
  node.src = mediaUrl(path, name);
}

function makeImage(path, name, alt, lazy = true) {
  const image = element("img");
  image.alt = alt;
  image.decoding = "async";
  image.loading = lazy ? "lazy" : "eager";
  applyMediaSource(image, path, name);
  return image;
}

function makeVideo(item, name) {
  const video = element("video");
  video.preload = "none";
  video.playsInline = true;
  video.poster = mediaUrl(item.poster, name);
  video.setAttribute("aria-label", item.title + " 영상");
  applyMediaSource(video, item.video, name);
  return video;
}

const visibleCards = new Set();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
let hoveredCard, hoverTimer;

function hoverPreview(card) {
  clearTimeout(hoverTimer);
  if (hoveredCard !== card) {
    hoveredCard = null;
    refreshPreviews();
  }
  if (!card || !finePointer.matches || reducedMotion.matches || navigator.connection?.saveData) return;
  hoverTimer = setTimeout(() => {
    hoveredCard = card;
    refreshPreviews();
  }, 180);
}
grid.addEventListener("pointerover", event => {
  const card = event.target.closest(".card");
  if (!card || card.contains(event.relatedTarget)) return;
  hoverPreview(card);
});
grid.addEventListener("pointerout", event => {
  const card = event.target.closest(".card");
  if (card && !card.contains(event.relatedTarget)) hoverPreview(null);
});

function refreshPreviews() {
  const ready = !document.querySelector("dialog[open]") && !document.hidden;
  for (const card of visibleCards) {
    const enabled = ready && (loopPreview.checked || (hoveredCard === card && !reducedMotion.matches));
    let preview = card.querySelector("video");
    if (enabled && !preview) {
      const { item, name } = recordById.get(card.dataset.previewId);
      if (!item?.video || name === "research") continue;
      preview = previewVideo(item);
      preview.muted = true;
      preview.loop = true;
      preview.setAttribute("aria-hidden", "true");
      card.querySelector(".card-media").prepend(preview);
    }
    if (!preview) continue;
    preview.hidden = !enabled;
    if (enabled) preview.play().catch(() => { if (preview.paused) preview.hidden = true; });
    else preview.pause();
  }
}

const previewObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      visibleCards.add(entry.target);
      continue;
    }
    visibleCards.delete(entry.target);
    const preview = entry.target.querySelector("video");
    if (preview) {
      preview.pause();
      preview.hidden = true;
    }
  }
  refreshPreviews();
}, { threshold: 0.58 });

function refineGrid() {
  clearTimeout(hoverTimer);
  hoveredCard = null;
  previewObserver.disconnect();
  visibleCards.clear();
  grid.querySelectorAll("video").forEach((video) => video.pause());

  const library = libraries[activeLibrary];
  const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = library.items.filter((item) => {
    const matchGroup = activeGroup === "all" || (activeLibrary === "saved" ? recordById.get(item.id).name : item.kind) === activeGroup;
    const matchTopic = topicSelect.value === "all" || item.topics.includes(topicSelect.value);
    const versions = versionsByOriginal.get(item.id);
    const terms = [
      item.title, item.summary, styleNotes[item.id], item.source, item.model, item.engine, item.keywords, item.placement,
      item.owner, item.task, item.path, item.requires,
      versions?.dot.summary, versions?.dot.model, versions?.dot.engine,
      versions?.codex.summary, versions?.codex.model, versions?.codex.engine,
      versions?.codex.reason, versions ? "닷 코덱스 dot codex" : "",
      ...item.topics.map(key => library.topics[key])
    ];
    const searchable = terms.join(" ").toLowerCase();
    return matchGroup && matchTopic && query.every((word) => searchable.includes(word));
  });
  const cards = matches.map((item, index) => {
    const name = recordById.get(item.id).name;
    return name === "tools" ? toolCard(item) : makeCard(item, name, index);
  });
  document.querySelector("#version-control").hidden = !matches.some(item => versionsByOriginal.has(item.id));
  grid.replaceChildren(...cards);
  cards.forEach(card => { if (card.dataset.previewId) previewObserver.observe(card); });
  if (!cards.length) showEmptyGrid();
  document.querySelector("#result-count").textContent = matches.length + "개";
}

function switchLibrary(name) {
  if (activeLibrary === name) return;
  activeLibrary = name;
  window.labInsights?.refresh();
  grid.dataset.libraryGrid = name;
  activeGroup = "all";
  const library = libraries[name];
  catalogNav.querySelectorAll("[data-library]").forEach(link => {
    if (link.dataset.library === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector("#library-title").textContent = library.title;
  const description = document.querySelector("#library-description");
  description.textContent = library.description;
  description.hidden = name === "original" || name === "saved";
  document.querySelector(".preview-option").hidden = name === "research" || name === "tools";
  document.querySelector(".topic-label").hidden = name === "tools";
  document.querySelector("#tool-source").hidden = name !== "tools";
  document.querySelector("#my-scenes").hidden = name !== "saved";
  document.querySelector(".feature").hidden = name !== "original";
  syncFeature();
  document.querySelector("#astra-series").hidden = name !== "experiments";
  document.querySelector("#longform-play").hidden = name !== "longform";

  search.value = "";
  search.placeholder = name === "tools" ? "도구 검색" : "목록 검색";
  topicSelect.replaceChildren(new Option(name === "longform" ? "모든 구간" : "모든 주제", "all"));
  topicSelect.setAttribute("aria-label", name === "longform" ? "영상 구간" : "주제");
  for (const [key, text] of Object.entries(library.topics)) {
    topicSelect.add(new Option(text, key));
  }
  renderFilters(library, name);
  refineGrid();
}

function renderFilters(library, name) {
  document.querySelector("#bookmark-title").hidden=name!=="saved";
  document.querySelector(".controls").hidden=name==="saved" && !library.items.length;
  const groups = [["all", "전체"], ...library.groups].map(([key, text]) => {
    const count = key === "all" ? library.items.length : library.items.filter(item => (name === "saved" ? recordById.get(item.id).name : item.kind) === key).length;
    const button = element("button", "", text);
    button.append(element("span", "", String(count)));
    button.type = "button";
    button.setAttribute("aria-label", text + " " + count + "개");
    button.setAttribute("aria-pressed", String(key === activeGroup));
    button.addEventListener("click", () => {
      activeGroup = key;
      filters.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      refineGrid();
    });
    return button;
  });
  filters.replaceChildren(...groups);
}

function note(label, value) {
  const paragraph = element("p", "detail-body-note");
  if (label) paragraph.append(element("strong", "", label + " "));
  paragraph.append(value);
  return paragraph;
}

function factList(facts) {
  const list = element("dl", "detail-facts");
  for (const [name, value] of facts) {
    if (value) list.append(element("dt", "", name), element("dd", "", value));
  }
  return list;
}

function stillsDetails(item) {
  const disclosure = element("details", "detail-extra");
  const frames = element("div", "still-grid");
  for (const scene of archive.scenes) {
    const image = makeImage(item.stills[scene.key], "original", item.title + " " + scene.label);
    const figure = element("figure");
    figure.append(image, element("figcaption", "", scene.label));
    frames.append(figure);
  }
  disclosure.append(element("summary", "", "도입·대조·결말 정지 화면"), frames);
  return disclosure;
}

function promptDetails(prompts) {
  const disclosure = element("details", "detail-extra");
  disclosure.append(element("summary", "", "복사용 요청문"));

  for (const [label, value] of Object.entries(prompts)) {
    const section = element("div", "prompt");
    const field = element("label", "prompt-label", label);
    const textarea = element("textarea");
    textarea.readOnly = true;
    textarea.rows = 4;
    textarea.value = value;
    field.append(textarea);
    const copy = element("button", "small-button", "복사");
    copy.type = "button";
    copy.setAttribute("aria-label", label + " 요청문 복사");
    const status = element("span", "copy-status");
    status.setAttribute("role", "status");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(value);
        status.textContent = "복사했어요.";
      } catch {
        textarea.focus();
        textarea.select();
        status.textContent = "선택한 요청문을 복사해 주세요.";
      }
    });
    section.append(field, copy, status);
    disclosure.append(section);
  }
  return disclosure;
}

function paletteList(colors) {
  const palette = element("ul", "palette");
  palette.setAttribute("aria-label", "색상 팔레트");
  for (const [color, name] of colors) {
    const swatch = element("span");
    swatch.style.backgroundColor = color;
    swatch.setAttribute("aria-hidden", "true");
    const swatchItem = element("li");
    swatchItem.append(swatch, name + " " + color);
    palette.append(swatchItem);
  }
  return palette;
}

function externalPlayer(item) {
  const frame = element("iframe", "external-embed");
  frame.title = item.source + " 원본 게시물 영상";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "fullscreen; autoplay; encrypted-media; picture-in-picture";
  if (item.embed.type === "x") {
    frame.classList.add("x-embed");
    frame.src = "https://platform.twitter.com/embed/Tweet.html?dnt=true&id=" + encodeURIComponent(item.embed.id);
  } else {
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(item.embed.id);
  }
  return frame;
}

function renderMedia(item, name, playRequested) {
  if (item.kind === "direct") {
    const bar = element("nav", "astra-actions");
    bar.setAttribute("aria-label", "화풍 영상 선택");
    function switchSample(useStyle, play) {
      const previous = remix && bar.isConnected && detailMedia.querySelector("video");
      const time = previous?.currentTime || 0;
      const resume = previous ? !previous.paused : play;
      pauseDetailVideos();
      const video = useStyle ? previewVideo(item) : makeVideo(item, name);
      video.controls = true;
      video.muted = previous ? previous.muted : true;
      if (remix) {
        video.loop = true;
        video.preload = "metadata";
        if (time) video.currentTime = time;
      }
      style.setAttribute("aria-pressed", String(useStyle));
      original.setAttribute("aria-pressed", String(!useStyle));
      detailMedia.replaceChildren(bar, video);
      renderDetailTools(item, name, useStyle ? item : recordById.get("archive-" + item.id).item);
      if (resume) video.play().catch(() => {});
    }
    const remix = item.id === "mv-remix";
    const style = action("small-button", "", remix ? "캐릭터 합성 후" : "화풍 미리보기", () => switchSample(true, true));
    const original = action("small-button", "", remix ? "합성 전 동선" : "기존 영상 보기", () => switchSample(false, true));
    bar.append(style, original);
    switchSample(true, playRequested);
    return;
  }
  if (item.kind === "compare") {
    detailMedia.replaceChildren(window.createAstraComparison({
      versions: versionsByOriginal.get(item.originalId),
      makeVideo: videoItem => makeVideo(videoItem, "experiments")
    }));
    return;
  }
  if (item.video) {
    const video = makeVideo(item, name);
    video.controls = true;
    video.muted = name !== "research";
    detailMedia.replaceChildren(video);
    if (item === window.longformReel) {
      const controls = element("div", "longform-chapter");
      const chapters = element("select", "reel-chapters");
      chapters.setAttribute("aria-label", "화풍 선택");
      const go = element("a", "small-button", "이 화풍 열기");
      const items = window.longformStyles;
      items.forEach((style, i) => chapters.add(new Option("0:" + String(i * 6).padStart(2, "0") + "  " + style.title, style.id)));
      function syncChapter() {
        chapters.selectedIndex = Math.min(items.length - 1, Math.floor(video.currentTime / 6));
        go.href = "#item-" + chapters.value;
      }
      chapters.addEventListener("change", () => {
        video.currentTime = chapters.selectedIndex * 6;
        syncChapter();
        video.play().catch(() => {});
      });
      video.addEventListener("timeupdate", syncChapter);
      syncChapter();
      controls.append(chapters, go);
      detailMedia.append(controls);
    }
    if (item === codexBatch.overview) {
      const chapters = element("select", "reel-chapters");
      chapters.setAttribute("aria-label", "통합 영상에서 실험 선택");
      earlierExperiments.forEach((experiment, index) => {
        const seconds = index * 5;
        const time = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
        chapters.add(new Option(time + "  " + experiment.title, seconds));
      });
      chapters.addEventListener("change", () => {
        video.currentTime = Number(chapters.value);
        video.play().catch(() => { /* The native controls remain available. */ });
      });
      video.addEventListener("timeupdate", () => {
        if (document.activeElement !== chapters) {
          chapters.selectedIndex = Math.min(chapters.length - 1, Math.floor(video.currentTime / 5));
        }
      });
      detailMedia.append(chapters);
    }
    if (item.visual) detailMedia.append(element("p", "detail-caption", item.visual + " · " + item.source));
    if (playRequested && name !== "research") {
      video.play().catch(() => { /* Manual playback stays available. */ });
    }
    return;
  }

  const figure = element("figure");
  const poster = makeImage(item.poster, name, item.title + " " + item.visual, false);
  poster.className = "detail-image";
  figure.append(poster, element("figcaption", "detail-caption", item.visual + " · " + (item.visual.startsWith("자체") ? "에용.zip" : item.source)));
  detailMedia.replaceChildren(figure);
  if (!item.embed) return;
  const controls = element("div", "embed-control");
  const platform = item.embed.type === "x" ? "X" : "YouTube";
  const button = element("button", "small-button", platform + " 플레이어 열기");
  button.type = "button";
  button.addEventListener("click", () => {
    const frame = externalPlayer(item);
    figure.replaceChildren(frame);
    controls.remove();
    frame.focus();
  }, { once: true });
  controls.append(button);
  detailMedia.append(controls);
}

function renderDetailNotes(item, name) {
  detailBody.replaceChildren();
  if (item.kind === "direct") detailBody.append(note("화풍 미리보기", styleNotes[item.id]));
  if (item.summary) detailBody.append(note(item.kind === "direct" ? "기존 영상" : "", item.summary));
  if (item.placement) detailBody.append(note("써볼 장면", item.placement));
  if (item.detail) detailBody.append(note("", item.detail));

  if (name === "longform" && item !== window.longformReel) {
    detailBody.append(factList([["편집할 때", item.cut], ["유의할 점", item.caution], ["직접 렌더", item.specs]]),
      promptDetails({ "이 화풍으로 제작하기": item.direction }),
      note("참고한 연출", item.sourceNote));
  }

  if (name === "original") {
    if (item.palette) detailBody.append(paletteList(item.palette), note("글꼴", item.fonts));
    if (item.source) detailBody.append(note("기존 참고 출처", item.source), note("", "기존 카탈로그에서 만든 6초 재현 영상이에요."));
    if (item.stills) detailBody.append(stillsDetails(item));
    if (item.prompts) detailBody.append(promptDetails(item.prompts));
  }

  if (name === "research") {
    detailBody.append(factList([["출처", item.source], ["게시일 (UTC)", item.date]]));
    if (item.watch) detailBody.append(note("볼 구간", item.watch));
  }

  if (name === "experiments") {
    const versions = versionsByOriginal.get(item.originalId ?? item.id);
    if (versions) {
      const { original, dot, codex } = versions;
      const review = reviewsByOriginal[original.id];
      const archiveReview = element("details", "detail-extra");
      archiveReview.append(
        element("summary", "", "원본과 닷 비교 메모"),
        factList([
          ["원본 장점", review.originalPlus],
          ["원본 아쉬운 점", review.originalMinus],
          ["닷 장점", review.astraPlus],
          ["닷 아쉬운 점", review.astraMinus],
          ["롱폼 추천 · " + (review.preferred === "Astra" ? "닷" : "원본"), review.reason]
        ])
      );
      detailBody.append(
        element("h3", "detail-review-title", "닷과 코덱스 · 롱폼 활용 비교"),
        factList([
          ["닷 6.2", codex.dotNote],
          ["코덱스 6.3", codex.codexNote],
          ["추천 · " + codex.preferred, codex.reason]
        ]),
        archiveReview
      );
      if (item.kind === "compare") {
        detailBody.append(factList([
          ["닷 6.2", dot.engine],
          ["코덱스 6.3", codex.engine],
          ["닷과 코덱스", codexBatch.condition]
        ]));
        return;
      }
    }
    detailBody.append(factList([
      ["비교 조건", item.kind === "codex" ? codexBatch.condition : item.condition],
      ["설계 모델", item.model],
      ["렌더 도구", item.engine],
      ["파일", item.specs]
    ]));
    if (item.result) detailBody.append(note("관찰", item.result));
    if (item.limit) detailBody.append(note("실험 범위", item.limit));
  }

  const links = element("div", "detail-links");
  if (item.id === "mv-remix") {
    const sample = element("a", "", "6초 샘플 내려받기");
    sample.href = "media/styles/mv-remix.mp4";
    sample.download = "mv-remix.mp4";
    links.append(sample);
  }
  if (name === "longform") {
    const local = element("a", "", item === window.longformReel ? "36초 모음 내려받기" : "6초 샘플 내려받기");
    local.href = item.video;
    local.download = item.id + ".mp4";
    links.append(local);
  }
  for (const [href, text] of item.links ?? []) {
    const link = element("a", "", text + " ↗");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    links.append(link);
  }
  if (item.script) {
    const script = element("a", "", "렌더 스크립트");
    script.href = item.script;
    script.download = "";
    links.append(script);
  }
  const extraScripts = item.extraScripts ?? (item.kind === "ultra" ? ["scripts/render_support.py"] : []);
  for (const path of extraScripts) {
    const support = element("a", "", item.kind === "codex" ? path.split("/").pop() : "공통 렌더 모듈");
    support.href = path;
    support.download = "";
    links.append(support);
  }
  const newTest = testBySource.get(item.id);
  if (newTest) {
    const test = element("a", "", "6초 실험 결과 →");
    test.href = "#item-" + newTest;
    links.prepend(test);
  }
  if (item.sourceId) {
    const source = recordById.get(item.sourceId);
    const related = element("a", "", source.name === "original" ? "기존 화풍 카드 →" : "외부 연구 카드 →");
    related.href = "#item-" + item.sourceId;
    links.prepend(related);
  }
  const relatedId = item.studyId ?? item.compareId;
  if (relatedId && recordById.has(relatedId)) {
    const related = element("a", "", item.studyId ? "관련 연구 카드 →" : "이전 렌더 실험 →");
    related.href = "#item-" + relatedId;
    links.append(related);
  }
  if (links.childElementCount) detailBody.append(links);
}

function pauseDetailVideos() {
  detailMedia.querySelectorAll("video").forEach(video => video.pause());
}

function renderAstraActions(item) {
  const versions = versionsByOriginal.get(item.originalId ?? item.id);
  astraActions.replaceChildren();
  astraActions.hidden = !versions;
  if (!versions) return;
  for (const [version, title] of [
    [versions.original, "원본"],
    [versions.dot, "닷 6.2"],
    [versions.codex, "코덱스 6.3"],
    [versions.comparison, "나란히 비교"]
  ]) {
    const link = element("a", "small-button", title);
    link.href = "#item-" + version.id;
    if (item === version) link.setAttribute("aria-current", "page");
    astraActions.append(link);
  }
}

// Keep a comparison or a rerender under its source card, never the user's text.
function recordUsage(ids, event) {
  const keys = new Set(ids.map(id => {
    const record = recordById.get(id);
    return record?.clipOnly ? id.slice("archive-".length) : record?.item.originalId ?? id;
  }));
  const send = () => {
    for (const key of keys) window.labInsights?.record(key, event);
  };
  if (document.readyState === "loading" || !window.labInsights) {
    document.addEventListener("DOMContentLoaded", send, { once: true });
  } else queueMicrotask(send);
}

// Only address the public card. Never copy search parameters or local drafts.
const cardUrl = document.querySelector("#card-link");
document.querySelector("#copy-card-link").addEventListener("click", async () => {
  const id = openItemId;
  const url = new URL("./", location.href);
  url.hash = "item-" + id;
  try {
    await navigator.clipboard.writeText(url.href);
    if (dialog.open && id === openItemId) {
      cardUrl.hidden = true;
      notifyUser("카드 링크를 복사했어요.");
    }
  } catch {
    if (!dialog.open || id !== openItemId) return;
    cardUrl.value = url.href;
    cardUrl.hidden = false;
    cardUrl.focus();
    cardUrl.select();
  }
});

function openDetail(item, name, trigger, playRequested = false) {
  cardUrl.hidden = true;
  const previous = recordById.get(openItemId)?.item;
  const sameCard = (previous?.originalId ?? previous?.id) === (item.originalId ?? item.id);
  if (name !== "tools" && (!dialog.open || !sameCard)) recordUsage([item.id], "view");
  if (!dialog.open || !sameCard || !returnFocus?.isConnected) returnFocus = trigger;
  openItemId = item.id;
  const label = labelFor(item, name);
  const isOriginal = versionsByOriginal.has(item.id);
  const seconds = item.seconds ?? (item.kind === "ultra" ? 6 : 5);
  const detailKind = document.querySelector("#detail-kind");
  detailKind.textContent = label;
  if (isOriginal || (item.originalId && item.kind !== "compare")) {
    detailKind.append((isOriginal ? " · 원본 " : " · ") + seconds + "초");
  }
  document.querySelector("#detail-title").textContent = item.title;
  pauseDetailVideos();
  renderAstraActions(item);
  dialog.classList.toggle("tool-dialog", name === "tools");
  if (name === "tools") {
    detailKind.textContent = "TOOL  /  " + String(item.order).padStart(2, "0");
    renderTool(item);
  } else {
    if (item.kind !== "direct") renderDetailTools(item, name);
    renderMedia(item, name, playRequested);
    renderDetailNotes(item, name);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector(".detail-close").focus({ preventScroll: true });
  refreshPreviews();
}

function handleLocation() {
  const hash = location.hash.slice(1);
  const record = hash.startsWith("item-") ? recordById.get(hash.slice(5)) : undefined;
  if (record && !record.clipOnly) {
    if (activeLibrary !== "saved" || !savedIds.has(record.item.originalId ?? record.item.id)) switchLibrary(record.name);
    const cardId = record.item.originalId ?? record.item.id;
    const trigger = document.querySelector('#astra-series a[href="#' + hash + '"], #longform-play[href="#' + hash + '"]')
      ?? grid.querySelector('.card-compare[href="#' + hash + '"]')
      ?? grid.querySelector('[data-id="' + cardId + '"] button');
    openDetail(record.item, record.name, trigger, record.name === "longform" && !reducedMotion.matches);
  } else if (!hash || Object.hasOwn(libraries, hash) || !activeLibrary) {
    if (dialog.open) dialog.close();
    switchLibrary(Object.hasOwn(libraries, hash) ? hash : "original");
    if (Object.hasOwn(libraries, hash)) window.scrollTo({ top: 0, behavior: "instant" });
  }
}

dialog.addEventListener("close", () => {
  if (dialog.open) return;
  pauseDetailVideos();
  detailMedia.replaceChildren();
  astraActions.replaceChildren();
  if (location.hash === "#item-" + openItemId) {
    history.replaceState(null, "", "#" + activeLibrary);
  }
  returnFocus?.focus({ preventScroll: true });
  refreshPreviews();
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
search.addEventListener("input", refineGrid);
topicSelect.addEventListener("change", refineGrid);
loopPreview.addEventListener("change", refreshPreviews);
previewVersion.addEventListener("change", refineGrid);
document.addEventListener("visibilitychange", refreshPreviews);
window.addEventListener("hashchange", handleLocation);
