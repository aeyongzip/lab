"use strict";

(() => {
  const panel = document.querySelector("#mv-fields");
  const inputs = [...panel.querySelectorAll("input")];
  const status = document.querySelector("#mv-status");
  const reset = document.querySelector("#mv-default");
  const actors = [null, null];
  let background = null;
  let pending = false;

  function renderer(canvas, ctx) {
    const clip = background && window.createStudioClip(background);
    const layers = actors.slice();
    async function draw(settings, progress) {
      if (clip) await clip.draw(ctx, { progress });
      window.drawStudioTemplate(ctx, {
        ...settings, progress, style: "mv-remix", actors: layers, plate: !!clip
      });
    }
    return { canvas, draw, dispose: () => clip?.dispose() };
  }

  function replace(index, value) {
    if (index === 2) {
      if (background) URL.revokeObjectURL(background);
      background = value;
    } else {
      actors[index]?.close();
      actors[index] = value;
    }
  }

  async function readAsset(file, index) {
    if (index === 2) {
      if (!["video/mp4", "video/webm"].includes(file.type) || file.size > 200 * 1024 ** 2) {
        throw new Error("200MB 이하의 MP4 또는 WebM 영상을 골라 주세요.");
      }
      const url = URL.createObjectURL(file);
      const probe = window.createStudioClip(url);
      try {
        await probe.ready;
        return url;
      } catch {
        URL.revokeObjectURL(url);
        throw new Error("영상을 열 수 없어요. 다른 MP4 또는 WebM 파일을 골라 주세요.");
      } finally { probe.dispose(); }
    }
    if (!["image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 ** 2) {
      throw new Error("12MB 이하의 PNG 또는 WebP 그림을 골라 주세요.");
    }
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap || bitmap.width * bitmap.height > 16_777_216) {
      bitmap?.close();
      throw new Error("그림을 열 수 없어요. 1,600만 화소 이하의 다른 그림을 골라 주세요.");
    }
    return bitmap;
  }

  inputs.forEach((input, index) => input.addEventListener("change", async () => {
    if (pending || exportRun) return;
    pending = true;
    inputs.forEach(node => node.disabled = true);
    reset.disabled = exportButton.disabled = true;
    status.textContent = "파일을 확인하고 있어요.";
    try {
      const value = input.files[0] ? await readAsset(input.files[0], index) : null;
      replace(index, value);
      status.textContent = value ? "미리보기에 적용했습니다." : "기본 설정으로 돌아왔습니다.";
    } catch (error) {
      input.value = "";
      replace(index, null);
      status.textContent = error.message;
    } finally {
      pending = false;
      inputs.forEach(node => node.disabled = false);
      reset.disabled = false;
      exportButton.disabled = !!exportRun;
      if (studio.open) updateDraft(true);
    }
  }));
  reset.addEventListener("click", () => {
    inputs.forEach((input, i) => { input.value = ""; replace(i, null); });
    status.textContent = "기본 배역과 배경으로 돌아왔습니다.";
    updateDraft(true);
  });
  window.mvInputs = { renderer, get pending() { return pending; } };
})();
