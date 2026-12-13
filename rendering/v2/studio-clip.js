"use strict";

(() => {
  const family = '"IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const segmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("ko", { granularity: "grapheme" })
    : null;

  function typeset(ctx, text, width, size, weight, maxLines) {
    const normalized = text?.trim().replace(/\s+/g, " ");
    if (!normalized) return { lines: [], height: 0 };
    const letters = segmenter
      ? Array.from(segmenter.segment(normalized), part => part.segment)
      : Array.from(normalized);
    // Prefer word boundaries, but allow an unbroken name to fit on narrow screens.
    for (let px = Math.round(size); px > 0; px--) {
      const font = weight + " " + px + "px " + family;
      ctx.font = font;
      const lines = [];
      let line = "";
      for (const letter of letters) {
        if (line && ctx.measureText(line + letter).width > width) {
          const space = line.lastIndexOf(" ");
          const split = space > line.length * 0.6 && letter !== " " ? space : line.length;
          lines.push(line.slice(0, split).trim());
          line = line.slice(split).trimStart();
        }
        line = (line + letter).trimStart();
      }
      if (line) lines.push(line);
      if (lines.length <= maxLines) {
        const leading = Math.round(px * 1.32);
        return { lines, font, leading, height: lines.length * leading };
      }
    }
    throw new Error("문구를 조금 줄여 주세요.");
  }

  function overlay(ctx, { title, subtitle, accent, position, progress, showTitle=true, titleProgress=progress, cut }) {
    if (!showTitle || (!title?.trim() && !subtitle?.trim())) return;
    const scale=Math.min(ctx.canvas.width,ctx.canvas.height)/720;
    ctx.scale(scale,scale);
    const width=ctx.canvas.width/scale, height=ctx.canvas.height/scale;
    const portrait = height > width;
    const safe=1/(1+((cut?.zoom||0)+(cut?.hit||0))/100);
    const side = Math.round(width * Math.max(.065,(1-safe)*.5+.025));
    const maxWidth = width - 2 * side;
    const headline = typeset(ctx, title, maxWidth, width > height ? 62 : 48, 700, 2);
    const caption = typeset(ctx, subtitle, maxWidth, width > height ? 34 : 28, 500, portrait ? 3 : 2);
    const gap = headline.height && caption.height ? 8 : 0;
    const block = headline.height + gap + caption.height;
    const margin = Math.round(height * Math.max(.085,(1-safe)*.5+.045));
    const top = position === "top" ? margin : position === "center"
      ? (height - block) / 2 : height - margin - block;
    const fade = Math.min(height * 0.22, 175);
    const gradient = ctx.createLinearGradient(0, top - fade, 0, top + block + fade);
    const stop = fade / (block + fade * 2);
    const shade = "rgba(9, 13, 21, .78)";
    gradient.addColorStop(0, position === "top" ? shade : "transparent");
    gradient.addColorStop(stop, shade);
    gradient.addColorStop(1 - stop, shade);
    gradient.addColorStop(1, position === "bottom" ? shade : "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const reveal = 1 - Math.pow(1 - Math.min(1, titleProgress / 0.12), 3);
    ctx.translate(side, top + (1 - reveal) * 14);
    ctx.globalAlpha = 0.55 + 0.45 * reveal;
    ctx.fillStyle = accent || "#ffba84";
    ctx.fillRect(0, -16, 34 + 38 * reveal, 5);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, .4)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    let y = 0;
    for (const section of [headline, caption]) {
      if (!section.height) continue;
      ctx.font = section.font;
      ctx.fillStyle = section === headline ? "#ffffff" : "#f1f3f5";
      for (const line of section.lines) {
        ctx.fillText(line, 0, y + section.leading / 2, maxWidth);
        y += section.leading;
      }
      y += gap;
    }
  }

  window.drawStudioOverlay = overlay;

  function paintClip(ctx, video, backdrop) {
    const { width, height } = ctx.canvas;
    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    const fit = Math.min(width / sourceWidth, height / sourceHeight);
    const fittedWidth = Math.round(sourceWidth * fit);
    const fittedHeight = Math.round(sourceHeight * fit);
    if (fittedWidth !== width || fittedHeight !== height) {
      // Blurring a miniature keeps each exported frame inexpensive.
      const small = backdrop.canvas;
      const cover = Math.max(small.width / sourceWidth, small.height / sourceHeight) * 1.5;
      const wide = sourceWidth * cover;
      const tall = sourceHeight * cover;
      backdrop.filter = "blur(5px)";
      backdrop.drawImage(video, (small.width - wide) / 2, (small.height - tall) / 2, wide, tall);
      ctx.drawImage(small, 0, 0, width, height);
      ctx.fillStyle = "rgba(10, 12, 18, .38)";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(video, (width - fittedWidth) / 2, (height - fittedHeight) / 2, fittedWidth, fittedHeight);
  }

  window.createStudioClip = url => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const controller = new AbortController();
    const { signal } = controller;
    const backdrop = document.createElement("canvas").getContext("2d", { alpha: false });

    function waitFor(event) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(new Error("영상 응답이 늦습니다. 다시 시도해 주세요.")), 15000);
        const done = () => finish();
        const failed = () => finish(new Error("원본 영상을 불러오지 못했습니다."));
        const abort = () => finish(signal.reason);
        function finish(error) {
          clearTimeout(timer);
          video.removeEventListener(event, done);
          video.removeEventListener("error", failed);
          signal.removeEventListener("abort", abort);
          if (error) reject(error);
          else resolve();
        }
        video.addEventListener(event, done);
        video.addEventListener("error", failed);
        signal.addEventListener("abort", abort, { once: true });
      });
    }

    const ready = waitFor("loadeddata").then(() => {
      signal.throwIfAborted();
      if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) {
        throw new Error("영상의 크기나 길이를 확인할 수 없습니다.");
      }
    });
    // Closing or cancelling during codec negotiation can happen before the first draw.
    ready.catch(() => {});
    video.src = url;

    async function draw(ctx, settings) {
      await ready;
      signal.throwIfAborted();
      if (video.error) throw new Error("영상 프레임을 읽지 못했습니다.");
      const progress = Math.max(0, Math.min(1, settings.progress));
      const time = Math.min(video.duration * progress, Math.max(0, video.duration - 1 / 60));
      if (Math.abs(time - video.currentTime) > 0.00001 || video.seeking) {
        const complete = waitFor("seeked");
        video.currentTime = time;
        await complete;
        signal.throwIfAborted();
      }
      const { width, height } = ctx.canvas;
      const smallHeight = Math.round(80 * height / width);
      if (backdrop.canvas.height !== smallHeight) {
        backdrop.canvas.width = 80;
        backdrop.canvas.height = smallHeight;
      }
      ctx.save();
      try {
        paintClip(ctx, video, backdrop);
        overlay(ctx, { ...settings, progress });
      } finally {
        ctx.restore();
      }
    }

    function dispose() {
      if (signal.aborted) return;
      controller.abort();
      video.removeAttribute("src");
      video.load();
    }

    return { ready, draw, dispose };
  };
})();
