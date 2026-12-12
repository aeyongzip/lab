// Original six-second cue at 120 bpm. No recordings or sample libraries.
export function soundtrack() {
  const rate = 48000;
  const mix = new Float32Array(rate * 6);
  const wave = phase => Math.sin(2 * Math.PI * phase);
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function note(beat, length, signal) {
    const start = Math.round(beat * rate / 2);
    for (let j = 0; j < length * rate; j++) {
      const t = j / rate;
      mix[(start + j) % mix.length] += signal(t) * Math.min(1, t * 500, (length - t) * 120);
    }
  }
  let seed = 8729;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
  const melody = [76,79,83,86, 84,81,79,76, 88,86,83,79];
  for (let i = 0; i < 12; i++) {
    const root = hz([40,36,43,38][Math.floor(i/3)]);
    note(i, .28, t => .53 * wave(54*t + 2.7*(1 - Math.exp(-32*t))) * Math.exp(-13*t));
    note(i+.5, .11, t => .12*noise()*Math.exp(-34*t));
    if (i%2 || i===6) note(i, .175, t => (.23*noise()+.16*wave(187*t))*Math.exp(-22*t));
    note(i+.1,.37, t => .28*(wave(root*t)+.32*wave(2*root*t))*Math.exp(-6*t));
    const f = hz(melody[i]);
    for (const [delay, gain] of [[0, .25], [.75, .07]]) {
      note(i+delay,.42,t => gain*(wave(f*t + .13*wave(2*f*t)*Math.exp(-16*t))+.2*wave(2*f*t))*Math.exp(-8*t));
    }
    if ([1,3,4,8,10,11].includes(i)) note(i+.5,.17,t => .14*wave(f*1.5*t)*Math.exp(-12*t));
  }
  for (const n of [79, 83, 86, 91]) {
    note(6+(n-79)*.018,.78, t => .14*wave(hz(n)*t)*Math.exp(-5*t));
  }
  const audio = Buffer.alloc(mix.length*2);
  mix.forEach((v,i) => audio.writeInt16LE(Math.round(Math.tanh(v*1.25)*27000),i*2));
  return audio;
}
