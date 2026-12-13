import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync,readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createUsageServer } from "../tools/usage-server.mjs";

const dir="test-output";
mkdirSync(dir,{recursive:true});
const server=createUsageServer();
server.listen(0,"127.0.0.1");
await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
const base=origin+"/lab/";
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome"});
const issues=[];
const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1290,height:818}});
const encode=(...args)=>execFileSync(process.env.FFMPEG||"ffmpeg",["-v","error","-y",...args],{windowsHide:true});
const probe=path=>JSON.parse(execFileSync(process.env.FFPROBE||"ffprobe",["-v","error","-show_streams","-of","json",path],{windowsHide:true})).streams;
const click=selector=>page.click(selector);
async function save(selector,filename) {
  const request=page.waitForEvent("download");
  await click(selector);
  const path=dir+"/"+filename;
  await (await request).saveAs(path);
  return path;
}
async function render(name,sound) {
  await click("#render");
  await page.waitForSelector("#download[href]",{timeout:120000});
  const file=await save("#download",name+".mp4");
  const streams=probe(file);
  const video=streams.find(s=>s.codec_type==="video");
  assert.equal(video.codec_name,"h264");
  assert.ok(+video.duration>0);
  const audio=streams.find(s=>s.codec_type==="audio");
  if(sound) {
    assert.equal(audio?.codec_name,"aac");
    assert.ok(Math.abs(+audio.duration-Number(video.duration))<1/30);
  } else assert.equal(audio,undefined);
  encode("-xerror","-i",file,"-f","null","-");
  console.log(name,video.width+"x"+video.height,video.nb_frames+" frames",sound?"AAC":"silent");
}
try {
  page.setDefaultTimeout(10000);
  page.on("pageerror",err=>issues.push(err.message));
  page.on("response",res=>{if(res.status()>=400)issues.push(res.status()+" "+res.url());});
  await page.route("**/*",r=>{
    const address=new URL(r.request().url());
    const localRead=address.origin===origin && address.pathname==="/api/render-usage" && r.request().method()==="GET";
    if(r.request().url().startsWith(base) || localRead) return r.continue();
    if(["fetch","xhr"].includes(r.request().resourceType())) issues.push("An unexpected service call was blocked.");
    return r.abort();
  });
  await page.goto(base);
  assert.equal(await page.locator("#guide").count(),1);
  assert.equal(await page.locator("nav[aria-label] a").count(),6);
  assert.ok(await page.locator(".lab-wordmark img").evaluate(img=>img.naturalWidth>0));
  for(const w of [320,360,390,420,560,701,780,860,1100,1300,1800]) {
    await page.setViewportSize({width:w,height:818});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await click(".entry-art a:last-child");
  await page.waitForSelector("#card-detail[open]");
  assert.match(await page.innerText("#detail-title"),/프리즘/);
  await page.goto(base+"rendering/");
  await page.waitForSelector("#gallery .card");
  assert.equal(await page.locator("#gallery .card").count(),29);
  await click('.seg [data-src="direct"]');
  assert.equal(await page.locator("#gallery .card:visible").count(),7);
  await click(".lab-launch");
  await page.waitForSelector("#feature-create");
  console.log("Home, guide, deep-link, classic filter and Motion Studio navigation passed.");
  const port="항구에 빨간 배가 도착했어요.";
  await page.setViewportSize({width:1330,height:840});
  await click("#create-toggle");
  await click('#create-menu a[href="story.html"]');
  await page.fill("#script",port+"\n등대가 켜졌습니다.");
  await click("#theme-wall button:nth-child(2)");
  const tone=encode("-f","lavfi","-i","sine=frequency=440:sample_rate=48000:duration=5","-f","wav","-");
  await page.setInputFiles("#audio-file",{name:"tone.wav",mimeType:"audio/wav",buffer:tone});
  await page.waitForFunction(()=>document.getElementById("attach").textContent.includes("빼기"));
  await click("#make-story");
  await page.waitForSelector("#work:not([hidden]) #monitor");
  assert.equal(await page.locator("#cuts button").count(),2);
  const captions=readFileSync(await save("#save-srt","story.srt"),"utf8");
  assert.ok(captions.includes(port)&&captions.includes("등대가"));
  await page.screenshot({path:dir+"/local-story.jpg",quality:82});
  await render("story-basic",true);

  await page.goto(base+"rendering/v2/story-ai.html");
  await page.fill("#script","잔잔한 파도 위로 빛이 번졌어요.");
  await click("#manual");
  await page.waitForSelector("#work:not([hidden]) #monitor");
  const art=encode("-f","lavfi","-i","testsrc2=size=960x540","-frames:v","1","-c:v","png","-f","image2pipe","-");
  await page.setInputFiles("#art",{name:"art.png",mimeType:"image/png",buffer:art});
  await page.waitForFunction(()=>!!document.querySelector("#cuts img"));
  await page.screenshot({path:dir+"/manual-story.jpg",quality:82});
  await render("story-manual",false);
  assert.deepEqual(issues,[]);
  console.log("Korean SRT, synthetic audio, local illustration and manual upload passed without AI calls.");
} finally {
  await browser.close();
  server.close();
}
