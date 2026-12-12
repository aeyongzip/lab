/* Original optical assembly and chalkboard illustrations for the longform studio. */
"use strict";
(() => {
  window.longformArt ??= {};
  const { PI, sin, cos } = Math;
  const turn = 2 * PI;
  const cache = new WeakMap();

  function surface(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d");
  }

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function ramp(gradient, colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  function radial(c, x, y, r, colors) {
    return ramp(c.createRadialGradient(x, y, 0, x, y, r), colors);
  }

  function stroke(c, color, thickness) {
    c.strokeStyle = color;
    c.lineWidth = thickness;
    c.stroke();
  }

  function line(c, x, y, a, b, color, thickness = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    stroke(c, color, thickness);
  }

  function oval(c, x, y, rx, ry, color, thickness = 0, start = 0, end = turn) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, start, end);
    if (thickness) stroke(c, color, thickness);
    else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function grain(c, rng, strength) {
    const { width, height } = c.canvas;
    const pixels = c.getImageData(0, 0, width, height);
    const d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const tint = (rng() - .5) * strength;
      d[i] += tint;
      d[i + 1] += tint;
      d[i + 2] += tint;
    }
    c.putImageData(pixels, 0, 0);
  }

  // Cache static paper and machined or chalked components independently of time.
  function scene(ctx, { width:w, height:h, centered, accent }, type, build) {
    const key = [w, h, centered, accent, type].join("/");
    let s = cache.get(ctx);
    if (s?.key !== key) {
      const wide = w > h;
      const tall = w < h;
      const x = w * (wide && !centered ? .713 : .5);
      const y = h * (wide || centered ? .5 : tall ? .635 : .655);
      const scale = centered
        ? (wide ? w / 1230 : tall ? w / 844 : w / 1210)
        : (wide ? w / 2280 : tall ? w / 1160 : w / 1200);
      s = { key, x, y, scale, w, h, tall, wide, centered, accent,
        bg: surface(w, h), rng: random(997) };
      build(s);
      cache.set(ctx, s);
    }
    ctx.save();
    ctx.drawImage(s.bg.canvas, 0, 0);
    ctx.translate(s.x, s.y);
    ctx.scale(s.scale, s.scale);
    return s;
  }

  const cyan = "#86e8ff";
  const steel = "#538cca";
  const axis = .445;

  function glass(c, x, r) {
    const a = r * axis;
    const fill = ramp(c.createLinearGradient(x-a, -r, x+a, r),
      ["#e0ffff", "#4cbcf7dd", "#142e7799", "#2461e5bb", "#8e72fdcc", "#7bf8ff"]);
    oval(c, x, 0, a, r, fill);
    oval(c, x, 0, a, r, "#8af6ff", 3);
    oval(c, x, 0, a*.86, r*.94, "#efffff", 4, 3.27, 4.85);
    oval(c, x, 0, a*.78, r*.91, "#a6f2ffb0", 9, .51, 1.70);
    oval(c, x-a*.41, -r*.62, 8, r*.14, "#ddffffba");
    oval(c, x+a*.45, r*.34, 5, 9, "#ffffffad");
  }

  function barrel(r, depth, aperture, kind, accent) {
    const c = surface(396, 400);
    c.translate(150, 200);
    const a = r * axis;
    const b = aperture * axis;
    const glassy = kind === "glass";
    const toothed = kind === "grip";
    const shell = ramp(c.createLinearGradient(0, -r, 0, r),
      ["#3159a6", "#9bdafa", "#2e5ba0", "#0f397a", "#174683", "#081941", "#1e4f98", "#7bcde8", "#091c4d"]);
    // The two visible half ellipses are joined by the cylindrical outside wall.
    c.beginPath();
    c.ellipse(depth, 0, a, r, 0, -PI/2, PI/2);
    c.ellipse(0, 0, a, r, 0, PI/2, PI*1.5);
    c.closePath();
    c.fillStyle = shell;
    c.fill();
    stroke(c, cyan, 1.6);
    if (toothed) {
      for (let i = -43; i <= 43; i++) {
        const t = i * PI/88;
        const x = a*cos(t);
        const y = r*sin(t);
        line(c, x+14, y, x+depth-14, y, "#061641", 3);
        line(c, x+14, y+1.4, x+depth-14, y+1.4, "#85dbffb3", 1.3);
      }
    }
    for (const pos of [3, 8, depth-7, depth-2]) {
      oval(c, pos, 0, a, r, "#082355", 3.6, -PI/2, PI/2);
      oval(c, pos+1.5, 0, a, r, "#bcf6ff", 1, -PI/2, PI/2);
    }
    if (kind === "mount") oval(c, depth*.5, 0, a, r, accent, 7, -PI/2, PI/2);

    // Recessed optical cavity and the beveled inner rim.
    oval(c, 0, 0, a, r, "#061b46");
    oval(c, depth*.22, 0, b, aperture, glassy ? "#0b345e" : "#0a2658");
    if (kind === "iris") {
      c.save();
      c.scale(axis, 1);
      for (let i = 0; i < 9; i++) {
        c.rotate(turn/9);
        c.beginPath();
        c.moveTo(37, 0);
        c.lineTo(aperture*.7, -aperture*.74);
        c.lineTo(aperture*1.04, -.23*aperture);
        c.lineTo(37*cos(turn/9), 37*sin(turn/9));
        c.closePath();
        c.fillStyle = "#3566a0";
        c.fill();
        stroke(c, "#9ac7ff", 1.6);
      }
      c.restore();
    } else if (glassy || toothed) {
      glass(c, 0, aperture*.985);
    }
    const front = ramp(c.createLinearGradient(-a, -r, a, r), ["#bcfaff","#2a60a0","#0c2b69","#72bcf2","#1b3474"]);
    c.beginPath();
    c.ellipse(0, 0, a, r, 0, 0, turn);
    c.ellipse(0, 0, b, aperture, 0, 0, turn);
    c.fillStyle = front;
    c.fill("evenodd");
    for (const radius of [r, r-5, aperture+4, aperture]) {
      oval(c, 0, 0, radius*axis, radius, cyan, radius === r ? 2.5 : 1.3);
    }
    if (r - aperture > 25) {
      for (let i = 0; i < 80; i++) {
        const t = turn*i/80;
        const size = i%5 === 0 ? 17 : 11;
        line(c, (r-7)*axis*cos(t), (r-7)*sin(t), (r-size)*axis*cos(t), (r-size)*sin(t), "#d4ffff", 1.6);
      }
    }
    if (kind === "mount" || kind === "iris") {
      for (let i=0; i<6; i++) {
        const radius = (r+aperture)/2;
        const x = radius*axis*cos(i*turn/6);
        const y = radius*sin(i*turn/6);
        oval(c, x, y, 4, 7, "#092252");
        line(c, x, y-5, x, y+5, steel, 2);
      }
    }
    return c.canvas;
  }

  function bluePrint(s) {
    const { bg:c, w, h, x, y, scale, rng, accent, tall, centered } = s;
    c.fillStyle = radial(c, x, y, scale*850, ["#175fb0", "#123e89", "#071d52", "#07183f"]);
    c.fillRect(0, 0, w, h);
    const pitch = Math.max(16, Math.round(scale*24));
    for (let i = 0; i <= w/pitch; i++) line(c, i*pitch, 0, i*pitch, h, i%5 ? "#75dbff14" : "#75dbff35");
    for (let i = 0; i <= h/pitch; i++) line(c, 0, i*pitch, w, i*pitch, i%5 ? "#75dbff14" : "#75dbff35");
    for (const px of [w*.04, w*.96]) {
      for (const py of [h*.065,h*.935]) {
        line(c, px-8,py,px+8,py,cyan,1.3);
        line(c, px,py-8,px,py+8,cyan,1.3);
      }
    }
    grain(c, rng, 9);
    s.angle = tall && centered ? -1.18 : tall ? -.48 : -.19;
    s.parts = [
      [-186,-426,164,91,111,"grip"],
      [-95,-215,146,26,127,"glass"],
      [-69,-56,142,43,104,"iris"],
      [-26,107,122,27,110,"glass"],
      [1,276,134,76,91,"mount"]
    ].map(([a,b,r,d,hole,kind]) => ({ a,b,r,img:barrel(r,d,hole,kind,accent) }));
  }

  function light(c, accent, p) {
    c.save();
    c.globalAlpha = .58 + .2*sin(turn*p);
    c.globalCompositeOperation = "lighter";
    for (let i=-2; i<=2; i++) {
      c.beginPath();
      c.moveTo(-554, i*41);
      c.lineTo(-195, i*41);
      c.lineTo(0, i*18);
      c.lineTo(227, i*25);
      c.lineTo(460, 0);
      c.lineTo(550, -i*10);
      stroke(c, accent+"4d", 6);
      stroke(c, accent, 1.7);
      c.setLineDash([35,240]);
      c.lineDashOffset = -p*275*6;
      stroke(c, "#fff9eb", 3);
      c.setLineDash([]);
    }
    oval(c, 460, 0, 42, 42, radial(c,460,0,42, ["#fff",accent+"88",accent+"00"]));
    c.restore();
  }

  window.longformArt["lens-blueprint"] = (c, options) => {
    const s = scene(c, options, "blue", bluePrint);
    const { p, accent } = options;
    const spread = .5-.5*cos(turn*p);
    const expansion = .19+.81*(1-(1-spread)**2);
    c.rotate(s.angle);
    c.setLineDash([12,9]);
    for (const height of [-107, 0, 107]) line(c,-539,height,535,height,"#78ebffb5",1.3);
    c.setLineDash([]);
    for (let i=s.parts.length-1; i>=0; i--) {
      const part = s.parts[i];
      const pos = part.a + (part.b-part.a)*expansion;
      c.drawImage(part.img, pos-150, -200);
      if (i%2 === 0 || expansion > .6) {
        c.save();
        c.globalAlpha = i%2 === 0 ? 1 : Math.min(1,(expansion-.6)*4);
        const side = i%2 ? 1 : -1;
        line(c,pos,side*(part.r+6),pos,side*208,cyan,1.4);
        line(c,pos,side*208,pos+29,side*230,cyan,1.4);
        oval(c,pos,side*(part.r+6),3,3,accent);
        c.translate(pos+49, side*230);
        c.rotate(-s.angle);
        oval(c,0,0,19,19,"#0b2b66");
        oval(c,0,0,19,19,cyan,1.4);
        c.fillStyle = "#d6ffff";
        c.font = "bold 20px monospace";
        c.textAlign = "center";
        c.fillText("0"+(i+1),0,7);
        c.restore();
      }
    }
    const left = s.parts[0].a + (s.parts[0].b-s.parts[0].a)*expansion - 108;
    for (const d of [-164,164]) {
      line(c,left-9,d,left+48,d,cyan);
      line(c,left,d,left+5,d*.91,cyan,2);
      line(c,left,d,left-5,d*.91,cyan,2);
    }
    line(c,left,-164,left,164,cyan,1.4);
    light(c, accent, p);
    c.restore();
  };

  const chalk = "#fffae2";

  // Short broken segments keep the edges soft without per-frame noise flicker.
  function mark(c,rng,x,y,xx,yy,color,weight=2) {
    const len = Math.hypot(xx-x,yy-y);
    const n = Math.ceil(len/6);
    for (let i=0; i<n; i++) {
      const a = i/n;
      const b = (i+1)/n;
      line(c,x+(xx-x)*a,y+(yy-y)*a,x+(xx-x)*b+rng(),y+(yy-y)*b+rng(),color,weight*(.56+rng()*.8));
    }
  }

  function roughRing(c,rng,rx,ry,color,weight=2) {
    for (let i=0; i<2; i++) {
      const count = Math.round(rx*1.5);
      let x = rx;
      let y = 0;
      for(let j=1; j<=count; j++) {
        const t = j/count*turn;
        const xx = (rx+rng()*3-1.5)*cos(t);
        const yy = (ry+rng()*3-1.5)*sin(t);
        if (rng()>.11) line(c,x,y,xx,yy,color,weight*rng()+.55);
        x=xx;
        y=yy;
      }
    }
  }

  function body(r,kind,rng,accent) {
    const c = surface(400,400);
    c.translate(200,200);
    c.lineCap = "round";
    const sun = kind === "sun";
    const saturn = kind === "saturn";
    const fill = {
      sun: ["#fff9b0",accent,"#ee7336"],
      earth: ["#66ccea","#2789aa","#144861"],
      saturn: ["#ffe197","#f19059","#b94d29"],
      moon: ["#fffefa","#bdc7b3","#607777"],
      mars: ["#ffbd8e","#ef6751","#994445"]
    }[kind];
    if (sun) {
      oval(c,0,0,193,193,radial(c,0,0,193,[accent+"da",accent+"55",accent+"00"]));
      for (let i=0;i<46;i++) {
        const t = i/46*turn;
        const width = (i%2 ? 130 : 154)+rng()*10;
        mark(c,rng,108*cos(t),108*sin(t),width*cos(t),width*sin(t),i%3?accent:chalk,3.3);
      }
    }
    if (saturn) {
      c.rotate(-.37);
      for (let i=0;i<7;i++) oval(c,0,0,96+i*6,23+i*1.3,i%3?chalk:"#ffac6c",i%3?2:4);
    }
    oval(c,0,0,r,r,radial(c,-r*.34,-r*.4,r*1.5,fill));
    c.save();
    c.clip();
    if (kind === "earth") {
      for (const coastline of [
        [-65,-43,-23,-64,0,-47,-12,-24,-24,-18,-29,-7,-8,1,9,12,1,29,-18,48,-22,62,-32,30,-40,6,-34,-3,-54,-11],
        [19,-69,29,-44,10,-39,14,-25,34,-31,52,-25,38,-20,14,-13,10,6,23,12,31,40,42,29,55,12,68,9,61,-55]
      ]) {
        c.beginPath();
        for (let i=0;i<coastline.length;i+=2) c.lineTo(coastline[i],coastline[i+1]);
        c.fillStyle="#99d688";
        c.fill();
        stroke(c,"#d0eca6",1.6);
      }
      for (const y of [-41,-18,21,38]) {
        mark(c,rng,-56,y, -25,y+2, "#f7ffd694",3.6);
        mark(c,rng,18,y+3,46,y+7, "#f7ffd6aa",3.6);
      }
    }
    if (saturn) {
      for (let j=-49;j<62;j+=15) oval(c,0,j,88,17,j%2?"#ffedb2c2":"#833c3550",rng()*6+2,0,PI);
    }
    // Interior chalk strokes and paper tooth.
    for(let i=0;i<r*5;i++) {
      const x = (rng()*2-1)*r;
      const y = (rng()*2-1)*r;
      line(c,x,y,x+25,y-13,i%3?"#f5fff841":"#082f3523",rng()*2.3);
    }
    for(let i=0;i<r*r*.6;i++){
      c.fillStyle = i%2 ? "#fffded73" : "#26403277";
      c.fillRect((rng()*2-1)*r,(rng()*2-1)*r,1.5,1.5);
    }
    c.restore();
    roughRing(c,rng,r,r,chalk,2.6);
    if(saturn) {
      for(let i=0;i<7;i++) oval(c,0,0,96+i*6,23+i*1.3,i%3?chalk:"#ffac6c",i%3?2:4,0,PI);
    }
    return c.canvas;
  }

  function chalkBoard(s) {
    const { bg:c, w,h,x,y,scale,rng,tall,centered,accent } = s;
    s.angle = tall && centered ? -1.2 : tall ? -.35 : -.19;
    c.fillStyle = radial(c,x,y,scale*890,["#316655","#174c41","#0d3733","#052828"]);
    c.fillRect(0,0,w,h);
    c.lineCap = "round";
    for(let i=0;i<1000;i++) {
      const x0 = rng()*w;
      const y0 = rng()*h;
      line(c,x0,y0,x0+180,y0+rng()*65-48,i%4?"#a4c69705":"#05393410",rng()*23);
    }
    grain(c,rng,29);
    c.translate(x,y);
    c.scale(scale,scale);
    c.rotate(s.angle);
    for(let i=0;i<260;i++) {
      const x = rng()*1150-575;
      const y = rng()*602-301;
      if (i%14===0) {
        const n = 5+rng()*8;
        mark(c,rng,x-n,y,x+n,y,"#ffeeb7be",2);
        mark(c,rng,x,y-n,x,y+n,"#ffeeb7be",2);
      } else oval(c,x,y,rng()*1.7,rng()*1.7,"#fdffcfb8");
    }
    s.orbits = [
      [220,133,1.12,2.45,body(23,"mars",rng,accent)],
      [333,195,2.12,1.7,body(62,"earth",rng,accent)],
      [451,251,-.84,1.68,body(65,"saturn",rng,accent)]
    ];
    s.sun = body(94,"sun",rng,accent);
    s.moon = body(14,"moon",rng,accent);
    for(const [rx,ry] of s.orbits) roughRing(c,rng,rx,ry,"#eaffdc99",1.9);
    for(const [rx,ry,t] of [[335,195,5.54],[451,251,2.06],[220,133,.32]]) {
      c.save();
      c.translate(rx*cos(t),ry*sin(t));
      c.rotate(Math.atan2(ry*cos(t),-rx*sin(t)));
      mark(c,rng,0,0,-21,-10,chalk,3.6);
      mark(c,rng,0,0,-22,10,chalk,3.6);
      c.restore();
    }
  }

  window.longformArt["chalk-orbit"] = (c,options) => {
    const s = scene(c,options,"chalk",chalkBoard);
    const { p,accent } = options;
    c.rotate(s.angle);
    c.save();
    c.rotate(p*turn/23);
    const pulse = 1+.024*sin(2*p*turn);
    c.scale(pulse,pulse);
    c.drawImage(s.sun,-200,-200);
    c.restore();
    for(const [rx,ry,start,speed,art] of s.orbits) {
      const t = start+p*speed;
      const x = rx*cos(t);
      const y = ry*sin(t);
      c.setLineDash([6,5]);
      oval(c,0,0,rx,ry,accent,4,t-.71,t);
      c.setLineDash([]);
      c.save();
      c.translate(x,y);
      if (rx === 333) {
        c.setLineDash([5,5]);
        oval(c,0,0,100,88,"#ffffffbd",2.3);
        c.setLineDash([]);
        c.drawImage(s.moon,100*cos(turn*p)-200,88*sin(turn*p)-200);
      }
      c.rotate(-s.angle);
      c.drawImage(art,-200,-200);
      c.restore();
    }
    c.restore();
  };
})();
