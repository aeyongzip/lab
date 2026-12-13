"use strict";

// One H.264 track and an optional AAC track. All timing uses integer
// frames or samples. The film and its media stay in this browser.
(() => {
  const fps = 30;
  const rate = 48000;
  const stamp = (i, scale) => Math.round(i * 1e6 / scale);
  const u8 = (...values) => Uint8Array.from(values);
  const zeros = length => new Uint8Array(length);

  function uintTable(values) {
    const data = new DataView(new ArrayBuffer(4 * values.length));
    values.forEach((value, index) => data.setUint32(index * 4, value));
    return data.buffer;
  }
  const words = (...values) => uintTable(values);
  function box(name, ...parts) {
    const payload = new Blob(parts);
    if (payload.size + 8 > 0xffffffff) throw new Error("영상 파일이 너무 큽니다. 대본을 나눠 저장해 주세요.");
    return new Blob([words(payload.size + 8), name, payload]);
  }

  // Flush bytes into immutable one-second blobs instead of retaining an array
  // of video frames or buffers for the entire film. Only sizes, offsets and
  // keyframe numbers need to remain on the JavaScript heap.
  function track(kind) {
    const video = kind === "video";
    const scale = video ? fps : rate;
    const stride = video ? 1 : 1024;
    const sizes = [], keys = [], chunks = [];
    let description, colorSpace, parts = [], second = 0;
    function flushChunk() {
      if (parts.length) chunks.push({ blob: new Blob(parts), count: parts.length });
      parts = [];
    }
    function push(chunk, meta) {
      const index = sizes.length;
      const unit = index * stride;
      if (video && Math.abs(chunk.timestamp - stamp(index, fps)) > 1) {
        throw new Error("영상 프레임 순서가 맞지 않습니다. 다른 브라우저로 시도해 주세요.");
      }
      if (Math.floor(unit / scale) !== second) {
        flushChunk();
        second = Math.floor(unit / scale);
      }
      if (meta.decoderConfig?.description && !description) description = meta.decoderConfig.description;
      if (meta.decoderConfig?.colorSpace) colorSpace = meta.decoderConfig.colorSpace;
      if (video && chunk.type === "key") keys.push(index + 1);
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      sizes.push(bytes.length);
      parts.push(bytes);
    }
    function finish(samples) {
      flushChunk();
      const required = Math.ceil(samples / stride);
      if (sizes.length !== required || (video && (!description || keys[0] !== 1))) {
        throw new Error(video ? "일부 영상 프레임이 빠졌습니다. 다시 시도해 주세요."
          : "오디오를 끝까지 담지 못했습니다. 소리 설정을 확인해 주세요.");
      }
      return { video, scale, stride, samples, sizes, keys, chunks, description, colorSpace };
    }
    return { push, finish };
  }

  function audioEntry(track) {
    // ISO/IEC 14496-1 ES_Descriptor for AAC-LC. The two-byte fallback
    // AudioSpecificConfig describes exactly the 48 kHz, stereo input below.
    const config = track.description || u8(0x11, 0x90);
    const n = config.byteLength;
    if (n > 100) throw new Error("지원하지 않는 오디오 설정입니다.");
    const esds = box("esds", words(0), u8(3, 23 + n, 0, 2, 0, 4, 15 + n, 0x40, 0x15, 0, 0, 0),
      words(128000, 128000), u8(5, n), config, u8(6, 1, 2));
    return box("mp4a", zeros(6), u8(0, 1), zeros(8), u8(0, 2, 0, 16),
      words(0, rate << 16), esds);
  }

  function movie({ width, height }, video, audio) {
    const tracks = audio ? [video, audio] : [video];
    const duration = video.samples * (rate / fps);
    const matrix = words(65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30);
    const ftyp = box("ftyp", "isom", words(512), "isomiso2avc1mp41");
    const mvhd = box("mvhd", words(0, 0, 0, rate, duration, 65536, 1 << 24),
      zeros(8), matrix, zeros(24), words(tracks.length + 1));
    const dinf = box("dinf", box("dref", words(0, 1), box("url ", words(1))));
    // Canvas AVC may be full-range even if no colour flags are in the bitstream.
    const colorSpace = video.colorSpace;
    const transfer = { bt709: 1, "iec61966-2-1": 13 }[colorSpace?.transfer];
    const color = colorSpace?.matrix === "bt709" && colorSpace.primaries === "bt709" &&
      transfer && typeof colorSpace.fullRange === "boolean"
      ? box("colr", "nclx", u8(0, 1, 0, transfer, 0, 1, colorSpace.fullRange ? 128 : 0))
      : zeros(0);
    const avc = box("avc1", zeros(6), u8(0, 1), zeros(16),
      words((width << 16) | height, 72 << 16, 72 << 16, 0),
      u8(0, 1), zeros(32), u8(0, 24, 255, 255), box("avcC", video.description), color);

    // Interleave short video and audio chunks. This keeps seeking inexpensive
    // even when a downloaded movie is subsequently served over HTTP.
    const payloads = [];
    let bytes = 0;
    for (let i = 0; i < video.chunks.length; i++) {
      for (const track of tracks) {
        const chunk = track.chunks[i];
        if (!chunk) continue;
        chunk.offset = bytes;
        bytes += chunk.blob.size;
        payloads.push(chunk.blob);
      }
    }

    function buildTrack(track, index) {
      const { video, samples, scale, sizes, keys, stride, chunks } = track;
      const header = box("tkhd", words(7, 0, 0, index + 1, 0, duration), zeros(12),
        words(video ? 0 : 1 << 24), matrix, words(video ? width << 16 : 0, video ? height << 16 : 0));
      const media = box("mdhd", words(0, 0, 0, scale, samples, 0x55c40000));
      const handler = box("hdlr", words(0, 0), video ? "vide" : "soun", zeros(12),
        video ? "VideoHandler\0" : "SoundHandler\0");
      const info = video ? box("vmhd", words(1), zeros(8)) : box("smhd", words(0, 0));
      const tables = [box("stsd", words(0, 1), video ? avc : audioEntry(track))];
      const tail = samples % stride;
      tables.push(tail && sizes.length > 1
        ? box("stts", words(0, 2, sizes.length - 1, stride, 1, tail))
        : box("stts", words(0, 1, sizes.length, tail || stride)));
      if (video) tables.push(box("stss", words(0, keys.length), uintTable(keys)));
      const ranges = [];
      chunks.forEach(({ count }, i) => {
        if (!i || chunks[i - 1].count !== count) ranges.push(i + 1, count, 1);
      });
      tables.push(box("stsc", words(0, ranges.length / 3), uintTable(ranges)),
        box("stsz", words(0, 0, sizes.length), uintTable(sizes)));
      return base => {
        const offsets = box("stco", words(0, chunks.length), uintTable(chunks.map(c => base + c.offset)));
        const minf = box("minf", info, dinf, box("stbl", ...tables, offsets));
        return box("trak", header, box("mdia", media, handler, minf));
      };
    }
    const builders = tracks.map(buildTrack);
    const moov = base => box("moov", mvhd, ...builders.map(build => build(base)));
    const base = ftyp.size + moov(0).size + 8;
    if (base + bytes > 0xffffffff) throw new Error("저장 용량을 초과했습니다. 대본을 나눠 주세요.");
    return new Blob([ftyp, moov(base), box("mdat", ...payloads)], { type: "video/mp4" });
  }

  async function encode(Encoder, config, stream, signal, process) {
    signal?.throwIfAborted();
    let fail;
    const interrupted = new Promise((_, reject) => { fail = reject; });
    const abort = () => fail(signal.reason);
    const encoder = new Encoder({
      output(chunk, meta) {
        try { stream.push(chunk, meta); } catch (error) { fail(error); }
      },
      error() {
        fail(new Error(Encoder === VideoEncoder ? "영상 인코더가 중단됐습니다. 다른 탭을 닫고 다시 시도해 주세요."
          : "오디오를 AAC로 변환하지 못했습니다. 소리 설정을 확인해 주세요."));
      }
    });
    async function run() {
      encoder.configure(config);
      await process(encoder);
      signal?.throwIfAborted();
      await encoder.flush();
    }
    signal?.addEventListener("abort", abort, { once: true });
    try {
      await Promise.race([run(), interrupted]);
    } finally {
      signal?.removeEventListener("abort", abort);
      if (encoder.state !== "closed") encoder.close();
    }
  }

  const drain = encoder => new Promise(resolve => encoder.addEventListener("dequeue", resolve, { once: true }));

  // Blob reads and Web Audio decoding have no cancellation API. Release the UI
  // immediately on cancellation and discard any late result before encoding.
  async function abortable(pending, signal) {
    if (!signal) return pending;
    let cancel;
    const stopped = new Promise((_, reject) => { cancel = () => reject(signal.reason); });
    signal.addEventListener("abort", cancel, { once: true });
    try {
      return await Promise.race([pending, stopped]);
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  }

  async function narration(file, samples, signal) {
    signal?.throwIfAborted();
    let source;
    try {
      const context = new OfflineAudioContext(2, 1, rate);
      const bytes = await abortable(file.arrayBuffer(), signal);
      signal?.throwIfAborted();
      source = await abortable(context.decodeAudioData(bytes), signal);
    } catch {
      signal?.throwIfAborted();
      throw new Error("내레이션 파일을 열 수 없습니다. MP3나 WAV 파일을 다시 선택해 주세요.");
    }
    signal?.throwIfAborted();
    if (source.numberOfChannels > 2) throw new Error("모노 또는 스테레오 내레이션 파일을 선택해 주세요.");
    if (source.length > samples + rate / 4) throw new Error("내레이션이 영상보다 깁니다. 영상 길이를 음성에 맞춰 주세요.");
    return [source.getChannelData(0), source.getChannelData(source.numberOfChannels - 1)];
  }

  async function audioTrack(file, pcm, samples, signal, report) {
    const config = { codec: "mp4a.40.2", numberOfChannels: 2, sampleRate: rate, bitrate: 128000 };
    const supports = window.AudioEncoder && window.AudioData &&
      await AudioEncoder.isConfigSupported(config).catch(() => null);
    if (!supports?.supported) throw new Error("이 브라우저는 AAC 저장을 지원하지 않습니다. 최신 Chrome 또는 Edge에서 시도해 주세요.");
    const channels = pcm || await narration(file, samples, signal);
    if (channels.length !== 2 || channels.some(channel => !(channel instanceof Float32Array))) {
      throw new Error("스테레오 오디오 데이터를 확인해 주세요.");
    }
    const stream = track("audio");
    const count = Math.ceil(samples / 1024);
    await encode(AudioEncoder, config, stream, signal, async encoder => {
      for (let i = 0; i < count; i++) {
        signal?.throwIfAborted();
        const offset = i * 1024;
        const data = new Float32Array(2048);
        for (const [c, channel] of channels.entries()) {
          data.set(channel.subarray(offset, Math.min(samples, offset + 1024)), c * 1024);
        }
        const frame = new AudioData({ format: "f32-planar", sampleRate: rate,
          numberOfFrames: 1024, numberOfChannels: 2, timestamp: stamp(offset, rate), data });
        try { encoder.encode(frame); } finally { frame.close(); }
        if (encoder.encodeQueueSize >= 20) await drain(encoder);
        if (i % 12 === 0) report(i / count);
      }
    });
    return stream.finish(samples);
  }

  window.exportStoryVideo = async ({ canvas, duration, drawFrame, onProgress, signal, audioFile, pcm, bitrate = 4_500_000 }) => {
    signal?.throwIfAborted();
    const frames = Math.round(duration * fps);
    if (!Number.isFinite(frames) || frames < 1 || frames > 30 * 60 * fps) {
      throw new Error("영상 한 편은 최대 30분까지 저장할 수 있습니다.");
    }
    const { width, height } = canvas;
    const codec = Math.ceil(width / 16) * Math.ceil(height / 16) > 3600 ? "avc1.42E028" : "avc1.42E01F";
    const config = { codec, width, height, framerate: fps, bitrate,
      latencyMode: "quality", avc: { format: "avc" } };
    const supported = window.VideoEncoder && window.VideoFrame &&
      await VideoEncoder.isConfigSupported(config).catch(() => null);
    if (!supported?.supported) throw new Error("이 브라우저에서는 MP4를 만들 수 없습니다. 최신 Chrome 또는 Edge에서 열어 주세요.");
    onProgress?.(0);
    const weight = (audioFile || pcm) ? 0.08 : 0;
    const audio = weight ? await audioTrack(audioFile, pcm, frames * (rate / fps), signal,
      value => onProgress?.(weight * value)) : null;
    const video = track("video");
    await encode(VideoEncoder, config, video, signal, async encoder => {
      for (let i = 0; i < frames; i++) {
        signal?.throwIfAborted();
        await drawFrame(i / fps);
        signal?.throwIfAborted();
        const frame = new VideoFrame(canvas, { timestamp: stamp(i, fps), duration: stamp(i + 1, fps) - stamp(i, fps) });
        try { encoder.encode(frame, { keyFrame: i % fps === 0 }); } finally { frame.close(); }
        if (encoder.encodeQueueSize >= 5) await drain(encoder);
        if (i % 3 === 0) onProgress?.(weight + (1 - weight) * i / frames);
      }
    });
    signal?.throwIfAborted();
    const result = movie(canvas, video.finish(frames), audio);
    onProgress?.(1);
    return result;
  };
})();
