// Full local browser path, including real encoded frames. Never calls the tools
// linked in the directory, loads third-party embeds, or sends a user project.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync,writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createUsageServer } from "../tools/usage-server.mjs";
import { testSequence } from "./smoke-sequence.mjs";

const out="test-output";
mkdirSync(out,{recursive:true});
const run=(bin,...args)=>execFileSync(bin,args,{windowsHide:true,maxBuffer:16*1024*1024});
const decode=(...args)=>run(process.env.FFMPEG||"ffmpeg","-v","error","-y",...args);
function checkMovie(path,width,height,seconds,audio=true) {
  const info=JSON.parse(run(process.env.FFPROBE||"ffprobe","-v","error","-show_streams","-of","json",path));
  const v=info.streams.find(s=>s.codec_type==="video");
  assert.deepEqual([v.codec_name,v.width,v.height,Number(v.nb_frames)],["h264",width,height,Math.round(seconds*30)]);
  const a=info.streams.find(s=>s.codec_type==="audio");
  assert.equal(!!a,audio);
  if(a) {
    assert.deepEqual([a.codec_name,a.channels,+a.sample_rate],["aac",2,48000]);
    assert.ok(Math.abs(Number(a.duration)-seconds)<1/30);
    const pcm=decode("-i",path,"-ar","8000","-ac","1","-f","f32le","-");
    const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4);
    const rms=Math.sqrt(samples.reduce((s,n)=>s+n*n,0)/samples.length);
    assert.ok(rms>.002&&rms<.9,"Missing or clipped audio");
  }
  decode("-xerror","-i",path,"-f","null","-");
}
function comparePreview(clip,index,png) {
  const rgb=path=>decode("-i",path,"-vf","scale=160:90:flags=area","-frames:v","1","-pix_fmt","rgb24","-f","rawvideo","-");
  const frame=out+"/motion-frame-"+index+".png";
  decode("-i",clip,"-vf","select=eq(n\\,"+index+")","-frames:v","1",frame);
  const expected=rgb(png),actual=rgb(frame);
  const error=expected.reduce((d,n,i)=>d+Math.abs(n-actual[i]),0)/expected.length;
  assert.ok(error<8,"Export differs from preview: "+error);
}
const server=createUsageServer();
server.listen(0,"127.0.0.1");
await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
const url=origin+"/lab/rendering/v2/";
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome"});
const issues=[];
const route=r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort();
async function newPage(options={}) {
  const page=await browser.newPage({reducedMotion:"reduce",viewport:{width:1340,height:860},...options});
  page.setDefaultTimeout(10000);
  page.on("pageerror",e=>issues.push(e.message));
  page.on("response",r=>{if(r.status()>=400)issues.push([r.status(),r.url()]);});
  await page.route("**/*",route);
  await page.goto(url);
  return page;
}
try {
  const page=await newPage();
  const click=s=>page.locator(s).click();
  const tab=name=>click('.edit-tabs [data-show="'+name+'"]');
  async function save(selector,path) {
    const pending=page.waitForEvent("download");
    await click(selector);
    await (await pending).saveAs(path);
  }
  async function exportClip(name) {
    await click("#studio-export");
    await page.waitForFunction(()=>!document.querySelector("#studio-export").disabled,null,{timeout:90000});
    assert.ok(await page.isVisible("#studio-download"),await page.textContent("#studio-status"));
    const target=out+"/"+name+".mp4";
    await save("#studio-download",target);
    return target;
  }
  async function saveFrame(n) {
    await page.locator("#studio-seek").evaluate((input,n)=>{
      input.value=n/90;input.dispatchEvent(new Event("input",{bubbles:true}));
    },n);
    await page.waitForFunction(()=>previews.every(p=>!p.drawing));
    const data=await page.locator("#studio-previews canvas").evaluate(c=>c.toDataURL().split(",")[1]);
    const target=out+"/motion-preview-"+n+".png";
    writeFileSync(target,Buffer.from(data,"base64"));
    return target;
  }
  await page.waitForSelector(".deck-card.front");
  assert.equal(await page.locator("#feature-deck video").count(),0);
  await page.focus("#feature-deck");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.getAttribute(".deck-card.front","data-scene"),"type-beat");
  await click("#feature-prev");
  await page.keyboard.press("Control+k");
  await page.fill("#find-query","three.js");
  await page.press("#find-query","Enter");
  assert.equal(await page.textContent("#detail-title"),"Three.js");
  // Never read or overwrite the machine's real clipboard.
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{
    configurable:true,value:{writeText:async text=>{window.copiedCard=text;}}
  }));
  await click("#copy-card-link");
  assert.equal(await page.evaluate(()=>window.copiedCard),url+"#item-tool-three");
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}));
  await click("#copy-card-link");
  assert.equal(await page.inputValue("#card-link"),url+"#item-tool-three");
  await page.evaluate(()=>delete navigator.clipboard);
  await click("#detail-tools .save-card");
  await page.keyboard.press("Escape");
  await click("#saved-toggle");
  await page.waitForSelector("#card-grid .resource");
  assert.equal(await page.textContent("#card-grid .card-title"),"Three.js");
  await click('[data-library="tools"]');
  await page.waitForFunction(()=>document.querySelectorAll(".resource").length===20);
  await page.fill("#search","위스퍼");
  assert.equal(await page.textContent("#card-grid .card-title"),"Whisper");
  await page.fill("#search","");
  const resources=await page.evaluate(()=>window.motionTools);
  for (const {id,url:link,example} of resources) {
    await click('[data-id="'+id+'"] .card-title');
    assert.equal(await page.getAttribute(".tool-intro a","href"),link);
    assert.ok((await page.inputValue(".tool-brief textarea")).length>20);
    await click(".resource-example");
    assert.equal(await page.inputValue("#studio-source"),example);
    await page.waitForFunction(()=>previews.every(p=>!p.drawing));
    assert.ok(!await page.evaluate(()=>previewFailed));
    await page.keyboard.press("Escape");
    await page.waitForSelector("#studio",{state:"hidden"});
    await page.keyboard.press("Escape");
    await page.waitForSelector("#card-detail",{state:"hidden"});
  }
  console.log("All 20 resources open their own link and a renderable local example.");
  await click('[data-library="original"]');
  await click("#feature-create");
  await page.fill("#studio-title","푸른 시간");
  await page.fill("#studio-subtitle","빛이 머무는 곳");
  await page.selectOption("#studio-duration","3");
  await page.selectOption("#studio-quality","1080");
  await tab("sound");
  await click('[data-song="prism"]');
  await click("#undo");
  assert.equal(await page.getAttribute("#no-sound","aria-pressed"),"true");
  await click("#redo");
  assert.equal(await page.getAttribute('[data-song="prism"]',"aria-pressed"),"true");
  await tab("motion");
  await click('[data-look="film"]');
  await page.press("#cut-zoom","End");
  await click("#trim-snap");
  const track=await page.locator(".track-area").boundingBox();
  const grip=await page.locator("#trim-in").boundingBox();
  await page.mouse.move(grip.x+grip.width/2,grip.y+6);
  await page.mouse.down();
  await page.mouse.move(track.x+track.width*.18,grip.y+6,{steps:5});
  await page.mouse.up();
  assert.equal(+await page.inputValue("#cut-in"),.5);
  await page.fill("#cut-out","2.50");
  await page.press("#cut-out","Tab");
  const first=await saveFrame(0),middle=await saveFrame(45);
  const png=out+"/capture.png";
  await save("#frame-save",png);
  const still=JSON.parse(run(process.env.FFPROBE||"ffprobe","-v","error","-show_streams","-of","json",png)).streams[0];
  assert.deepEqual([still.width,still.height],[1920,1080]);
  const video=await exportClip("motion-prism");
  checkMovie(video,1920,1080,3);
  comparePreview(video,0,first);comparePreview(video,45,middle);
  await click("#video-review");
  await page.waitForFunction(()=>document.querySelector("#movie-review video").currentTime>0);
  await page.keyboard.press("Escape");
  console.log("Scrub, snapped cue, history, PNG, music, 1080p MP4 and frame matching passed.");
  await tab("base");
  await page.selectOption("#studio-source","type-beat");
  await page.selectOption("#studio-ratio","9:16");
  await page.selectOption("#studio-quality","720");
  await page.fill("#studio-title","모두를 위한 모션 그래픽 스튜디오");
  await tab("motion");
  await page.press("#cut-hit","End");
  // Measure the central line in actual canvas coordinates after each cut,
  // leaving room for both the largest camera push and the beat accent.
  const phrases=await page.evaluate(()=>{
    const c=document.createElement("canvas");
    c.width=720;c.height=1280;
    const ctx=c.getContext("2d");
    const words=[];
    const settings=draft();
    const max=1+(settings.cut.zoom+settings.cut.hit)/100;
    const draw=ctx.fillText.bind(ctx);
    ctx.fillText=(text,x,y)=>{
      if(settings.title.includes(text)){
        const m=ctx.measureText(text),matrix=ctx.getTransform();
        const left=matrix.transformPoint({x:x-m.actualBoundingBoxLeft,y}).x;
        const right=matrix.transformPoint({x:x+m.actualBoundingBoxRight,y}).x;
        words.push([text,Math.max(360-left,right-360)*max<=360]);
      }
      draw(text,x,y);
    };
    for(const progress of [.01,.5,.87]) window.drawMotionGraphic(ctx,{...settings,style:"type-beat",progress});
    return words;
  });
  assert.deepEqual(phrases,[["모두를 위한",true],["모션 그래픽",true],["스튜디오",true]]);
  await tab("sound");
  const file=page.locator("#cut-file");
  await file.setInputFiles({name:"broken.wav",mimeType:"audio/wav",buffer:Buffer.from("invalid")});
  await page.waitForFunction(()=>document.querySelector("#file-message").textContent.includes("없어요"));
  const tone=decode("-f","lavfi","-i","sine=frequency=523:sample_rate=48000:duration=4","-f","wav","-");
  await file.setInputFiles({name:"synthetic-tone.wav",mimeType:"audio/wav",buffer:tone});
  await page.waitForSelector("#file-start");
  await page.press("#cut-offset","ArrowRight");
  assert.ok(!await page.evaluate(()=>JSON.stringify(localStorage).includes("synthetic-tone.wav")));
  const withTone=await exportClip("motion-portrait");
  checkMovie(withTone,720,1280,3);
  const raw=decode("-i",withTone,"-ar","8000","-ac","1","-f","s16le","-");
  const signal=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2);
  let rising=0;
  for(let i=8001;i<16001;i++) if(signal[i-1]<0&&signal[i]>=0) rising++;
  assert.ok(Math.abs(rising-523)<5,"Unexpected audio frequency: "+rising);
  await click("#scene-add");
  await click("#scene-open");
  assert.equal(await page.inputValue("#reel-ratio"),"9:16");
  const settings=await page.evaluate(()=>localStorage.getItem("aeyong.lab.reel"));
  assert.ok(!settings.includes("synthetic-tone") && !settings.includes('"local"'));
  await page.keyboard.press("Escape");
  await page.waitForSelector("#reel",{state:"hidden"});
  await page.keyboard.press("Escape");
  console.log("Private local WAV, invalid input, frequency and portrait MP4 passed.");
  const phone=await newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const session=await phone.context().newCDPSession(phone);
  for(const [from,to,id] of [[275,92,"type-beat"],[78,220,"prism-loop"]]) {
    await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:from,y:276}]});
    for(let i=1;i<=8;i++) await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:from+(to-from)*i/8,y:276}]});
    await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await phone.waitForSelector('.deck-card.front[data-scene="'+id+'"]');
    assert.equal(await phone.locator("dialog[open]").count(),0);
  }
  await phone.tap("#nav-toggle");
  await phone.tap('[data-library="tools"]');
  await phone.waitForSelector("#card-grid .resource");
  for(const w of [320,360,390,430,768,895,1024,1360,1920]) {
    await page.setViewportSize({width:w,height:840});
    for (const name of ["original","saved","tools","longform","research","experiments"]) {
      await page.goto(url+"#"+name);
      await page.waitForSelector('#card-grid[data-library-grid="'+name+'"]');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+" at "+w+"px");
    }
  }
  console.log("Touch gestures, mobile navigation and all libraries at nine widths passed.");
  await testSequence({newPage,checkMovie,out,url});
  assert.deepEqual(issues,[]);
} finally {
  await browser.close();
  server.close();
}
