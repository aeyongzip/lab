// Isolated browser and in-memory DB. Never contact public services during QA.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createUsageServer } from "../tools/usage-server.mjs";

const workflow = process.argv.includes("--workflow");
const out = "test-output";
mkdirSync(out, { recursive: true });
const ffmpeg = (...args) => execFileSync(process.env.FFMPEG || "ffmpeg", ["-v","error","-y", ...args], {windowsHide:true});
function verifyMovie(path, width, height, frames, sound) {
  const info = JSON.parse(execFileSync(process.env.FFPROBE || "ffprobe",
    ["-v","error","-show_streams","-of","json",path], {windowsHide:true}));
  const video = info.streams.find(s => s.codec_type === "video");
  assert.deepEqual([video.width,video.height,video.codec_name,Number(video.nb_frames)], [width,height,"h264",frames]);
  assert.equal(info.streams.some(s=>s.codec_type==="audio"),sound);
  ffmpeg("-xerror","-i",path,"-f","null","-");
}
if (!workflow) {
  for (const name of ["mv-remix","mv-remix-base","prism-loop","type-beat","light-tide"]) {
    verifyMovie("rendering/v2/media/styles/" + name + ".mp4",1280,720,180,true);
  }
  verifyMovie("rendering/v2/media/styles/type-beat-square.mp4",720,720,180,false);
}
const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || "chrome" });
const server = createUsageServer();
try {
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const url = origin + "/lab/rendering/v2/";
  const page = await browser.newPage({reducedMotion:"reduce",viewport:{width:1380,height:900}});
  const errors = [], posts = [];
  await page.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => { if (req.method() === "POST") posts.push(req.postDataJSON()); });
  page.setDefaultTimeout(12000);
  const click = selector => page.locator(selector).click();
  const card = '[data-id="mv-remix"]';
  const waitReady = () => page.waitForFunction(() => document.querySelector("#detail-media video")?.readyState >= 1);
  async function save(file) {
    await click("#studio-export");
    await page.locator("#studio-download").waitFor({state:"visible", timeout:45000});
    const result = page.waitForEvent("download");
    await click("#studio-download");
    await (await result).saveAs(file);
  }
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("#rank-scope")?.value === "shared");
  assert.equal(await page.locator("#card-grid .card").count(),33);
  if (!workflow) {
    await page.screenshot({ path:out+"/catalog.jpg" });
    await click(card + " .card-title");
    await waitReady();
    await page.locator("#detail-media video").evaluate(v=>{v.pause(); v.currentTime=2.75;});
    await click("#detail-media button:nth-child(2)");
    await waitReady();
    const sample = await page.locator("#detail-media video").evaluate(v => [v.currentTime,v.paused,v.src]);
    assert.ok(Math.abs(sample[0]-2.75) < .06 && sample[1] && sample[2].endsWith("mv-remix-base.mp4"));
    await click("#detail-media button:first-child");
    await waitReady();
    await click("#card-detail .detail-close");
    assert.equal(posts.length,0);
    await page.selectOption("#rank-scope","device");
    await click("#rank-views");
    assert.equal(await page.locator("#rank-list b").textContent(),"1회");
    await page.setViewportSize({width:360,height:810});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:out+"/phone.jpg"});
    await click(card+" .create-card");
    for (const ratio of ["16:9","9:16","1:1"]) {
      await page.selectOption("#studio-ratio",ratio);
      await page.locator("#studio-previews canvas").screenshot({path:out+"/shot-"+ratio.replace(":","-")+".png"});
    }
    assert.equal(posts.length,0);
    console.log("Before/after preview, playback position, three aspect ratios, private statistics and both sample files passed.");
  } else {
    await click("#rank-about");
    await page.check("#rank-opt-in");
    await click("#rank-about");
    await click(card+" .card-title");
    await click("#detail-tools .create-card");
    await page.fill("#studio-title","별빛 신호");
    await page.selectOption("#studio-duration","3");
    await page.selectOption("#studio-ratio","9:16");
    await click("#mv-fields summary");
    const files = page.locator("#mv-fields input");
    await files.nth(0).setInputFiles({ name:"broken.png",mimeType:"image/png",buffer:Buffer.from("invalid") });
    await page.getByText(/그림을 열 수 없어요/).waitFor();
    for (const [index,col] of ["0x11ee66","0xff3388"].entries()) {
      const buffer = ffmpeg("-f","lavfi","-i","color=c="+col+":s=144x178","-frames:v","1","-f","image2pipe","-c:v","png","-");
      await files.nth(index).setInputFiles({ name:"actor.png",mimeType:"image/png",buffer });
      await page.waitForFunction(() => !window.mvInputs.pending);
    }
    const background = out+"/background.mp4";
    ffmpeg("-f","lavfi","-i","color=c=0x273565:s=180x320:r=30:d=1","-c:v","libx264",background);
    await files.nth(2).setInputFiles(background);
    await page.waitForFunction(() => !window.mvInputs.pending);
    assert.match(await page.locator("#mv-status").textContent(),/적용/);
    await click("#mv-fields summary");
    await click("#studio-export");
    await click("#studio-cancel");
    await page.waitForFunction(() => !document.querySelector("#studio-export").disabled);
    assert.ok(!posts.some(p=>p.event==="export"));
    const file=out+"/studio-custom.mp4";
    await save(file);
    verifyMovie(file,720,1280,90,false);
    const raw=ffmpeg("-i",file,"-frames:v","1","-vf","scale=90:160","-pix_fmt","rgb24","-f","rawvideo","-");
    for(const rgb of [[17,238,102],[255,51,136],[39,53,101]]) {
      let area=0;
      for(let i=0;i<raw.length;i+=3) if(rgb.every((v,j)=>Math.abs(v-raw[i+j])<14)) area++;
      assert.ok(area>200,"Missing user layer " + rgb);
    }
    await click("#studio .detail-close");
    await page.waitForFunction(() => document.querySelector("#rank-exports b").textContent === "1회");
    assert.deepEqual(posts.map(p=>[p.id,p.event]),[["mv-remix","view"],["mv-remix","export"]]);
    assert.ok(posts.every(p=>Object.keys(p).sort().join() === "event,eventId,id"));
    const guest = await browser.newPage();
    await guest.route("**/*",route => route.request().url().startsWith(origin+"/") ? route.continue() : route.abort());
    await guest.goto(url);
    await guest.waitForFunction(()=>document.querySelector("#rank-exports b")?.textContent==="1회");
    assert.equal(await guest.locator("#rank-list a").getAttribute("href"),"#item-mv-remix");
    await guest.selectOption("#rank-scope","device");
    assert.equal(await guest.locator("#rank-exports b").textContent(),"0회");
    console.log("Custom images, video layer, cancellation, real MP4 export and cross-browser opt-in ranking passed.");
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
