import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../rendering/v2/insights.js", import.meta.url), "utf8");
const day = 86400000;
const ids = ["ink", "mv-remix", "afterglow", "sea-chart"];

// Small catalog fixture with the same UI helpers as the deferred scripts.
function lab({ endpoint, fetch, save = true, stored = new Map() } = {}) {
  let now = Date.UTC(2026, 11, 12);
  const elements = new Map();
  function element(tag, className, text) {
    const children = [];
    let bold;
    return {
      tag, className, textContent: text, children, style: { setProperty() {} },
      append(...items) { children.push(...items); },
      replaceChildren(...items) { children.splice(0, children.length, ...items); },
      setAttribute(name, value) { this[name] = value; },
      querySelector(name) {
        if (name === "b") return bold ??= element("b");
        return elements.get(name);
      },
    };
  }
  for (const [, id] of script.matchAll(/id="(rank-[\w-]+)"/g)) elements.set("#" + id, element("div"));
  const find = key => elements.get("#rank-" + key);
  find("days").value = "7";
  const root = element("section");
  const allCards = ids.map(id => ({ id, title: id }));
  const context = {
    window: { addEventListener() {}, confirm: () => true }, activeLibrary: "original", location: new URL("https://lab.example/"),
    document: { querySelector: selector => selector === "#insights" ? root : endpoint && { content: endpoint } },
    element, allCards, recordById: new Map(allCards.map(item => [item.id, { item, name: "original" }])),
    action: () => element("button"), previewImage: () => element("img"), localSample: item => item,
    readLocal: (key, fallback) => structuredClone(stored.get(key) ?? fallback),
    writeLocal(key, value) { if (save) stored.set(key, structuredClone(value)); return save; },
    Date: { now: () => now }, AbortController, AbortSignal, crypto, URL, fetch, clearTimeout, setTimeout,
  };
  runInNewContext(script, context);
  return {
    ...context.window.labInsights, find, stored, root, context,
    advance: n => { now += n * day; },
    ranked: () => find("list").children.map(row => row.children[0].href),
    total: metric => find(metric).querySelector("b").textContent,
  };
}

test("on a static site, only known actions are counted locally and rankings link to the top three", async () => {
  let requests = 0;
  const page = lab({ fetch: () => { requests++; } });
  assert.equal(page.find("scope").value, "device");
  assert.deepEqual(page.ranked(), []);
  await page.record("invalid-id", "view");
  await page.record("ink", "autoplay");
  for (let i = 0; i < ids.length; i++) {
    for (let j = 0; j <= i; j++) await page.record(ids[i], "view");
  }
  assert.deepEqual(page.ranked(), ["#item-sea-chart", "#item-afterglow", "#item-mv-remix"]);
  assert.equal(page.total("views"), "10회");
  await page.record("ink", "export");
  page.find("exports").onclick();
  assert.deepEqual(page.ranked(), ["#item-ink"]);
  assert.equal(requests, 0);
  page.context.activeLibrary = "longform";
  page.refresh();
  assert.equal(page.root.hidden, true);
});

test("device totals are bounded by the period, tolerate unavailable storage and expire", async () => {
  const page = lab();
  await page.record("mv-remix", "view");
  page.advance(7);
  await page.record("ink", "view");
  assert.equal(page.total("views"), "1회");
  page.find("days").value = "30";
  page.find("days").onchange();
  assert.equal(page.total("views"), "2회");
  page.advance(23);
  await page.record("ink", "view");
  assert.equal(page.total("views"), "2회");
  assert.ok(!JSON.stringify([...page.stored.values()]).includes("mv-remix"));
  page.find("clear").onclick();
  assert.equal(page.total("views"), "0회");
  const blocked = lab({ save: false });
  await blocked.record("afterglow", "view");
  blocked.refresh();
  assert.equal(blocked.total("views"), "1회");
});

test("shared totals stay separate, opt-in sends only new anonymous events, revocation stops sharing", async () => {
  const posts = [];
  const endpoint = "https://stats.example/api/render-usage";
  const page = lab({ endpoint, fetch: async (url, init) => {
    assert.equal(init.credentials, "omit");
    if (init.method === "POST") {
      posts.push(JSON.parse(init.body));
      return { ok: true, status: 204 };
    }
    return { ok: true, json: () => ({ days: 7, items: [
      { id: "ink", views: 5, exports: 1 }, { id: "unknown", views: 50, exports: 50 },
    ] }) };
  } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.find("scope").value, "shared");
  await page.record("mv-remix", "view");
  assert.equal(page.total("views"), "5회");
  assert.equal(posts.length, 0);
  const opt = page.find("opt-in");
  opt.checked = true;
  opt.onchange();
  await page.record("mv-remix", "export");
  opt.checked = false;
  opt.onchange();
  await page.record("sea-chart", "export");
  assert.equal(posts.length, 1);
  assert.deepEqual(posts[0], { id: "mv-remix", event: "export", eventId: posts[0].eventId });
  assert.match(posts[0].eventId, /^[\da-f-]{36}$/);
  page.find("scope").value = "device";
  page.find("scope").onchange();
  assert.equal(page.total("exports"), "2회");
});

test("failed requests and malformed server counts fall back to device records", async () => {
  for (const fetch of [
    async () => { throw new Error("offline"); },
    async () => ({ ok: true, json: () => ({ days: 7, items: [{ id: "ink", views: -1, exports: 3 }] }) }),
  ]) {
    const page = lab({ endpoint: "https://stats.example/usage", fetch });
    await new Promise(resolve => setImmediate(resolve));
    await page.record("mv-remix", "export");
    assert.equal(page.find("scope").value, "device");
    assert.deepEqual(page.ranked(), ["#item-mv-remix"]);
  }
});
