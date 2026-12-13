// Rebuild the original animated gallery previews, not user projects.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import "../rendering/v2/motion-score.js";

const root = new URL("../rendering/v2/", import.meta.url);
const dest = file => fileURLToPath(new URL("media/styles/"+file, root));
const score = globalThis.motionScore;
const demos = [
  ["prism-loop","prism",88], ["type-beat","pulse",9], ["light-tide","tide",84],
  ["type-beat","pulse",9,true]
];
await mkdir("test-output",{recursive:true});
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || "chrome"});
try {
  const page = await browser.newPage();
  await page.setContent('<canvas width="1280" height="720"></canvas>');
  for(const file of ["archive","prism","motion-graphics"]) {
    await page.addScriptTag({path:fileURLToPath(new URL(file+".js",root))});
  }
  for (const [id,song,poster,square] of demos) {
    if (process.argv[2] && id !== process.argv[2]) continue;
    const stem=id+(square?"-square":"");
    const [left,right]=score.loop(song);
    const pcm = new Float32Array(left.length*2);
    for (let i=0;i<left.length;i++) {
      pcm[i*2]=left[i]*.75;
      pcm[i*2+1]=right[i]*.75;
    }
    const sound="test-output/"+stem+".pcm";
    await writeFile(sound,pcm);
    await page.evaluate(square=>{ document.querySelector("canvas").width=square?720:1280; },!!square);
    const ffmpeg=spawn(process.env.FFMPEG||"ffmpeg", [
      "-v","error","-y","-f","image2pipe","-framerate","30","-i","pipe:0",
      ...(square?[]:["-f","f32le","-ar","48000","-ac","2","-i",sound,"-c:a","aac","-b:a","160k"]),
      "-c:v","libx264","-preset","slow","-crf",id==="light-tide"?"21":"22","-pix_fmt","yuv420p",
      "-movflags","+faststart",dest(stem+".mp4")
    ],{stdio:["pipe","inherit","inherit"],windowsHide:true});
    const done=once(ffmpeg,"close");
    done.catch(()=>{});
    ffmpeg.stdin.on("error",()=>{});
    try {
      for(let frame=0;frame<180;frame++){
        const [jpg,webp] = await page.evaluate(({id,frame,poster})=>{
          const c=document.querySelector("canvas");
          const {sample}=window.renderingArchive.items.find(item=>item.id===id);
          window.drawMotionGraphic(c.getContext("2d"), {
            style:id,progress:frame/180,title:sample[0],subtitle:sample[1],cover:true
          });
          return [c.toDataURL("image/jpeg",.985).split(",")[1],
            frame===poster?c.toDataURL("image/webp",.86).split(",")[1]:null];
        },{id,frame,poster});
        if(webp) await writeFile(dest(stem+".webp"),Buffer.from(webp,"base64"));
        if(ffmpeg.stdin.destroyed) break;
        if(!ffmpeg.stdin.write(Buffer.from(jpg,"base64"))) await Promise.race([once(ffmpeg.stdin,"drain"),done]);
      }
    } finally { ffmpeg.stdin.end(); }
    if((await done)[0] !== 0) throw new Error("Could not encode "+stem);
    console.log(stem,"180 frames");
  }
} finally { await browser.close(); }
