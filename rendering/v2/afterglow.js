// Afterglow, a procedural coastal evening. Work in poster coordinates; only the
// lantern, birds, reflected light and scattered glints change on successive frames.
(() => {
  "use strict";
  const surfaces = new WeakMap();
  const tau = Math.PI * 2;
  const { sin, cos, abs, min, max, exp } = Math;
  const clamp = x => min(1, max(0, x));
  const mix = (a,b,t) => a+(b-a)*t;
  function seed(s) {
    return () => {
      s = Math.imul(s, 1664525) + 1013904223 | 0;
      return (s >>> 0) / 4294967296;
    };
  }
  function paint(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,tau);
    c.fill();
  }
  function shape(c, pts, color, stroke=0) {
    c.beginPath();
    c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  function ramp(g, stops) {
    for(const [position,color] of stops) g.addColorStop(position,color);
    return g;
  }
  function down(c,y,h,stops) {
    return ramp(c.createLinearGradient(0,y,0,h),stops);
  }
  function glow(c,x,y,w,h,stops) {
    c.save();
    c.translate(x,y);
    c.scale(w,h);
    paint(c,-1,-1,2,2,ramp(c.createRadialGradient(0,0,0,0,0,1),stops));
    c.restore();
  }
  function grain(c,width,height,rand) {
    const image=c.getImageData(0,0,width,height);
    const data=image.data;
    for(let i=0;i<data.length;i+=4){
      const n=(rand()+rand()-1)*10;
      data[i]+=n;
      data[i+1]+=n;
      data[i+2]+=n;
    }
    c.putImageData(image,0,0);
  }

  // Fracture a contour at progressively smaller scales. Retain the chosen
  // silhouette points, for example the flat rock ledge carrying the keeper's hut.
  function contour(pts, rand, step, strength, slope=false) {
    const out=[pts[0],pts[1]];
    function edge(ax,ay,bx,by) {
      const size=slope?Math.hypot(bx-ax,by-ay):bx-ax;
      if(size<=step){out.push(bx,by);return;}
      const t=.4+rand()*.2;
      const n=(rand()-.5)*Math.min(size,49)*strength;
      const mx=mix(ax,bx,t)+(slope?n*.6:0);
      const my=mix(ay,by,t)+n;
      edge(ax,ay,mx,my);
      edge(mx,my,bx,by);
    }
    for(let i=2;i<pts.length;i+=2) edge(pts[i-2],pts[i-1],pts[i],pts[i+1]);
    return out;
  }

  function evening(c,s,r) {
    const {w,h,X,Y,S,R,D}=s;
    paint(c,0,0,w,h,down(c,0,Y,[[0,'#0c174a'],[.24,'#26366d'],[.49,'#6a5a94'],[.76,'#dc778a'],[1,'#ffb487']]));
    glow(c,S,D,650,360,[[0,'#ffdf8d'],[.31,'#ff9572b3'],[.61,'#ff877850'],[1,'#ee738200']]);
    glow(c,S,D,260,195,[[0,'#fff8bb'],[.4,'#ffb867b7'],[1,'#ffae6800']]);
    for(let i=0;i<w*.078;i++){
      const x=w*r(),y=r()*D*.68;
      const k=.3+r()*.9;
      oval(c,x,y,k,k,'#fff3d790');
      if(i%17===0) {
        paint(c,x-.4,y-4,.8,8,'#ffefe994');
        paint(c,x-3,y-.4,6,.8,'#ffefe994');
      }
    }
    oval(c,S,D,R,R,down(c,D-R,D+R,[[0,'#ffffe8'],[.52,'#fffbc0'],[1,'#ffcd73']]));
    // Long bands, broken with dry-brush flecks and an amber rim.
    function cloud(x,y,width,depth,alpha){
      const points=[0,0,.12,-.07,.35,-.65,.48,-.35,.65,-1,.87,-.2,1,0];
      const silhouette=contour(points.map((v,i)=>i%2?y+v*depth:x+v*width),r,2,.17);
      c.globalAlpha=alpha;
      shape(c,[...silhouette,x+width*.42,y+depth*.16],down(c,y-depth,y,[[0,'#545083'],[.85,'#b2648b'],[1,'#ffb381']]));
      for(let j=0;j<9;j++){
        const size=width*(.03+r()*.23);
        const a=x+width*r(), b=y+(r()-.39)*depth*.6;
        shape(c,[a,b,a+size,b-.7,a+size*.33,b+1.2],j%2?'#ffcc9c':'#fc987c');
      }
      c.globalAlpha=1;
    }
    const base=S-min(330,S*.72);
    cloud(base-267,D-105,392,33,.49);
    cloud(base-33,D-80,278,11,.54);
    cloud(base+93,D-72,139,5,.56);
    cloud(S+54,D-49,292,20,.53);
    cloud(X-35,D-139,368,25,.42);
    cloud(S-R-150,D+R*.21,172,6,.56);
    cloud(S+R*.46,D+R*.54,205,8,.75);
    cloud(S-R-183,D+R*.72,201,7,.6);
    for(let k=0;k<94;k++){
      const x=w*r(),y=Y-60*r(),l=2+77*r();
      paint(c,x,y,l,r()*1.3,'#ffd58c50');
    }
  }

  function ridgeline(c,s,r) {
    const {w,Y,S}=s;
    const L=max(245,S),U=w-S;
    function ridge(pts,shade,edge){
      const outline=contour(pts,r,1.5,.28);
      shape(c,[...outline,w,Y+2,0,Y+2],shade);
      shape(c,outline,edge,1.6);
      for(let k=2;k<outline.length;k+=4){
        const x=outline[k],y=outline[k+1];
        if(r()<.4) shape(c,[x,y,x+5,y+7,x-1,y+4],'#ffcaa21c');
      }
    }
    ridge([0,Y-99,S-L*.62,Y-120,S-L*.37,Y-47,S-L*.32,Y-61,S-L*.2,Y-16,S-L*.13,Y-25,S,Y+3,S+U*.14,Y-24,S+U*.24,Y-12,S+U*.42,Y-69,w,Y-118],
      down(c,Y-94,Y,[[0,'#695789'],[1,'#e78586']]),'#ffc99e90');
    ridge([0,Y-62,S-L*.64,Y-119,S-L*.46,Y-46,S-L*.4,Y-62,S-L*.27,Y-26,S-L*.24,Y-40,S-L*.085,Y+1,S,Y+5,S+U*.19,Y-18,S+U*.35,Y-46,S+U*.49,Y-25,w,Y-95],
      down(c,Y-100,Y,[[0,'#263872'],[1,'#926098']]),'#ffcc9838');
  }

  function water(c,s,r) {
    const {w,h,S,Y}=s;
    const depth=h-Y;
    c.save();
    c.beginPath();
    c.rect(0,Y,w,depth);
    c.clip();
    paint(c,0,Y,w,depth,down(c,Y,h,[[0,'#d98497'],[.12,'#8073a0'],[.35,'#3b6398'],[.69,'#194273'],[1,'#0c224b']]));
    glow(c,S,Y,260,depth*1.15,[[0,'#ffc069'],[.44,'#fd856177'],[1,'#f9837100']]);
    for(let i=0;i<2450;i++){
      const t=r()**1.6,x=w*r(), y=Y+depth*t;
      const l=(1.3+r()*32)*(.42+t);
      shape(c,[x,y,x+l*.2,y-1.8*(t+.3),x+l,y,x+l*.7,y+.6],
        ['#ffcec329','#b199dc49','#11265149','#0a467234'][i%4]);
    }
    for(let i=0;i<490;i++){
      const t=r()**1.6, x=S+(r()+r()-1)*(45+145*t),y=Y+depth*t;
      const l=(.25+t)*r()*44+5;
      c.globalAlpha=clamp(1-abs(x-S)/98-.5*t)*(.32+r()*.64);
      shape(c,[x-l*.4,y,x,y-.35-t,x+l*.6,y-.2,x+.3*l,y+.35+t*.58],i%2?'#ffbb70':'#ffec98');
    }
    c.globalAlpha=1;
    paint(c,S-31,Y,64,1,'#fffbb2');
    c.restore();
  }

  function pine(c,x,y,k,col) {
    paint(c,x-k*.026,y-k,k*.052,k,col);
    for(let i=0;i<8;i++){
      const a=i/10;
      const f=(.09+a*.13)*k;
      shape(c,[x,y-k*(1-a*.83),x+f,y-k*(.77-a),x+.31*f,y-k*(.8-a),x-.9*f,y-k*(.77-a)],col);
    }
  }

  function headland(c,s,r) {
    const {Y,S,w,h}=s;
    // The low distant town opposite the light.
    const tip=S-max(43,S*.18);
    const shore=Y+26;
    const near=contour([0,Y-106,tip*.56,Y-66,tip*.77,Y-31,tip*.92,Y-12,tip,shore],r,2,.28);
    shape(c,[...near,0,shore],down(c,Y-78,shore,[[0,'#1a2855'],[1,'#344577']]));
    const point=tip-37;
    for(let i=0;i<94;i++){
      const x=point*(.51+.49*r()), y=shore-4-14*r()-(point-x)*.087;
      const W=3+r()*7,H=3+r()*9;
      paint(c,x,y,W,H,'#232f5f');
      shape(c,[x-1,y,x+W*.53,y-3.8,x+W+1,y],'#261f50');
      const sparkle=r()>.33;
      if(sparkle) paint(c,x+1,y+1,2,2,'#ffba72');
      if(i%6===0) glow(c,x+1,y+1,11,8,[[0,'#ffc26677'],[1,'#ff824600']]);
    }
    shape(c,[...contour([0,Y-45,tip*.72,Y+7,tip*.82,Y+19,tip,shore-4,tip+17,shore+4],r,1,.19),0,shore+7],'#142550');
    for(let i=0;i<27;i++){
      const x=tip*r(),y=shore+6;
      paint(c,x,y,18,.9,'#f4a68866');
      for(let j=0;j<9;j++) paint(c,x+r()*4,y+r()*23,1+4*r(),1,'#f9b4765a');
    }
    const far=contour([0,Y-97,S*.26,Y-43,S*.38,Y+21,S*.52,Y+46,S*.56,Y+68,0,Y+68],r,2,.29);
    shape(c,far,'#101f47');
    const b=S*.62;
    for(let i=0;i<80;i++){
      const x=b*r(),y=Y-75+x/b*(h-Y+65);
      pine(c,x,y,9+43*r(),'#091b3a');
    }
    shape(c,[...contour([0,Y-96,b*.42,Y+24,b*.77,Y+(h-Y)*.72,b,h],r,2,.34),0,h],'#091b3a');
  }

  function bluff(c,s,r) {
    const {w,h,X,B,Y}=s;
    c.save();
    c.translate(X,B);
    const far=w-X,bottom=h-B,water=Y-B+min(122,(h-Y)*.62);
    const edge=contour([-185,water,-157,water-8,-147,water-27,-114,water-35,-91,79,-79,65,-73,29,-50,6,-28,0,18,0,43,4,87,-2,132,-28,max(far,157),-71],r,2,.28,true);
    const rock=down(c,-18,water,[[0,'#49345b'],[.5,'#25355e'],[1,'#122245']]);
    shape(c,[...edge,far,bottom,far,water,-189,water],rock);
    c.save();
    c.clip();
    for(let i=0;i<350;i++){
      const x=-170+(far+170)*r(),y=-20+r()*(water+20),d=9+r()*68;
      const a=(r()-.39)*33;
      shape(c,[x,y,x+18,y-6,x+a+6,y+d,x+a,y+d+10],['#1119438c','#64689a4c','#1116388a','#7783aa42','#d96f6a2a'][i%5]);
    }
    for(let i=0;i<edge.length*.4;i+=2){
      const x=edge[i],y=edge[i+1],m=10+r()*39;
      shape(c,[x,y,x+8,y-2,x+3,y+m,x-5,y+m*.63],i%4?'#f8935b22':'#ffaf604c');
    }
    c.restore();
    shape(c,edge,'#ffa756',1.8);
    // Slivers of foam and reflected copper at the foot of the headland.
    for(let j=0;j<45;j++){
      paint(c,-203+r()*175,water-.7+r()*11,3+r()*25,.6+r(),j%2?'#73cee688':'#ffa167ad');
    }
    // Wind-bitten verge, a railing and a path to the light.
    shape(c,[-77,26,-51,1,-17,-2,46,3,97,-9,156,-37,far,-51,far,33,57,24,25,11,-35,10], '#162545');
    shape(c,[-72,21,-52,4,-17,1,10,4,-28,6],'#ef9369');
    for(let i=0;i<97;i++) {
      const x=r()*156-56,y=x<0?3:x>58?3-(x-58)*.23:3;
      oval(c,x,y,r()*6,r()*5,'#121c3d');
    }
    for(let x=-49;x<65;x+=9) paint(c,x,-9,1.2,12,'#101831');
    paint(c,-49,-7,110,1.5,'#1b1c31');
    for(let i=0;i<23;i++){
      const x=79+max(75,far-79)*r();
      pine(c,x,9-(x-64)*.27,18+min(x-74,91)*r(),'#101d3e');
    }
    c.restore();
  }

  function keeper(c,s) {
    const {X,B,K}=s;
    c.save();
    c.translate(X,B);
    c.scale(K,K);
    // Red-roofed keeper's house, with the sun grazing the gable.
    paint(c,13,-27,47,28,'#697192');
    paint(c,15,-27,44,3,'#474765');
    shape(c,[41,0,41,-27,55,-40,69,-27,69,0],'#ffcc91');
    paint(c,24,-49,7,18,'#50475d');
    paint(c,23,-51,9,3,'#161c37');
    shape(c,[7,-25,21,-45,56,-45,40,-25],'#c74436');
    shape(c,[37,-25,55,-45,73,-25,67,-25,55,-38,43,-25],'#4f233e');
    shape(c,[10,-28,22,-44,55,-44],'#fa6842');
    for(let x=20;x<38;x+=12){
      paint(c,x,-20,7,12,'#25203a');
      paint(c,x+2,-18,3,6,'#ffc060');
    }
    paint(c,52,-18,7,18,'#3e2d45');
    paint(c,53,-16,5,6,'#ffab45');
    // Tapered tower with separate light, reflected light and occlusion faces.
    shape(c,[-23,0,-14,-148,14,-148,23,0],down(c,-148,0,[[0,'#fff1d0'],[.7,'#f6c695'],[1,'#e78a5a']]));
    for(const y of [-119,-62]){
      const k=23+y*.061;
      shape(c,[-k,y,k,y,k+1.9,y+30,-k-1.9,y+30],'#e84437');
      shape(c,[-k,y,-k+4,y,-k+2,y+30,-k-1.9,y+30],'#ff7352');
    }
    shape(c,[-3,-148,14,-148,23,0,5,0],'#53346160');
    shape(c,[8,-148,14,-148,23,0,14,0],'#23264d99');
    shape(c,[-14,-144,14,-144,14,-129,-14,-139],'#42244384');
    shape(c,[-23,0,-14,-148,-12,-148,-18,0],'#ffdf9cb3');
    for(const y of [-131,-107,-79,-52]){
      paint(c,-5,y,4,8,'#321c37');
      paint(c,-4,y+1,2.5,5,'#ffc668');
    }
    paint(c,-6,-19,11,20,'#2e283d');
    oval(c,-.5,-19,5.5,4,'#2e283d');
    for(const y of [-145,-151]) paint(c,-20,y,40,4,'#17213f');
    for(let x=-21;x<=21;x+=6)paint(c,x,-161,1,12,'#171936');
    paint(c,-22,-161,44,1.5,'#172441');
    paint(c,-22,-155,44,1,'#172441');
    shape(c,[-20,-145,-11,-139,11,-139,20,-145],'#392636');
    paint(c,-12,-176,24,25,'#171727');
    paint(c,-10,-173,20,18,'#ffd363');
    for(let x=-6;x<10;x+=6) paint(c,x,-174,1.1,20,'#c16938');
    shape(c,[-17,-176,-11,-181,0,-189,11,-181,17,-176],'#241c39');
    shape(c,[-17,-176,-1,-189,3,-181,1,-176],'#d7382b');
    paint(c,-17,-177,34,2,'#131930');
    paint(c,-.9,-201,1.8,15,'#081d3d');
    oval(c,0,-192,2.7,2.7,'#302033');
    c.restore();
  }
  function prepare(width,height,centered,banner){
    const r=seed(142);
    const ratio=width/height,wide=ratio>1.33,tall=ratio<.92;
    const scale=min(height/500,width/555);
    const w=width/scale,h=height/scale;
    const Y=h*(wide?.61:tall?.68:.66);
    banner = banner || ratio>2.05 || (ratio>1.01 && !wide);
    const headerSpace=!centered && !wide && !banner;
    const K=headerSpace?min(1,h*.00134):wide?1.07:1;
    const X=w*(centered?.7:wide?.77:.80);
    const S=w*(centered?.421:wide?.594:banner?.596:.517);
    const R=wide?58:banner?41:48;
    const B=Y- (headerSpace?24:36);
    const D=Y-R*.87;
    const s={w,h,scale,Y,X,S,R,B,K,D,centered};
    const cache=document.createElement("canvas");
    cache.width=width;cache.height=height;
    const c=cache.getContext("2d",{alpha:false,willReadFrequently:true});
    c.scale(scale,scale);
    evening(c,s,r);
    ridgeline(c,s,r);
    water(c,s,r);
    headland(c,s,r);
    bluff(c,s,r);
    keeper(c,s);
    // Foreground rock and trees.
    const knee=X-13;
    const bankReach=wide?min(270,w*.226):124;
    const verge=contour([knee-bankReach,h,knee-bankReach*.7,h-31,knee-bankReach*.56,h-45,knee-bankReach*.43,h-42,knee-bankReach*.34,h-69,knee-bankReach*.21,h-73,knee-24,B+103,X+47,B+62,X+110,B+36,w,B+4],r,1,.49,true);
    shape(c,[...verge,w,h],'#091931');
    for(let i=0;i<verge.length;i+=10){
      const x=verge[i],y=verge[i+1];
      const k=4+31*r();
      pine(c,x,y+5,k,'#091931');
    }
    for(let i=0;i<35;i++){
      const x=X+101+max(49,(w-X-100))*r();
      pine(c,x,B+58-(x-X-90)*.25,42+89*r(),'#091931');
    }
    if(!centered && !headerSpace) {
      paint(c,0,0,w,h,ramp(c.createLinearGradient(0,0,w*.64,0),
        [[0,'#061738f3'],[.42,'#0d1e4cca'],[.65,'#14265084'],[.87,'#16295115'],[1,'#13214900']]));
    }
    if(headerSpace) {
      paint(c,0,0,w,h,down(c,0,h*.49,[[0,'#071435ed'],[.62,'#122450a6'],[1,'#13204c00']]));
    }
    grain(c,width,height,r);
    s.cache=cache;
    s.ripples=Array.from({length:165},()=>[r(),r(),r(),r()]);
    return s;
  }

  window.drawAfterglow=(ctx,{width,height,p=0,accent="#ffb35c",centered=false,banner=false})=>{
    let s=surfaces.get(ctx);
    if(!s||s.cache.width!==width||s.cache.height!==height||s.centered!==centered||s.banner!==banner) {
      s=prepare(width,height,centered,banner);
      s.banner=banner;
      surfaces.set(ctx,s);
    }
    const {X,K,Y,B,D,w,h,S,R}=s;
    const time=p*tau;
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.drawImage(s.cache,0,0);
    ctx.scale(s.scale,s.scale);
    const light=B-164*K;
    accent ||= "#ffb35c";
    const sweep=.5+.5*cos(time);
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=.09+sweep*.16;
    shape(ctx,[X-5,light-4,X-340,light-7+sweep*38,X-346,light-42+sweep*38,X,light],
      ramp(ctx.createLinearGradient(X,0,X-348,0),[[0,accent],[1,accent+"00"]]));
    ctx.globalAlpha=.31+sweep*.17;
    glow(ctx,X,light,63,63,[[0,accent],[1,accent+"00"]]);
    ctx.globalAlpha=.9;
    glow(ctx,X,light,15,16,[[0,'#fffef5'],[.24,accent],[1,accent+'00']]);
    glow(ctx,X,light,49,1.8,[[0,accent],[1,accent+'00']]);
    ctx.globalCompositeOperation="source-over";
    for(const [a,b,d,f] of s.ripples){
      const u=a*a;
      const x=S+(b-.5)*(R*1.3+104*u)+7*sin(time+d*tau);
      const y=Y+u*(h-Y)+2.2*u*cos(time+f*tau);
      const shore = max(19,(X-S)*.54 - u*48);
      const falloff=clamp((shore-abs(x-S))/18)*clamp((.58-u)*7);
      if(!falloff) continue;
      const shimmer=.5+.5*cos(time*(d<.5?2:3)+f*tau);
      const len=2+shimmer*12*(.6+u);
      ctx.globalAlpha=shimmer*falloff*(1-u*.54);
      paint(ctx,x-len/2,y,len,.8+u*1.6,d<.5?accent:'#fff3b1');
    }
    ctx.globalAlpha=1;
    for(let i=0;i<8;i++){
      const a=time+i*1.23;
      const x=S-R*1.29+min(w*.12,125)*(i/7-.5)+sin(time)*25;
      const y=D-74+cos(i*.89)*24+cos(a)*5;
      const k=.5+(i*47%9)*.065;
      const flap=sin(time*(i%2?3:4)+i*3.17)*3;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(k,k);
      ctx.rotate(.24*sin(a));
      shape(ctx,[-9,flap-3,-4,flap*.6-2,0,0,4,flap*.6-2,10,flap-4,4,flap*.65,0,2,-5,flap*.6],'#1a244b');
      ctx.restore();
    }
    ctx.restore();
  };
})();
