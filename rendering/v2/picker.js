"use strict";

(() => {
  const gallery = element("dialog");
  gallery.id = "source-gallery";
  gallery.setAttribute("aria-labelledby", "sp-title");
  const heading = element("h2");
  heading.id = "sp-title";
  const close = action("detail-close", "close", "", () => gallery.close());
  close.setAttribute("aria-label", "찾기 닫기");
  const header = element("header", "sp-header");
  header.append(heading, close);

  const searchBox = element("label", "sp-search");
  const query = element("input");
  query.type = "search";
  query.placeholder = "화풍·영상 검색";
  query.setAttribute("aria-label", "화풍과 영상 검색");
  searchBox.append(icon("search"), query);
  const filters = element("div", "sp-filters");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "화풍과 영상 분류");
  const mobileFilter = element("select", "sp-mobile-filter");
  mobileFilter.setAttribute("aria-label", "화풍과 영상 분류");
  const toolbar = element("div", "sp-toolbar");
  toolbar.append(searchBox, mobileFilter);

  const count = element("span", "sp-count");
  count.setAttribute("role", "status");
  const resultInfo = element("div", "sp-info");
  resultInfo.append(count, element("span", "", "선택하면 시안에 바로 적용됩니다."));
  const grid = element("div", "sp-grid");
  const results = element("section", "sp-results");
  results.setAttribute("aria-label", "선택할 장면");
  results.append(toolbar, resultInfo, grid);
  const body = element("div", "sp-body");
  body.append(filters, results);
  gallery.append(header, body);
  document.body.append(gallery);

  const normalize = value => value.normalize("NFC").toLowerCase();
  const entries = sourceGroups.flatMap(([label, items], group) =>
    items.map(item => {
      const name = recordById.get(item.id).name;
      const original = recordById.get(item.originalId ?? item.id).item;
      const title = selectionTitle(item);
      const keywords = [label, title, item.id, item.keywords, styleNotes[item.id],
        item.summary, original.summary, original.placement, item.engine, item.model,
        ...(item.topics ?? []).map(topic => libraries[name].topics[topic])];
      return { item, group, name, title, terms: normalize(keywords.join(" ")) };
    })
  );

  let activeSelect;
  let category = "all";
  let savedItems;
  let matches = [];

  function choose(id) {
    gallery.close();
    if (activeSelect.value === id || activeSelect.matches(":disabled")) return;
    activeSelect.value = id;
    activeSelect.dispatchEvent(new Event("input", { bubbles: true }));
    activeSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function tile({ item, title, name, group }) {
    const selected = activeSelect.value === item.id;
    const button = action("sp-tile", "", "", () => choose(item.id));
    button.dataset.source = item.id;
    button.setAttribute("aria-label", title + (selected ? " 선택됨" : " 적용"));
    button.setAttribute("aria-pressed", String(selected));
    const frame = element("span", "sp-frame");
    frame.append(previewImage(item, name));
    if (selected) {
      const check = element("span", "sp-check");
      check.append(icon("check"));
      frame.append(check);
    }
    button.append(frame, element("span", "sp-name", item.title),
      element("span", "sp-type", sourceGroups[group][0]));
    return button;
  }

  function render() {
    const words = normalize(query.value).split(/\s+/).filter(Boolean);
    matches = entries.filter(({ item, group, terms }) =>
      (category === "all" || category === String(group) || (category === "saved" && savedItems.has(item.id))) &&
      words.every(word => terms.includes(word))
    );
    count.textContent = matches.length + "개";
    grid.replaceChildren(...matches.map(tile));
    if (!matches.length) {
      const empty = element("div", "sp-empty");
      const unsaved = category === "saved" && !savedItems.size;
      empty.append(icon(unsaved ? "bookmark" : "search"),
        element("strong", "", unsaved ? "보관함이 비어 있습니다" : "검색 결과가 없습니다"),
        element("p", "", unsaved ? "카탈로그에서 책갈피를 누른 장면이 여기에 표시됩니다." : "분류를 바꾸거나 다른 단어로 검색해 보세요."),
        action("small-button", "", "전체 보기", () => {
          query.value = "";
          setCategory("all");
          query.focus();
        }));
      grid.append(empty);
    }
    grid.scrollTop = 0;
  }

  function setCategory(value) {
    category = value;
    for (const button of filters.children) {
      button.setAttribute("aria-pressed", String(button.value === value));
    }
    mobileFilter.value = value;
    render();
  }

  function addCategory(value, text, total) {
    const button = action("sp-filter", value === "saved" ? "bookmark" : "", text, () => setCategory(value));
    button.value = value;
    button.append(element("span", "", String(total)));
    filters.append(button);
    const compact = text.replace("새로 그리는 화풍", "직접 그린 화풍")
      .replace("카탈로그 화풍 · 기존 영상", "기존 화풍")
      .replace("카탈로그 모션", "모션")
      .replace("실험 · ", "");
    mobileFilter.add(new Option(compact, value));
  }

  function open(select) {
    if (gallery.open || select.matches(":disabled")) return;
    stopPreview();
    activeSelect = select;
    heading.textContent = comparing ? "시안 " + (select === sourceA ? "A" : "B") + "에 쓸 장면 선택" : "화풍과 영상 찾기";
    query.value = "";
    // A research bookmark points to its locally produced sample, just like the card's create action.
    savedItems = new Set([...savedIds].filter(id => recordById.get(id).name !== "tools")
      .map(id => localSample(recordById.get(id).item).id));
    filters.replaceChildren();
    mobileFilter.replaceChildren();
    addCategory("all", "전체", entries.length);
    addCategory("saved", "보관함", savedItems.size);
    sourceGroups.forEach(([label, items], i) => addCategory(String(i), label, items.length));
    setCategory("all");
    query.autofocus = matchMedia("(pointer: fine)").matches;
    gallery.showModal();
    grid.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }

  query.addEventListener("input", render);
  query.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Enter" && matches.length === 1) {
      event.preventDefault();
      choose(matches[0].item.id);
    }
    if (event.key === "ArrowDown" && matches.length) {
      event.preventDefault();
      grid.querySelector(".sp-tile").focus();
    }
  });
  mobileFilter.addEventListener("change", () => setCategory(mobileFilter.value));
  studio.addEventListener("close", () => gallery.close());
  gallery.addEventListener("click", event => {
    if (event.target === gallery) gallery.close();
  });

  const controls = [sourceA, sourceB].map(select => {
    const label = select.closest("label");
    const field = element("div", "sp-field");
    const value = element("span", "sp-value");
    const thumb = element("span", "sp-thumb");
    const trigger = action("sp-trigger", "search", "찾기", () => open(select));
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", gallery.id);
    label.before(field);
    field.append(label, trigger);
    select.before(value);
    value.append(select, thumb);
    return { select, thumb, trigger };
  });

  window.syncStudioPicker = () => {
    for (const { select, thumb, trigger } of controls) {
      trigger.setAttribute("aria-label", comparing
        ? "시안 " + (select === sourceA ? "A" : "B") + " 화풍과 영상 찾기" : "화풍과 영상 찾기");
      if (thumb.dataset.source === select.value) continue;
      const { item, name } = recordById.get(select.value);
      thumb.replaceChildren(previewImage(item, name, false));
      thumb.dataset.source = select.value;
      select.title = selectionTitle(item);
    }
  };
  if (studio.open) window.syncStudioPicker();
})();
