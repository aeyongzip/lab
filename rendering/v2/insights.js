"use strict";

(() => {
  const root = document.querySelector("#insights");
  if (!root) return;
  root.setAttribute("aria-labelledby", "rank-heading");
  root.innerHTML = `
    <div class="rank-bar">
      <h2 id="rank-heading"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20v-5m7 5V9m7 11V4"/></svg>인기 순위</h2>
      <div class="rank-options">
        <select aria-label="집계 대상" id="rank-scope"><option value="device">이 브라우저</option><option value="shared">참여자 전체</option></select>
        <select aria-label="집계 기간" id="rank-days"><option value="7">최근 7일</option><option value="30">최근 30일</option></select>
      </div>
      <div class="rank-metrics" role="group" aria-label="순위 기준">
        <button type="button" id="rank-exports">영상 제작 <b></b></button>
        <button type="button" id="rank-views">상세 조회 <b></b></button>
      </div>
      <button type="button" id="rank-about" aria-controls="rank-info" aria-expanded="false">집계 안내</button>
    </div>
    <div id="rank-info" hidden>
      <p>영상 제작은 내보내기를 완료한 횟수, 상세 조회는 카드를 열어 본 횟수입니다. 같은 사람의 반복 사용도 포함합니다. 비교 영상은 사용한 카드별로 한 번씩, 실험 버전은 원본 카드와 합쳐 셉니다.</p>
      <p>이 브라우저의 기록은 한국 시간으로 오늘을 포함해 최대 30일간 집계합니다. <button type="button" id="rank-clear">내 기록 지우기</button></p>
      <p id="rank-private">전체 통계 서버가 설정되지 않아 기록은 이 브라우저에만 남습니다.</p>
      <div id="rank-sharing" hidden>
        <p>전체 순위는 통계 참여자가 최근 7일 또는 30일 동안 보낸 기록만 집계합니다. 참여 후부터 카드 ID, 조회·제작 구분, 중복 방지용 일회성 번호를 <span id="rank-host"></span>에 보냅니다. 문구와 파일, 과거 기록은 보내지 않습니다.</p>
        <label><input id="rank-opt-in" type="checkbox" autocomplete="off">익명 통계에 참여하기</label>
      </div>
    </div>
    <p id="rank-status" role="status"></p>
    <ol id="rank-list" aria-live="polite"></ol>`;

  const find = id => root.querySelector("#rank-" + id);
  const cards = new Map(allCards.filter(item => recordById.get(item.id).name !== "tools").map(item => [item.id, item]));
  const scope = find("scope");
  const period = find("days");
  const consent = find("opt-in");
  const about = find("about");
  const localKey = "usage-days-v1";
  const dayInKorea = () => Math.floor((Date.now() + 9 * 3600000) / 86400000);
  const valid = n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
  // Only keep catalog IDs and counts, never editor input or event histories.
  function readDays() {
    const source = readLocal(localKey, null);
    const clean = {};
    const today = dayInKorea();
    for (let day = today - 29; day <= today; day++) {
      if (!source?.[day]) continue;
      for (const id of cards.keys()) {
        const entry = source[day][id];
        if (valid(entry?.views) && valid(entry.exports)) {
          (clean[day] ??= {})[id] = { views: entry.views, exports: entry.exports };
        }
      }
    }
    if (source && Object.keys(source).length !== Object.keys(clean).length) writeLocal(localKey, clean);
    return clean;
  }

  let days = readDays();
  let temporary = false;
  function save() {
    temporary = !writeLocal(localKey, days);
  }
  function localCounts() {
    const totals = new Map();
    const today = dayInKorea();
    for (let day = today - Number(period.value) + 1; day <= today; day++) {
      for (const [id, entry] of Object.entries(days[day] ?? {})) {
        if (!totals.has(id)) totals.set(id, { id, views: 0, exports: 0 });
        const row = totals.get(id);
        row.views += entry.views;
        row.exports += entry.exports;
      }
    }
    return [...totals.values()];
  }

  function endpoint() {
    const config = document.querySelector('meta[name="render-usage-endpoint"]')?.content.trim();
    if (!config) {
      return ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
        ? new URL("/api/render-usage", location.origin) : null;
    }
    try {
      const url = new URL(config);
      if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash) return url;
    } catch { /* An invalid configuration leaves the page in local mode. */ }
    return null;
  }
  const api = endpoint();
  const optKey = "usage-consent";
  const requests = { credentials: "omit", redirect: "error", cache: "no-store", referrerPolicy: "no-referrer" };
  let shared = null, pending, offline = false, sendFailed = false;
  let preferred = api ? "shared" : "device";
  let metric;
  if (api) {
    find("private").hidden = true;
    find("sharing").hidden = false;
    find("host").textContent = api.host;
    consent.checked = readLocal(optKey, "") === api.href;
  }

  function rank(item, number, n, high) {
    const row = element("li");
    const link = element("a");
    link.href = "#item-" + item.id;
    link.setAttribute("aria-haspopup", "dialog");
    link.title = item.title;
    // Research cards use the lab's own demo still to avoid third-party requests.
    const sample = localSample(item);
    const image = previewImage(sample, recordById.get(sample.id).name);
    const title = element("span", "rank-title", item.title);
    const bar = element("span", "rank-track");
    bar.style.setProperty("--share", (100 * n / high) + "%");
    title.append(bar);
    link.append(element("em", "", String(number)), image, title, element("b", "", n.toLocaleString("ko-KR") + "회"));
    row.append(link);
    return row;
  }

  function draw() {
    root.hidden = activeLibrary !== "original";
    if (root.hidden) return;
    const community = preferred === "shared" && shared !== null;
    scope.value = community ? "shared" : "device";
    scope.disabled = shared === null;
    about.textContent = !api ? "집계 안내" : consent.checked ? "통계 참여 중" : "통계 참여 설정";
    const entries = community ? shared : localCounts();
    const sum = field => entries.reduce((total, row) => total + row[field], 0);
    const selected = metric ?? (sum("exports") || !sum("views") ? "exports" : "views");
    for (const key of ["exports", "views"]) {
      const button = find(key);
      button.setAttribute("aria-pressed", String(key === selected));
      button.querySelector("b").textContent = sum(key).toLocaleString("ko-KR") + "회";
    }
    const top = entries.filter(row => row[selected] > 0)
      .sort((a, b) => b[selected] - a[selected] || a.id.localeCompare(b.id)).slice(0, 3);
    let number;
    find("list").replaceChildren(...top.map((row, i) => {
      if (!i || row[selected] !== top[i - 1][selected]) number = i + 1;
      return rank(cards.get(row.id), number, row[selected], top[0][selected]);
    }));
    const status = find("status");
    status.replaceChildren();
    if (offline) {
      status.append("전체 통계에 연결하지 못해 이 브라우저의 기록만 표시합니다. ",
        action("", "", "다시 연결", fetchCounts));
    } else if (sendFailed) status.append("이번 기록은 이 브라우저에만 반영됐습니다. ");
    if (temporary) status.append("저장 공간을 쓸 수 없어 이 창에서만 기록합니다. ");
    if (!top.length && !offline) {
      if (community) {
        status.append("이 기간에 참여자가 공유한 " + (selected === "views" ? "조회" : "제작") + " 기록이 없습니다. ",
          action("", "", "내 기록 보기", () => { preferred = "device"; draw(); }));
      } else {
        status.append(selected === "views" ? "카드를 열면 자주 본 장면이 여기에 표시됩니다." :
          "영상을 완성하면 자주 쓴 장면이 여기에 표시됩니다. 조회 순위는 ‘상세 조회’에서 확인하세요.");
      }
    }
  }

  async function fetchCounts() {
    if (!api || activeLibrary !== "original") return;
    pending?.abort();
    const controller = pending = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(api.href + "?days=" + period.value, { ...requests, signal: controller.signal });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (controller !== pending) return;
      if (data.days !== Number(period.value) || !Array.isArray(data.items)) throw new Error();
      const rows = data.items.filter(row => cards.has(row?.id));
      if (new Set(rows.map(row => row.id)).size !== rows.length ||
          rows.some(row => !valid(row.views) || !valid(row.exports))) throw new Error();
      shared = rows;
      offline = false;
    } catch {
      if (controller !== pending) return;
      offline = true;
      shared = null;
    } finally { clearTimeout(timer); }
    draw();
  }

  async function record(id, event) {
    if (!cards.has(id) || !["view", "export"].includes(event)) return;
    if (!temporary) days = readDays();
    const today = dayInKorea();
    const entry = ((days[today] ??= {})[id] ??= { views: 0, exports: 0 });
    entry[event === "view" ? "views" : "exports"]++;
    save();
    draw();
    if (!api || !consent.checked || readLocal(optKey, "") !== api.href) return;
    try {
      const response = await fetch(api.href, {
        ...requests, method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, event, eventId: crypto.randomUUID() }),
        signal: AbortSignal.timeout(5000)
      });
      sendFailed = response.status !== 204;
      if (!sendFailed) await fetchCounts();
    } catch { sendFailed = true; }
    if (sendFailed) draw();
  }

  function refresh() {
    if (!temporary) days = readDays();
    draw();
    fetchCounts();
  }
  about.onclick = () => {
    const info = find("info");
    info.hidden = !info.hidden;
    about.setAttribute("aria-expanded", String(!info.hidden));
  };
  consent.onchange = () => {
    if (!writeLocal(optKey, consent.checked ? api.href : "")) {
      consent.checked = false;
      notifyUser("브라우저에 선택을 저장할 수 없어 통계 전송을 중단했습니다.");
    }
    draw();
  };
  find("clear").onclick = () => {
    if (!window.confirm("이 브라우저의 조회·제작 기록을 지울까요? 이미 공유한 전체 통계는 그대로 남습니다.")) return;
    days = {};
    save();
    draw();
  };
  scope.onchange = () => { preferred = scope.value; draw(); };
  period.onchange = () => { shared = null; refresh(); };
  for (const key of ["views", "exports"]) find(key).onclick = () => { metric = key; draw(); };
  window.addEventListener("storage", event => {
    if (!event.key || event.key === "aeyong.lab." + localKey) { days = readDays(); draw(); }
    if (api && (!event.key || event.key === "aeyong.lab." + optKey)) {
      consent.checked = readLocal(optKey, "") === api.href;
      draw();
    }
  });
  window.labInsights = { record, refresh };
  refresh();
})();
