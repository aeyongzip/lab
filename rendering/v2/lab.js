"use strict";

for (const button of document.querySelectorAll(".video-play")) {
  const video = button.previousElementSibling;
  video.controls = false;
  button.hidden = false;
  button.addEventListener("click", () => {
    video.controls = true;
    button.hidden = true;
    video.focus({ preventScroll: true });
    video.play().catch(() => {
      // The native controls remain available for a manual retry.
    });
  });
}

document.addEventListener("play", (event) => {
  if (!(event.target instanceof HTMLVideoElement)) return;
  document.querySelectorAll("video").forEach((video) => {
    if (video !== event.target && !video.paused) video.pause();
  });
}, true);

function element(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text) result.textContent = text;
  return result;
}

function initializeArchive(archive) {
  const pageSize = 6;
  const grid = document.querySelector("#archive-grid");
  const count = document.querySelector("#archive-count");
  const more = document.querySelector("#archive-more");
  const topic = document.querySelector("#archive-topic");
  const filters = [...document.querySelectorAll("[data-filter]")];
  const detail = document.querySelector("#archive-detail");
  const detailMedia = document.querySelector("#detail-media");
  const detailBody = document.querySelector("#detail-body");
  const originalFolder = new URL(archive.originalPage);
  const catalogFolder = /\/rendering\/v2\/(?:index\.html)?$/.test(location.pathname)
    ? new URL("../", location.href)
    : originalFolder;

  let kind = "all";
  let visible = pageSize;
  let trigger;

  for (const [key, label] of Object.entries(archive.topics)) {
    topic.add(new Option(label, key));
  }

  function kindLabel(item) {
    return item.kind === "direct" ? "직접 렌더" : "외부 참고 재현";
  }

  function archiveImage(path, alt = "") {
    const image = document.createElement("img");
    image.alt = alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.src = new URL(path, catalogFolder);
    if (catalogFolder.href !== originalFolder.href) {
      image.addEventListener("error", () => {
        image.src = new URL(path, originalFolder);
      }, { once: true });
    }
    return image;
  }

  function stillsDetails(item) {
    const disclosure = element("details", "detail-extra");
    const frames = element("div", "still-grid");
    for (const scene of archive.scenes) {
      const image = archiveImage(item.stills[scene.key], item.title + " " + scene.label);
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
      const textarea = document.createElement("textarea");
      textarea.readOnly = true;
      textarea.rows = 4;
      textarea.value = value;
      field.append(textarea);
      const copy = element("button", "button button-outline", "복사");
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

  function openDetail(item, button) {
    trigger = button;
    document.querySelector("#detail-title").textContent = item.title;
    document.querySelector("#detail-kind").textContent = kindLabel(item);

    const video = document.createElement("video");
    video.src = new URL(item.video, catalogFolder);
    video.poster = new URL(item.poster, catalogFolder);
    video.preload = "none";
    video.controls = true;
    video.playsInline = true;
    video.setAttribute("aria-label", item.title + " 영상");
    if (catalogFolder.href !== originalFolder.href) {
      video.addEventListener("error", () => {
        video.poster = new URL(item.poster, originalFolder);
        video.src = new URL(item.video, originalFolder);
      }, { once: true });
    }
    detailMedia.replaceChildren(video);

    const summary = element("p", "detail-body-note", item.summary);
    const placement = element("p", "detail-body-note");
    placement.append(element("strong", "", "써볼 장면 "), item.placement);
    detailBody.replaceChildren(summary, placement);

    if (item.palette) {
      const palette = element("ul", "palette");
      palette.setAttribute("aria-label", "색상 팔레트");
      for (const [color, name] of item.palette) {
        const swatch = element("span");
        swatch.style.backgroundColor = color;
        swatch.setAttribute("aria-hidden", "true");
        const swatchItem = element("li");
        swatchItem.append(swatch, name + " " + color);
        palette.append(swatchItem);
      }
      detailBody.append(palette, element("p", "detail-body-note", item.fonts));
    }

    if (item.source) {
      const source = element("p", "detail-body-note");
      source.append(element("strong", "", "기존 참고 출처 "), item.source);
      detailBody.append(source);
    }

    if (item.stills) detailBody.append(stillsDetails(item));
    if (item.prompts) detailBody.append(promptDetails(item.prompts));

    const links = element("div", "source-links");
    for (const [url, label] of item.links) {
      const link = element("a", "", label + " ↗");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      links.append(link);
    }
    detailBody.append(links);
    document.querySelectorAll("video").forEach((clip) => clip.pause());
    detail.showModal();
  }

  function makeCard(item) {
    const card = element("article", "archive-card");
    const poster = element("div", "archive-poster");
    const icon = element("span", "archive-icon", "↗");
    icon.setAttribute("aria-hidden", "true");
    poster.append(archiveImage(item.poster), icon);

    const info = element("div", "archive-card-content");
    const title = element("h3");
    const button = element("button", "", item.title);
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => openDetail(item, button));
    title.append(button);
    info.append(
      element("div", "card-meta", kindLabel(item)),
      title,
      element("p", "", item.summary)
    );
    card.append(poster, info);
    return card;
  }

  function renderArchive() {
    const matches = archive.items.filter((item) =>
      (kind === "all" || item.kind === kind) &&
      (topic.value === "all" || item.topics.includes(topic.value))
    );
    const shown = matches.slice(0, visible);
    grid.replaceChildren(...shown.map(makeCard));
    count.textContent = matches.length === shown.length
      ? `카드 ${matches.length}개`
      : `카드 ${matches.length}개 중 ${shown.length}개 표시`;
    more.hidden = shown.length >= matches.length;
    if (!matches.length) {
      grid.append(element("p", "empty-state", "해당하는 카드가 없어요. 다른 주제를 골라보세요."));
    }
  }

  function resetLimit() {
    visible = pageSize;
    renderArchive();
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      kind = button.dataset.filter;
      filters.forEach((filter) => filter.setAttribute("aria-pressed", String(filter === button)));
      resetLimit();
    });
  }

  topic.addEventListener("change", resetLimit);
  more.addEventListener("click", () => {
    const firstNewCard = visible;
    visible += pageSize;
    renderArchive();
    grid.children[firstNewCard]?.querySelector("button").focus();
  });
  detail.addEventListener("close", () => {
    detailMedia.replaceChildren();
    trigger?.focus({ preventScroll: true });
  });
  detail.addEventListener("click", (event) => {
    if (event.target === detail) detail.close();
  });

  document.querySelector(".archive-controls").hidden = false;
  renderArchive();
}

if (window.renderingArchive) initializeArchive(window.renderingArchive);
