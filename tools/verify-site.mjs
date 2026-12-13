import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { globSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";

if (process.argv.includes("--syntax")) {
  const sources = globSync(["rendering/v2/*.{js,mjs}", "tools/*.mjs", "tests/*.mjs", "scripts/*.mjs"]);
  assert.ok(sources.length > 0);
  for (const path of sources) {
    const child = spawnSync(process.execPath, ["--check", path], { stdio: "inherit" });
    assert.equal(child.status, 0, path);
  }
  console.log("Checked syntax of %d scripts.", sources.length);
} else {
  // The repository itself is the GitHub Pages build. Do not copy local DBs,
  // node_modules, test files or user-selected media into a distribution.
  const read = path => readFileSync(path, "utf8");
  const exists = path => assert.ok(statSync(path).isFile() && statSync(path).size > 0, path);
  const pages = ["index.html", "rendering/index.html", ...globSync("rendering/v2/*.html")];
  for (const page of pages) {
    // Classic gallery scripts contain runtime templates with dynamic image
    // paths. Only check literal HTML tags, including external script tags.
    const html = read(page).replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi,"$1");
    for (const [,url] of html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)) {
      if (!url.includes(":")) exists(join(dirname(page), url.split("?")[0]));
    }
  }
  const window = {};
  runInNewContext(read("rendering/v2/archive.js"), {window});
  runInNewContext(read("rendering/v2/motion-tools.js"), {window});
  const resources = window.motionTools;
  assert.equal(resources.length, 20);
  assert.equal(new Set(resources.map(item=>item.id)).size, resources.length);
  for (const item of resources) {
    assert.equal(new URL(item.url).origin, "https://github.com");
    assert.ok(item.prompt && item.example && item.requires, item.id);
  }
  const entries = window.renderingArchive.items;
  assert.equal(new Set(entries.map(item => item.id)).size, entries.length);
  for (const item of entries) {
    for (const path of [item.video, item.poster]) exists(join("rendering", path));
    if (item.kind === "direct") {
      for (const ext of ["mp4","webp"]) exists("rendering/v2/media/styles/" + item.id + "." + ext);
    }
  }
  for (const ext of ["mp4","webp"]) exists("rendering/v2/media/styles/type-beat-square." + ext);
  exists("rendering/v2/media/motion-studio.jpg");
  console.log("Static site ready: %d HTML pages, %d catalog cards.", pages.length, entries.length);
}
