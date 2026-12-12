"use strict";

(() => {
  const fps = 30;
  const timestamp = frame => Math.round(frame * 1_000_000 / fps);
  const bytes = (...values) => Uint8Array.from(values);
  const zeros = length => new Uint8Array(length);

  function words(...values) {
    const data = new DataView(new ArrayBuffer(4 * values.length));
    values.forEach((value, index) => data.setUint32(index * 4, value));
    return data.buffer;
  }

  // One constant-rate AVC track. Constrained Baseline has no reordered B frames,
  // so presentation and decode timestamps share a single sample-duration entry.
  function mp4({ width, height }, samples, description, colorSpace) {
    function box(type, ...parts) {
      const payload = new Blob(parts);
      return new Blob([words(8 + payload.size), type, payload]);
    }

    const count = samples.length;
    const keys = samples.flatMap((sample, index) => sample.key ? [index + 1] : []);
    const matrix = words(65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30);
    const fileType = box("ftyp", "isom", words(512), "isomiso2avc1mp41");
    const header = box("mvhd", words(0, 0, 0, fps, count, 65536, 1 << 24),
      zeros(8), matrix, zeros(24), words(2));
    const track = box("tkhd", words(7, 0, 0, 1, 0, count), zeros(16), matrix,
      words(width << 16, height << 16));
    const media = box("mdhd", words(0, 0, 0, fps, count, 0x55c40000));
    const handler = box("hdlr", zeros(8), "vide", zeros(12), "VideoHandler\0");
    const video = box("vmhd", words(1), zeros(8));
    const dataRef = box("dinf", box("dref", words(0, 1), box("url ", words(1))));
    // Canvas AVC may be full-range even when the bitstream has no VUI flags.
    // Pass through the supported WebCodecs colour profile (CICP) without guessing.
    const transfer = { bt709: 1, "iec61966-2-1": 13 }[colorSpace?.transfer];
    const color = colorSpace?.matrix === "bt709" && colorSpace.primaries === "bt709" &&
      transfer && typeof colorSpace.fullRange === "boolean"
      ? box("colr", "nclx", bytes(0, 1, 0, transfer, 0, 1, colorSpace.fullRange ? 128 : 0))
      : zeros(0);
    const avc = box("avc1", zeros(6), bytes(0, 1), zeros(16),
      words((width << 16) | height, 72 << 16, 72 << 16, 0),
      bytes(0, 1), zeros(32), bytes(0, 24, 255, 255), box("avcC", description), color);
    const tables = [
      box("stsd", words(0, 1), avc),
      box("stts", words(0, 1, count, 1)),
      box("stss", words(0, keys.length, ...keys)),
      box("stsc", words(0, 1, 1, count, 1)),
      box("stsz", words(0, 0, count, ...samples.map(sample => sample.data.byteLength)))
    ];
    function metadata(offset) {
      const sizes = box("stbl", ...tables, box("stco", words(0, 1, offset)));
      const info = box("minf", video, dataRef, sizes);
      return box("moov", header, box("trak", track, box("mdia", media, handler, info)));
    }
    const start = fileType.size + metadata(0).size + 8;
    const frames = box("mdat", ...samples.map(sample => sample.data));
    return new Blob([fileType, metadata(start), frames], { type: "video/mp4" });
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
      const settings = { width, height, framerate: fps, bitrate: 6_000_000, latencyMode: "quality" };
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

  window.exportStudioVideo = async ({ canvas, duration, drawFrame, onProgress, signal }) => {
    signal?.throwIfAborted();
    if (!Number.isFinite(duration) || duration <= 0 || duration > 15) {
      throw new Error("영상 길이는 15초 이내로 설정해 주세요.");
    }
    const frames = Math.round(duration * fps);
    const config = await selectCodec(canvas.width, canvas.height);
    signal?.throwIfAborted();
    const samples = [];
    let description, colorSpace;
    let rejectRun;
    const interrupted = new Promise((_, reject) => { rejectRun = reject; });
    const abort = () => rejectRun(signal.reason);
    const encoder = new VideoEncoder({
      output(chunk, metadata) {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        if (metadata.decoderConfig?.description) description = metadata.decoderConfig.description;
        if (metadata.decoderConfig?.colorSpace) colorSpace = metadata.decoderConfig.colorSpace;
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
      if (!valid || (config.avc && !description)) {
        throw new Error("모든 프레임을 저장하지 못했습니다. 다시 시도해 주세요.");
      }
      const result = config.avc ? mp4(config, samples, description, colorSpace) : webm(config, samples);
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
