"use strict";

(() => {
  function playerPane(item, label, makeVideo) {
    const pane = document.createElement("figure");
    pane.className = "astra-comparison-pane";
    const caption = document.createElement("figcaption");
    const title = document.createElement("strong");
    title.textContent = label;
    const specs = document.createElement("span");
    specs.textContent = item.specs ?? "";
    caption.append(title, specs);

    const video = makeVideo(item);
    video.controls = true;
    video.muted = true;
    video.preload = "auto";
    video.setAttribute("aria-label", label + " 영상");
    pane.append(caption, video);
    return { pane, video };
  }

  window.createAstraComparison = ({ versions, selected, makeVideo }) => {
    const comparison = document.createElement("section");
    comparison.className = "astra-comparison";
    comparison.setAttribute("aria-label", "두 영상 비교");
    const choices = [
      [["dot", "닷 · Astra 6.2"], ["codex", "코덱스 · Astra 6.3"]],
      [["original", "원본"], ["dot", "닷 · Astra 6.2"]],
      [["original", "원본"], ["codex", "코덱스 · Astra 6.3"]]
    ];
    const selector = document.createElement("select");
    selector.className = "small-button";
    selector.setAttribute("aria-label", "비교할 영상");
    for (const name of ["닷과 코덱스", "원본과 닷", "원본과 코덱스"]) {
      selector.add(new Option(name));
    }

    const grid = document.createElement("div");
    grid.className = "astra-comparison-grid";
    const controls = document.createElement("div");
    controls.className = "astra-comparison-controls";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "small-button";
    const scrub = document.createElement("input");
    scrub.type = "range";
    scrub.min = 0;
    scrub.step = "any";
    scrub.setAttribute("aria-label", "두 영상 재생 위치");
    const clock = document.createElement("span");
    clock.className = "astra-comparison-clock";
    const status = document.createElement("p");
    status.className = "astra-comparison-status";
    status.setAttribute("role", "status");
    const timing = document.createElement("p");
    timing.className = "astra-comparison-status";
    let videos = [];
    let linked = false;
    let scrubbing = false;
    const playing = () => videos.some(video => !video.paused && !video.ended);

    function update() {
      if (scrubbing) return;
      const position = Math.max(...videos.map(video => video.currentTime));
      scrub.value = position;
      clock.textContent = position.toFixed(2) + "초";
      scrub.setAttribute("aria-valuetext", clock.textContent);
      play.textContent = playing() ? "두 영상 일시 정지" : position > 0 && position < Number(scrub.max)
        ? "두 영상 이어 재생" : "두 영상 재생";
    }

    function pause() {
      linked = false;
      videos.forEach(video => video.pause());
    }

    function seek(time) {
      for (const video of videos) {
        video.currentTime = Number.isFinite(video.duration) ? Math.min(time, video.duration) : time;
      }
    }

    function showPair() {
      pause();
      status.textContent = "";
      const pair = selected ?? choices[selector.selectedIndex].map(([key, label]) => [versions[key], label]);
      const panes = pair.map(([item, label]) => playerPane(item, label, makeVideo));
      grid.replaceChildren(...panes.map(({ pane }) => pane));
      videos = panes.map(({ video }) => video);
      const lengths = pair.map(([item]) => item.seconds ?? (item.kind === "ultra" ? 6 : 5));
      scrub.max = Math.max(...lengths);
      timing.textContent = lengths[0] !== lengths[1]
        ? "두 영상을 원래 속도로 재생합니다. 짧은 영상은 마지막 장면에서 멈춥니다."
        : "";
      for (const video of videos) {
        for (const event of ["play", "pause", "ended", "seeked", "timeupdate"]) {
          video.addEventListener(event, update);
        }
        video.addEventListener("error", () => {
          if (video.isConnected) status.textContent = "영상을 불러오지 못했습니다. 개별 영상을 열어 다시 시도해 주세요.";
        });
      }
      // Correct drift after one stream has buffered more slowly than the other.
      const [left, right] = videos;
      left.addEventListener("timeupdate", () => {
        if (!linked || left.paused || right.paused || left.seeking || right.seeking) return;
        if (Math.abs(right.currentTime - left.currentTime) > 0.12) right.currentTime = left.currentTime;
      });
      update();
    }

    play.addEventListener("click", async () => {
      if (playing()) {
        pause();
        return;
      }
      status.textContent = "";
      const position = Number(scrub.value);
      const start = position >= Number(scrub.max) - 0.001 ? 0 : position;
      seek(start);
      linked = true;
      const pair = videos;
      const results = await Promise.allSettled(pair.map(async video => {
        if (start < video.duration || !Number.isFinite(video.duration)) await video.play();
      }));
      if (videos === pair && results.some(result => result.status === "rejected" && result.reason?.name !== "AbortError")) {
        status.textContent = "각 영상의 재생 버튼으로 다시 시도해 주세요.";
      }
    });
    scrub.addEventListener("input", () => {
      scrubbing = true;
      pause();
      seek(Number(scrub.value));
      clock.textContent = Number(scrub.value).toFixed(2) + "초";
      scrub.setAttribute("aria-valuetext", clock.textContent);
      play.textContent = "두 영상 이어 재생";
    });
    scrub.addEventListener("change", () => {
      scrubbing = false;
      update();
    });
    selector.addEventListener("change", showPair);
    if (!selected) controls.append(selector);
    controls.append(play, scrub, clock);
    comparison.append(controls, timing, status, grid);
    showPair();
    return comparison;
  };
})();
