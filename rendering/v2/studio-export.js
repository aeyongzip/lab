"use strict";

(() => {
  const fps = 30;
  const timestamp = frame => Math.round(frame * 1_000_000 / fps);
  const bytes = (...values) => Uint8Array.from(values);

  function words(...values) {
    const data = new DataView(new ArrayBuffer(4 * values.length));
    values.forEach((value, index) => data.setUint32(index * 4, value));
    return data.buffer;
  }

  // VP8 fallback. Each key frame begins an independently seekable cluster.
  function webm({ width, height }, samples) {
    function element(id, ...parts) {
      const payload = new Blob(parts);
      const idLength = Math.ceil((32 - Math.clz32(id)) / 8);
      const tag = words(id).slice(4 - idLength);
      return new Blob([tag, words(0x10000000 | payload.size), payload]);
    }

    const header = element(0x1a45dfa3,
      element(0x4286, bytes(1)), element(0x42f7, bytes(1)), element(0x42f2, bytes(4)),
      element(0x42f3, bytes(8)), element(0x4282, "webm"), element(0x4287, bytes(2)),
      element(0x4285, bytes(2)));
    const duration = new DataView(new ArrayBuffer(8));
    duration.setFloat64(0, samples.length * 1000 / fps);
    const info = element(0x1549a966, element(0x2ad7b1, words(1000000)),
      element(0x4489, duration.buffer), element(0x4d80, "aeyong"), element(0x5741, "aeyong"));
    const video = element(0xe0, element(0xb0, words(width)), element(0xba, words(height)));
    const tracks = element(0x1654ae6b, element(0xae, element(0xd7, bytes(1)),
      element(0x73c5, bytes(1)), element(0x83, bytes(1)), element(0x86, "V_VP8"),
      element(0x23e383, words(Math.round(1e9 / fps))), video));

    const clusters = [];
    const cues = [];
    let offset = info.size + tracks.size;
    let index = 0;
    while (index < samples.length) {
      const start = Math.round(samples[index].timestamp / 1000);
      const blocks = [];
      do {
        const sample = samples[index++];
        const time = Math.round(sample.timestamp / 1000) - start;
        const flags = bytes(0x81, time >> 8, time, sample.key ? 0x80 : 0);
        blocks.push(element(0xa3, flags, sample.data));
      } while (index < samples.length && !samples[index].key);
      const cluster = element(0x1f43b675, element(0xe7, words(start)), ...blocks);
      const position = element(0xb7, element(0xf7, bytes(1)), element(0xf1, words(offset)));
      cues.push(element(0xbb, element(0xb3, words(start)), position));
      clusters.push(cluster);
      offset += cluster.size;
    }
    const segment = element(0x18538067, info, tracks, ...clusters, element(0x1c53bb6b, ...cues));
    return new Blob([header, segment], { type: "video/webm" });
  }

  async function selectCodec(width, height) {
    if (window.VideoEncoder && window.VideoFrame) {
      const settings = { width, height, framerate: fps, bitrate: width * height >= 1_600_000 ? 12_000_000 : 6_000_000, latencyMode: "quality" };
      const blocks = Math.ceil(width / 16) * Math.ceil(height / 16);
      const codecs = [
        { ...settings, codec: blocks > 3600 ? "avc1.42E028" : "avc1.42E01F", avc: { format: "avc" } },
        { ...settings, codec: "vp8" }
      ];
      for (const config of codecs) {
        const support = await VideoEncoder.isConfigSupported(config).catch(() => null);
        if (support?.supported) return config;
      }
    }
    throw new Error("이 브라우저에서는 영상을 저장할 수 없습니다. 최신 Chrome이나 Edge에서 열어 주세요.");
  }

  window.exportStudioVideo = async ({ canvas, duration, drawFrame, onProgress, signal, pcm }) => {
    signal?.throwIfAborted();
    if (!Number.isFinite(duration) || duration <= 0 || duration > 15) {
      throw new Error("영상 길이는 15초 이내로 설정해 주세요.");
    }
    const frames = Math.round(duration * fps);
    const config = await selectCodec(canvas.width, canvas.height);
    signal?.throwIfAborted();
    if (config.avc) {
      return window.exportStoryVideo({canvas, duration, drawFrame, onProgress, signal, pcm, bitrate: config.bitrate});
    }
    if (pcm) throw new Error("이 환경에서는 소리 포함 MP4를 지원하지 않습니다. 최신 Chrome이나 Edge를 사용하거나 무음을 선택하세요.");
    const samples = [];
    let rejectRun;
    const interrupted = new Promise((_, reject) => { rejectRun = reject; });
    const abort = () => rejectRun(signal.reason);
    const encoder = new VideoEncoder({
      output(chunk) {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push({ data, key: chunk.type === "key", timestamp: chunk.timestamp });
      },
      error: rejectRun
    });

    async function encode() {
      encoder.configure(config);
      onProgress?.(0);
      for (let index = 0; index < frames; index++) {
        signal?.throwIfAborted();
        await drawFrame(index / fps);
        signal?.throwIfAborted();
        const frame = new VideoFrame(canvas, {
          timestamp: timestamp(index),
          duration: timestamp(index + 1) - timestamp(index)
        });
        try {
          encoder.encode(frame, { keyFrame: index % fps === 0 });
        } finally {
          frame.close();
        }
        // Backpressure limits live canvas copies on phones and lets the UI repaint.
        if (encoder.encodeQueueSize >= 5) {
          await new Promise(resolve => encoder.addEventListener("dequeue", resolve, { once: true }));
        }
        onProgress?.((index + 1) / (frames + 1));
      }
      await encoder.flush();
      signal?.throwIfAborted();
      const valid = samples.length === frames && samples[0]?.key &&
        samples.every((sample, index) => sample.timestamp === timestamp(index));
      if (!valid) {
        throw new Error("모든 프레임을 저장하지 못했습니다. 다시 시도해 주세요.");
      }
      const result = webm(config, samples);
      onProgress?.(1);
      return result;
    }

    signal?.addEventListener("abort", abort, { once: true });
    try {
      return await Promise.race([encode(), interrupted]);
    } finally {
      signal?.removeEventListener("abort", abort);
      if (encoder.state !== "closed") encoder.close();
    }
  };
})();
