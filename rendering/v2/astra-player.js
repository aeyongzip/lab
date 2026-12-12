"use strict";

(() => {
  function playerPane(item, label, makeVideo) {
    const pane = document.createElement("figure");
    pane.className = "astra-comparison-pane";

    const caption = document.createElement("figcaption");
    const title = document.createElement("strong");
    title.textContent = label;
    caption.append(title);
    if (item.specs || item.seconds) {
      const specs = document.createElement("span");
      specs.textContent = item.specs || item.seconds + "초";
      caption.append(specs);
    }

    const video = makeVideo(item);
    video.controls = true;
    video.muted = true;
    video.setAttribute("aria-label", label + " 영상");
    pane.append(caption, video);
    return { pane, video };
  }

  window.createAstraComparison = ({ original, revised, makeVideo }) => {
    const comparison = document.createElement("section");
    comparison.className = "astra-comparison";
    comparison.setAttribute("aria-label", "원본과 Astra 영상 비교");

    const grid = document.createElement("div");
    grid.className = "astra-comparison-grid";
    const panes = [
      playerPane(original, "원본", makeVideo),
      playerPane(revised, "닷 · Astra", makeVideo)
    ];
    grid.append(...panes.map(({ pane }) => pane));

    const controls = document.createElement("div");
    controls.className = "astra-comparison-controls";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "small-button";
    const status = document.createElement("p");
    status.className = "astra-comparison-status";
    status.setAttribute("role", "status");
    const videos = panes.map(({ video }) => video);
    const playing = () => videos.some(video => !video.paused && !video.ended);
    const updateButton = () => {
      button.textContent = playing() ? "두 영상 일시 정지" : "두 영상 처음부터 재생";
    };

    for (const video of videos) {
      for (const event of ["play", "pause", "ended"]) {
        video.addEventListener(event, updateButton);
      }
    }
    button.addEventListener("click", async () => {
      status.textContent = "";
      if (playing()) {
        videos.forEach(video => video.pause());
        return;
      }
      const results = await Promise.allSettled(videos.map(async video => {
        if (video.currentTime > 0) video.currentTime = 0;
        await video.play();
      }));
      if (results.some(result => result.status === "rejected" && result.reason?.name !== "AbortError")) {
        status.textContent = "영상별 재생 버튼으로 다시 시도해 주세요.";
      }
    });
    updateButton();

    controls.append(button, status);
    comparison.append(controls);
    if (original.kind === "popup") {
      const timing = document.createElement("p");
      timing.className = "astra-comparison-timing";
      timing.textContent = "원본과 Astra를 각각 원래 속도로 재생합니다.";
      comparison.append(timing);
    }
    comparison.append(grid);
    return comparison;
  };
})();
