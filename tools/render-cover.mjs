// Draw the link preview from product artwork. No screenshots or project data.
import {chromium} from "playwright-core";
import {readFile,writeFile} from "node:fs/promises";

const root=new URL("../rendering/v2/",import.meta.url);
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome"});
try {
  const page=await browser.newPage();
  const paths=["mark.svg","media/styles/light-tide.webp","media/styles/type-beat-square.webp","media/styles/prism-loop.webp"];
  const assets=await Promise.all(paths.map(async path=>{
    const data=await readFile(new URL(path,root));
    return "data:image/"+(path.endsWith("webp")?"webp":"svg+xml")+";base64,"+data.toString("base64");
  }));
  const image=await page.evaluate(async urls=>{
    const canvas=document.createElement("canvas");
    canvas.width=1200;canvas.height=630;
    const ctx=canvas.getContext("2d");
    const [logo,tide,type,prism]=await Promise.all(urls.map(async src=>{
      const image=new Image();image.src=src;await image.decode();return image;
    }));
    const bg=ctx.createRadialGradient(857,283,15,824,310,685);
    bg.addColorStop(0,"#cbd6ff");bg.addColorStop(.62,"#eef1ff");bg.addColorStop(1,"#f9fafc");
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,1200,630);
    function write(text,x,y,size,color,spacing,weight=700) {
      ctx.font=weight+" "+size+'px Arial, "Malgun Gothic", sans-serif';
      ctx.letterSpacing=spacing+"px";
      ctx.fillStyle=color;ctx.fillText(text,x,y);
    }
    ctx.drawImage(logo,64,56,47,42);
    write("에용.zip",120,91,35,"#10121c",-2);
    write("Motion",58,300,124,"#11131a",-8);
    write("Studio",58,417,124,"#757d91",-8);
    write("브라우저에서 만드는 모션 그래픽",68,524,27,"#383e55",-1.45);
    ctx.save();ctx.translate(457,379);ctx.fillStyle="#334eff";
    for(let i=0;i<6;i++) {ctx.rotate(Math.PI/6);ctx.fillRect(-4,-33,8,66);}
    ctx.restore();

    function card(img,x,y,angle,w,label) {
      const h=w*1.24,p=10;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.translate(-w/2,-h/2);
      ctx.shadowColor="#16235733";ctx.shadowBlur=35;ctx.shadowOffsetY=16;
      ctx.fillStyle="white";ctx.beginPath();ctx.roundRect(0,0,w,h,24);ctx.fill();
      ctx.shadowColor="transparent";ctx.save();ctx.beginPath();ctx.roundRect(p,p,w-2*p,w-2*p,16);ctx.clip();
      const z=Math.min(img.width,img.height);
      ctx.drawImage(img,(img.width-z)/2,(img.height-z)/2,z,z,p,p,w-2*p,w-2*p);
      ctx.restore();
      write(label,23,w+37,23,"#171922",-1);
      ctx.fillStyle="#10121c";ctx.beginPath();ctx.moveTo(w-46,w+15);
      ctx.lineTo(w-46,w+35);ctx.lineTo(w-29,w+25);ctx.fill();
      ctx.restore();
    }
    card(tide,659,338,-.24,255,"빛의 조류");
    card(type,1010,338,.24,255,"");
    card(prism,835,302,0,302,"프리즘 루프");
    return canvas.toDataURL("image/jpeg",.93).split(",")[1];
  },assets);
  await writeFile(new URL("media/motion-studio.jpg",root),Buffer.from(image,"base64"));
} finally {await browser.close();}
