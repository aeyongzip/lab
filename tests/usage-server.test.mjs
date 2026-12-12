import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createUsageServer } from "../tools/usage-server.mjs";

const day = 86400000;
const event = (id = "ink", action = "view") => ({ id, event: action, eventId: randomUUID() });

async function start(t, opts = {}) {
  const server = createUsageServer(opts);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const request = (path, init) => fetch(origin + path, init);
  const api = "/api/render-usage";
  const get = (days = 7) => request(api + "?days=" + days).then(response => response.json());
  const post = (input, headers = {}) => request(api, {
    method: "POST", headers: { origin, "Content-Type": "application/json", ...headers },
    body: typeof input === "string" ? input : JSON.stringify(input)
  }).then(response => response.status);
  const close = () => server.listening && new Promise(resolve => server.close(resolve));
  t.after(close);
  return { request, get, post, close };
}

test("count canonical cards over rolling windows, suppress retries, expose aggregates only", async t => {
  let time = Date.UTC(2026, 11, 12, 9);
  const { get, post } = await start(t, { now: () => time });
  assert.deepEqual(await get(), { days: 7, items: [] });
  const first = event();
  assert.equal(await post(first), 204);
  assert.equal(await post({ ...first, eventId: first.eventId.toUpperCase() }), 204);
  assert.equal(await post(event("mv-remix", "export")), 204);
  time += 7 * day - 1;
  assert.equal(await post(event("mv-remix")), 204);
  assert.equal(await post(event("mv-remix", "export")), 204);
  const initial = [{ id: "ink", views: 1, exports: 0 }, { id: "mv-remix", views: 1, exports: 2 }];
  assert.deepEqual(await get(), { days: 7, items: initial });
  time += 1;
  assert.deepEqual(await get(), { days: 7, items: [{ id: "mv-remix", views: 1, exports: 1 }] });
  assert.deepEqual(await get(30), { days: 30, items: initial });
  time += 30 * day;
  assert.deepEqual(await get(30), { days: 30, items: [] });
});

test("counts and deduplication survive restart with a dedicated SQLite file", async t => {
  const dir = mkdtempSync(join(tmpdir(), "lab-usage-"));
  const database = join(dir, "sample.sqlite");
  const input = event("afterglow");
  const first = await start(t, { database });
  assert.equal(await first.post(input), 204);
  await first.close();
  const second = await start(t, { database });
  assert.equal(await second.post(input), 204);
  assert.deepEqual((await second.get()).items, [{ id: "afterglow", views: 1, exports: 0 }]);
  await second.close();
  unlinkSync(database);
  rmdirSync(dir);
});

test("reject malformed, oversize, unknown or privacy-invasive events", async t => {
  const { get, post, request } = await start(t);
  for (const invalid of [
    "null", "{", event("new-unknown-card"), event("archive-ink"), event("ink", "like"),
    { ...event(), eventId: "bad" }, { ...event(), title: "private" }, { ...event(), id: ["ink"] }
  ]) assert.equal(await post(invalid), 400);
  assert.equal(await post(event(), { "content-type": "text/plain" }), 415);
  assert.equal(await post("x".repeat(513)), 413);
  for (const query of ["days=8", "days=7&days=30", "uid=user"]) {
    assert.equal((await request("/api/render-usage?" + query)).status, 400);
  }
  assert.deepEqual((await get()).items, []);
});

test("only exact allowed origins can send events, preflight does not add views", async t => {
  const origin = "https://gallery.example";
  assert.throws(() => createUsageServer({ allowedOrigin: origin + "/path" }));
  const { request, get, post } = await start(t, { allowedOrigin: origin });
  const api = "/api/render-usage";
  assert.equal((await request(api, { method: "POST" })).status, 403);
  assert.equal(await post(event(), { origin: "null" }), 403);
  assert.equal(await post(event(), { origin: origin + ".invalid" }), 403);
  assert.equal((await request(api, { headers: { origin: "http://gallery.example" } })).status, 403);
  const preflight = await request(api, { method: "OPTIONS", headers: { origin } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), origin);
  assert.deepEqual((await get()).items, []);
  assert.equal(await post(event("chalk-orbit"), { origin }), 204);
  assert.deepEqual((await get()).items, [{ id: "chalk-orbit", views: 1, exports: 0 }]);
});

test("bound write bursts without IP tracking, recover after one minute", async t => {
  let time = Date.now();
  const { get, post } = await start(t, { now: () => time });
  const input = event();
  for (let i = 0; i < 120; i++) assert.equal(await post(input), 204);
  assert.equal(await post(event()), 429);
  time += 60000;
  assert.equal(await post(event()), 204);
  assert.deepEqual((await get()).items, [{ id: "ink", views: 2, exports: 0 }]);
});

test("serve the catalog and seekable media only under /lab/", async t => {
  const { request } = await start(t);
  for (const path of ["/", "/lab/", "/lab/rendering/", "/lab/rendering/v2/"]) {
    const page = await request(path);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /^text\/html/);
    await page.arrayBuffer();
  }
  for (const path of ["/lab/.git/config", "/lab/rendering/.env", "/lab/tools/usage-server.mjs",
    "/lab/rendering/..%5ctools%5cusage-server.mjs", "/lab/rendering/v2/index.html:secret", "/lab/package.json"]) {
    assert.equal((await request(path)).status, 404);
  }
  const video = "/lab/rendering/v2/media/afterglow.mp4";
  const size = Number((await request(video, { method: "HEAD" })).headers.get("content-length"));
  assert.ok(size > 256);
  for (const [range, start, end] of [["0-63", 0, 63], ["-64", size - 64, size - 1], [size - 64 + "-", size - 64, size - 1]]) {
    const response = await request(video, { headers: { Range: "bytes=" + range } });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), `bytes ${start}-${end}/${size}`);
    assert.equal((await response.arrayBuffer()).byteLength, 64);
  }
  assert.equal((await request(video, { headers: { Range: "bytes=" + size + "-" } })).status, 416);
});
