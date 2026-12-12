/* Two original, articulated couriers. All shots share one deterministic 12-beat track. */
"use strict";

(() => {
  const { PI, sin, cos, abs } = Math;
  const ink = "#171330", paper = "#fff5d9", gold = "#ffdf45";
  const cyan = "#41dfed", coral = "#ff4764", indigo = "#464ef5";
  const paths = new Map();
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = t => (1 - cos(PI * clamp(t))) / 2;

  function draw(c, { progress, accent, actors = [], plate = false, layout = false, copy = false }) {
    const { width:w, height:h } = c.canvas;
    const beat = (progress % 1) * 12, time = beat * PI, pulse = (1 - beat % 1) ** 3;
    const pink = accent || coral, portrait = h > w;
    const unit = Math.min(w / 1020, h / 630) * (copy ? .86 : 1);
    const horizon = h * (copy ? .405 : .51);
    function at(x, y, scale, angle, mirror, paint) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(mirror ? -scale : scale, scale);
      paint();
      c.restore();
    }
    function finish(fill, line, weight, shape) {
      if (fill) {
        c.fillStyle = fill;
        if (shape) c.fill(shape); else c.fill();
      }
      if (line) {
        c.strokeStyle = line; c.lineWidth = weight;
        if (shape) c.stroke(shape); else c.stroke();
      }
    }
    function path(d, fill, line = ink, weight = 6) {
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      finish(fill, line, weight, paths.get(d));
    }
    function oval(x, y, a, b, fill, line, weight = 5) {
      c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 2 * PI);
      finish(fill, line, weight);
    }
    function poly(points, fill, line, weight = 5) {
      c.beginPath(); c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.closePath(); finish(fill, line, weight);
    }
    function star(x, y, radius, angle, fill, n = 4, inner = .33, color) {
      const coords = [];
      for (let j = 0; j < 2 * n; j++) {
        const a = angle + j * PI / n, r = j % 2 ? radius * inner : radius;
        coords.push(x + r * cos(a), y + r * sin(a));
      }
      poly(coords, fill, color, radius * .083);
    }
    function streaks() {
      const far = Math.max(w, h);
      at(w / 2, horizon, 1, .12 * sin(time / 3), false, () => {
        for (let i = 0; i < 63; i++) {
          const angle = i * 2.4, d = far * (.17 + ((i * .618 + beat / 6) % 1) * .7);
          const x = cos(angle), y = sin(angle), b = (i % 8 + 1) * unit;
          poly([d*x,d*y, x*(d+74)-y*b,y*(d+74)+x*b,x*(d+240),y*(d+240)], i % 4 ? paper : gold);
        }
      });
    }
    function stage() {
      c.fillStyle = ink; c.fillRect(0, 0, w, h);
      const edge = Math.sin(time / 3) * .055 * w;
      const top = .58 * w + edge, bottom = .42 * w + edge;
      const hit = beat >= 6 && beat < 9;
      poly([0,0,top-8,0,bottom-8,h,0,h], hit ? "#292068" : indigo);
      poly([top+8,0,w,0,w,h,bottom+8,h], hit ? "#4e2057" : pink);
      c.save();
      c.globalAlpha = .22;
      const pitch = Math.max(11, Math.round(17 * unit));
      c.beginPath();
      for (let y = 0; y <= h + pitch; y += pitch) {
        for (let x = (y / pitch % 2) * pitch / 2; x < w; x += pitch) {
          const r = pitch * (.08 + .27 * abs(cos(x / w * PI + y / h * 2 + time / 6)));
          c.moveTo(x+r,y); c.arc(x,y,r,0,PI*2);
        }
      }
      finish(ink);
      c.globalAlpha = .28;
      streaks();
      c.restore();
      // A cut vinyl disc behind the performers. Its radial ticks turn in time.
      at(w / 2, horizon, unit * (1 + .055 * pulse), time / 6, false, () => {
        const r = hit ? 292 : 240;
        oval(0,0,r,r,ink,paper,7);
        for (let d = r-20; d > 106; d -= 18) oval(0,0,d,d,null,"#39334d",3);
        for (let i = 0; i < 48; i++) {
          const a = PI * i / 24;
          at((r-9)*cos(a),(r-9)*sin(a),1,a,false,() => {
            c.fillStyle = i % 3 ? paper : gold;
            c.fillRect(-7,-2,i % 3 ? 7 : 17,4);
          });
        }
        oval(0,0,94,94,gold,paper,6);
        star(0,0,81,-PI/2,ink,5,.51);
        oval(0,0,17,17,paper,ink,5);
      });
    }
    function head(bunny, phase) {
      const fur = bunny ? paper : cyan, shadow = bunny ? "#ffaa67" : "#2581db";
      // Ears, cap, visor and two independently blinking eyes.
      if (bunny) {
        for (const side of [-1,1]) {
          at(side * 43, -63, 1, side * .27 - .28 + .13 * sin(phase), false, () => {
            path("M-22 7 Q-44-122 0-122 Q42-119 21 8Z",fur,ink,8);
            oval(0,-67,11,40,pink);
          });
        }
      } else {
        path("M-98-29 L-104-124 Q-103-136-88-128 L-16-83 L47-89 L94-132 Q108-136 106-117 L100-20Z",fur,ink,9);
        path("M-86-105L-43-79L-80-53Z M87-103L61-77L87-60Z",pink,null);
      }
      path("M-105-12 Q-108-92-21-99 Q72-114 100-43 Q133 56 27 75 Q-63 91-99 31Z",fur,ink,9);
      path("M-96 13 Q-72 67 24 57 Q79 53 100 14 Q79 72 9 73 Q-77 82-96 13",shadow,null);
      path("M-82-40 Q-62-91 23-84",null,paper,9);
      path("M-42-65 L68-65 Q99-62 105-23 L106-7 Q104 20 73 23 L-29 27 Q-65 27-68-3 L-68-27 Q-66-57-42-65Z",ink,ink,6);
      path("M-52-42 Q-46-60-16-58L-1-58L-46 9Q-60 6-60-17Z M16-58L35-58L-9 12L-27 13Z","#393457",null);
      for (const x of [-18,66]) {
        const blink = Math.pow(Math.max(0, cos(phase / 2 + 1)), 48);
        if (beat >= 6 && beat < 7.5) {
          at(x,-15,1,0,false,()=>path("M-13 5 Q0-19 13 5",null,gold,8));
        } else {
          oval(x,-17,11,21 - blink*18,bunny ? gold : cyan);
          if (blink < .45) oval(x+3,-26,4,6,paper);
        }
      }
      path("M12 37 Q20 50 29 37 Q38 48 47 35",null,ink,5);
      for (const x of [-37,84]) oval(x,34,10,5,pink);
      oval(-91,-2,33,41,ink,ink,5);
      oval(-95,-5,26,32,bunny ? pink : indigo,paper,4);
      star(-95,-5,20,phase/6,gold,5,.49);
      path("M-113 24 Q-104 54-66 57",null,ink,6);
      oval(-65,57,10,7,ink);
    }
    function courier(bunny, phase, reach) {
      const suit = bunny ? pink : indigo, trim = bunny ? gold : cyan;
      // Trailing scarf follows the body with a delay.
      at(-29,15,1,.19*sin(phase-.5),false,() => {
        path("M0 0 C-65-54-143 40-212-13 L-187 23 L-211 48 C-125 87-96 16-12 47Z",gold);
        path("M-150 19L-165 50M-139 19L-154 52",null,ink,5);
      });
      for (const side of [-1,1]) {
        at(5+side*22,76,1,.48+side*.48*sin(phase-.6),false,() => {
          path("M-19 0L-19 64Q3 88 20 63L20 0Z",ink);
          path("M-24 47H25L45 61Q55 83 33 86H-21Z",paper,ink,7);
          path("M-23 76H44L37 87H-21Z",trim,ink,4);
          path("M13 55L8 65 M23 57L17 68",null,ink,4);
          poly([-19,93,14,93,-3,121+17*cos(phase*2)],gold);
        });
      }
      at(-36,27,1,.9 + sin(phase)*.44,false,() => {
        oval(0,40,22,44,suit,ink,7);
        oval(0,77,24,24,paper,ink,7);
      });
      path("M-47 11Q-75 97-38 101Q-14 112 50 97Q71 66 44 6Z",suit,ink,8);
      path("M-45 78Q-4 90 49 76L48 92Q0 107-44 94Z",trim,null);
      path("M-4 9L-4 83",null,ink,5);
      star(24,53,15,-PI/2,gold,5,.5);
      at(42,30,1,(-.61-.32*cos(phase))*(1-reach)-reach*1.9,false,() => {
        path("M-19-7 Q-26 36-16 65L19 65Q26 29 19 0",suit,ink,7);
        path("M-17 50H18V72H-17Z",trim,ink,6);
        path("M-20 75C-38 106-11 124 17 110Q34 104 24 72Q8 56-20 75Z",paper,ink,7);
      });
      at(0,-51+5*sin(phase+.35),1,-.08+.075*cos(phase),false,()=>head(bunny,phase));
    }
    function perform(i, x, y, size, angle, reach) {
      const image = actors[i];
      at(x,y,size,angle,i===1 && !image, () => {
        if (layout) {
          oval(0,-55,99,99,paper,ink,9);
          path("M-41 41L-85 140H85L41 41Z",ink,paper,7);
          star(0,-55,71,-PI/2,i ? pink : indigo,i ? 5 : 4,.46);
        } else if (image) {
          const k = Math.min(305/image.width,398/image.height);
          c.drawImage(image,-image.width*k/2,-image.height*k/2,image.width*k,image.height*k);
        } else courier(i,time+i*PI/3,reach);
      });
    }
    c.save();
    try {
      c.lineCap = "round"; c.lineJoin = "round";
      if (!plate) stage();
      const center = w / 2;
      // Wide, two cut-ins, impact, then a circular pull-back to the opening pose.
      const hit = ease((beat - 5.3) / .75) * (1 - ease((beat - 6.7) / 1.6));
      const close = beat >= 3 && beat < 5.3;
      const spread = ((portrait ? 224 : 282) + 27*cos(time/3))*(1-hit) + 164*hit;
      for (const i of [0,1]) {
        const side = 2*i - 1;
        let x = center + side*spread*unit, y = horizon + unit*(22*sin(time+i*PI)*(1-hit) + 28);
        if (portrait) y += side*unit*132*(1-hit);
        let size = unit*((1.04+.08*cos(time))*(1-hit)+1.13*hit);
        let angle = side*(.22 + .1*cos(time))*(1-hit);
        if (close) {
          const lead = beat < 4.15 ? 0 : 1;
          const offset = beat - (lead ? 4.15 : 3);
          if (i !== lead) continue;
          size = unit * ((portrait ? 2.25 : 1.8) + .32*(1-ease(offset*2)));
          x = center + side * (1-ease(offset*1.8)) * w*.15;
          y = horizon + size*44;
          angle = side*.12*cos(offset*PI);
        }
        if (beat > 8 && beat < 11.5) {
          const u = ease((beat-8)/3.5);
          const a = PI*2*u;
          x = center + (x-center)*cos(a);
          y += side * sin(a) * unit * (portrait ? 295 : 157);
          angle += .36*sin(a);
          size *= 1 - .32*sin(a/2)**2;
        }
        if (!plate) {
          oval(x,y,size*153,size*153,null,ink,14*unit);
          oval(x,y,size*153,size*153,null,i ? gold : cyan,8*unit);
        }
        perform(i,x,y,size,angle,hit);
      }
      if (beat > 6.07 && beat < 7.4) {
        const t = (beat-6.07)/1.33;
        const r = unit * 117 * sin(PI*Math.sqrt(t));
        star(center,horizon+28*unit,r,time*.24,paper,12,.53,ink);
        star(center,horizon+28*unit,r*.78,time*.35,gold,5,.46,ink);
      }
      for (let i = 0; i < 19; i++) {
        const x = (i*.618 + beat/12) % 1, y = .5+.46*sin(i*17.3+time/3);
        if (abs(x-.5)<.42 && abs(y-.5)<.34) continue;
        star(w*x,h*y,unit*(9+i%4*6)*(1+.22*sin(time+i)),time/6,i%2 ? paper : plate ? pink : gold,4,.27,ink);
      }
    } finally { c.restore(); }
  }

  window.drawMvRemix = draw;
})();
