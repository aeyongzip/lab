/* Local balloon and longform motion studies share a responsive lettering layer. */
"use strict";

(() => {
  const palettes = {
    ink: ["#f5edd7", "#14171c", "#df3842", "#285c82"],
    "clean-info": ["#f7f6f0", "#17181a", "#ff4d1a", "#77756e"],
    "soft-flat": ["#fff3df", "#2b2550", "#ff6f61", "#b49cff"],
    "pixel-quest": ["#0b0d24", "#fff8e7", "#ffd23f", "#53f2da"],
    "vintage-engraving": ["#ead8b4", "#2a190c", "#a3241a", "#5b3a1c"],
    "clay-diorama": ["#f5ccbb", "#2e2433", "#f0745c", "#6fcbaa"],
    "noir-cinematic": ["#05080a", "#f6eedb", "#f3b35a", "#5fe0c8"]
  };
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const scenes = new WeakMap();
  const longform = new Map(window.longformStyles?.map(style => [style.id, style]));
  longform.set("afterglow", { id: "afterglow", ink: "#ffffff", accent: "#ffb35c", serif: false });
  const sans = '"IBM Plex Sans KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  function ease(t) {
    const r = Math.max(0, Math.min(t, 1));
    return r * r * (3 - 2 * r);
  }

  function seededRandom() {
    let seed = 127983;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function layer(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    return canvas.getContext("2d");
  }

  function gradient(paint, colors) {
    colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
    return paint;
  }

  function rect(c, x, y, width, height, color) {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
  }

  function path(c, points, color, weight = 1, fill = false) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    if (fill) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    } else {
      c.strokeStyle = color;
      c.lineWidth = weight;
      c.stroke();
    }
  }

  function ellipse(c, x, y, rx, ry, color, weight = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    if (weight) {
      c.strokeStyle = color;
      c.lineWidth = weight;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function puff(c, x, y, radius, color) {
    const light = gradient(c.createRadialGradient(x - radius * .33, y - radius * .44, 0,
      x, y, radius), ["#fff4dc", color, color]);
    ellipse(c, x, y, radius, radius, light);
    const shadow = gradient(c.createLinearGradient(x, y, x + .35 * radius, y + radius),
      ["#6a241300", "#63213150"]);
    ellipse(c, x, y, radius, radius, shadow);
  }

  function paperGrain(c, width, height, random) {
    const tile = layer(257, 257);
    const image = tile.createImageData(257, 257);
    for (let i = 0; i < image.data.length; i += 4) {
      if (random() < .12) image.data[i + 3] = 23 * random();
    }
    tile.putImageData(image, 0, 0);
    rect(c, 0, 0, width, height, c.createPattern(tile.canvas, "repeat"));
  }

  function landscape(c, s) {
    const { w, h, ground, x, y, size, ink, paper, pixel, clay, flat, noir, atlas, info, comic } = s;
    const random = seededRandom();
    const night = pixel || noir;
    const sky = pixel ? [paper, "#29275d", "#845289", "#ee8671"]
      : noir ? ["#05080a", "#0c242d", "#185160", "#81bdd0"]
      : clay ? ["#ffedd5", paper, "#d58780"] : [paper];
    const skyFill = sky.length > 1 ? gradient(c.createLinearGradient(0, 0, 0, ground), sky) : paper;
    rect(c, 0, 0, w, h, skyFill);

    if (info) {
      for (let i = 0; i < w; i += 32) rect(c, i, 0, 1, h, i % 160 ? "#eceae3" : "#dbd9d0");
      for (let i = 0; i < h; i += 32) rect(c, 0, i, w, 1, i % 160 ? "#eceae3" : "#dbd9d0");
    }
    if (night) {
      for (let i = 0; i < 280; i++) {
        const side = i % 19 ? 2 : 4;
        c.globalAlpha = random() * (pixel ? .9 : .5);
        rect(c, random() * w, random() * ground * .9, side, side, ink);
      }
      c.globalAlpha = 1;
    }
    if (comic || atlas) paperGrain(c, w, h, random);

    // Rings and graticules sit behind the balloon, leaving the title field clear.
    if (atlas || info) {
      c.save();
      c.translate(x, y + size * .19);
      const r = size * 1.72;
      c.globalAlpha = atlas ? .48 : .38;
      ellipse(c, 0, 0, r, r, ink, 1.2);
      for (let i = 0; i < 120; i++) {
        c.rotate(tau / 120);
        const length = i % 10 === 0 ? 17 : i % 5 === 0 ? 10 : 5;
        rect(c, -.75, r - length, 1.5, length, ink);
      }
      if (atlas) {
        ellipse(c, 0, 0, r - 20, r - 20, ink, 1);
        for (let i = 1; i < 6; i++) {
          ellipse(c, 0, 0, (r - 20) * i / 6, r - 20, ink, .8);
          ellipse(c, 0, 0, r - 20, (r - 20) * i / 6, ink, .8);
        }
      } else {
        c.setLineDash([7, 9]);
        ellipse(c, 0, 0, r * .72, r * .72, ink, 1.5);
        path(c, [[-r - 25, 0], [r + 25, 0]], ink, 1.5);
        path(c, [[0, -r - 25], [0, r + 25]], ink, 1.5);
      }
      c.restore();
    } else {
      const sunX = x + size * 1.13;
      const sunY = y - size * .78;
      const radius = size * (pixel ? .42 : .54);
      if (night) {
        const halo = gradient(c.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius * 3.6),
          ["#fff4bf80", "#fcbd6624", "#92d8fe00"]);
        ellipse(c, sunX, sunY, radius * 3.6, radius * 3.6, halo);
      }
      if (clay) puff(c, sunX, sunY, radius, "#ffd063");
      else ellipse(c, sunX, sunY, radius, radius, night ? "#fff2c8" : "#ffd15a");
      if (comic) ellipse(c, sunX, sunY, radius, radius, ink, 5);
      if (noir) {
        for (let i = 0; i < 30; i++) {
          ellipse(c, sunX + random() * 330 - 165, sunY + random() * 160 - 50,
            random() * 160, random() * 4, "#07253154");
        }
      }
    }

    const mountains = info ? ["#efeee9", "#ffffff", "#deddd7"]
      : comic ? ["#7fb8bf", "#33729a", "#183d59"]
      : atlas ? ["#e1c99f", "#c5a880", "#947252"]
      : flat ? ["#e0c6fc", "#a29de0", "#6579bb"]
      : pixel ? ["#614679", "#40396c", "#1d2150"]
      : clay ? ["#ffdcbe", "#8dcfbc", "#508f91"] : ["#28657a", "#123846", "#0a222f"];
    mountains.forEach((tone, depth) => {
      const points = [];
      const rolling = flat || clay;
      const spacing = rolling ? 5 : 27;
      for (let i = -20; i <= w + spacing; i += spacing) {
        const profile = Math.abs(sin(i / (166 - depth * 13) + 1.8 * depth));
        const rugged = rolling ? 0 : (random() - .5) * 34 + sin(i / 31 + depth) * 12;
        const altitude = (1 - depth * .24) * (45 + 83 * profile + rugged);
        points.push([i, ground - altitude + depth * 13]);
      }
      path(c, [...points, [w + 50, h], [-20, h]], tone, 1, true);
      if (comic || atlas || info) path(c, points, ink, comic ? 5 : 1.6);
      if (atlas || comic || pixel || noir) {
        points.slice(1).forEach(([u, v], point) => {
          const [prev, top] = points[point];
          const direction = v > top ? 1 : -1;
          for (let k = 0; k < 8; k++) {
            const px = prev + (u - prev) * k / 8;
            const py = top + (v - top) * k / 8;
            path(c, [[px, py], [px - 32, py + 40 + random() * 22]],
              direction > 0 ? "#100a1738" : "#ffebc144", atlas ? 1.3 : 3.4);
          }
        });
      }
    });

    if (pixel || noir || flat) {
      for (let i = 0; i < w;) {
        const top = ground - 22 - random() * 50;
        const width = 8 + random() * 30;
        rect(c, i, top, width, ground - top, pixel ? "#141533" : noir ? "#08181c" : "#5b5796");
        for (let j = 0; j < 4; j++) {
          const lit = random() > .58;
          if (lit) rect(c, i + 4, top + 6 + j * 9, 4, 4, j % 2 ? "#ffce85" : "#ffe7bb");
        }
        i += width + 3;
      }
    }

    const sea = pixel ? "#212959" : noir ? "#0b242b" : flat ? "#7fe0c0"
      : comic ? "#3d86a4" : clay ? "#77cabb" : paper;
    rect(c, 0, ground, w, h - ground, sea);
    rect(c, 0, ground, w, comic ? 6 : 2, night || flat || clay ? "#f2d398" : ink);
    for (let i = 0; i < w * .34; i++) {
      const u = random() * w;
      const v = ground + 6 + random() * (h - ground);
      const reflected = Math.abs(u - x - size * 1.13) < random() * 110;
      const shade = night && reflected ? "#ffe0b27a"
        : info || atlas ? "#371e144c" : i % 4 ? "#ffffff53" : "#15273e48";
      rect(c, u, v, random() * 61 + 3, atlas || info ? 1 : pixel ? 4 : 2, shade);
    }
    if (comic || atlas || pixel || noir) {
      for (const edge of [0, w]) {
        for (let i = 0; i < 35; i++) {
          const distance = random() * 180;
          const height = (1 - distance / 200) * (35 + 120 * random());
          const base = ground - 10 + 22 * random();
          const px = edge ? w - distance : distance;
          const pine = noir || pixel ? "#080f22" : ink;
          rect(c, px - 2, base - height, 4, height, pine);
          for (let j = 1; j < 5; j++) {
            const spread = height * .045 * j;
            const bottom = base - height * (.8 - j * .2);
            path(c, [[px - spread, bottom], [px, bottom - height * .37], [px + spread, bottom]], pine, 1, true);
          }
        }
      }
    }
    if (noir) {
      const shade = gradient(c.createLinearGradient(0, 0, s.w, 0),
        ["#030a10c8", "#09101a7a", "#080a0f00"]);
      rect(c, 0, 0, w, h, shade);
    }
  }

  // The envelope and basket are painted once. Its side profile is a pair
  // of cubic curves, with individual gores meeting at the burner throat.
  function aerostat(c, s) {
    const { comic, clay, atlas, ink, paper, color, noir, flat, info, pixel } = s;
    const outline = comic ? 5 : pixel ? 6 : atlas ? 1.7 : info ? 2.3 : 0;
    const seam = pixel ? "#0b0d24" : ink;
    const rope = clay || flat ? "#672f37" : noir ? "#0b1618" : seam;
    c.lineJoin = "round";
    c.lineCap = "round";

    for (const side of [-1, 1]) {
      path(c, [[side * 31, 103], [side * 17, 166]], rope, comic || pixel ? 4 : 2.4);
      path(c, [[side * 11, 110], [side * 12, 158]], rope, pixel ? 4 : 2.2);
    }
    const basket = [
      [-22, 153], [22, 153], [18, 178], [-18, 178], [-22, 153]
    ];
    const wicker = info ? "#ffffff" : atlas ? "#c5ab79" : "#c16d34";
    path(c, basket, clay || noir ? gradient(c.createLinearGradient(-19, 0, 19, 0),
      ["#7b4226", "#df995e", "#8f4e31"]) : wicker, 1, true);
    if (outline) path(c, basket, seam, outline * .68);
    for (let row = 1; row < 5; row++) rect(c, -18, 153 + row * 5, 36, 1.5, "#401d243f");
    for (let u = -14; u <= 14; u += 7) rect(c, u, 158, 2, 18, "#6429184d");
    rect(c, -25, 150, 50, 6, rope);
    rect(c, -20, 150, 25, 2, "#ffe1a7");
    for (const side of [-1, 1]) {
      ellipse(c, side * 16, 164, 4, 6, info || atlas ? color : "#eec883");
    }

    function gore(k) {
      const shape = new Path2D();
      shape.moveTo(0, -100);
      shape.bezierCurveTo(75 * k, -100, 115 * k, -40, 91 * k, 21);
      shape.bezierCurveTo(77 * k, 62, 34 * k, 86, 24 * k, 116);
      shape.lineTo(-24 * k, 116);
      shape.bezierCurveTo(-34 * k, 86, -77 * k, 62, -91 * k, 21);
      shape.bezierCurveTo(-115 * k, -40, -75 * k, -100, 0, -100);
      shape.closePath();
      return shape;
    }
    const shell = gore(1);
    const cream = atlas ? "#f2e0b9" : pixel ? "#fff0c9" : "#fff7e8";
    const stripe = info ? [color, "#fff", color, "#fff"]
      : atlas ? ["#bfa17b", cream, "#e1c08d", cream]
      : noir ? ["#14404b", "#0b303c", "#23505a", "#19414a"]
      : comic ? [color, cream, "#285c82", color]
      : flat ? ["#9885ee", "#ffd45e", color, "#ffb697"]
      : clay ? [color, cream, color, cream] : [color, "#ee5066", color, "#ff9249"];
    for (const [index, scale] of [1, .81, .51, .17].entries()) {
      const body = gore(scale);
      c.fillStyle = stripe[index];
      c.fill(body);
      if (clay) {
        c.fillStyle = gradient(c.createLinearGradient(-101 * scale, 0, 101 * scale, 0),
          ["#7221387f", "#fffeeb56", "#ffffff07", "#77202680"]);
        c.fill(body);
      }
      if (outline || noir) {
        c.strokeStyle = noir ? "#6ea6a366" : seam;
        c.lineWidth = index === 0 ? outline || 2 : Math.max(.95, outline * .6);
        c.stroke(body);
      }
    }

    c.save();
    c.clip(shell);
    if (comic) {
      for (let row = 0; row < 37; row++) {
        for (let col = 0; col < 18; col++) {
          ellipse(c, 17 + col * 6 + (row % 2) * 3, row * 6 - 86,
            col * .1, col * .1, "#131716a0");
        }
      }
    }
    if (atlas) {
      for (let y = -100; y < 120; y += 3.5) {
        c.beginPath();
        c.moveTo(-104, y);
        c.quadraticCurveTo(0, y + 19, 104, y);
        c.strokeStyle = "#4b2b19bd";
        c.lineWidth = .66;
        c.stroke();
      }
      for (let x = -110; x < 210; x += 4) {
        path(c, [[x, -90], [x - 115, 120]], "#32180660", .8);
      }
      rect(c, -100, -16, 200, 32, paper);
      for (const lineY of [-18, -15, 14, 17]) rect(c, -100, lineY, 200, 1.8, color);
      for (let x = -90; x < 100; x += 23) {
        path(c, [[x, -10], [x + 8, 0], [x, 10], [x - 8, 0]], color, 1, true);
      }
    } else if (noir || clay) {
      const shading = gradient(c.createRadialGradient(-44, -63, 2, 0, -14, 124),
        noir ? ["#5fe0c850", "#163a4650", "#02121ab0", "#020d14"] :
          ["#ffffff76", "#ffd0b20d", "#862f2f16", "#81273596"]);
      c.fillStyle = shading;
      c.fill(shell);
      if (noir) {
        const glow = gradient(c.createRadialGradient(0, 114, 0, 0, 114, 115),
          [color, "#f7913466", "#c8501500"]);
        rect(c, -120, 0, 240, 120, glow);
      }
    } else if (pixel) {
      path(c, [[-86, 63], [62, -97], [112, -66], [112, 130], [-85, 130]], "#3b12343b", 1, true);
      rect(c, -62, -58, 26, 7, "#fffbea");
      rect(c, -69, -50, 11, 11, "#ffdeb3");
      rect(c, -100, 41, 200, 10, "#0b0d24");
      rect(c, -100, 42, 200, 5, "#53f2da");
    }
    c.restore();

    if (flat) {
      ellipse(c, 0, -5, 62, 50, cream);
      for (const side of [-1, 1]) {
        ellipse(c, side * 23, -11, 5.5, 9, ink);
        ellipse(c, side * 34, 4, 10, 5.5, "#ffaf9b");
      }
      c.beginPath();
      c.arc(0, -1, 13, .23, PI - .23);
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.stroke();
    }
    if (comic || clay || atlas) {
      for (const side of [-1, 1]) {
        const a = side * 82;
        c.beginPath();
        c.moveTo(a, 41);
        c.quadraticCurveTo(a * .65, 69, 0, 61);
        c.lineWidth = comic ? 4 : 2;
        c.strokeStyle = atlas ? ink : "#ffebb5";
        c.stroke();
        ellipse(c, a * .5, 61, 4, 4, atlas ? color : "#ffcd4f");
      }
    }
    rect(c, -25, 111, 50, 9, rope);
    rect(c, -18, 112, 26, 2.7, noir ? color : "#fbd48b");
  }

  function prepare(w, h, style, cover) {
    const [paper, ink, primary, hi] = palettes[style];
    const wide = w > h * 1.2;
    const tall = h > w * 1.2;
    const size = cover ? 177 : wide ? 144 : tall ? 152 : 95;
    const x = cover ? w / 2 : wide ? w * .749 : w * .5;
    const y = cover ? h * .354 : wide ? h * .377 : tall ? h * .55 : h * .545;
    const pixel = style === "pixel-quest";
    const s = {
      w, h, x, y, size, wide, tall, style, cover, pixel, paper, ink, hi,
      primary, ground: h * .844, info: style === "clean-info",
      atlas: style === "vintage-engraving", comic: style === "ink",
      clay: style === "clay-diorama", flat: style === "soft-flat", noir: style === "noir-cinematic"
    };
    const resolution = pixel ? .25 : 1;
    const sky = layer(w * resolution, h * resolution);
    sky.scale(resolution, resolution);
    landscape(sky, s);
    s.sky = sky.canvas;
    return s;
  }

  function paintBalloon(s, color) {
    s.color = color;
    const balloonScale = s.size / 100 * (s.pixel ? .25 : 1);
    const sprite = layer(224 * balloonScale, 302 * balloonScale);
    sprite.scale(balloonScale, balloonScale);
    sprite.translate(112, 112);
    aerostat(sprite, s);
    s.sprite = sprite.canvas;
  }

  function cloud(c, s, x, y, size) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    if (s.noir || s.pixel) {
      for (let row = 0; row < 3; row++) {
        rect(c, row * 25, row * 6, 93 - row * 12, 4, s.pixel ? "#ff9c9770" : "#859ca552");
      }
    } else if (s.clay) {
      for (const [u, v, r] of [[5, 0, 23], [76, -3, 24], [48, -19, 33], [29, 1, 24], [59, 2, 22]]) {
        puff(c, u, v, r, "#fff0d8");
      }
    } else {
      c.beginPath();
      c.moveTo(-15, 10);
      c.bezierCurveTo(-25, -14, -2, -29, 14, -19);
      c.bezierCurveTo(23, -63, 78, -55, 77, -15);
      c.bezierCurveTo(94, -20, 107, -7, 101, 10);
      c.closePath();
      c.fillStyle = s.atlas ? "#f3dfb9" : "#fffef7";
      c.fill();
      if (!s.flat) {
        c.strokeStyle = s.info ? "#87847f" : s.ink;
        c.lineWidth = s.comic ? 4.5 : 1.4;
        c.stroke();
        for (let row = 0; row < 3; row++) {
          rect(c, 6 + 10 * row, 15 + 6 * row, 53 + 14 * (row % 2), 1.7, s.ink);
        }
      }
    }
    c.restore();
  }

  function fly(c, s, p) {
    const { x, y, size, ground, pixel, info, color, w, h, wide, cover } = s;
    const scale = size / 100;
    const rise = ease(p / .76);
    const offset = size * (.54 * (1 - rise) + .033 * cos(1.55 * tau * p) - .055);
    const centerX = x + (rise - .55) * size * (cover ? .84 : .46);
    const centerY = y + offset;
    c.imageSmoothingEnabled = !pixel;
    c.drawImage(s.sky, 0, 0, w, h);
    const near = x - size * 1.38;
    const far = x + size * 1.15;
    cloud(c, s, near - 40 * scale - p * 33, y - size * .65, scale * .55);
    cloud(c, s, far + p * 51, y + size * .28, scale * .74);
    if (cover) {
      cloud(c, s, w * .077 + p * 91, h * .52, .96);
      cloud(c, s, w * .82 - p * 93, h * .27, .81);
    }
    if (info) {
      const pathStart = [x - size * 1.5, ground - 42];
      c.save();
      c.beginPath();
      c.moveTo(...pathStart);
      c.bezierCurveTo(x - size * 1.2, ground - 120, x - size, centerY + size * 2, centerX, centerY + size * 1.72);
      c.setLineDash([12, 9]);
      c.lineDashOffset = -70 * p;
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.stroke();
      c.restore();
      ellipse(c, ...pathStart, 10, 10, color);
    }

    for (let i = 0; i < 3; i++) {
      const u = near + (i - 1) * 25 * scale + p * 25;
      const v = y + size * (.5 - p * .28) - i % 2 * size * .15;
      const flap = (6 + 4 * sin(p * 12 * PI + i)) * scale;
      path(c, [[u - 11 * scale, v - flap], [u, v], [u + 11 * scale, v - flap]],
        s.noir ? "#407e87" : pixel ? s.paper : s.ink, pixel ? 4 : 2.7);
    }

    c.save();
    c.translate(pixel ? Math.round(centerX / 4) * 4 : centerX, pixel ? Math.round(centerY / 4) * 4 : centerY);
    c.scale(scale, scale);
    if (!pixel) c.rotate(.037 * sin(p * tau - .8));
    c.drawImage(s.sprite, -112, -112, 224, 302);
    const burn = 8 + 20 * Math.pow(sin(p * 2 * PI + .6), 4);
    if (s.noir || pixel) {
      const halo = gradient(c.createRadialGradient(0, 122, 0, 0, 122, burn * 3.6),
        [color, "#fa8b223f", "#e4610a00"]);
      ellipse(c, 0, 122, burn * 3.6, burn * 3.6, halo);
    }
    path(c, [[-5, 144], [0, 144 - burn], [5, 144]], s.info ? color : "#ffad3a", 1, true);
    rect(c, -8, 142, 16, 6, s.noir ? "#091c23" : s.ink);
    c.restore();

    if (wide && cover) {
      for (const sign of [-1, 1]) {
        const sparkleX = x + sign * (.31 * w + 20 * p);
        const sparkleY = y + sign * 58;
        const radius = 11 + 4 * sin(p * tau);
        for (let i = 0; i < 4; i++) {
          path(c, [[sparkleX, sparkleY], [sparkleX + radius * sin(i * PI / 2),
            sparkleY + radius * cos(i * PI / 2)]], s.noir || pixel ? s.hi : color, 3);
        }
      }
    }
    if (s.noir || pixel) {
      for (let j = 0; j < 18; j++) {
        const width = 16 + 28 * (.5 + .5 * sin(p * 14 - j));
        const u = centerX + sin(j * 12.17) * 30 + 28 * cos(p * 8 + j);
        c.globalAlpha = .55 - j * .027;
        rect(c, u - width / 2, ground + 7 + 5.2 * j, width, pixel ? 4 : 2.4, color);
      }
      c.globalAlpha = 1;
    }
    if (s.noir) {
      rect(c, 0, 0, w, h * .057, "#030608");
      rect(c, 0, h * .943, w, h * .057, "#030608");
    }
  }

  const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter("ko");

  function textLines(c, content, width) {
    const glyphs = segmenter ? Array.from(segmenter.segment(content), part => part.segment) : Array.from(content);
    const lines = [];
    let line = "";
    for (const char of glyphs) {
      if (c.measureText(line + char).width > width && line) {
        const space = line.lastIndexOf(" ");
        if (space > line.length * .49 && !/\s/.test(char)) {
          lines.push(line.slice(0, space));
          line = line.slice(space + 1);
        } else {
          lines.push(line.trimEnd());
          line = "";
        }
      }
      if (line || char !== " ") line += char;
    }
    if (line) lines.push(line.trim());
    return lines;
  }

  function layout(c, s, title, subtitle) {
    const { w, wide, tall, atlas } = s;
    const width = wide ? w * .428 : w * .85;
    const height = wide ? 330 : tall ? 352 : 207;
    const family = atlas ? '"Noto Serif KR", "Batang", serif' : sans;
    const headingSize = wide ? 86 : tall ? 80 : 61;
    const bodySize = wide ? 34 : tall ? 36 : 27;
    const rows = [];
    const header = title.replace(/\s+/g, " ").trim();
    const body = subtitle.replace(/\s+/g, " ").trim();
    let used = 0;
    for (let step = 20; step >= 6; step--) {
      rows.length = 0;
      used = 0;
      for (const [isHeading, text] of [[true, header], [false, body]]) {
        if (!text) continue;
        const size = Math.round(isHeading ? headingSize * step / 20 : bodySize * (.43 + .57 * step / 20));
        const font = (isHeading ? "800 " : "500 ") + size + "px " + (isHeading ? family : sans);
        c.font = font;
        const gap = size * (isHeading ? 1.17 : 1.38);
        const lines = textLines(c, text, width);
        if (!isHeading && header) used += tall ? 22 : 14;
        for (const line of lines) {
          rows.push({ line, font, isHeading, position: used + gap / 2 });
          used += gap;
        }
      }
      if (used <= height) break;
    }
    return { rows, used, width, title, subtitle, fontsReady: document.fonts.status };
  }

  function lettering(c, s, title, subtitle, p) {
    if (!title && !subtitle) return;
    if (s.text?.title !== title || s.text.subtitle !== subtitle || s.text.fontsReady !== document.fonts.status) {
      s.text = layout(c, s, title, subtitle);
    }
    const { rows, used, width } = s.text;
    const { w, h, wide, tall, pixel, ink, color } = s;
    const u = wide ? .067 * w : w / 2;
    const top = h * (wide ? .411 : tall ? .224 : .197) - used / 2;
    c.textAlign = wide ? "left" : "center";
    c.textBaseline = "middle";
    const lineWidth = 89 * (.43 + .57 * ease(p / .25));
    const ruleX = wide ? u : u - lineWidth / 2;
    if (pixel) {
      const border = wide ? 24 : 11;
      const left = (wide ? u : u - width / 2) - border;
      const panelWidth = width + border * 2;
      const panelHeight = used + border * 2;
      rect(c, left - 8, top - border - 8, panelWidth + 16, panelHeight + 16, "#090d23");
      rect(c, left - 4, top - border - 4, panelWidth + 8, panelHeight + 8, color);
      rect(c, left, top - border, panelWidth, panelHeight, "#1d2150");
      for (const px of [left, left + panelWidth]) {
        for (const py of [top - border, top + used + border]) {
          rect(c, px - 5, py - 5, 10, 10, ink);
        }
      }
    } else {
      const lineY = top - (wide || tall ? 28 : 13);
      rect(c, ruleX, lineY, lineWidth, 5, color);
      if (s.atlas) rect(c, ruleX + 5, lineY + 8, lineWidth + 2, 1.5, color);
    }
    for (const row of rows) {
      const reveal = row.isHeading ? ease(p / .18) : ease((p - .05) / .22);
      c.font = row.font;
      c.fillStyle = ink;
      c.globalAlpha = row.isHeading ? 1 : reveal * .89;
      c.fillText(row.line, u, top + row.position + (1 - reveal) * 12, width);
    }
    c.globalAlpha = 1;
  }

  function safeTitle(ctx,w,h,cut) {
    const factor=Math.min(1,1.08/(1+((cut?.zoom||0)+(cut?.hit||0))/100));
    ctx.translate(w*(1-factor)/2,h*(1-factor)/2);
    ctx.scale(factor,factor);
  }
  function drawLongform(ctx, item, title, subtitle, p, accent, centered, showTitle, titleProgress, cut) {
    const { width, height } = ctx.canvas;
    const key = [item.id, width, height].join("|");
    let s = scenes.get(ctx);
    if (s?.key !== key) {
      s = { key, w: width, h: height, wide: width > height, tall: width < height,
        atlas: item.serif, ink: item.ink };
      scenes.set(ctx, s);
    }
    s.color = accent || item.accent;
    ctx.save();
    try {
      const draw = item.id === "afterglow" ? window.drawAfterglow : window.longformArt[item.id];
      draw(ctx, { width, height, p, accent: s.color, centered });
    } finally {
      ctx.restore();
    }
    if (!centered && showTitle) {
      ctx.save();
      const scale=Math.min(width,height)/720;
      ctx.scale(scale,scale);
      s.w=width/scale;
      s.h=height/scale;
      safeTitle(ctx,s.w,s.h,cut);
      lettering(ctx, s, title, subtitle, titleProgress);
      ctx.restore();
    }
  }

  window.drawStudioTemplate = (ctx, options) => {
    const { style, title = "", subtitle = "", progress = 0, accent = null, cover = false, actors, plate } = options;
    if (["prism-loop","type-beat","light-tide"].includes(style)) return window.drawMotionGraphic(ctx, options);
    const p = Math.max(0, Math.min(1, progress));
    const {showTitle=true,titleProgress=p}=options;
    if (style === "mv-remix") {
      const copy = !cover && !!(title.trim() || subtitle.trim());
      window.drawMvRemix(ctx, { progress: p, accent, actors, plate, copy });
      if (copy && showTitle) {
        ctx.save();
        try {
          window.drawStudioOverlay(ctx, { title, subtitle, accent, progress: titleProgress, position: "bottom", cut:options.cut });
        } finally { ctx.restore(); }
      }
      return;
    }
    if (longform.has(style)) {
      return drawLongform(ctx, longform.get(style), title, subtitle, p, accent, cover || !(title.trim() || subtitle.trim()),showTitle,titleProgress,options.cut);
    }
    if (!Object.hasOwn(palettes, style)) style = "ink";
    const { width, height } = ctx.canvas;
    if (!width || !height) return;
    const scale = Math.min(width, height) / 720;
    const w = width / scale;
    const h = height / scale;
    const key = [w, h, style, cover].join("|");
    let s = scenes.get(ctx);
    if (s?.key !== key) {
      s = prepare(w, h, style, cover);
      s.key = key;
      scenes.set(ctx, s);
    }
    const color = accent || s.primary;
    if (s.color !== color) paintBalloon(s, color);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    fly(ctx, s, p);
    if (!cover && showTitle) {
      safeTitle(ctx,w,h,options.cut);
      lettering(ctx, s, title, subtitle, titleProgress);
    }
    ctx.restore();
  };
})();
