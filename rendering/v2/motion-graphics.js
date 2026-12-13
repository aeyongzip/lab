"use strict";

(() => {
  const tau = Math.PI * 2;
  const clamp = n => Math.min(1,Math.max(0,n));
  const smooth = n => (n = clamp(n), n*n*(3-2*n));
  const sans = 'Arial, "Noto Sans KR", "Malgun Gothic", sans-serif';
  const heavy = '"Arial Black", Arial, "Noto Sans KR", "Malgun Gothic", sans-serif';
  const grain = document.createElement("canvas");
  let nodes;
  function prepare() {
    let seed = 10661;
    const random = () => (seed = (Math.imul(16807,seed)+11) >>> 0) / 4294967296;
    const ctx = grain.getContext("2d");
    grain.width = grain.height = 256;
    const image = ctx.createImageData(256,256);
    for (let i=0;i<image.data.length;i+=4) {
      image.data[i]=image.data[i+1]=image.data[i+2]=Math.floor(256*random());
      image.data[i+3]=255;
    }
    ctx.putImageData(image,0,0);
    nodes=Array.from({length:520},()=>[random(),random(),random(),random()]);
  }

  function texture(ctx,w,h,a) {
    if (!nodes) prepare();
    ctx.save();
    ctx.globalAlpha=a;
    ctx.globalCompositeOperation="soft-light";
    ctx.fillStyle=ctx.createPattern(grain,"repeat");
    ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
  function label(ctx,copy,width,size,y,font,spacing=0) {
    if (!copy) return;
    ctx.font=font.replace("@",size+"px");
    ctx.letterSpacing = spacing+"px";
    const fit = Math.min(1,width/Math.max(1,ctx.measureText(copy).width));
    ctx.save();
    ctx.translate(0,y);
    ctx.scale(fit,fit);
    ctx.fillText(copy,0,0);
    ctx.restore();
  }
  const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("ko",{granularity:"grapheme"}):null;
  const phrases=new Map();
  function phrase(text,limit,progress) {
    if(text.length<=limit) return text;
    const key=limit+"|"+text;
    if(!phrases.has(key)) {
      const glyphs=segmenter?[...segmenter.segment(text)].map(v=>v.segment):[...text];
      const lines=[];
      while(glyphs.length>limit) {
        const span=Math.ceil(glyphs.length/Math.ceil(glyphs.length/limit));
        const spaces=glyphs.slice(0,limit+1).flatMap((v,i)=>v===" "&&i>=span*.55?[i]:[]);
        const cut=spaces.sort((a,b)=>Math.abs(a-span)-Math.abs(b-span))[0]??span;
        lines.push(glyphs.splice(0,cut).join("").trim());
        while(glyphs[0]===" ") glyphs.shift();
      }
      if(glyphs.length) lines.push(glyphs.join("").trim());
      if(phrases.size>=60) phrases.clear();
      phrases.set(key,lines);
    }
    const lines=phrases.get(key);
    return lines[Math.min(lines.length-1,Math.floor(progress*lines.length))]||"";
  }
  function prism(ctx,s) {
    const {w,h,p,color,title,subtitle,wide,tall,entry}=s;
    const text = !!(title||subtitle);
    const split = wide && text;
    const x = split ? w*.707 : w/2;
    const y = text&&!split ? h*(tall?.41:.36) : h*.5;
    const size = text&&!split ? (tall ? w*.95 : w*.67) : (split?h*.92:Math.min(w,h)*.965);
    const bg=ctx.createLinearGradient(w,0,w*.5,h);
    bg.addColorStop(0,"#edeffa"); bg.addColorStop(.43,"#f9faff"); bg.addColorStop(1,"#dce1f9");
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,w,h);
    const shine=ctx.createRadialGradient(x,y,.03*size,x,y,size*.7);
    shine.addColorStop(0,color+"57");
    shine.addColorStop(.66,color+"18");
    shine.addColorStop(1,color+"00");
    ctx.fillStyle=shine;
    ctx.fillRect(0,0,w,h);
    texture(ctx,w,h,.10);
    window.drawPrism(ctx,{size,x,y,p,color});
    if (!text) return;
    const inset=Math.max(.078,(1-s.safe)*.5+.035);
    ctx.translate(split?w*inset:w/2, (split?h*.47:tall?h*.78:h*.795)+48*(1-entry));
    ctx.textAlign=split?"left":"center";
    ctx.globalAlpha=entry;
    const width=split?w*(.458-inset):w*.84*s.safe;
    const y0=title && subtitle ? 30:0;
    ctx.fillStyle="#131627";
    label(ctx,title,width,split?152:116,-y0,"700 @ "+sans,-5);
    ctx.fillStyle="#313859";
    label(ctx,subtitle,width,split?34:29,2*y0+(split?25:12),"500 @ "+sans,.8);
  }

  function typeBeat(ctx,s) {
    const {w,h,p,subtitle,color,tall,entry}=s;
    const title=phrase(s.title,tall?7:11,s.timing);
    const phase=p*s.beats;
    const cycle=Math.floor(phase);
    const beat=phase-cycle;
    const hit=Math.exp(-beat*8)*Math.sin(beat*8);
    const light = parseInt(color.slice(1,3),16)*.299+parseInt(color.slice(3,5),16)*.587+parseInt(color.slice(5),16)*.114;
    const ink=light>112?"#151312":"#fff9ed";
    ctx.fillStyle=color; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=ink;
    ctx.fillStyle=ink;
    ctx.translate(w/2,h/2);
    ctx.scale(s.safe,s.safe);
    const edge=w*.452, bar=h*.408;
    ctx.lineWidth=2;
    for (const d of [-1,1]) {
      ctx.fillRect(-edge,d*bar,edge*2,2);
      ctx.fillRect(-edge-1,d*bar-9,2,20);
      ctx.fillRect(edge-1,d*bar-9,2,20);
    }
    ctx.save();
    ctx.translate(-edge+18,-h*.449);
    ctx.rotate(tau*(cycle+smooth(beat*.9))/12);
    for(let i=0;i<8;i++) {ctx.fillRect(-18,-3,36,6);ctx.rotate(tau/16);}
    ctx.restore();
    ctx.textAlign="right";
    ctx.translate(edge,-h*.449);
    label(ctx,subtitle,w*.77,tall?23:21,0,"bold @ "+sans,1.6);
    ctx.translate(-edge,h*.449);
    for(let i=0;i<12;i++) {
      const bw=2*edge/12;
      ctx.globalAlpha=(i===cycle%12?1:.22);
      ctx.fillRect(-edge+bw*i,h*.442,bw-6,9);
    }
    ctx.globalAlpha=entry;
    // Outline rows counter-scroll, snapping to the downbeat every four beats.
    if (title) {
      const rows=tall?5:3;
      const dy=h*.758/rows;
      const size=dy*(/[^\x00-\x7F]/.test(title)?1.01:1.26);
      ctx.font="900 "+size+"px "+heavy;
      ctx.letterSpacing=(-size*.021)+"px";
      const width=ctx.measureText(title).width;
      const sx=Math.min(1.65,w*.90/Math.max(1,width));
      const sy=Math.min(1,Math.max(.2,sx*2.4));
      ctx.textAlign="center";
      for (let i=-Math.floor(rows/2);i<=Math.floor(rows/2);i++) {
        const wave=Math.sin(phase*tau/4)*smooth(beat*4)*smooth((1-beat)*4);
        const slip=i*(wave*w*.09+Math.sin(tau*p)*w*.065);
        ctx.save();
        ctx.translate(slip+(1-entry)*w*((i%2)?1:-1),i*dy+dy*.055);
        ctx.transform(sx*(1+hit*.076),0,-.12*(i?wave:hit),sy*(1+hit*.06),0,0);
        ctx.lineJoin="round";
        ctx.lineWidth=i?Math.min(5,2.65/sx):size*.007;
        ctx.strokeText(title,0,0);
        if (!i) ctx.fillText(title,0,0);
        ctx.restore();
      }
    }
    if (!title) {
      for(let j=0;j<32;j++){
        ctx.beginPath();
        ctx.lineWidth=3;
        ctx.ellipse(0,0,Math.min(w,h)*(.14+.21*j/32),Math.min(w,h)*.11,tau*p+j*.08,0,tau);
        ctx.stroke();
      }
    }
    ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0);
    texture(ctx,w,h,.135);
  }

  const sprites=new Map();
  function light(color) {
    if (sprites.has(color)) return sprites.get(color);
    const sprite=document.createElement("canvas");
    sprite.width=sprite.height=40;
    const g=sprite.getContext("2d");
    const grad=g.createRadialGradient(20,20,.5,20,20,20);
    grad.addColorStop(0,"#ffffff");
    grad.addColorStop(.12,color);
    grad.addColorStop(.23,color+"af");
    grad.addColorStop(.42,color+"35");
    grad.addColorStop(1,color+"00");
    g.fillStyle=grad; g.fillRect(0,0,40,40);
    if(sprites.size>12) sprites.clear();
    sprites.set(color,sprite);
    return sprite;
  }
  function tide(ctx,s) {
    if (!nodes) prepare();
    const {w,h,p,color,title,subtitle,entry}=s;
    const t=p*tau;
    const center=(title||subtitle)?h*.645:h*.52;
    const amplitude=Math.min(h*.24,w*.22);
    const bg=ctx.createRadialGradient(w*.62,center,20,w*.62,center,w*.82);
    bg.addColorStop(0,"#131739"); bg.addColorStop(.5,"#0a0b22"); bg.addColorStop(1,"#050511");
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    const a=light(color),b=light("#9876ff"),c=light("#ff7eae");
    for(const [x,y,z,r] of nodes) {
      const size=3+z**6*20;
      ctx.globalAlpha=.08+.25*(.5+.5*Math.sin(t+x*30));
      ctx.drawImage(r>.45?b:a,x*w+12*Math.cos(t+r*16),y*h+18*Math.sin(t+x*5),size,size);
    }
    for(let k=0;k<46;k++) {
      const z=k/45;
      const far=k<12;
      const opacity=(far?.32:.71)*(.44+.56*Math.sin(z*tau-.5)**2);
      const sprite=far?c:z<.55?b:a;
      const count=far?130:180;
      const d=z*tau;
      const octave=Math.sin(t+d*.46);
      const depth=.66+.48*z;
      const step=((p*(far?7:14)+z*4)%1);
      for(let j=-1;j<=count;j++) {
        const x=(j+step)/count;
        const u=tau*(x-.5);
        const wave=.64*Math.sin(u*1.18+t+d*.59)+.41*Math.cos(u*.72-t+d*.4);
        const fold=.19*Math.sin(u*1.68+2*t+d*.96);
        const y=center+amplitude*(wave+fold+(z-.5)*.73+octave*.13);
        const flare=(.5+.5*Math.cos(d+u*1.4+t*2))**8;
        const size=(6.2+2*Math.sin(u*6+3*d+t)+7*flare)*depth;
        ctx.globalAlpha=opacity*(.74+.26*Math.sin(t*3+u*11+k));
        ctx.drawImage(sprite,x*w-size/2,y-size/2,size,size);
        if(!far&&j%5===0&&flare>.28) {
          ctx.globalAlpha=opacity*.106;
          ctx.drawImage(sprite,x*w-50,y-50,100,100);
        }
      }
    }
    for(const [x,y,z,r] of nodes) {
      const u=tau*(x-.5);
      const point=center+amplitude*(.72*Math.sin(u*1.18+t+z*4)+.41*Math.cos(u*.72-t+z)+(y-.5)*2.25);
      const size=4+z**8*32;
      ctx.globalAlpha=.25+.42*(.5+.5*Math.sin(t*2+x*45));
      ctx.drawImage(r>.62?b:a,x*w+17*Math.cos(t+r*16),point,size,size);
    }
    ctx.restore();
    if(!title&&!subtitle) return;
    ctx.translate(w/2,h*.28+(1-entry)*36);
    ctx.scale(s.safe,s.safe);
    ctx.textAlign="center";ctx.globalAlpha=entry;
    ctx.fillStyle="#ffffff";
    ctx.shadowColor="#070920";ctx.shadowBlur=15;
    label(ctx,title,w*.83,116,subtitle?-32:0,'500 @ Georgia, "Noto Sans KR", serif',4);
    ctx.fillStyle="#edeaff";
    label(ctx,subtitle,w*.82,26,title?54:0,"500 @ "+sans,2.6);
  }

  const styles=new Map([
    ["prism-loop",[prism,"#4f5bff"]],
    ["type-beat",[typeBeat,"#ff5729"]],
    ["light-tide",[tide,"#37deeb"]]
  ]);
  window.drawMotionGraphic = (ctx, options) => {
    const {style,title="",subtitle="",accent,progress:p=0,cover=false}=options;
    const [draw,defaultColor]=styles.get(style);
    const scale=Math.min(ctx.canvas.width,ctx.canvas.height)/720;
    const w=ctx.canvas.width/scale, h=ctx.canvas.height/scale;
    const timing=options.titleProgress??p;
    const entry=options.showTitle===false?0:style==="type-beat"?1:smooth(timing*7)*smooth((1-timing)*8);
    const clean=cover && style!=="type-beat";
    ctx.save();
    try {
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.textBaseline="middle";
      const hideType=style==="type-beat" && !entry;
      const safe=1/(1+((options.cut?.zoom||0)+(options.cut?.hit||0))/100);
      const beats=(options.duration||6)*(options.cut?.bpm||120)/60;
      draw(ctx,{p,w,h,safe,timing,beats,color:accent||defaultColor,title:clean||hideType?"":title.trim(),subtitle:clean||hideType?"":subtitle.trim(),
        wide:w>h,tall:w<h,entry});
    } finally { ctx.restore(); }
  };
})();
