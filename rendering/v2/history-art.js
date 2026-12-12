"use strict";

(() => {
  const art = window.longformArt ??= {};
  const tau = Math.PI * 2;
  const black = "#242425";
  const cream = "#f6edd5";

  function randomSequence(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }

  function surface(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext("2d");
  }

  function grain(c, rand, power) {
    const { width, height } = c.canvas;
    const img = c.getImageData(0, 0, width, height);
    for (let i = 0; i < img.data.length; i += 4) {
      const delta = (rand() - .5) * power;
      for (let k = 0; k < 3; k++) img.data[i + k] += delta;
    }
    c.putImageData(img, 0, 0);
  }

  function step(p, a, b) {
    const t = Math.max(0, Math.min(1, (p - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function box(c, fill, x, y, w, h) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }

  function shape(c, pts, fill, line, weight = 1, close = !!fill) {
    c.beginPath();
    pts.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    if (close) c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = weight; c.stroke(); }
  }

  function oval(c, x, y, w, h, fill, line, weight = 1) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = weight; c.stroke(); }
  }

  function label(c, text, x, y, size, color = black, font = "bold Georgia, serif") {
    c.font = font.replace(" ", " " + size + "px ");
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  function place(c, x, y, rotation, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    draw();
    c.restore();
  }

  function torn(c, rand, w, h, roughness, color) {
    const corners = [[-w,-h],[w,-h],[w,h],[-w,h],[-w,-h]];
    const edge = [];
    for (let i = 0; i < 4; i++) {
      const [x,y] = corners[i];
      const [dx,dy] = [corners[i+1][0] - x,corners[i+1][1] - y];
      let r = 0;
      const n = Math.hypot(dx,dy) / 2;
      for (let j = 0; j < n; j++) {
        r = .84 * r + roughness * (rand() - .5);
        edge.push([x + dx * j / n + (dy ? r : 0), y + dy * j / n + (dx ? r : 0)]);
      }
    }
    shape(c, edge, color);
  }

  function layout(width, height, centered) {
    const wide = width > height;
    const scale = Math.min(width / (centered ? 1130 : wide ? 1830 : 1080), height / (centered ? 720 : wide ? 670 : 1040));
    const x = width * (!centered && wide ? .713 : .5);
    const y = height * (centered || wide ? .5 : .655);
    return { width, height, centered, wide, x, y, scale };
  }

  function mount(c, s) {
    c.translate(s.x, s.y);
    c.scale(s.scale, s.scale);
  }

  function makeBackdrop(s, chart) {
    const c = surface(s.width, s.height);
    const rand = randomSequence(815);
    const bg = c.createLinearGradient(0,0,s.width,s.height);
    bg.addColorStop(0, "#d4c5aa");
    bg.addColorStop(.36, "#f6ecd7");
    bg.addColorStop(1, "#c4ac88");
    box(c,bg,0,0,s.width,s.height);
    for (let i=0;i<360;i++) {
      const opacity = rand() * .026;
      c.globalAlpha = opacity;
      oval(c,rand()*s.width,rand()*s.height,rand()*180,rand()*100,i%2 ? "#442200" : "white");
    }
    c.globalAlpha = 1;
    if (chart) {
      mount(c,s);
      chartBackdrop(c,s,rand);
    } else {
      for (let i=0;i<2300;i++) {
        const x = rand()*s.width, y = rand()*s.height;
        shape(c,[[x,y],[x+rand()*6,y+rand()*3]],null,"#603d191f",.8);
      }
      mount(c,s);
      for (const [x,y,r] of [[-210,5,-.28],[195,6,.19]]) {
        place(c,x,y,r,()=>{
          torn(c,rand,295,288,4,"#e6d8bd");
          box(c,black,-275,-264,550,3);
          box(c,black,-275,-258,550,1);
          label(c, "The Coastal Dispatch", 0,-205,51);
          box(c,black,-275,-193,550,3);
          for(let col=0;col<4;col++) {
            for(let row=0;row<55;row++) {
              let j=0;
              while (j < 105) {
                const w = rand()*15 + 6;
                box(c,"#42383090",-270+col*135+j,row*8-180,w,3+rand());
                j+=w+3;
              }
            }
          }
        });
      }
      if (!s.centered) {
        const margin=s.wide ? c.createLinearGradient(-495,0,-395,0) : c.createLinearGradient(0,-335,0,-233);
        margin.addColorStop(0,"#efe3cc");
        margin.addColorStop(1,"#efe3cc00");
        box(c,margin,-1800,-1800,3600,3600);
      }
    }
    grain(c,rand,24);
    return c.canvas;
  }

  function trainImage() {
    const c = surface(1344,832);
    c.scale(1.6,1.6);
    c.translate(420,260);
    const rand = randomSequence(87);
    torn(c,rand,409,245,4,"#fffdf4");
    torn(c,rand,393,224,2,"#d5d3cb");
    c.clip();
    oval(c, 275,-92,95,95,"#f9f7e9");
    for (let layer=0;layer<4;layer++) {
      const ridge = [[-415,240]];
      let jag = 0;
      for (let x=-414;x<=414;x+=2) {
        jag = jag * .93 + (rand() - .5) * 8;
        const y = -70 + layer*48 + Math.sin(x/92+layer)*41 + Math.cos(x/59)*23+jag;
        ridge.push([x,y]);
        if (layer >= 2 && rand()>.37) {
          const ht = rand()*35;
          ridge.push([x+1,y-ht],[x+3,y]);
        }
      }
      shape(c,[...ridge,[415,240]],["#b5b5af","#898a84","#646460","#383b39"][layer]);
    }
    for(let i=0;i<190;i++) {
      const t=rand();
      const x=194-t*596+rand()*40;
      const y=-87-89*Math.sqrt(t)-rand()*67*t;
      const size=(15+rand()*48)*(.25+t);
      oval(c,x,y,size,size*.8,i<105 ? "#666661d9" : "#edefe7ad");
    }
    // Painted masonry arches with alternating keystones.
    for(let i=-2;i<=2;i++) {
      const x = i*206;
      box(c,"#22221f",x-110,102,220,23);
      for(let a=0;a<26;a++) {
        const arc=(index,r)=>[x+r*Math.cos(Math.PI+Math.PI*index/26),213+r*Math.sin(Math.PI+Math.PI*index/26)];
        shape(c,[arc(a,83),arc(a+1,83),arc(a+1,106),arc(a,106)],a%2?"#53534d":"#64635b",black,1.5);
      }
      box(c,black,x-124,124,40,115);
      box(c,"#575751",x-124,124,14,115);
    }
    box(c,black,-405,89,810,19);
    box(c,"#94948e",-405,95,810,2);
    for(let x=-405;x<405;x+=17)box(c,black,x,107,6,9);
    const steel="#9b9b91", light="#d4d4c8";
    const wheel=(x,y,r)=>{
      oval(c,x,y,r,r,black,steel,2);
      for(let a=0;a<tau;a+=tau/13) {
        shape(c,[[x,y],[x+Math.sin(a)*(r-3),y+Math.cos(a)*(r-3)]],null,"#686962",3);
      }
      oval(c,x,y,r*.77,r*.77,null,"#181819",3);
      oval(c,x,y,7,7,steel,black,2);
    };
    for(let x=-508;x<0;x+=183) {
      box(c,black,x,-26,178,91);
      box(c,"#3b3a36",x+8,-35,163,9);
      for(let j=0;j<8;j++) box(c,j%3?light:steel,x+8+j*21,-15,15,33);
      for(let j=0;j<3;j++)box(c,steel,x,25+j*13,177,1.5);
      for(const j of [20,53,122,155]) wheel(x+j,74,14);
    }
    box(c,black,-121,-54,113,112);
    box(c,"#3d3c38",-131,-64,133,10);
    box(c,black,-131,-56,133,6);
    for(let x=-112;x<-40;x+=39)box(c,light,x,-44,30,37);
    label(c,"87",-69,29,23,cream);
    for(const x of [35,101]) {
      oval(c,x,-39,19,24,black);
      box(c,black,x-19,-41,38,23);
      box(c,steel,x-13,-50,4,15);
    }
    shape(c,[[195,-29],[187,-84],[178,-87],[178,-100],[232,-100],[232,-87],[224,-84],[221,-29]],black);
    box(c,steel,187,-90,37,2);
    box(c,steel,196,-84,5,36);
    const boiler = c.createLinearGradient(0,-39,0,51);
    ["#171716","#565655","#30302e","#111","#171716"].forEach((v,i)=>boiler.addColorStop(i/4,v));
    box(c,boiler,-10,-39,252,90);
    for(let x=4;x<235;x+=43) {
      box(c,"#101011",x,-39,8,89);
      box(c,steel,x+1,-34,2,61);
    }
    box(c,steel,-11,-15,244,3);
    box(c,black,-6,28,304,34);
    box(c,steel,-7,30,272,2);
    for(let x=-3;x<270;x+=9)oval(c,x,41,1.8,1.8,steel);
    for(const x of [-83,-14,55,124])wheel(x,56,32);
    for(const x of [172,205,240])wheel(x,72,16);
    shape(c,[[-90,60],[124,60],[181,41]],null,light,6);
    for(let x=-83;x<130;x+=69)oval(c,x,60,5,5,black,steel,2);
    oval(c,244,2,42,46,"#131313",black,5);
    oval(c,244,2,34,37,null,steel,3);
    for(let i=0;i<20;i++)oval(c,244+Math.sin(tau*i/20)*28,2+Math.cos(tau*i/20)*30,1.7,1.7,steel);
    oval(c,244,1,13,13,steel,black,2);
    oval(c,244,-48,14,14,cream,black,6);
    for(let i=0;i<8;i++)shape(c,[[256+i*6,61],[262+i*9,87]],null,black,4);
    box(c,black,257,85,78,4);
    box(c,black,280,47,34,7);
    // A diagonal screen and grain sit inside the photo's deckled edge.
    for(let y=-226;y<229;y+=3)for(let x=-398;x<398;x+=3) {
      box(c,"#11111140",x+(y%2)*1.5,y,1.6,1.6);
    }
    grain(c,rand,46);
    return c.canvas;
  }

  function montage(c,s,p,accent,layers) {
    const rand = randomSequence(457);
    const rise = 1-step(p,0,.24);
    place(c,0,18*rise,-.073-.025*rise+.022*p,()=>{
      c.scale(.935+.045*p,.935+.045*p);
      c.shadowColor="#32271290"; c.shadowBlur=17; c.shadowOffsetY=10;
      c.drawImage(layers.photo,-420,-260,840,520);
      c.shadowColor="transparent";
      place(c,-245,-228,-.12,()=>torn(c,rand,103,25,1.5,"#c8ae73bb"));
      place(c,330,204,-.55,()=>torn(c,rand,84,19,1.8,"#c8ae73c0"));
      const emphasis = step(p,.385,.646);
      const hand = randomSequence(23);
      if(emphasis>0)for(let m=0;m<2;m++) {
        const pts=[];
        for(let i=0;i<=Math.ceil(emphasis*100);i++) {
          const a=tau*i/94-1.81;
          pts.push([205+(150-m*6)*Math.cos(a)+hand()*2,3+(119+m*3)*Math.sin(a)+hand()*3+12*Math.cos(a)]);
        }
        shape(c,pts,null,accent,m?2.2:5);
      }
    });
    const ticket=step(p,.07,.31);
    c.globalAlpha = ticket;
    place(c,-236-135*(1-ticket),192+63*(1-ticket),.104+.15*(1-ticket),()=>{
      box(c,"#3622135c",-172,-65,354,149);
      torn(c,rand,177,73,2,"#eac180");
      shape(c,[[-166,-62],[166,-62],[166,62],[-166,62]],null,black,2,true);
      box(c,black,-145,24,218,2);
      box(c,black,-145,-26,218,1);
      label(c,"C O A S T A L   R A I L",-34,-36,14);
      label(c,"EXPRESS",-34,15,41);
      label(c,"SINGLE     •     CLASS   II",-34,49,15);
      c.setLineDash([3,5]);
      shape(c,[[96,-73],[96,73]],null,black,1.8);
      place(c,128,0,-Math.PI/2,()=>label(c,"Nº 184",0,9,26,accent,"bold monospace"));
    });
    const seal=step(p,.27,.37);
    c.globalAlpha = .94*seal;
    place(c,321,-208,.266,()=>{
      c.scale(1.36-.36*seal,1.36-.36*seal);
      oval(c,0,0,80,80,"#f5ecdcbd",accent,5);
      oval(c,0,0,72,72,null,accent,2);
      for (const y of [-24,21]) box(c,accent,-71,y,142,3);
      label(c,"PORT",0,-35,23,accent);
      label(c,"07 · OCT",0,10,25,accent,"bold monospace");
      label(c,"★",0,57,30,accent);
    });
    c.globalAlpha=1;
  }

  const ports = [[-337,91,"MIRA"],[-79,-82,"LUMA"],[298,52,"LEVAN"]];
  function coastline(rand, pts, amplitude) {
    const points = [];
    function segment(a,b) {
      const [x,y] = a, dx=b[0]-x, dy=b[1]-y;
      if(Math.hypot(dx,dy)<4) { points.push(a); return; }
      const offset = (rand()-.5)*amplitude;
      const mid = [x+dx/2+dy*offset, y+dy/2-dx*offset];
      segment(a,mid); segment(mid,b);
    }
    for(let i=0;i<pts.length;i++) segment(pts[i],pts[(i+1)%pts.length]);
    return points;
  }

  function compass(c,x,y) {
    place(c,x,y,0,()=>{
      oval(c,0,0,81,81,"#eee0b5","#594b33",2);
      oval(c,0,0,69,69,"#c6a66d","#382f27");
      oval(c,0,0,66,66,"#eee0b5","#795e34");
      for(let i=0;i<64;i++) {
        place(c,0,0,tau*i/64,()=>{
          box(c,"#1e4043",-1,-78,2,i%4?4:9);
          if(i%8) return;
          const w=i%16?9:13, l=i%16?65:101;
          shape(c,[[0,-l],[w,-9],[0,0],[-w,-9]],"#faf0ca","#183a40",2);
          shape(c,[[0,-l],[w,-9],[0,0]],i===0?"#a43e28":"#173b3e");
        });
      }
      oval(c,0,0,12,12,"#e8b551","#183a40",3);
      label(c,"N",0,-109,23,"#253d38");
    });
  }

  function chartBackdrop(c,s,rand) {
    const coast = "#2c4640";
    const sea = c.createLinearGradient(0,-480,0,570);
    sea.addColorStop(0,"#65a39a");
    sea.addColorStop(.56,"#236e71");
    sea.addColorStop(1,"#0f5059");
    box(c,sea,-1500,-1500,3000,3000);
    for (let i=0;i<3600;i++) {
      const x=rand()*2100-1050, y=rand()*2400-1200;
      oval(c,x,y,13+rand()*92,5+rand()*38,i%2?"#05252708":"#f0f5c90a");
      shape(c,[[x,y],[x+rand()*17,y]],null,"#dce3c536",1);
    }
    for(let i=-1200;i<1300;i+=100) {
      box(c,"#ffefaf33",i,-1300,1,2600);
      box(c,"#ffefaf33",-1300,i,2600,1);
    }
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      shape(c,[[-365,-162],[-365+Math.cos(a)*1900,-162+Math.sin(a)*1900]],null,"#ffefaf50",1);
    }
    const landmasses=[
      [[-1600,-1500],[1600,-1500],[1600,-520],[450,-467],[400,-385],[230,-275],[85,-344],[20,-267],[-100,-275],[-176,-238],[-308,-259],[-410,-176],[-432,-55],[-386,30],[-337,91],[-259,117],[-285,165],[-401,177],[-489,328],[-519,502],[-515,1500],[-1600,1500]],
      [[1600,-537],[870,-415],[605,-280],[527,-208],[360,-180],[345,-56],[298,52],[370,76],[406,150],[346,197],[217,155],[116,251],[56,293],[93,388],[24,433],[-290,546],[-321,1500],[1600,1500]],
      [[-169,-144],[-100,-190],[-52,-145],[59,-128],[56,-94],[5,-53],[-79,-82],[-120,-73]],
      [[-161,243],[-119,210],[-84,229],[-73,271],[-127,309]],
      [[146,-195],[184,-245],[241,-222],[222,-184],[174,-169]]
    ];
    for(let i=0;i<28;i++) {
      const x=rand()*48+(i%2?35:-240), y=rand()*100+(i%2?90:-56), r=rand()*8+2;
      landmasses.push([[x-r,y],[x-.25*r,y-.68*r],[x+.4*r,y-r],[x+r*1.2,y-.62*r],[x+r,y+.5*r],[x,y+.8*r]]);
    }
    c.lineJoin="round";
    landmasses.forEach((mass,index)=>{
      const pts=coastline(rand,mass,.33);
      if(index<5) for(const w of [85,59,39,25,14,8]){
        shape(c,pts,null,"#f4efbd2c",w,true);
        shape(c,pts,null,"#23524a67",w-3,true);
      }
      shape(c,pts,cream,coast,index<5?2.4:1.4);
      c.save();
      c.clip();
      for(const [w,color] of [[260,"#d3a66354"],[153,"#e3b35f48"],[88,"#9a874349"],[40,"#e4d394ca"],[16,"#fff1be"]]) {
        if(index<5)shape(c,pts,null,color,w,true);
      }
      if(index<5)for(let i=0;i<1350;i++){
        const x=rand()*1150-544,y=rand()*1270-610;
        if(i%5) {
          shape(c,[[x,y],[x+rand()*9,y-3]],null,"#a07a4464");
        } else {
          const h=9+rand()*15;
          shape(c,[[x-h,y],[x,y-h*1.5],[x+h,y]],"#dbbc82","#725531",1.2);
          shape(c,[[x,y-h*1.5],[x+h,y],[x-3,y]],"#8b764c");
          shape(c,[[x-.38*h,y-.94*h],[x,y-h*1.5],[x+.47*h,y-.8*h],[x,y-1.12*h]],cream);
        }
      }
      c.restore();
    });
    compass(c,-354,-148);
    label(c,"M I R A   S E A", -75,176,22,"#f7e9c9","italic Georgia, serif");
    for (const [i,[x,y,name]] of ports.entries()) {
      const dx=[-66,12,93][i],dy=[-16,-31,0][i];
      box(c,"#f2dfae",x+dx-48,y+dy-22,96,31);
      label(c,name,x+dx,y+dy,21,"#323932");
    }
    if(!s.centered) {
      const wash=s.wide ? c.createLinearGradient(-530,0,-335,0) : c.createLinearGradient(0,-365,0,-213);
      wash.addColorStop(0,"#f5e9c9");
      wash.addColorStop(1,"#f5e9c900");
      box(c,wash,-1800,-1800,3600,3600);
    }
  }

  function point(t) {
    const i = t < .5 ? 0 : 1, u = 2*t-i;
    const [x,y]=ports[i], [dx,dy]=ports[i+1];
    return [x+(dx-x)*u+(i?45:12)*Math.sin(Math.PI*u), y+(dy-y)*u+(i?-47:116)*Math.sin(Math.PI*u)];
  }

  function chart(c,s,p,accent) {
    const t=step(p,.035,.915);
    const path=Array.from({length:181},(_,i)=>point(i/180));
    c.setLineDash([7,7]);
    shape(c,path,null,"#fff4c2",2.8);
    c.setLineDash([]);
    c.lineCap="round"; c.lineJoin="round";
    const current = point(t);
    const line = [...path.slice(0,1+Math.floor(t*180)),current];
    shape(c,line,null,cream,11);
    shape(c,line,null,accent,6);
    ports.forEach(([x,y],i)=>{
      const reached = t>=i*.5;
      if(reached) {
        const glow=(p*3.4)%1;
        c.globalAlpha=1-glow;
        oval(c,x,y,17+25*glow,17+25*glow,null,cream,2);
        c.globalAlpha=1;
      }
      oval(c,x,y,13,13,reached ? accent : "#543820",cream,3);
      oval(c,x,y,4,4,cream);
    });
    place(c,current[0],current[1]-13,.07*Math.sin(9*tau*p),()=>{
      for(let i=0;i<4;i++)box(c,"#edd9a3a0",-58+i*9,8+i*4,83-i*12,1.6);
      shape(c,[[-40,-11],[42,-11],[21,6],[-29,6]],"#492a1c",cream,2);
      box(c,"#c89d5d",-29,-7,56,3);
      box(c,black,-4,-83,4,74);
      shape(c,[[-5,-77],[-34,-25],[-10,-27]],"#ebd098",black,1.6);
      shape(c,[[-1,-72],[30,-41],[36,-20],[8,-24]],"#fffcdf",black,1.6);
      shape(c,[[-2,-84],[-33,-80],[-2,-73]],accent,cream,1.3);
      shape(c,[[-46,-12],[54,-16]],null,black,2.5);
    });
  }

  // Reuse the expensive print textures while the playhead or ink color changes.
  for (const [name, draw] of [["archive-montage",montage],["sea-chart",chart]]) {
    const cache = new Map();
    art[name] = (c,{width,height,p,accent,centered}) => {
      const key=[width,height,centered].join("-");
      let layers=cache.get(key);
      if(!layers){
        const s=layout(width,height,centered);
        layers={s,base:makeBackdrop(s,draw===chart),photo:draw===montage ? trainImage() : null};
        if(cache.size>=2)cache.delete(cache.keys().next().value);
        cache.set(key,layers);
      }
      c.save();
      c.drawImage(layers.base,0,0);
      mount(c,layers.s);
      draw(c,layers.s,p,accent,layers);
      c.restore();
    };
  }
})();
