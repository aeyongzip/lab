"use strict";

(() => {
  const dbName = "aeyong.lab.ai.images";
  const store = "originals";
  const supportsAnimation = typeof ImageDecoder === "function";
  const missing = "이 브라우저에 장면 이미지가 없습니다. 원본을 다시 연결하거나 해당 장면을 생성해 주세요.";
  const invalid = "이미지를 읽지 못했습니다. JPEG, PNG, WebP 또는 GIF 파일을 확인해 주세요.";
  const unsupported = "이 브라우저에서 GIF를 재생할 수 없습니다. 최신 Chrome 또는 Edge에서 열어 주세요.";
  const maxPixels = 18_000_000;
  const cache = new Map();
  const pending = new Map();
  let pixels = 0;
  let queue = Promise.resolve();

  function storageError(error) {
    return new Error(error?.name === "QuotaExceededError"
      ? "이 기기의 저장 공간이 부족합니다. 여유 공간을 확보한 뒤 다시 시도해 주세요."
      : "이 브라우저에서 장면 저장소를 열 수 없습니다. 사이트 데이터 저장을 허용해 주세요.");
  }

  async function transact(mode, request) {
    let db;
    try {
      db = await new Promise((resolve, reject) => {
        const open = indexedDB.open(dbName, 1);
        open.onupgradeneeded = () => open.result.createObjectStore(store);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => resolve(open.result);
      });
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const op = request(tx.objectStore(store));
        // A successful put request can still be followed by a failed commit.
        tx.oncomplete = () => resolve(op.result);
        tx.onabort = () => reject(tx.error || op.error);
      });
    } catch (e) {
      throw storageError(e);
    } finally {
      db?.close();
    }
  }

  const validId = id => typeof id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

  async function blob(id) {
    if (!validId(id)) throw new Error(missing);
    const file = await transact("readonly", db => db.get(id));
    if (!file) throw new Error(missing);
    return file;
  }

  async function has(id) {
    return validId(id) && !!await transact("readonly", db => db.count(id));
  }

  function checkSize(w, h, count = 1) {
    if (!(w > 0 && h > 0 && count > 0)) throw new Error(invalid);
    if (count > 16) throw new Error("장면마다 최대 16프레임의 GIF를 사용할 수 있습니다.");
    if (w > 4096 || h > 4096 || w * h * count > maxPixels)
      throw new Error("이미지가 너무 큽니다. 한 변은 4,096픽셀, 장면 전체는 1,800만 픽셀 이내로 줄여 주세요.");
  }

  // Read dimensions before allocating decoded frames, including on browsers
  // that only provide createImageBitmap for stills.
  function header(bytes) {
    const view = new DataView(bytes);
    const tag = i => String.fromCharCode(...new Uint8Array(bytes, i, 4));
    const u16 = (i, le = false) => view.getUint16(i, le);
    if (tag(0) === "GIF8") {
      const width = u16(6, true), height = u16(8, true);
      checkSize(width, height);
      return { gif: true, width, height };
    }
    if (view.getUint32(0) === 0x89504e47 && tag(12) === "IHDR") {
      checkSize(view.getUint32(16), view.getUint32(20));
      return {};
    }
    if (tag(0) === "RIFF" && tag(8) === "WEBP") {
      const type = tag(12);
      if (type === "VP8X") {
        checkSize(1 + (view.getUint32(24, true) & 0xffffff), 1 + (view.getUint32(27, true) & 0xffffff));
      } else if (type === "VP8L") {
        const dim = view.getUint32(21, true);
        checkSize(1 + (dim & 16383), 1 + ((dim >>> 14) & 16383));
      } else if (type === "VP8 ") {
        checkSize(u16(26, true) & 16383, u16(28, true) & 16383);
      } else throw new Error(invalid);
      return {};
    }
    if (u16(0) === 0xffd8) {
      for (let i = 2; i < bytes.byteLength - 8;) {
        while (view.getUint8(i) === 255) i++;
        const marker = view.getUint8(i++);
        if (marker === 0xda || marker === 0xd9) break;
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          checkSize(u16(i + 5), u16(i + 3));
          return {};
        }
        const n = u16(i);
        if (n < 2) break;
        i += n;
      }
    }
    throw new Error(invalid);
  }

  function close(image) {
    for (const frame of image.frames) frame.close();
  }

  async function decode(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error(invalid);
    if (file.size > 24 * 1024 ** 2) throw new Error("장면 이미지 한 장은 24MB 이내로 준비해 주세요.");
    const image = { frames: [], durations: [] };
    let decoder;
    try {
      const bytes = await file.arrayBuffer();
      const info = header(bytes);
      if (info.gif) {
        if (!supportsAnimation || !await ImageDecoder.isTypeSupported("image/gif")) throw new Error(unsupported);
        decoder = new ImageDecoder({ data: bytes, type: "image/gif", preferAnimation: true });
        await Promise.all([decoder.tracks.ready, decoder.completed]);
        const count = decoder.tracks.selectedTrack?.frameCount;
        if (!Number.isInteger(count)) throw new Error(invalid);
        checkSize(info.width, info.height, count);
        for (let i = 0; i < count; i++) {
          const { image: frame } = await decoder.decode({ frameIndex: i });
          try {
            checkSize(frame.displayWidth, frame.displayHeight, count);
            image.frames.push(await createImageBitmap(frame));
            image.durations.push(frame.duration > 0 ? frame.duration / 1e6 : 0.1);
          } finally {
            frame.close();
          }
        }
      } else {
        image.frames.push(await createImageBitmap(file));
        image.durations.push(0);
      }
      image.width = image.frames[0].width;
      image.height = image.frames[0].height;
      checkSize(image.width, image.height, image.frames.length);
      return image;
    } catch (e) {
      close(image);
      if (e.constructor === Error) throw e;
      throw new Error(invalid);
    } finally {
      decoder?.close();
    }
  }

  function frame(image, seconds) {
    const { frames, durations } = image;
    if (frames.length === 1 || !(seconds > 0) || !Number.isFinite(seconds)) return frames[0];
    const loop = durations.reduce((sum, t) => sum + t, 0);
    let t = (seconds + 1e-8) % loop;
    for (let i = 0; i < frames.length; i++) {
      t -= durations[i];
      if (t < 0) return frames[i];
    }
    return frames[0];
  }

  function jpeg(image, maxWidth, maxHeight, quality) {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image.frames[0], 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", quality);
    canvas.width = canvas.height = 0;
    if (!result.startsWith("data:image/jpeg;base64,")) throw new Error(invalid);
    return result;
  }

  const size = image => image.width * image.height * image.frames.length;
  function evict(id) {
    const image = cache.get(id);
    if (!image) return;
    cache.delete(id);
    pixels -= size(image);
    close(image);
  }
  function remember(id, image) {
    cache.set(id, image);
    pixels += size(image);
    while (cache.size > 3 || pixels > maxPixels * 2) evict(cache.keys().next().value);
    return image;
  }
  function current(id) {
    const image = cache.get(id);
    if (image) {
      cache.delete(id);
      cache.set(id, image);
    }
    return image;
  }

  // Serialize cold reads, writes and deletes. A burst of thumbnail requests
  // must not decode the entire film into memory before LRU eviction starts.
  function schedule(job) {
    const result = queue.then(job);
    queue = result.catch(() => {});
    return result;
  }
  function load(id) {
    const image = current(id);
    if (image) return Promise.resolve(image);
    if (!pending.has(id)) {
      const job = schedule(async () => remember(id, await decode(await blob(id))));
      pending.set(id, job.finally(() => pending.delete(id)));
    }
    return pending.get(id);
  }
  function put(file) {
    return schedule(async () => {
      const id = crypto.randomUUID();
      const image = await decode(file);
      try {
        const thumb = jpeg(image, 192, 108, .78);
        await transact("readwrite", db => db.add(file, id));
        remember(id, image);
        return { id, thumb, animated: image.frames.length > 1 };
      } catch (e) {
        close(image);
        throw e;
      }
    });
  }
  function remove(id) {
    return schedule(async () => {
      if (!validId(id)) return;
      await transact("readwrite", db => db.delete(id));
      evict(id);
    });
  }
  async function reference(id) {
    const image = await load(id);
    let result = jpeg(image, 896, 672, .85).split(",")[1];
    if (result.length > 1_000_000) result = jpeg(image, 512, 384, .72).split(",")[1];
    if (result.length > 1_000_000) throw new Error("참고 이미지를 줄일 수 없습니다.");
    return result;
  }

  window.aiAssets = Object.freeze({ put, load, current, frame, reference, blob, remove, has, supportsAnimation });
})();
