import "../rendering/v2/motion-score.js";

export function soundtrack() {
  const [mono] = globalThis.motionScore.loop("starlight");
  const audio = Buffer.alloc(mono.length * 2);
  mono.forEach((v,i) => audio.writeInt16LE(Math.round(v*32768),i*2));
  return audio;
}
