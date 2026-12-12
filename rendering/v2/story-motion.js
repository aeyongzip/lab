"use strict";

// All positions are computed from the shot clock, so a seek, thumbnail, and
// offline encode sample the same frame. The source artwork is never deformed.
(() => {
  const W=1280, H=720, TAU=2*Math.PI;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  const wrap=(v,n)=>v-n*Math.floor(v/n);
  const coord=v=>Number.isFinite(v)?clamp(v,0,1):.5;

  // Short acceleration and braking intervals with constant speed between them.
  function travel(p){
    const ramp=.18;
    if(p<ramp)return p*p/(2*ramp*(1-ramp));
    if(p>1-ramp)return 1-travel(1-p);
    return (p-ramp*.5)/(1-ramp);
  }
  function crop(frame,screen,focus,amount,t){
    const over=frame-screen, point=frame*focus;
    // At the edge, shorten the camera path rather than losing the subject.
    const inset=screen*Math.min(.095, .5*focus, .5*(1-focus));
    const lo=Math.max(0,point-screen+inset);
    const hi=Math.min(over,point-inset);
    const span=Math.min(hi-lo,amount);
    const target=point-screen*clamp(focus,.32,.68);
    return clamp(target-span/2,lo,hi-span)+span*t;
  }
  function camera(im,ai,p,duration,depth=1){
    const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height;
    const movement=ai.motion;
    const horizontal=movement==="left"||movement==="right";
    const vertical=movement==="up"||movement==="down";
    const zoom=movement==="push"||movement==="pull";
    const forward=movement==="right"||movement==="down"||movement==="push";
    const t=travel(forward?p:1-p);
    const extent=depth*clamp(.031*duration,.055,.245);
    const dx=horizontal?W*extent*.84:0;
    const dy=vertical?H*extent*.9:0;
    const scale=Math.max((W+dx)/iw,(H+dy)/ih)*(zoom?Math.pow(1+extent,t):1);
    const w=Math.max(W,iw*scale), h=Math.max(H,ih*scale);
    return {w,h,x:crop(w,W,coord(ai.x),dx,t),y:crop(h,H,coord(ai.y),dy,t)};
  }
  function plate(c,im,cam){
    c.drawImage(im,-cam.x,-cam.y,cam.w,cam.h);
  }

  function random(seed){
    let value=seed|0;
    return ()=>{
      value=(Math.imul(value,1664525)+1013904223)>>>0;
      return value/4294967296;
    };
  }
  // Models are shared across shots. Only a camera registration and a clock
  // offset vary by seed. No caches retain image bitmaps, scenes or contexts.
  const rng=random(736921);
  const drops=Array.from({length:210},(_,i)=>({
    x:rng(), y:rng(), z:.08+.92*((i*.61803398875)%1),
    angle:rng()*TAU, speed:.72+.56*rng(), brightness:.55+.45*rng()
  }));
  const textures=new Map();
  function texture(id,w,h,draw){
    if(textures.has(id))return textures.get(id);
    const tile=document.createElement("canvas");
    tile.width=w;
    tile.height=h;
    draw(tile.getContext("2d",{willReadFrequently:true}));
    textures.set(id,tile);
    return tile;
  }
  function sprite(id){
    return texture(id,64,64,c=>{
      const gradient=c.createRadialGradient(32,32,0,32,32,32);
      const tint=id==="fireflies"?"#e5ff7d":id==="dust"?"#fff0bd":"#edfbff";
      const hot=id==="fireflies"||id==="stars";
      gradient.addColorStop(0,"#ffffff");
      gradient.addColorStop(hot ? .09 : .3,tint+"f0");
      gradient.addColorStop(hot ? .21 : .65,tint+(hot?"69":"90"));
      gradient.addColorStop(1,tint+"00");
      c.fillStyle=gradient;
      c.fillRect(0,0,64,64);
    });
  }

  // Periodic, four-octave noise lets fog banks cross both edges continuously.
  function mistMap(){
    return texture("mist",512,160,c=>{
      const w=c.canvas.width,h=c.canvas.height;
      const image=c.createImageData(w,h), buffer=image.data;
      const field=new Float32Array(w*h);
      const noise=random(95844);
      const smooth=x=>x*x*(3-2*x);
      for(let octave=0;octave<4;octave++){
        const columns=8<<octave, rows=6<<octave;
        const grid=Float32Array.from({length:columns*(rows+1)},noise);
        for(let y=0;y<h;y++){
          const fy=y*rows/h,row=Math.floor(fy),v=smooth(fy-row);
          for(let x=0;x<w;x++){
            const fx=x*columns/w,col=Math.floor(fx),u=smooth(fx-col);
            const a=row*columns+col,b=row*columns+(col+1)%columns;
            const top=grid[a]*(1-u)+grid[b]*u;
            const bottom=grid[a+columns]*(1-u)+grid[b+columns]*u;
            field[y*w+x]+=(top*(1-v)+bottom*v)*(.52/(1<<octave));
          }
        }
      }
      for(let i=0;i<field.length;i++){
        const fy=Math.floor(i/w)/h;
        const taper=Math.sin(Math.PI*fy)**2;
        buffer[i*4]=221;
        buffer[i*4+1]=232;
        buffer[i*4+2]=240;
        buffer[i*4+3]=255*taper*clamp((field[i]-.26)*1.95,0,1);
      }
      c.putImageData(image,0,0);
    });
  }
  function fog(c,cam,time,offset,wind,near){
    const map=mistMap();
    for(let i=near?2:0;i<(near?3:2);i++){
      const width=1580+330*i, height=360+54*i;
      const x=wrap(offset+time*wind*(11+12*i)-cam.x*(.25+.35*i),width)-width;
      const y=H*(.46+i*.15)-height/2+18*Math.sin(.24*time+i)-cam.y*.09;
      c.globalAlpha=near ? .36 : .29;
      c.drawImage(map,x,y,width,height);
      c.drawImage(map,x+width,y,width,height);
    }
  }

  function atmosphere(c,cam,scene,time,near){
    const effect=scene.ai.effect;
    if(!effect||effect==="none")return;
    const seed=scene.seed>>>0;
    const shift=(seed%65521)*.172;
    const direction=(seed&8)?1:-1;
    const wind=direction*(.58+(seed%1051)/1600);
    if(effect==="mist"){
      fog(c,cam,time,shift,wind,near);
      return;
    }
    const rain=effect==="rain", snow=effect==="snow", dust=effect==="dust";
    const stars=effect==="stars", bugs=effect==="fireflies";
    if(!rain&&!snow&&!dust&&!stars&&!bugs)return;
    if(stars&&near)return;
    const light=rain?null:sprite(effect);
    const count=rain?210:snow?156:bugs?31:dust?76:133;
    const margin=84;
    const gust=Math.sin(.94*time+.03*shift)+.6*Math.sin(1.9*time);
    const fx=cam.w*coord(scene.ai.x)-cam.x, fy=cam.h*coord(scene.ai.y)-cam.y;
    if(rain){
      c.lineCap="round";
      c.strokeStyle="#d5eaff";
    }
    for(let i=0;i<count;i++){
      const d=drops[i], z=d.z;
      if(!stars && (z>.73)!==near)continue;
      const angle=d.angle+shift;
      const speed=time*d.speed;
      const x0=d.x*(W+2*margin)+shift-cam.x*(.15+.96*z);
      const y0=d.y*(H+2*margin)+.31*shift-cam.y*(.15+.96*z);
      let x,y,radius,alpha;
      if(rain){
        const fall=(380+760*z)*d.speed;
        const slope=wind*.19+.028*gust;
        const length=fall*.027;
        x=x0+time*fall*wind*.19+gust*9*z;
        y=y0+time*fall;
        alpha=.12+.28*z;
        c.lineWidth=.62+1.35*z*z;
        x=wrap(x,W+2*margin)-margin;
        y=wrap(y,H+2*margin)-margin;
        c.globalAlpha=alpha*d.brightness;
        c.beginPath();
        c.moveTo(x-slope*length,y-length);
        c.lineTo(x,y);
        c.stroke();
        continue;
      }
      if(stars){
        // Stars remain registered to the far plate, even during a dolly.
        x=wrap(d.x+shift,1)*cam.w-cam.x;
        y=wrap(d.y+shift,1)*cam.h*.63-cam.y;
        const pulse=.5+.5*Math.sin(speed*2.7+angle);
        radius=2.8+6.7*z*z;
        alpha=(.22+.76*pulse)*clamp((.58*H-y)/110,0,1);
      }else{
        if(snow){
          x=x0+speed*wind*(14+37*z)+z*(20*Math.sin(1.3*speed+angle)+14*gust);
          y=y0+speed*(37+102*z)+5*Math.sin(speed*1.1+angle);
          radius=1.5+6.5*z*z;
          alpha=.41+.45*z;
        }else if(dust){
          x=x0+speed*wind*(6+12*z)+Math.sin(angle+.8*speed)*12;
          y=y0-speed*(6+9*z)+Math.cos(angle+.53*speed)*19;
          radius=1.1+4.6*z*z;
          alpha=.18+.36*Math.sin(angle+.92*speed)**2;
        }else{
          x=x0+speed*wind*7+45*Math.sin(.64*speed+angle)+12*Math.cos(1.4*speed);
          y=y0+42*Math.cos(.59*speed+angle)+16*Math.sin(1.24*speed);
          radius=9+14*z;
          alpha=.09+.91*(.5+.5*Math.sin(angle+2.5*speed))**4;
        }
        x=wrap(x,W+2*margin)-margin;
        y=wrap(y,H+2*margin)-margin;
      }
      if(x+radius<0||x-radius>W||y+radius<0||y-radius>H)continue;
      const focusDistance=((x-fx)/190)**2+((y-fy)/145)**2;
      c.globalAlpha=alpha*d.brightness*(.32+.68*Math.min(1,focusDistance));
      c.drawImage(light,x-radius,y-radius,2*radius,2*radius);
    }
  }

  function draw(c,scene,p,theme){
    const phase=clamp(Number.isFinite(p)?p:0,0,1);
    const seconds=Math.max(1/30,scene.end-scene.start||1);
    const cam=camera(scene.image,scene.ai,phase,seconds);
    c.save();
    try{
      c.fillStyle=theme?.paper||"#16161b";
      c.fillRect(0,0,W,H);
      c.imageSmoothingEnabled=theme?.id!=="pixel";
      plate(c,scene.image,cam);
      atmosphere(c,cam,scene,phase*seconds,false);
      c.globalAlpha=1;
      if(scene.foreground){
        plate(c,scene.foreground,camera(scene.foreground,scene.ai,phase,seconds,1.22));
      }
      atmosphere(c,cam,scene,phase*seconds,true);
    }finally{
      c.restore();
    }
  }
  window.storyMotion={draw};
})();
