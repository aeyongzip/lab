"use strict";

(() => {
  const { PI, sin, cos } = Math;
  const tau = PI * 2;
  const font = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  const clamp = x => Math.max(0,Math.min(1,x));
  const ease = x => clamp(x)**2 * (3 - 2*clamp(x));
  const landscape = new Set(["sea","river","port"]);
  const movers = new Set(["ship","train","truck","bicycle","plane","bus","car","rocket","whale","fish","bird","balloon"]);
  const wildlife = new Set(["person","cat","dog","rabbit","horse","bear","robot"]);
  const tall = new Set(["lighthouse","tree","factory","mountain","house","school","bridge","station","castle"]);
  const cache = new WeakMap();
  function box(c,x,y,w,h,r,fill) {
    c.fillStyle=fill;
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function text(c,str,x,y,size,weight,color,maxWidth,align="center") {
    c.textAlign=align;
    c.textBaseline="middle";
    c.font=weight+" "+size+"px "+font;
    c.fillStyle=color;
    c.fillText(str,x,y,maxWidth);
  }
  function wrap(c,str,max,size,weight) {
    c.font=weight+" "+size+"px "+font;
    const lines=[];
    let line="";
    for(const letter of Array.from(str)) {
      if(c.measureText(line+letter).width>max&&line) {
        const space=line.lastIndexOf(" ");
        const cut=space>line.length*.57&&letter!==" "?space:line.length;
        lines.push(line.slice(0,cut).trim());
        line=line.slice(cut).trimStart();
      }
      line+=letter;
    }
    if(line.trim())lines.push(line.trim());
    return lines;
  }
  function caption(c,state,scene,time) {
    const cue=scene.cues.find(it=>it.end>time)??scene.cues.at(-1);
    if(!cue?.text)return;
    if(state.cue!==cue||state.fontState!==document.fonts.status) {
      state.fontState=document.fonts.status;
      state.cue=cue;
      let size=40;
      while(size>27&&wrap(c,cue.text,1104,size,650).length>2)size-=2;
      const lines=wrap(c,cue.text,1104,size,650);
      state.caption={size,lines,width:Math.ceil(Math.max(...lines.map(l=>c.measureText(l).width)))};
    }
    const {size,lines,width}=state.caption;
    const pad=22, spacing=size*1.34;
    const h=spacing*lines.length+23;
    const y=677-h;
    box(c,640-width/2-pad,y,width+2*pad,h,13,"#0b1021df");
    lines.forEach((s,i)=>text(c,s,640,y+h/2+(i-(lines.length-1)/2)*spacing-1,size,650,"#ffffff",1110));
  }

  function tokens(scene) {
    const numbers=scene.numbers;
    if(numbers.length<=3)return numbers;
    // With several figures show the cue verbatim, never discard a middle data point.
    return [];
  }
  function figure(c,scene,p,t,isData) {
    const dark=["blueprint","chalk","shadow","pixel"].includes(t.id);
    const ground=dark?(t.id==="shadow"?"#21182f":t.id==="pixel"?"#18173a":t.paper):t.paper;
    const ink=dark?"#fff7e7":t.ink;
    const accent=dark?t.gold:t.accent;
    const figures=isData?tokens(scene):[];
    const cx=640, cy=301;
    c.fillStyle=ground; c.fillRect(0,0,1280,720);
    const glow=c.createRadialGradient(925,148,0,925,148,920);
    glow.addColorStop(0,t.teal+"45");glow.addColorStop(1,ground+"00");
    c.fillStyle=glow;c.fillRect(0,0,1280,720);
    c.fillStyle=ink+"26";
    const pitch=t.id==="blueprint"?28:42;
    for(let y=0;y<720;y+=pitch) for(let x=0;x<1280;x+=pitch) c.fillRect(x,y,2,2);
    const count=4+scene.seed%6;
    c.save();
    c.translate((scene.seed%2)?1120:160,278);
    c.rotate(p*.29);
    for(let i=0;i<count;i++) {
      c.strokeStyle=(i%2?accent:ink)+"33";c.lineWidth=1.8;
      c.rotate(PI/count);
      c.beginPath(); c.ellipse(0,0,290+sin(p*PI)*25,85+30*cos(i+p*3),0,0,tau);c.stroke();
    }
    c.restore();
    if(figures.length) {
      const n=figures.length;
      for(const [i,num] of figures.entries()) {
        const x=cx+(i-(n-1)/2)*(1040/n);
        const k=ease((p-i*.16)/.27);
        const size=n===1?168:n===2?109:84;
        c.save();
        c.globalAlpha=.4+.6*k;
        text(c,num,x,cy+15*(1-k),size,850,i===n-1?accent:ink,1010/n);
        c.restore();
        box(c,x-111,cy+size*.85,222*(.25+.75*k),6,3,i===n-1?accent:ink);
      }
    }else{
      const phrase=scene.text;
      const size=phrase.length>36?54:phrase.length>21?63:84;
      const lines=wrap(c,phrase,955,size,800);
      const measure=size*1.28;
      const start=cy-(lines.length-1)*measure/2;
      const centered=scene.seed%3!==1;
      const x=centered?640:162;
      lines.forEach((line,i)=>{
        const k=ease((p*3-i*.125));
        text(c,line,x,start+i*measure+(1-k)*18,size,800,ink,966,centered?"center":"left");
      });
      const length=55+100*ease(p*2);
      box(c,centered?x-length/2:x,start-size*.98,length,8,4,accent);
    }
  }
  function actionFor(actor,scene,index) {
    const {kind}=actor;
    const act=scene.action;
    if(scene.manualAction==="idle")return "idle";
    if(wildlife.has(kind)) {
      if(["sail","fly"].includes(act)&&scene.actors.some(a=>movers.has(a.kind)))return "idle";
      if(act==="drive")return "walk";
      return act;
    }
    if(movers.has(kind)) {
      if(["rise","fall","grow","jump","meet","idle"].includes(act))return act;
      if(["ship","whale","fish"].includes(kind))return "sail";
      if(["bird","plane","rocket","balloon"].includes(kind))return "fly";
      return "drive";
    }
    if(["open","grow","fall","rise","fly"].includes(act)&&!tall.has(kind)) return act;
    if(kind==="tree"&&act==="grow")return "grow";
    return index===0&&act==="work"?"work":"idle";
  }
  function pier(c,t,scene){
    const night=scene.time==="night"||t.id==="shadow";
    c.fillStyle=t.ink;
    c.fillRect(-80,485,1440,250);
    for(let row=0;row<7;row++){
      const y=489+row*21+row*row*2;
      const h=19+row*4;
      const w=545+row*37;
      for(let x=-w+row%2*284;x<1430;x+=w){
        c.fillStyle=night?t.secondary:t.gold;
        c.fillRect(x,y,w-3,h);
        c.fillStyle=night?"#0f122577":row%2?"#682d224d":"#682d2270";
        c.fillRect(x,y,w-3,h);
        c.fillStyle=t.ink+"88";
        c.fillRect(x+14,y+h*.48,5,4);
        c.fillRect(x+w-22,y+h*.48,5,4);
      }
    }
  }
  function actorLayer(c,scene,p,t,actors) {
    const n=actors.length;
    const water=landscape.has(scene.place);
    const space=scene.place==="space";
    const dir=scene.reverse?-1:1;
    const move=.2*p+.8*ease(p);
    const dock=water&&actors.some(a=>wildlife.has(a.kind)||["tree","station","house","car","truck"].includes(a.kind));
    if(dock) pier(c,t,scene);
    const order=actors.map((a,i)=>({...a,i})).sort((a,b)=>Number(tall.has(b.kind))-Number(tall.has(a.kind)));
    for(const {kind,detail,color,prop,propColor,i} of order) {
      const action=actionFor(actors[i],scene,i);
      const seed=kind==="person"?Array.from(detail||"person").reduce((v,l)=>v*31+l.charCodeAt(0),0):scene.seed+i*41;
      const fixed=tall.has(kind);
      const living=wildlife.has(kind);
      const moving=movers.has(kind);
      const scale=[1,1,.87,.71,.59][n];
      let h=(fixed?370:living?326:moving?250:265)*scale;
      if(kind==="person")h*=(detail==="child"||detail==="girl") ? .86 : 1.08;
      if(["bird","fish","star","leaf","heart","flower","apple"].includes(kind)&&n>1)h*=.56;
      if(["cat","dog","rabbit"].includes(kind)&&actors.some(it=>it.kind==="person"))h*=.52;
      let x=n===1?640:640+dir*(i-(n-1)/2)*(1010/n);
      let y=space?346+h*.48:535;
      if(water&&["ship","whale","fish"].includes(kind))y=dock?452:506;
      if(fixed&&!space)y=495;
      const celestial=["sun","moon","star","cloud"].includes(kind);
      if(celestial&&!space){ h*=.72;y=150+h/2; }
      const travel=n===1?1:n===2?.52:.31;
      let tilt=0;
      if(["walk","run","sail","drive","fly","carry"].includes(action)){
        const length=action==="run"?690:action==="walk"?338:moving?650:245;
        x+=(move-.5)*dir*length*travel;
        if(action==="fly")y-=85+88*move+12*sin(PI*p);
        if(action==="sail") {y+=7*sin(2*tau*p);tilt=.025*cos(p*tau*2);}
        if(action==="drive")y+=sin(p*tau*4)*1.8;
      }
      if(action==="meet")x+=(i===0?1:-1)*dir*move*92;
      if(action==="jump")y-=128*Math.sin(PI*p);
      if(action==="rise"||action==="fall") {
        const u=action==="rise"?move:1-move;
        y=(celestial?395:565)-(celestial?184:200)*u;
      }
      if(action==="grow")h*=.4+.65*ease(p);
      if(!fixed&&!moving&&!living&&action==="idle") {
        h*=.94+.06*ease(p*3);
        y+=4*sin(PI*p*2);
      }
      if(space&&kind!=="person") {
        y+=11*sin(tau*p+i*.74);x+=p*21;
      }
      if(water&&!dock&&kind==="lighthouse"){
        c.fillStyle=t.ink;
        c.beginPath();
        for(const [dx,dy] of [[-.49,.08],[-.28,-.03],[.23,-.03],[.44,.08]])c.lineTo(x+h*dx,y+h*dy);
        c.fill();
      }
      if(kind==="train"&&scene.place!=="rail"&&!space){
        c.fillStyle=t.ink;
        c.fillRect(-40,535,1360,7);
        for(let j=-40;j<1320;j+=55)c.fillRect(j,542,32,6);
      }
      if(!space && !celestial && !["fly","rise","fall"].includes(action)) {
        c.fillStyle=water?"#10243f38":"#160e2138";
        c.beginPath();c.ellipse(x,y+3,h*(living?.24:.43),Math.max(7,h*.045),0,0,tau);c.fill();
      }
      c.save();
      c.translate(x,y); c.rotate(tilt);
      const flip=(n>1&&i===n-1&&living&&!["walk","run","carry"].includes(action))?!scene.reverse:scene.reverse;
      window.drawStoryActor(c,{kind,detail,action,prop,propColor,x:0,y:0,h,phase:p,seed,color:color||undefined,flip},t);
      c.restore();
    }
  }
  function visual(c,scene,p,theme,state) {
    if(scene.mode==="type"||scene.mode==="data") {
      figure(c,scene,p,theme,scene.mode==="data");
      return;
    }
    if(scene.mode==="image" && scene.image) {
      if(scene.ai){
        window.storyMotion.draw(c,scene,p,theme);
        return;
      }
      const im=scene.image;
      c.fillStyle=theme.paper; c.fillRect(0,0,1280,720);
      const ratio=Math.max(1280/im.width,720/im.height);
      const size=ratio*(1+p*.055);
      c.drawImage(im,(1280-im.width*size)/2,(720-im.height*size)/2,im.width*size,im.height*size);
      return;
    }
    c.save();
    const zoom=(scene.camera==="close"?1.16:scene.camera==="wide"?1:1.025) + p*.025;
    c.translate(640,390); c.scale(zoom,zoom); c.translate(-640,-390);
    window.drawStoryWorld(c,scene,p,theme);
    actorLayer(c,scene,p,theme,state.actors);
    c.restore();
  }
  function draw(ctx,scene,time,theme,captions=true) {
    let state=cache.get(ctx);
    if(state?.scene!==scene || state.theme!==theme) {
      const kinds=new Set(window.storyActorKinds);
      const interior={room:"house",school:"school",palace:"castle"}[scene.place];
      const actors=scene.actors.filter(a=>kinds.has(a.kind)&&(a.kind!==interior||scene.manualActor===a.kind)).map(a=>({...a}));
      for(const person of actors.filter(a=>a.kind==="person")){
        const index=actors.findIndex(a=>window.storyActorProps.includes(a.kind)&&a.kind!==scene.manualActor);
        if(index<0)break;
        const [held]=actors.splice(index,1);
        person.prop=held.kind;
        person.propColor=held.color;
      }
      state={scene,theme,actors};
      if(theme.id==="pixel") {
        const tiny=document.createElement("canvas");
        tiny.width=480;tiny.height=270;
        state.low=tiny.getContext("2d",{alpha:false});
      }
      cache.set(ctx,state);
    }
    const p=clamp((time-scene.start)/(scene.end-scene.start));
    ctx.save();
    ctx.setTransform(ctx.canvas.width/1280,0,0,ctx.canvas.height/720,0,0);
    if(state.low && scene.mode==="scene"){
      state.low.setTransform(.375,0,0,.375,0,0);
      visual(state.low,scene,Math.floor(p*96)/96,theme,state);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(state.low.canvas,0,0,1280,720);
    }else visual(ctx,scene,p,theme,state);
    if(captions && scene.mode!=="type" && (scene.mode!=="data"||tokens(scene).length))caption(ctx,state,scene,time);
    ctx.restore();
  }
  function at(timeline,seconds) {
    let left=0, right=timeline.scenes.length-1;
    while(left<right){
      const mid=(left+right)>>1;
      if(seconds<timeline.scenes[mid].end)right=mid;
      else left=mid+1;
    }
    return timeline.scenes[left];
  }
  window.storyPaint={draw,at};
})();
