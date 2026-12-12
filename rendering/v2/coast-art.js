/* Two coastal travel studies. Each canvas keeps just its current set of painted layers. */
"use strict";

(() => {
  const registry = window.longformArt ??= {};
  const cache = new WeakMap();
  const { sin, cos, PI } = Math;
  const tau = PI * 2;

  function random(seed) {
    return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  }

  function layer(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext("2d");
  }

  function gradient(paint, ...colors) {
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function shape(c, color, points, weight = 0) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (weight) {
      c.strokeStyle = color;
      c.lineWidth = weight;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function oval(c, x, y, rx, ry, color, tilt = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, tilt, 0, tau);
    c.fillStyle = color;
    c.fill();
  }

  // Vary the edge of each transparent wash while retaining the artist's key vertices.
  function wash(c, rand, color, points, scatter = 3, coats = 4) {
    c.save();
    c.globalAlpha *= 1.65 / coats;
    for (let k = 0; k < coats; k++) {
      const outline = [];
      for (let i = 0; i < points.length; i += 2) {
        const x = points[i], y = points[i + 1];
        const dx = points[(i + 2) % points.length] - x;
        const dy = points[(i + 3) % points.length] - y;
        const steps = Math.ceil(Math.hypot(dx, dy) / Math.max(3, scatter * 0.75));
        for (let j = 0; j < steps; j++) {
          outline.push(x + dx * j / steps + (rand() - .5) * scatter,
            y + dy * j / steps + (rand() - .5) * scatter);
        }
      }
      shape(c, color, outline);
    }
    c.restore();
  }

  function paper(c, rand, strength, bleed) {
    const { width: w, height: h } = c.canvas;
    const raster = c.getImageData(0, 0, w, h);
    const data = raster.data;
    const src = bleed ? data.slice() : data;
    for (let y = 0; y < h; y++) {
      let grain = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const neighbor = bleed && x > 0 && y > 0 && x < w - 1 && y < h - 1
          ? i + (Math.round(rand() * 2 - 1) + w * Math.round(rand() * 2 - 1)) * 4 : i;
        grain = grain * .38 + (rand() + rand() - 1) * strength;
        for (let ch = 0; ch < 3; ch++) {
          data[i + ch] = src[i + ch] * .74 + src[neighbor + ch] * .26 + grain;
        }
      }
    }
    c.putImageData(raster, 0, 0);
  }

  function paintBay(s) {
    const { w, h, x, sea, k, accent, centered, wide } = s;
    const c = layer(w, h);
    const r = random(6015);
    const paint = (...args) => wash(c, r, ...args);
    const choose = a => a[Math.floor(r() * a.length)];
    rect(c, 0, 0, w, h, gradient(c.createLinearGradient(0, 0, 0, sea), "#9cd4dc", "#f2efdc", "#fff1cf"));
    for (let i = 0; i < 60; i++) {
      const a = r() * w, b = r() * sea * .55;
      const rad = 50 + r() * 230;
      paint(choose(["#2286b01b","#fffae725","#fffbe524","#356dae10"]), [
        a-rad,b+25,a-rad*.65,b-20,a-rad*.2,b-33,a,b-60,a+rad*.65,b-44,
        a+rad,b-4,a+rad*.55,b+19,a,b+7
      ], 22);
    }
    // Granulating distant headlands.
    for (let i = 0; i < 3; i++) {
      const crest = [-5,sea+12];
      for (let u = -5; u <= w + 35; u += 30) {
        const slope = .45 * cos(u / w * 7 + i) + .21 * sin(u * .03 + i) + .16 * r();
        crest.push(u, sea - (110 - i * 41) * k * (1 + slope));
      }
      paint(["#8aabb84f","#468a9b66","#28829299"][i], crest.concat([w+5,sea+12]), 11);
    }
    rect(c, 0, sea, w, h-sea, gradient(c.createLinearGradient(0, sea, 0, h), "#b7ded3","#5ab4b6","#458faa"));
    for (let i = 0; i < 720; i++) {
      const u = r() * w, v = sea + r() * (h - sea);
      const length = r() * 115 + 15;
      const d = 2 + (v-sea)/(h-sea)*r()*24;
      paint(choose(["#fffcd957","#20759351","#388f9555","#f6f1c94a","#16658833"]), [
        u-length,v,u-length*.25,v-d*.45,u+length*.4,v-d,u+length,v+1,u+length*.25,v+d*.4
      ], d*.4+2, 3);
    }
    c.save();
    c.translate(x, sea);
    c.scale(k, k);
    // Copper and ultramarine reflections gather around the foot of the beacon.
    for (let i = 0; i < 530; i++) {
      const u = r() * 620 - 150, v = 10 + r() ** 2 * (u > 0 ? 113 : 92);
      const len = r() * 48 + 4;
      shape(c, choose(["#14577159","#e3ad6f5f","#fef5d372","#2a736987"]), [u-len,v,u+len,v+1], 1+r()*6);
    }
    function foliage(u, v, size) {
      for (let j = 0; j < 34; j++) {
        const a = u + (r() - .5) * size;
        const b = v - r() * size * .68;
        oval(c, a, b, size * .21, size * .14,
          choose(["#17606686","#6a914583","#c7b24496","#3f784393"]), r()*PI);
      }
    }
    paint("#7e9262",[-150,0,-100,-36,-68,-71,-15,-98,62,-113,115,-133,178,-112,268,-136,500,-155,550,0],13);
    for (let j = 0; j < 46; j++) {
      const u = 44 + r()*413, base = -70 - r()*44;
      if (j%4 === 0) {
        paint("#205856",[u-9,base,u-10,base-36,u-3,base-90-r()*46,u+9,base-33,u+6,base],9);
      } else foliage(u, base, 38+r()*38);
    }
    function cottage(u, v, z) {
      c.save();
      c.translate(u, v);
      c.scale(z,z);
      paint(choose(["#fff7d5","#fffdf0","#ffd196"]),[-31,0,-31,-37,-17,-55,32,-31,31,0],2);
      paint("#527786",[1,0,1,-32,34,-35,32,0],3);
      paint(choose(["#a95038","#de732f","#d6974d",accent]),[-18,-55,21,-57,40,-35,1,-32]);
      shape(c,"#824632",[-36,-35,-18,-56,2,-34,38,-36],2);
      shape(c,"#fff6d8",[18,-51,18,-63],6);
      for (let m = 0; m < 4; m++) {
        rect(c,-24+m*13,-26+r()*3,5,9,"#265065");
        rect(c,-21+m*13,-11,6,12,"#365361");
      }
      c.restore();
    }
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) cottage(69+row*23+i*65,-89+row*46+r()*20,.86+r()*.6);
    }
    for (let i = 0; i < 29; i++) foliage(30+r()*429,12-r()*66,16+r()*31);
    // Fresnel lantern, balcony, tiled roof and irregular masonry.
    paint("#fffbe9",[-43,-67,-25,-239,23,-239,42,-68],3,3);
    paint("#fff8e9",[-42,-70,-25,-239,9,-235,12,-68]);
    paint("#3f7783ad",[8,-235,23,-239,40,-68,15,-74]);
    paint(accent,[-31,-187,29,-185,32,-156,-34,-157]);
    paint("#35657788",[11,-185,29,-185,32,-156,13,-155]);
    paint("#214959",[-38,-249,38,-249,29,-232,-28,-231]);
    paint("#f9e5a4",[-20,-251,-19,-284,20,-284,21,-251]);
    for(let i = -2; i <= 2; i++) shape(c,"#27444b",[i*10,-247,i*10,-286],2.6);
    paint(accent,[-27,-284,0,-304,28,-286]);
    shape(c,"#284851",[-29,-284,28,-284],3);
    shape(c,"#264452",[0,-302,0,-321],2);
    shape(c,"#284851",[-37,-246,-37,-263,37,-263,37,-246],2);
    for (let i = -4; i <= 4; i++) shape(c,"#284851",[i*8,-247,i*8,-262],1.4);
    for (const y of [-220,-142,-104]) paint("#1f4c5f",[-8,y,-1,y-1,0,y+13,-9,y+13]);
    for(let i=0;i<25;i++) {
      const u=r()*44-22, v=-213+r()*130;
      shape(c, "#966b4738", [u,v,u+4+r()*5,v], 2);
    }
    cottage(-45,-41,1.05);
    for (let i = 0; i < 52; i++) {
      const u = -179 + i*13;
      const v = Math.min(0, -61 + Math.abs(u)*.34) + r()*19;
      paint(choose(["#24495d","#487076","#998975","#e49c5f"]), [
        u,v+4,u+8,v-15,u+31,v-19,u+49,v+13,u+16,14,u-10,12
      ],7);
      shape(c,"#fff4ce87",[u+5,v-11,u+17,v-17,u+24,v-18],3);
    }
    for(let i=0;i<14;i++) foliage(-111+r()*157,-18-r()*29,12+r()*25);
    c.restore();
    if (!centered) {
      const veil = wide ? c.createLinearGradient(0,0,w*.59,0) : c.createLinearGradient(0,0,0,h*.51);
      rect(c,0,0,w,h,gradient(veil,"#fff8e8e3","#fff9e9af","#fff9e900"));
    }
    paper(c,r,20,true);
    return c.canvas;
  }

  function bay(c,s,p) {
    const {w,h,sea,k,accent,wide,centered,x} = s;
    if (!s.sky) s.sky = paintBay(s);
    c.drawImage(s.sky,0,0);
    const r = random(203);
    const t = p*tau;
    for (let i=0;i<220;i++) {
      const u=r()*w, v=sea+16+r()*(h-sea-16), phase=t*(i%3+1)+u*.2;
      c.globalAlpha=.25+.24*sin(phase);
      const length=(5+22*r())*(1+.32*cos(phase));
      shape(c,"#fffad5",[u-length,v,u+length,v+1],1+r()*2);
    }
    c.globalAlpha=1;
    for (let i=0;i<6;i++) {
      const u=x+(-286+181*p+r()*119)*k, v=sea-(171+(i%3)*28+r()*49)*k+sin(t+i)*8;
      const lift=(sin(t*2+i*3)*6-3)*k, a=(9+r()*8)*k;
      shape(c,"#31545e",[u-a,v+lift,u-a*.4,v-3*k,u,v,u+a*.4,v-4*k,u+a,v+lift],1.9*k);
    }
    const bx = w * ((wide && !centered ? .413 : .183) + p * (wide ? .229 : .253));
    const by = sea+(h-sea)*.54+3*k*sin(t*2);
    c.save();
    c.translate(bx,by);
    c.scale(k,k);
    for(let i=0;i<50;i++) {
      const u=r()*119-60, v=9+r()*68;
      shape(c,i%4===0?"#28668399":"#fef8d896",[u-15+5*sin(t*2+i),v,u+20,v],1+r()*3);
    }
    c.rotate(.025*sin(t*2));
    shape(c,"#faf6ce",[-66,0,-142,2,-48,-4,73,1,-20,5]);
    shape(c,"#183c4c",[-71,-21,-27,-15,64,-25,43,-3,12,1,-58,-2]);
    shape(c,accent,[-68,-20,-22,-14,63,-23],4);
    shape(c,"#34444a",[-6,-16,-6,-163],3);
    shape(c,accent,[-6,-164,-32,-162+sin(t*3)*3,-7,-153]);
    shape(c,"#fffdf1",[-10,-152,-11,-29,-75,-40,-53,-99]);
    shape(c,"#fff4dc",[-2,-139,13,-122,54,-39,-2,-26]);
    shape(c,"#cc8f605c",[-10,-152,-11,-29,-28,-39]);
    shape(c,accent,[-2,-52,44,-60,49,-49,-2,-40]);
    shape(c,"#6b7164",[-71,-21,-7,-158,64,-25],1);
    c.restore();
  }

  function branch(c, r, x, y, angle, length, depth, color) {
    const u=x+length*cos(angle), v=y+length*sin(angle);
    const weight=Math.max(1,length*.135);
    shape(c,color,[x,y,u,v],weight);
    oval(c,u,v,weight*.55,weight*.55,color);
    if (depth) {
      branch(c,r,u,v,angle+(r()-.47)*.64,length*.81,depth-1,color);
      branch(c,r,u,v,angle-.38-r()*.58,length*.62,depth-1,color);
      if (depth%2) branch(c,r,u,v,angle+.42+r()*.45,length*.58,depth-1,color);
    } else {
      for(let i=-2;i<=2;i++) {
        const a=angle+i*.63;
        oval(c,u+cos(a)*10,v+sin(a)*10,13,3.4,color,a);
      }
    }
  }

  function reed(c,x,y,a,size,color) {
    c.save();
    c.translate(x,y);
    c.rotate(a);
    c.scale(size,size);
    shape(c,color,[0,0,-9,-52,-6,-97,4,-132],2);
    for(let i=0;i<12;i++) {
      const v=-21-i*9;
      const u=-9*sin(-v*.025);
      const q=(12-i)*1.7+2;
      oval(c,u-q*.7,v-5,q,4,color,.55);
      oval(c,u+q*.7,v-7,q,4,color,-.67);
    }
    c.restore();
  }

  function paperNight(s) {
    const {w,h,x,sea,k,accent,wide,centered}=s;
    const r=random(704);
    const c=layer(w,h);
    const moonY=sea-250*k;
    const dark="#18142b", black="#100d20";
    rect(c,0,0,w,h,gradient(c.createLinearGradient(0,sea-570*k,0,sea),"#241635","#692947","#d3583f",accent));
    for(let i=0;i<150;i++) oval(c,r()*w,r()*sea,1+r(),1.1,"#fff5ba83");
    // The warm paper disc stays still while the banks travel at different speeds.
    const halo=gradient(c.createRadialGradient(x,moonY,109*k,x,moonY,355*k),"#ffc463ce","#ffac562d","#ff8e3800");
    rect(c,0,0,w,sea,halo);
    oval(c,x,moonY,164*k,164*k,"#fff0ab");
    for(let i=0;i<15;i++) {
      const u=r()*w,v=moonY+r()*227*k,d=k*(60+260*r());
      shape(c,"#f693454c",[u-d,v,u-d*.34,v-7,u-d*.21,v-13,u+d*.3,v-8,u+d,v+3]);
    }
    for(let i=0;i<3;i++) {
      const points=[-5,sea];
      for(let u=-5;u<w+20;u+=15) {
        const d=1-cos((u-x)/k/113+i*.5);
        points.push(u,sea-k*(100-i*34+(45-i*10)*d+15*sin(u*.024+i)+r()*8));
      }
      shape(c,["#c96141","#9a4142","#692840"][i],points.concat([w+8,sea]));
    }
    rect(c,0,sea,w,h-sea,gradient(c.createLinearGradient(0,sea,0,h),"#e08550","#82354d","#30213e"));
    for(let i=0;i<300;i++) {
      const u=r()*w,v=sea+r()*(h-sea),l=r()*65;
      shape(c,"#54204435",[u-l,v,u+l,v],r()*3);
    }
    paper(c,r,9,false);
    s.sky=c.canvas;

    const mid=layer(w+160,h);
    mid.translate(80,0);
    const plum="#42203b";
    for(let j=0;j<2;j++) {
      mid.save();
      mid.translate(x+(j ? 276 : -322)*k,sea);
      mid.scale(j ? k : -k,k);
      shape(mid,plum,[-154,0,-123,-20,-91,-28,-66,-62,11,-85,97,-66,145,-47,460,-62,1350,0]);
      for(let i=0;i<11;i++) {
        const u=53+i*32;
        branch(mid,r,u,-20,-1.66,20+r()*29,3,plum);
      }
      // Stacked roofs pierced by amber windows.
      const levels=j ? 3 : 2;
      rect(mid,-28,-101,56,55,plum);
      for(let i=0;i<levels;i++) {
        const b=-92-36*i,d=57-i*9;
        rect(mid,-d*.51,b-27,d*1.02,29,plum);
        for(let f=-1;f<=1;f++) rect(mid,f*10-2,b-16,4,10,"#ffc16c");
        shape(mid,plum,[-d,b-34,-d*.75,b-28,-d*.38,b-33,0,b-52,d*.38,b-33,d*.75,b-28,d,b-34,d*.77,b-17,-d*.77,b-17]);
      }
      rect(mid,-1,-132-36*levels,2,44,plum);
      oval(mid,0,-124-36*levels,4,5,plum);
      mid.restore();
    }
    s.middle=mid.canvas;

    const front=layer(w+180,h);
    front.translate(90,0);
    for(let j=0;j<2;j++) {
      front.save();
      front.translate(j?w:0,h);
      const bankScale = !wide ? .7 : !centered && j ? .55 : 1;
      front.scale((j ? -k : k)*bankScale,k);
      const tall=h/k;
      const a=wide && !centered && !j;
      const d=a ? -68 : 0;
      shape(front,dark,[-150,0,-133,-tall,98+d,-tall,90+d,-tall+137,52+d,-tall*.63,74+d,-tall*.48,39+d,-tall*.23,100+d,0]);
      for(let i=0;i<7;i++) {
        branch(front,r,54+d,-tall+26*i,-.53+r()*.42,51+r()*42,4,black);
      }
      branch(front,r,40+d,-tall+331,-1.16,66,5,black);
      shape(front,black,[-150,0,-130,-217,71,-138,101,-73,179,-66,339,-12,620,2]);
      for(let i=0;i<34;i++) {
        const u=45+r()*243,v=-124+u*.46;
        reed(front,u,v,r()*.95-.18,(.48+r()*.65)*(1.2-u*.002),i%5 ? black : dark);
      }
      front.restore();
    }
    front.fillStyle=black;
    front.fillRect(-90,h-7,w+180,10);
    s.foreground=front.canvas;
  }

  function boat(c, accent, t) {
    const ink="#1b1025";
    c.save();
    c.rotate(.012*sin(2*t));
    shape(c,ink,[-172,-40,-128,-27,-73,-19,72,-20,130,-27,157,-43,143,-17,107,-3,47,0,-106,-4,-142,-16]);
    // A cabin with a scalloped roof and a suspended, rocking lamp.
    rect(c,-107,-79,6,63,ink);
    rect(c,-18,-79,6,66,ink);
    shape(c,ink,[-128,-89,-110,-84,-87,-95,-68,-101,-43,-97,-8,-85,9,-88,-6,-73,-119,-73]);
    c.save();
    c.translate(-62,-84);
    c.rotate(.09*sin(t*2+.9));
    rect(c,-1,0,2,29,ink);
    const lamp=gradient(c.createRadialGradient(0,34,11,0,34,57),"#ffbe55d9","#ffb34751","#ffae4100");
    rect(c,-60,-21,120,120,lamp);
    oval(c,0,35,13,15,"#fff6be");
    shape(c,accent,[-7,21,-11,31,-11,40,-6,47],2);
    shape(c,accent,[7,21,11,31,11,40,6,47],2);
    rect(c,-7,19,14,4,ink);
    rect(c,-7,48,14,3,ink);
    rect(c,-1,51,2,9,ink);
    c.restore();
    // The ferryman leans into the pole. Hands stay fixed on the rotating shaft.
    const lean=sin(t*2);
    const ax=69+lean*10,ay=-86+3*cos(t*2);
    const angle=.28+.43*lean;
    const shaft=(distance) => [ax-distance*sin(angle),ay+distance*cos(angle)];
    const sx=42+lean*6;
    shape(c,ink,[28,-18,34,-57,51,-55,67,-18,56,-18,40,-41,38,-17]);
    shape(c,ink,[21,-40,29,-63,sx-8,-87,sx+7,-84,59,-40]);
    oval(c,sx,-94,10,13,ink);
    shape(c,ink,[sx-25,-95,sx-2,-113,sx+25,-96,sx+5,-94]);
    shape(c,ink,[...shaft(-30),...shaft((10-ay)/cos(angle))],3.7);
    shape(c,ink,[sx,-79,sx+10,-69,...shaft(-4)],7);
    shape(c,ink,[sx-5,-78,sx-4,-58,...shaft(28)],7);
    c.restore();
  }

  function theatre(c,s,p) {
    if (!s.sky) paperNight(s);
    const {w,h,x,sea,k,accent,centered,wide}=s;
    const r=random(725);
    const t=tau*p;
    c.drawImage(s.sky,0,0);
    c.drawImage(s.middle,-80+(0.5-p)*47,0);
    for(let i=0;i<135;i++) {
      const u=x+(r()-.5)*k*281, v=sea+(h-sea)*r(),len=(12+32*r())*k;
      const sway=sin(t*2+i)*k*10;
      c.globalAlpha=.44+.3*cos(i+t*2);
      shape(c,"#ffcf72",[u-len+sway,v,u+len+sway,v],1+r()*3);
    }
    c.globalAlpha=1;
    const bx=x+(p-.55)*k*(wide ? centered ? 302 : 212 : 156);
    const by=sea+(h-sea)*.44+2*sin(t*2)*k;
    c.save();
    c.translate(bx,by);
    c.scale(k,k);
    for(let i=0;i<45;i++) {
      const u=(r()-.5)*238,v=4+r()**2*70;
      shape(c,Math.abs(u+62)<16 ? "#ffcb77" : "#29143273",[u-23,v,u+32+9*sin(t+i),v],1+r()*3);
    }
    boat(c,accent,t);
    c.restore();
    c.drawImage(s.foreground,-90+(0.5-p)*106,0);
    for(let i=0;i<61;i++) {
      const u=r()*w+cos(t+i)*12, v=sea+sin(i+t*.5)*100+i*2;
      c.globalAlpha=.5+.5*cos(i+2*t);
      oval(c,u,v,4,4,"#ffb2373a");
      oval(c,u,v,1.7,1.7,"#ffdc84");
    }
    c.globalAlpha=1;
    if (!centered) {
      const veil=wide ? c.createLinearGradient(0,0,w*.63,0) : c.createLinearGradient(0,0,0,h*.47);
      rect(c,0,0,w,h,gradient(veil,"#130f21e8","#180f22ce","#180f2200"));
    }
  }

  function scene(paint) {
    return (c,{width:w,height:h,p,accent,centered}) => {
      const key=[w,h,accent,centered,paint.name].join("/");
      let s=cache.get(c);
      if (s?.key !== key) {
        const wide=w>h, tall=h>w;
        const x=w*(wide ? (centered ? .606 : paint===bay ? .728 : .684) : paint===bay ? .644 : .542);
        const sea=h*(wide ? .688 : tall ? .701 : centered ? .685 : .745);
        const k=wide ? 1 : tall ? 1.06 : centered ? .87 : .71;
        s={key,w,h,x,sea,k,accent,centered,wide};
        cache.set(c,s);
      }
      c.save();
      paint(c,s,p);
      c.restore();
    };
  }

  registry["watercolor-bay"]=scene(bay);
  registry["shadow-theatre"]=scene(theatre);
})();
