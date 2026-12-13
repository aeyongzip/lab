import { createServer } from "node:http";
import { createReadStream, readFileSync, realpathSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";
import { homedir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const day = 86400000;
const route = "/api/render-usage";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Read the same four checked-in, data-only scripts that define the browser catalog.
function catalogIds() {
  const window = {};
  for (const name of ["archive", "longform", "studies", "render-tests"]) {
    const filename = resolve(root, "rendering/v2", name + ".js");
    runInNewContext(readFileSync(filename, "utf8"), { window }, { filename });
  }
  const cards = [...window.renderingArchive.items, ...window.longformStyles,
    ...window.renderingStudies.research, ...window.renderingStudies.experiments,
    ...window.renderingTestBatch.items];
  return new Set(["afterglow", ...cards.map(card => card.id)]);
}

const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".md": "text/plain; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".py": "text/plain; charset=utf-8", ".frag": "text/plain; charset=utf-8"
};

function finish(res, status, headers = {}) {
  res.writeHead(status, headers);
  res.end();
}

function servePreview(req, res, path) {
  if (!["GET", "HEAD"].includes(req.method)) return finish(res, 405);
  if (path === "/") return finish(res, 302, { Location: "/lab/rendering/v2/" });
  if (["/lab", "/lab/rendering", "/lab/rendering/v2"].includes(path)) {
    return finish(res, 302, { Location: path + "/" });
  }
  // No decoding, dot segments, drive names, dotfiles, directories outside the site or symlinks.
  if (!path.startsWith("/lab/")) return finish(res, 404);
  const local = path.slice(5) + (path.endsWith("/") ? "index.html" : "");
  const type = mime[extname(local)];
  if (!type || !(local === "index.html" || /^rendering\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+$/.test(local))) return finish(res, 404);
  const file = resolve(root, local);
  const stat = statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile() || realpathSync(file) !== file) return finish(res, 404);
  const { size } = stat;
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" };
  let start = 0, end = size - 1;
  const range = req.headers.range;
  if (range !== undefined) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    } else start = size;
    if (start > end) return finish(res, 416, { "Content-Range": "bytes */" + size });
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["Content-Length"] = end - start + 1;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === "HEAD" || !size) return res.end();
  const stream = createReadStream(file, { start, end });
  res.on("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
}

export function createUsageServer({ database = ":memory:", allowedOrigin, now = Date.now } = {}) {
  if (allowedOrigin && (!allowedOrigin.startsWith("https://") || new URL(allowedOrigin).origin !== allowedOrigin)) {
    throw new Error("LAB_USAGE_ORIGIN에는 경로 없는 HTTPS 출처를 입력하세요.");
  }
  const ids = catalogIds();
  const db = new DatabaseSync(database);
  db.exec(`CREATE TABLE IF NOT EXISTS events(
    event_id TEXT PRIMARY KEY, card TEXT NOT NULL, action TEXT NOT NULL, at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS event_time ON events(at);`);
  const prune = db.prepare("DELETE FROM events WHERE at <= ?");
  const add = db.prepare("INSERT OR IGNORE INTO events VALUES (?, ?, ?, ?)");
  const list = db.prepare(`SELECT card AS id, SUM(action='view') AS views, SUM(action='export') AS exports
    FROM events WHERE at > ? AND at <= ? GROUP BY card ORDER BY card`);
  let period = now(), posts = 0;
  prune.run(period - 30 * day);

  async function handle(req, res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    const { host, origin } = req.headers;
    const port = req.socket.localPort;
    if (host !== "127.0.0.1:" + port && host !== "localhost:" + port) return finish(res, 403);
    const [path, query = ""] = req.url.split(/\?(.*)/s);
    if (path !== route) return servePreview(req, res, path);

    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Vary", "Origin");
    const read = req.method === "GET";
    if (!origin && !read) return finish(res, 403);
    if (origin) {
      if (origin !== "http://" + host && origin !== allowedOrigin) return finish(res, 403);
      res.setHeader("Access-Control-Allow-Origin", origin);
    }
    if (req.method === "OPTIONS") return finish(res, 204, {
      "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type"
    });
    const time = now();
    if (read) {
      if (!["", "days=7", "days=30"].includes(query)) return finish(res, 400);
      const days = query === "days=30" ? 30 : 7;
      prune.run(time - 30 * day);
      const items = list.all(time - days * day, time).filter(item => ids.has(item.id));
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.end(JSON.stringify({ days, items }));
    }
    if (req.method !== "POST") return finish(res, 405);
    if (time - period >= 60000) { period = time; posts = 0; }
    if (++posts > 120) return finish(res, 429, { "Retry-After": "60" });
    if (query) return finish(res, 400);
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) return finish(res, 415);
    if (+req.headers["content-length"] > 512) return finish(res, 413);
    const body = [];
    let bytes = 0;
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > 512) return finish(res, 413);
      body.push(chunk);
    }
    let input;
    try { input = JSON.parse(Buffer.concat(body).toString("utf8")); } catch { return finish(res, 400); }
    if (!input || Object.keys(input).length !== 3 || !ids.has(input.id)
      || !["view", "export"].includes(input.event)
      || typeof input.eventId !== "string" || !uuid.test(input.eventId)) return finish(res, 400);
    prune.run(time - 30 * day);
    add.run(input.eventId.toLowerCase(), input.id, input.event, time);
    return finish(res, 204);
  }

  const server = createServer({ requestTimeout: 10000 }, (req, res) => {
    handle(req, res).catch(() => res.headersSent ? res.destroy() : finish(res, 500));
  });
  server.once("close", () => db.close());
  return server;
}

if (import.meta.main) {
  const server = createUsageServer({
    database: process.env.LAB_USAGE_DB || resolve(homedir(), ".aeyong-lab-usage.sqlite"),
    allowedOrigin: process.env.LAB_USAGE_ORIGIN
  });
  server.listen(Number(process.env.PORT ?? 43822), "127.0.0.1", () => {
    console.log(`http://127.0.0.1:${server.address().port}/lab/rendering/v2/`);
  });
}
