"use strict";

// Original six-second loops. Web Audio preview, MP4 audio and catalog samples
// all use the same 48 kHz signal. No remote synthesis or recordings.
(() => {
  const rate = 48000;
  const tracks = {
    prism: { name:"Prism", bpm:120 },
    pulse: { name:"Pulse", bpm:120 },
    tide: { name:"Tide", bpm:80 },
    starlight: { name:"별빛 배달부", bpm:120 }
  };
  const wave = t => Math.sin(Math.PI*2*t);
  const hz = note => 440*2**((note-69)/12);
  const cache = new Map();

  function loop(id) {
    if (cache.has(id)) return cache.get(id);
    if (!Object.hasOwn(tracks,id)) return null;
    if (id==="starlight") {
      const mono = starlight();
      cache.set(id,[mono,mono]);
      return cache.get(id);
    }
    const beat = 60/tracks[id].bpm;
    const left=new Float32Array(rate*6), right=left.slice();
    let seed=777;
    const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1);
    function voice(at, seconds, gain, pan, signal, attack=.003, release=.045) {
      const offset = Math.round(at*beat*rate);
      const l = Math.sqrt(1-pan)*gain, r = Math.sqrt(1+pan)*gain;
      for (let j=0;j<seconds*rate;j++) {
        const t=j/rate, i=(j+offset)%left.length;
        const sample=signal(t)*Math.min(1,t/attack,(seconds-t)/release);
        left[i]+=sample*l; right[i]+=sample*r;
      }
    }
    function pluck(at,n,gain,pan=0) {
      const f=hz(n);
      voice(at,1.2,gain,pan,t=>(
        wave(f*t+.12*wave(2*f*t)*Math.exp(-11*t))+.19*wave(f*t*2.001)+.12*wave(f*t*3)
      )*Math.exp(-5.5*t));
    }
    function pad(at,notes,seconds,volume) {
      notes.forEach((n,i)=>{
        const f=hz(n);
        voice(at,seconds,volume,(i%2?-.5:.5),t=>
          (wave(f*t)+.49*wave(f*1.003*t)+.22*wave(f*2*t))*(.76+.24*wave(.5*t)),.32,.83);
      });
    }
    function drums(i,weight) {
      voice(i,.38,.47*weight,0,t=>wave(49*t+2.6*(1-Math.exp(-30*t)))*Math.exp(-11*t));
      voice(i+.5,.13,.074*weight,.24,t=>noise()*Math.exp(-30*t));
      if(i%2) {
        voice(i,.19,.21*weight,-.08,t=>(noise()+.73*wave(196*t))*Math.exp(-19*t));
        voice(i+.035,.115,.09*weight,.12,t=>noise()*Math.exp(-29*t));
      }
    }
    if(id==="tide") {
      pad(0,[38,45,53,60,64],4.1,.077);
      pad(4,[34,41,50,55,60],4.1,.077);
      for (const [i,n] of [74,77,81,88,86,81,77,72].entries()) {
        pluck(i+(i%2?.28:0),n,.12,i%2?.55:-.4);
        pluck(i+.72,n,.045,-.6);
      }
      for(let i=0;i<8;i+=2) voice(i,1,.14,0,t=>wave(45*t)*Math.exp(-4*t),.012);
    } else if(id==="prism") {
      for(let i=0;i<12;i++) {
        if(i%4!==3) drums(i,.71);
        if(i%4===3) drums(i+.5,.33);
        const n=[78,73,81,85,76,71,80,83,73,76,80,88][i];
        pluck(i,n,.17,Math.sin(i*1.3)*.42);
        pluck(i+.75,n,.052,-Math.sin(i*1.3)*.6);
        if(i%4===2) pluck(i+.5,n+4,.095,.38);
        const root=hz([38,40,33][Math.floor(i/4)]);
        voice(i+.07,.47,.22,0,t=>wave(root*t)*Math.exp(-4*t),.018);
      }
      pad(0,[50,57,61,66],2.8,.049);
      pad(4,[52,59,62,68],2.8,.049);
      pad(8,[45,52,59,61],2.8,.049);
    } else {
      for(let i=0;i<12;i++) {
        drums(i,1);
        if(i%4===3) drums(i+.75,.44);
        const root=hz([34,34,34,37,32,32,32,39,30,30,32,37][i]);
        for(const delay of [0,.5]) voice(i+delay,.21,.26,0,t=>
          Math.tanh(1.8*wave(root*t)+.5*wave(2*root*t))*Math.exp(-7*t),.011);
        const f=root*8;
        if(i%3!==1) voice(i+.25,.22,.16,i%2?.25:-.25,t=>
          (wave(f*t+.4*wave(f*.5*t))+.4*wave(1.5*f*t))*Math.exp(-14*t));
        if(i===3||i===7||i===11) pluck(i+.5,82,.13,.27);
      }
    }
    for (const channel of [left,right]) {
      for(let i=0;i<channel.length;i++) channel[i]=Math.tanh(channel[i]*1.48)*.86;
    }
    cache.set(id,[left,right]);
    return cache.get(id);
  }

  function mix(source,duration,volume=1,repeat=true) {
    if (!source) return null;
    const samples=Math.round(rate*duration);
    return source.map(channel=>{
      const result=new Float32Array(samples);
      const end=repeat?samples:Math.min(channel.length,samples);
      for(let i=0;i<end;i++) {
        result[i]=channel[i%channel.length]*volume*Math.min(1,i/144,(end-i)/1440);
      }
      return result;
    });
  }

  // Original six-second cue at 120 bpm. No recordings or sample libraries.
  function starlight() {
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
    return mix.map(value=>Math.round(Math.tanh(value*1.25)*27000)/32768);
  }
  globalThis.motionScore = {rate,tracks,loop,mix};
})();
