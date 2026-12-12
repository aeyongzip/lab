// Script-driven stage painting. Distant, middle and ground planes have independent
// camera travel. The horizontal overscan keeps the frame covered during a pan.
(() => {
  "use strict";
  const {sin, cos, min, max, floor, round, abs, PI} = Math;
  const TAU = PI*2, W = 1280, H = 720, bleed = 54;
  const cache = new WeakMap();
  const clamp = n => max(0,min(1,n));

  function random(seed) {
    let x = seed|0;
    return () => {
      x = Math.imul(x,1664525) + 1013904223 | 0;
      return (x>>>0) / 4294967296;
    };
  }
  function mix(a,b,amount) {
    const ca = parseInt(a.slice(1),16), cb = parseInt(b.slice(1),16);
    let n = 0;
    for(const shift of [16,8,0]){
      const l = (ca>>>shift)&255, r = (cb>>>shift)&255;
      n |= round(l+(r-l)*clamp(amount))<<shift;
    }
    return "#" + n.toString(16).padStart(6,"0");
  }
  function layer(scale) {
    const canvas = document.createElement("canvas");
    canvas.width = (W+bleed*2)*scale;
    canvas.height = H*scale;
    const c = canvas.getContext("2d");
    c.scale(scale,scale);
    c.translate(bleed,0);
    c.lineJoin = "round";
    c.lineCap = "round";
    return c;
  }
  function gradient(c,y1,y2,...colors) {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function glow(c,x,y,r,color,alpha) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+alpha);
    g.addColorStop(1,color+"00");
    rect(c,x-r,y-r,r*2,r*2,g);
  }
  function rect(c,x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function oval(c,x,y,rx,ry,color,angle=0) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,angle,0,TAU);
    c.fillStyle=color;
    c.fill();
  }
  function stroke(c,color,w) {
    c.strokeStyle=color;
    c.lineWidth=w;
    c.stroke();
  }
  function path(c,pts) {
    c.beginPath();
    c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  }
  function poly(c,pts,color) {
    path(c,pts);
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function line(c,pts,color,w=1) {
    path(c,pts);
    stroke(c,color,w);
  }
  const skies = {
    day: ["#568fcb","#b0dff0","#ffe3b1","#fff1a4","#233b58","#657e9e","#479faf","#668a64"],
    dawn:["#6662ab","#faa68c","#ffe4b6","#fff2c2","#31335c","#a46980","#719eb0","#647d73"],
    dusk:["#333767","#eb7764","#ffbc6d","#fff0aa","#261c3d","#864662","#61598c","#58435a"],
    night:["#07132d","#21396a","#776a99","#ecfaff","#071527","#2a3863","#1f4263","#1b3545"]
  };
  function palette(scene,theme) {
    const {id,ink,paper,accent,gold,teal,secondary}=theme;
    let [zenith,haze,low,sun,dark,ridge,water,land] = skies[scene.time] || skies.day;
    if(scene.season==="autumn")land=mix(land,"#c36130",.68);
    if(scene.season==="winter")land=mix(land,low,.5);
    if(scene.season==="spring")land=mix(land,"#74a84f",.44);
    if(["rain","storm","fog","snow"].includes(scene.weather)){
      const cloud = scene.weather==="storm"?"#38465b":scene.weather==="rain"?"#546b80":"#cbd4dd";
      zenith=mix(zenith,cloud,.72);
      haze=mix(haze,cloud,.64);
      low=mix(low,cloud,.5);
      water=mix(water,cloud,.43);
      land=mix(land,cloud,.42);
    }
    const night = scene.time==="night", dim = night || scene.time==="dusk";
    let walls = mix(paper,ridge,night?.76:dim?.45:.16);
    let roof=mix(accent,dark,dim?.65:.23), leaf=mix(land,dark,.33);
    let light=dim?gold:mix(low,paper,.78), edge=ink+"9d";
    if(id==="shadow"){
      zenith=mix(dark,"#511a54",.37);
      haze=night?"#586fb0":"#ef614d";
      low=night?"#b8dbff":"#ffcc76";
      dark="#0c0c20";ridge=mix(haze,dark,.33);
      water=mix(haze,dark,.57);land=mix(dark,ridge,.14);leaf=dark;
      walls="#130f25";roof=dark;light="#ffca60";edge=dark;
    } else if(id==="engraving"){
      zenith=mix(paper,ink,night?.7:.22);haze=mix(paper,ink,night?.34:.1);low=paper;
      sun=mix(gold,paper,.75);dark=ink;ridge=mix(ink,paper,.53);water=mix(paper,ink,.3);
      land=mix(paper,ink,.42);leaf=mix(paper,dark,.66);
      walls=mix(paper,ink,.14);roof=mix(ink,accent,.23);edge=dark+"da";light=paper;
    } else if(id==="chalk"||id==="blueprint"){
      const blue=id==="blueprint";
      dark=blue?"#061c43":"#102721";
      const mid=blue?"#164782":"#1c443c";
      zenith=dark;haze=mid;low=mix(mid,ink,.14);ridge=mix(mid,dark,.3);
      water=mix(mid,dark,.24);land=mix(dark,mid,.53);leaf=dark;
      walls=mid;roof=mix(mid,dark,.38);edge=blue?"#8cdeff":"#e6efd7";sun=gold;light=accent;
    } else if(id==="watercolor"){
      zenith=mix(zenith,paper,.32);haze=mix(haze,paper,.31);low=mix(low,paper,.55);
      water=mix(water,teal,.4);land=mix(land,paper,.18);ridge=mix(ridge,paper,.33);
      dark=mix(dark,ink,.33);walls=mix(walls,paper,.27);edge=dark+"57";
    } else if(id==="pixel"){
      zenith=mix(zenith,"#371968",.65);haze=mix(haze,"#e572b3",.44);
      ridge=mix(ridge,"#492e79",.58);water=mix(water,teal,.55);dark="#191333";light=gold;
      roof=mix(secondary,accent,.43);
    } else if(id==="flat"){
      zenith=mix(zenith,secondary,.3);haze=mix(haze,paper,.3);
      land=mix(land,teal,.4);water=mix(water,teal,.48);roof=accent;edge="#00000000";
    } else {
      dark=mix(ink,dark,.52);water=mix(water,teal,.34);edge=dark+"da";
    }
    return {zenith,haze,low,sun,dark,ridge,water,land,walls,roof,leaf,light,edge,gold,accent,teal,paper,ink};
  }

  function paintSky(c,s) {
    const {xSun,ySun,r,scene,b,id}=s;
    const space=scene.place==="space";
    const high=space?"#071533":b.zenith;
    const low=space?mix(b.ridge,"#170e37",.75):b.low;
    rect(c,-60,0,1400,H,gradient(c,0,space?H:422,high,space?"#142450":b.haze,low));
    if(space||scene.time==="night"||scene.time==="dusk"){
      if(space){
        for(let i=0;i<85;i++){
          const x=r()*1400;
          glow(c,x,555-x*.28+(r()-.5)*225,65+140*r(),i%3?b.teal:b.ridge,"20");
        }
      }
      for(let i=0;i<(space?640:142);i++){
        const x=r()*1400-60,y=r()*(space?H:215),w=.6+2*r()**4;
        oval(c,x,y,w,w,b.paper+(i%5?"88":"ff"));
        if(i%35===0){
          line(c,[x-5,y,x+5,y],b.sun+"ac",1);
          line(c,[x,y-5,x,y+5],b.sun+"ac",1);
        }
      }
    }
    if(space){
      if(s.skyActor)return;
      const x=xSun>640?1020:265,y=152+100*r(),radius=76+r()*50;
      glow(c,x,y,radius*2,b.accent,"62");
      oval(c,x,y,radius,radius,gradient(c,y-radius,y+radius,b.gold,b.accent,b.dark));
      for(let i=0;i<18;i++){
        const v=r()*radius*1.94-radius*.97;
        const w=Math.sqrt(radius*radius-v*v);
        line(c,[x-w,y+v,x+w,y+v],i%2?b.paper+"26":b.dark+"33",r()*9+2);
      }
      c.beginPath();c.ellipse(x,y,radius*1.65,radius*.34,-.34,0,PI);
      stroke(c,b.low+"ab",8);stroke(c,b.sun,2);
      return;
    }
    const radius=(scene.time==="night"?40:scene.time==="day"?56:72)+(r()*24-8);
    if(!s.skyActor && !["rain","storm"].includes(scene.weather)){
      glow(c,xSun,ySun,radius*3.7,b.sun,"98");
      oval(c,xSun,ySun,radius,radius,b.sun);
      if(s.lines||id==="ink")stroke(c,b.edge,s.pen);
      if(scene.time==="night"){
        for(let i=0;i<8;i++) oval(c,xSun+(r()-.5)*radius,ySun+(r()-.5)*radius,r()*6+1,r()*5+1,b.ridge+"26");
      }
    }
    for(let i=0;i<11;i++){
      const x=r()*1480-100,y=r()*286+18,w=r()*150+80;
      const color=(i%4?b.low:b.haze)+(scene.time==="night"?"23":"68");
      if(id==="flat"||id==="ink"){
        c.beginPath();
        c.moveTo(x-w*.65,y);
        c.bezierCurveTo(x-w*.58,y-32,x-w*.32,y-20,x-w*.28,y-17);
        c.bezierCurveTo(x-w*.19,y-50,x+w*.13,y-55,x+w*.2,y-17);
        c.bezierCurveTo(x+w*.3,y-23,x+w*.49,y-17,x+w*.5,y);
        c.closePath();c.fillStyle=color;c.fill();
        if(id==="ink")stroke(c,b.dark+"73",1.35);
      }else{
        for(let j=0;j<8;j++)oval(c,x+w*(r()-.5),y+(r()-.5)*15,w*(r()*.47+.16),2+r()*6,color,-.025);
      }
    }
  }

  function ridge(c,s,y,h,n,color,peaks=false) {
    const {r,b}=s;
    const pts=[-100,y];
    for(let i=0;i<n;i++)pts.push((i+.25+r()*.52)*1470/n-86,y-h*(.25+r()*.75));
    pts.push(1410,y);
    const edges=[];
    for(let i=0;i<pts.length-2;i+=2){
      const x=pts[i],k=pts[i+1],X=pts[i+2],v=pts[i+3];
      for(let f=0;f<1;f+=.05)edges.push(x+(X-x)*f,k+(v-k)*f+(r()-.5)*h*.052);
    }
    poly(c,[...edges,1420,y+160,-100,y+160],color);
    line(c,edges,s.lines?b.edge:b.low+"80",s.pen);
    for(let i=2;i<pts.length-2;i+=2){
      const x=pts[i],a=pts[i+1],X=pts[i+2],v=pts[i+3];
      if(a>v)continue;
      poly(c,[x,a,x+(X-x)*.6,v-6,x+118,y+2,x+45,y-36],b.dark+"30");
      if(peaks&&a<y-h*.65){
        poly(c,[x,a,x+43,a+49,x+12,a+34,x+16,a+55,x-14,a+33,x-44,a+68],b.low+"bc");
      }
    }
  }

  function tree(c,s,x,y,h,conifer=false,tint=0) {
    const {r,b,scene}=s;
    const dark=mix(b.dark,b.low,tint);
    const leaf=mix(b.leaf,b.low,tint);
    const top=scene.season==="spring"?mix(b.land,"#eb9da9",.51):scene.season==="winter"?b.low:mix(b.land,b.gold,.24);
    const crown=mix(leaf,top,.46);
    rect(c,x-h*.024,y-h*.8,h*.048,h*.81,dark);
    if(conifer){
      for(let i=0;i<4;i++){
        const t=y-h*(1-i*.155),w=h*(.12+i*.046);
        const pts=[x,t,x+w,t+h*.355,x+w*.48,t+h*.33,x,t+h*.36,x-w,t+h*.35];
        poly(c,pts,i%2?leaf:dark);
        if(s.lines||s.id==="ink")stroke(c,b.edge,s.pen*.77);
        poly(c,[x,t,x-w,t+h*.35,x-w*.22,t+h*.27],crown);
      }
    }else{
      for(let j=-1;j<=1;j++)line(c,[x,y-h*.2,x+h*j*.205,y-h*.68],dark,h*.028);
      if(scene.season==="winter"&&s.id!=="flat")return;
      for(let j=0;j<9;j++){
        const a=j*2.77,t=h*(.125+r()*.1);
        const u=x+cos(a)*h*.19,v=y-h*(.705+sin(a)*.12);
        oval(c,u,v,t,t*.92,j<5?dark:leaf);
        if(s.lines||s.id==="ink")stroke(c,b.edge,s.pen*.7);
        if(j>=4)oval(c,u-t*.13,v-t*.29,t*.84,t*.64,crown);
      }
    }
  }
  function house(c,s,x,y,w,h,roofed) {
    const {r,b,scene}=s;
    const t=y-h;
    const face=mix(b.walls,b.ridge,r()*.58);
    const side=mix(face,b.dark,.36);
    const lit=scene.time==="night"||scene.time==="dusk";
    rect(c,x,t,w,h,face);
    if(s.outline){c.beginPath();c.rect(x,t,w,h);stroke(c,b.edge,s.pen);}
    rect(c,x+w*.71,t,w*.29,h,side);
    if(roofed){
      const rise=w*.32;
      rect(c,x+w*.64,t-rise*.9,w*.087,rise,b.dark);
      poly(c,[x-w*.05,t,x+w*.25,t-rise,x+w*.7,t-rise,x+w*1.07,t],b.roof);
      if(s.outline)stroke(c,b.edge,s.pen);
      poly(c,[x+w*.22,t-rise,x-w*.05,t,x+w*.5,t],side);
      line(c,[x-w*.05,t,x+w*1.06,t],b.dark,2.6);
    }else{
      rect(c,x+w*.14,t-11,w*.36,12,side);
      if(w>80)line(c,[x+w*.28,t-9,x+w*.28,t-h*.145],b.dark,2);
      rect(c,x-2,t,w+4,4,b.dark);
    }
    const nx=max(2,floor(w/(roofed?23:18))),ny=max(1,floor((h-8)/(roofed?24:21)));
    const glass=!roofed&&h>100&&r()<.49;
    if(glass){
      rect(c,x+5,t+7,w*.6,h-7,mix(b.water,b.dark,.33));
      poly(c,[x+5,t+h*.15,x+w*.6,t+h*.63,x+w*.6,t+h*.77,x+5,t+h*.28],b.low+"44");
      for(let j=1;j<ny;j++)rect(c,x+4,t+6+j*(h-6)/ny,w*.63,2,b.walls);
    }
    for(let i=0;i<nx;i++){
      if(glass && (i+.5)/nx<.68)continue;
      for(let j=0;j<ny;j++){
        const d=w/nx,v=(h-6)/ny;
        let color=r()<(lit?.52:.13)?b.light:mix(b.dark,b.water,r()*.47);
        if(s.lines && r()>.62)color=b.edge;
        rect(c,x+(i+.23)*d,t+(j+.29)*v+3,d*.49,v*.49,color);
      }
    }
    if(roofed)rect(c,x+w*.42,y-h*.34,w*.19,h*.34,b.dark);
  }

  function skyline(c,s,y,high,houses=false) {
    const {r}=s;
    for(let x=-100;x<1340;){
      const w=44+r()*(houses?58:76),h=high*(.2+r()*.8);
      house(c,s,x,y,w,h,houses);
      x+=w*(houses?1.08:.88);
    }
  }

  function beacon(c,s,x,y,k) {
    const {b}=s;
    c.save();c.translate(x,y);c.scale(k,k);
    poly(c,[-28,0,-15,-165,15,-165,28,0],b.paper);
    stroke(c,b.edge,2);
    for(let i=0;i<2;i++)rect(c,-21+4*i,-54-i*77,42-i*8,36,b.accent);
    poly(c,[6,-165,15,-165,28,0,12,0],b.dark+"65");
    rect(c,-24,-169,48,7,b.dark);
    rect(c,-17,-199,34,30,b.dark);
    rect(c,-13,-196,26,24,b.gold);
    poly(c,[-23,-198,0,-218,23,-198],b.roof);
    glow(c,0,-184,48,b.gold,"ba");
    c.restore();
  }
  function shrine(c,s,x,y,k,tiers) {
    const {b}=s;
    c.save();c.translate(x,y);c.scale(k,k);
    rect(c,-138,-12,276,12,b.dark);
    for(let i=0;i<tiers;i++){
      const w=126-i*21,t=-12-i*81;
      rect(c,-w,t-73,w*2,73,b.roof);
      rect(c,-w*.31,t-62,w*.62,62,b.dark);
      for(let j=-4;j<=4;j++){
        const u=w*j/4;
        rect(c,u-4,t-74,8,74,b.accent);
        rect(c,u-7,t-12,14,11,b.dark);
        if(abs(j)>1){
          const sign=Math.sign(j);
          rect(c,u-sign*18-4,t-56,8,33,b.light);
        }
      }
      rect(c,-w-15,t-80,w*2+30,15,b.teal);
      const roof=[-w*1.35,t-95,-w,t-90,-w*.57,t-113,w*.57,t-113,w,t-90,w*1.35,t-95,w*1.15,t-75,-w*1.15,t-75];
      poly(c,roof,b.dark);
      if(s.lines)stroke(c,b.edge,2);
      line(c,roof.slice(0,12),b.light,3);
      for(let j=-8;j<=8;j++)line(c,[j*w*.065,t-110,j*w*.116,t-80],b.ridge,2);
      if(i===tiers-1) {
        poly(c,[-w*.6,t-112,0,t-143,w*.6,t-112],b.dark);
        line(c,[0,t-140,0,t-167],b.gold,3);
        oval(c,0,t-155,5,5,b.gold);
      }
    }
    c.restore();
  }
  function lightPost(c,s,x,y,h) {
    const {b}=s;
    rect(c,x-4,y-h,8,h,b.dark);
    rect(c,x-10,y-18,20,20,b.dark);
    line(c,[x,y-h+19,x+27,y-h,x+67,y-h],b.dark,6);
    rect(c,x+37,y-h+2,29,8,b.light);
    glow(c,x+52,y-h+4,43,b.gold,"69");
    if(s.lines)line(c,[x,y,x,y-h+7,x+67,y-h+2],b.edge,2);
  }
  function storefront(c,s,x,y,w,h) {
    house(c,s,x,y,w,h,true);
    const {b}=s;
    const t=y-109;
    rect(c,x+11,t,w-22,109,b.dark);
    const n=10,d=w/n;
    for(let i=0;i<n;i++){
      const u=x+i*d,color=i%2?b.paper:b.accent;
      rect(c,u,t-12,d+.3,28,color);
      oval(c,u+d*.5,t+17,d*.5,12,color);
    }
    for(let i=0;i<40;i++) oval(c,x+18+s.r()*(w-36),y-28-s.r()*15,6,6,[b.teal,b.gold,b.roof][i%3]);
    rect(c,x+3,y-28,w-6,28,b.roof);
    rect(c,x+1,y-33,w-2,8,b.walls);
  }

  function interior(c,s) {
    const {b,r,scene}=s;
    const type=scene.place;
    const board=type==="school",books=type==="library",glass=type==="office",lab=type==="lab";
    const dark=mix(b.dark,b.walls,.27);
    rect(c,-60,0,1400,460,gradient(c,0,460,dark,b.walls));
    rect(c,-60,0,1400,36,b.dark);
    rect(c,-60,46,1400,5,dark);
    // Window openings reveal the moving distant plane.
    let start=glass?50:(r()>.5?810:101),span=glass?1180:350;
    if(books || board){start=482;span=316;}
    const count=glass?12:3,wy=76,wh=glass?351:274;
    if(!board){
      c.clearRect(start,wy,span,wh);
      c.beginPath();c.rect(start,wy,span,wh);stroke(c,b.dark,13);
      for(let i=0;i<count;i++)rect(c,start+i*span/count-4,wy,8,wh,b.dark);
      rect(c,start,wy+wh*.34,span,7,b.dark);
      rect(c,start-19,wy+wh,span+38,14,dark);
      poly(c,[start+12,wy+6,start+123,wy+6,start+58,wy+wh-7,start,wy+wh-7],b.low+"26");
    }
    if(glass||lab){
      rect(c,-60,437,1400,31,dark);
      for(let i=0;i<5;i++){
        const x=i*315;
        rect(c,x-70,388,258,17,dark);
        rect(c,x-53,404,8,65,dark);
        rect(c,x+164,404,8,65,dark);
        if(glass){
          rect(c,x,306,128,68,b.dark);
          rect(c,x+6,312,116,55,mix(b.teal,b.dark,.4));
          rect(c,x+57,374,13,15,b.dark);
          for(let j=0;j<5;j++)rect(c,x+17,319+j*8,24+r()*60,2,b.light);
        } else {
          for(let j=0;j<6;j++){
            const h=32+r()*56,u=x+j*23;
            rect(c,u-2,387-h,8,h-10,b.low+"ca");
            oval(c,u+2,374,12,14,b.paper);
            oval(c,u+2,377,10,10,[b.teal,b.accent,b.gold][j%3]);
          }
          line(c,[x-22,388,x-22,269,x+147,269,x+147,388],b.dark,5);
        }
      }
    } else if(board){
      rect(c,202,75,876,290,dark);
      rect(c,217,90,846,260,mix(b.dark,"#15745d",.45));
      rect(c,191,365,898,10,b.light);
      for(let j=0;j<6;j++){
        const u=267+j*33;
        line(c,[u,224,u+13,180-r()*30,u+30,224,u,224],b.paper+"a7",2);
      }
      for(let i=0;i<5;i++){
        const x=i*293+8;
        rect(c,x,402,157,18,dark);rect(c,x+15,420,10,52,dark);rect(c,x+133,420,10,52,dark);
      }
    }else{
      const count=books?6:3;
      for(let i=0;i<count;i++){
        const x=books?(i<3?i*175-85:(i-3)*175+848):(start>600?40:714)+i*174;
        const n=books?6:i+2;
        rect(c,x,448-n*63,165,n*63,dark);
        for(let j=0;j<n;j++){
          const v=448-j*63;
          for(let u=x+8;u<x+148;){
            const h=21+r()*32,w=7+r()*11;
            rect(c,u,v-h-5,w-1,h,[b.roof,b.walls,b.teal,b.gold,b.ink][floor(5*r())]);
            rect(c,u+1,v-h+1,w-4,2,b.light);
            u+=w;
          }
          rect(c,x,v-6,165,7,b.dark);
          if(s.lines)line(c,[x,v,x+165,v],b.edge,1);
        }
      }
    }
    for(let i=0;i<3;i++){
      const x=217+420*i;
      line(c,[x,0,x,75],b.dark,3);
      glow(c,x,104,72,b.gold,"72");
      oval(c,x,105,17,14,b.gold);
      poly(c,[x-40,107,x-10,72,x+10,72,x+40,107],b.dark);
      line(c,[x-40,107,x+40,107],b.light,4);
    }
  }
  function middle(c,s) {
    const {scene,b,r}=s;
    const t=scene.place;
    if(s.inside){interior(c,s);return;}
    if(t==="sky"||t==="abstract"||t==="space")return;
    if(t==="port"){
      for(let j=0;j<2;j++){
        const x=j===0?112:1020,y=398;
        const h=128+j*32;
        rect(c,x,y-h,15,h,b.dark);
        line(c,[x-64,y-h+24,x+159,y-h+24,x+4,y-h-33,x-64,y-h+24],b.dark,5);
        line(c,[x+121,y-h+24,x+121,y-h+99],b.dark,2);
        for(let i=0;i<9;i++){
          rect(c,x-96+i%3*67,y-26-floor(i/3)*24,65,22,[b.dark,b.roof,b.teal][floor(r()*3)]);
        }
        rect(c,x-195,y-2,405,16,b.dark);
        for(let i=0;i<10;i++)rect(c,x-193+i*43,y+8,8,25,b.dark);
      }
    }else if(t==="sea"){
      const left=s.xSun>640;
      c.save();
      if(!left){c.translate(W,0);c.scale(-1,1);}
      poly(c,[-80,409,-80,311,64,341,147,327,199,365,291,389,310,409],b.ridge);
      if(!s.hasBeacon)beacon(c,s,130,345,.59);
      c.restore();
    }else if(t==="river"){
      for(let j=0;j<7;j++){
        const x=j*216-119;
        c.beginPath();c.arc(x+108,399,101,PI,TAU);stroke(c,b.dark,18);
        if(s.lines)stroke(c,b.edge,1.8);
        rect(c,x-11,284,22,134,b.dark);
      }
      rect(c,-60,281,1400,15,b.dark);rect(c,-60,275,1400,6,b.walls);
    }else if(t==="palace"){
      rect(c,-60,354,1400,136,b.roof);
      rect(c,-60,349,1400,15,b.dark);
      rect(c,-60,365,1400,7,b.gold);
      for(let i=0;i<27;i++)rect(c,55*i,366,7,116,b.dark);
      shrine(c,s,640,453,1.12,3);shrine(c,s,147,453,.86,2);shrine(c,s,1133,453,.86,2);
    }else if(t==="village"){
      skyline(c,s,445,140,true);
      for(let i=0;i<7;i++)tree(c,s,r()*1330,446,107+r()*62,i%2);
    }else if(t==="city"||t==="street"||t==="rail"||t==="market"){
      if(t==="city"||t==="street")skyline(c,s,442,t==="city"?283:210);
      if(t==="street"||t==="market"){
        for(const x of [-23,205,892,1120]){
          if(t==="market")storefront(c,s,x,463,207,168+r()*70);
          else {
            house(c,s,x,463,213,210+r()*96,false);
            rect(c,x+12,351,189,110,b.dark);
            for(let j=0;j<4;j++){
              rect(c,x+18+j*46,362,40,78,mix(b.light,b.water,j*.09+.14));
              rect(c,x+21+j*46,370,34,4,b.light);
            }
            rect(c,x,336,211,22,b.roof);
            rect(c,x+9,351,196,3,b.light);
          }
        }
        for(const x of [387,888])lightPost(c,s,x,478,211);
        if(t==="market"){
          for(let j=0;j<2;j++){
            for(let x=-50;x<1360;x+=54){
              const y=97+sin(x/208+j*2)*44+j*50;
              const next=97+sin((x+54)/208+j*2)*44+j*50;
              line(c,[x,y,x+54,next],b.dark,1.5);
              poly(c,[x,y,x+42,next,x+19,y+38],r()<.5?b.roof:b.gold);
            }
          }
        }
      }
      if(t==="rail"){
        for(let i=0;i<7;i++){
          const x=i*245-44;
          rect(c,x,124,12,347,b.dark);
          line(c,[x,167,x+117,167,x+12,215],b.dark,5);
          line(c,[x,145,x+120,157,x+245,145],b.dark,2);
        }
        rect(c,-60,412,1400,69,b.dark);
        for(let j=0;j<3;j++){
          const y=417+j*19;
          rect(c,-60,y,1400,6,b.light);
          for(let u=0;u<23;u++)rect(c,u*61,y+6,9,15,b.ridge);
        }
      }
    }else if(t==="desert"){
      ridge(c,s,493,137,4,mix(b.dark,b.gold,.62));
      for(let j=0;j<5;j++){
        const x=r()*1210;
        line(c,[x,477,x+5,404],b.dark,13);
        line(c,[x+5,446,x-21,440,x-22,418],b.dark,9);
        line(c,[x+5,429,x+23,428,x+23,410],b.dark,7);
      }
    }else{
      const deep=t==="forest";
      const count=deep?58:t==="field"?9:21;
      for(let i=0;i<count;i++){
        const x=r()*1390-55;
        tree(c,s,x,467,deep?119+r()*274:60+r()*96,t==="mountain"||i%3===0,.06+r()*.16);
      }
      if(deep){
        for(const x of [15,126,1140,1240])tree(c,s,x,490,358+r()*169,x<1200);
      }
    }
  }

  function ground(c,s){
    const {r,scene,b}=s;
    const t=scene.place;
    if(["space","sky","abstract"].includes(t))return;
    if(s.wet){
      rect(c,-60,393,1400,346,gradient(c,393,720,mix(b.low,b.water,.52),b.water,mix(b.dark,b.water,.33)));
      for(let i=0;i<520;i++){
        const x=r()*1400-60,y=394+r()**1.37*333;
        rect(c,x,y,(r()*37+3)*(y/460),r()*1.6+.4,i%3?b.low+"50":b.dark+"40");
      }
      line(c,[-60,394,1340,394],b.low,2);
      return;
    }
    const lit=scene.time==="day"?b.walls:b.ridge;
    const paving=s.inside||["city","street","rail","market","palace"].includes(t);
    const stone=t==="palace"||s.inside;
    const surface= t==="desert"?mix(b.gold,b.walls,.46):paving?mix(lit,b.dark,.28):b.land;
    const y0=s.inside?451:440;
    rect(c,-60,y0,1400,730-y0,gradient(c,y0,H,mix(surface,b.dark,.21),surface,mix(surface,b.dark,.46)));
    if(paving){
      rect(c,-60,y0,1400,5,b.dark);
      for(let j=-10;j<=10;j++){
        line(c,[640+j*70,y0,640+j*178,730],b.dark+"52",2);
      }
      if(stone)for(const y of [467,494,541,604,709])line(c,[-60,y,1340,y],b.dark+"52",2);
      if(t==="street"||t==="city"){
        rect(c,-60,542,1400,10,b.dark);
        rect(c,-60,552,1400,172,mix(b.dark,b.ridge,.54));
        for(let j=0;j<9;j++)rect(c,j*173,625,90,5,b.light);
      }
      if(t==="rail")rect(c,-60,482,1400,6,b.gold);
    }else{
      if(t==="forest"||t==="field"||t==="village"){
        poly(c,[492,y0,653,y0,888,524,1256,720,479,720,623,600,703,557],mix(b.gold,b.walls,.59)+"8c");
      }
      for(let i=0;i<960;i++){
        const x=r()*1400-60,y=y0+r()*300;
        const k=(y-y0)/300;
        if(i%4===0)rect(c,x,y,r()*29+2,2,b.dark+"3a");
        else if(t!=="desert"){
          const w=3+r()*7;
          line(c,[x,y,x+w*k,y-w*(.52+k)],i%3?b.dark+"6b":b.low+"94",1.5);
          if(t==="field"&&i%7===1)oval(c,x+w*k,y-w*(.52+k),3,2,i%2?b.gold:b.accent);
        }
      }
    }
  }

  function texture(c,s) {
    const {id,r,b}=s;
    if(id==="flat")return;
    c.save();c.globalCompositeOperation="source-atop";
    if(s.lines){
      const step=id==="blueprint"?31:88;
      for(let x=-60;x<1340;x+=step)rect(c,x,0,1,H,b.edge+"25");
      for(let y=0;y<720;y+=step)rect(c,-60,y,1400,1,b.edge+"25");
    }
    if(id==="engraving"){
      for(let x=-60;x<1910;x+=5)line(c,[x,-2,x-488,723],b.dark+"3b",.78);
      for(let x=-521;x<1340;x+=11)line(c,[x,-2,x+401,723],b.dark+"18",.65);
    }
    if(id==="watercolor"){
      for(let i=0;i<1250;i++){
        const x=r()*1400-60,y=r()*H;
        oval(c,x,y,8+r()*52,2+r()*12,i%3?b.paper+"14":b.ridge+"0a",r()*.62-.31);
      }
    }
    if(id==="ink"||id==="pixel"){
      for(let y=0;y<H;y+=7)for(let x=-60+(y%2)*3;x<1340;x+=7)rect(c,x,y,1.4,1.4,b.dark+"30");
    }
    if(["chalk","engraving","watercolor"].includes(id)){
      const n=id==="chalk"?32000:13000;
      for(let i=0;i<n;i++){
        const x=r()*1400-60,y=r()*720;
        rect(c,x,y,r()*2+1,1.4,i%2?b.ink+"34":b.paper+"46");
      }
    }
    c.restore();
  }

  function build(scene,theme,key) {
    const id=theme.id,place=scene.place,r=random(scene.seed);
    const lines=id==="blueprint"||id==="chalk";
    const pixel=id==="pixel";
    const scale=pixel?.25:1;
    const sky=layer(scale),mid=layer(scale),front=layer(scale);
    const inside=["office","lab","library","school","room"].includes(place);
    const wet=["sea","river","port"].includes(place);
    const xSun=r()>.5?778+r()*311:172+r()*311;
    const ySun=scene.time==="day"?93+99*r():scene.time==="night"?124:189+79*r();
    const s={r,id,key,lines,scale,scene,inside,wet,xSun,ySun,pen:id==="ink"?2.4:1.3,
      pixel,outline:lines||id==="ink"||id==="engraving",
      hasBeacon:scene.actors?.some(a=>a.kind==="lighthouse"),
      skyActor:scene.actors?.some(a=>["moon","sun","planet","earth"].includes(a.kind)),
      b:palette(scene,theme),sky:sky.canvas,mid:mid.canvas,front:front.canvas};
    const b=s.b;
    paintSky(sky,s);
    if(!["sky","abstract","space"].includes(place)){
      const mtn=place==="mountain";
      const desert=place==="desert";
      ridge(sky,s,393,mtn?331:desert?124:171,mtn?16:9,mix(desert?b.gold:b.ridge,b.low,.34),mtn);
      ridge(sky,s,396,mtn?213:99,13,desert?mix(b.gold,b.ridge,.55):b.ridge,mtn);
      if(!wet&&!inside)ridge(sky,s,464,122,11,mix(desert?b.gold:b.dark,b.ridge,.48));
      if(["city","street","rail","market","port"].includes(place)||inside){
        skyline(sky,s,wet?393:442,place==="city"?356:place==="port"?99:183);
        rect(sky,-60,0,1400,H,b.low+"65");
      }else if(place==="river"||place==="village")skyline(sky,s,392,71,true);
    }
    if(wet)ground(mid,s);
    middle(mid,s);
    if(!wet)ground(front,s);
    if(!inside&&!wet&&["field","forest","mountain","village"].includes(place)){
      for(let i=0;i<5;i++)tree(front,s,i%2?1242+r()*95:r()*123-59,554+r()*139,128+r()*187,i%3===0);
    }
    if(place==="abstract"){
      for(let j=0;j<8;j++){
        const x=r()*1420-110,y=r()*830-100;
        oval(mid,x,y,95+j*18,95+j*18,(j%2?b.teal:b.gold)+"21");
        stroke(mid,b.edge,1);
      }
    }
    for(const c of [sky,mid,front])texture(c,s);
    s.particles=Array.from({length:156},()=>[r(),r(),r(),r()]);
    return s;
  }

  function ambient(c,s,p) {
    const {scene,b,particles}=s;
    const wet=s.wet, phase=TAU*p;
    if(wet){
      for(const [u,v,t,d] of particles){
        const y=408+u*u*269,x=s.xSun+(v-.5)*(36+236*u)+cos(phase+d*10)*12;
        c.globalAlpha=.18+.52*(.5+.5*sin(t*17+phase*2));
        rect(c,x,y,7+d*32,1+u*2,b.sun);
      }
      c.globalAlpha=1;
    }
    if(s.inside){
      for(const [u,v,t,d] of particles.slice(0,66)){
        oval(c,u*W+18*sin(phase+d*10),v*H+18*cos(phase+t*6),1+t,1+t,b.light+"8a");
      }
      return;
    }
    if(scene.place==="space"||scene.place==="abstract"||scene.time==="night"&&scene.weather==="clear"){
      for(let i=0;i<43;i++){
        const [u,v,t]=particles[i];
        const k=1.4+sin(phase+t*45);
        oval(c,u*1280,v*(scene.place==="space"?720:124),k,k,b.sun+"97");
      }
    }else if(scene.weather==="fog"){
      rect(c,0,0,W,H,b.low+"47");
      for(let i=0;i<10;i++)oval(c,i*158-96+p*102,390+56*sin(i+phase),361,36,b.low+"27");
    }else if(scene.weather==="snow"){
      for(const [u,v,t,d] of particles){
        const x=u*1310-15+sin(d*11+phase)*17,y=((v+p*(t<.5?1:2))%1)*758-23;
        oval(c,x,y,t*2+1,t*2+1,"#ffffffe4");
      }
    }else if(scene.weather==="rain"||scene.weather==="storm"){
      for(const [u,v,t,d] of particles){
        const y=((v+p*(4+floor(d*4)))%1)*790-40;
        const x=((u+1.06-y/5090)%1)*1340-30;
        line(c,[x,y,x-4-t*3,y+t*27+14],"#e2fcff95",.85+t*.9);
      }
    }else{
      for(let j=0;j<9;j++){
        const [u,v,t]=particles[j];
        const x=1330*u-90+91*p,y=42+126*v+12*sin(phase+j);
        const a=sin(phase*3+19*t)*3;
        line(c,[x-7,y-2+a,x-3,y-2,x,y,x+3,y-2,x+7,y-2+a],b.dark+"ad",1.55);
      }
    }
  }

  window.drawStoryWorld = (ctx,scene,p,theme) => {
    const key=[scene.place,scene.seed,scene.time,scene.weather,scene.season,scene.actors?.map(a=>a.kind),theme.id,theme.ink,theme.paper,
      theme.accent,theme.gold,theme.teal,theme.secondary].join("|");
    let s=cache.get(ctx);
    if(!s||s.key!==key){
      s=build(scene,theme,key);
      cache.set(ctx,s);
    }
    ctx.save();
    ctx.imageSmoothingEnabled=!s.pixel;
    const travel=(clamp(p)-.5)*(scene.seed&1?1:-1);
    function paint(img,dx){
      ctx.drawImage(img,round(-bleed+travel*dx),0,W+2*bleed,H);
    }
    paint(s.sky,12);paint(s.mid,30);paint(s.front,56);
    ambient(ctx,s,p);
    ctx.restore();
  };
})();
