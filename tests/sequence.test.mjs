import test from "node:test";
import assert from "node:assert/strict";
import "../rendering/v2/motion-score.js";
import "../rendering/v2/sequence.js";

const {rate,tracks,loop,mix}=globalThis.motionScore;
const sequence=globalThis.motionSequence;
const ids=new Set(["a","b","c"]);
const shot=(id,duration=3,cut={},extra={})=>sequence.scene({ids:[id],duration,cut,...extra},ids);
const plan=(rows,extra)=>sequence.plan(rows,sequence.options(extra));
test("each built-in soundtrack is six seconds of bounded stereo and loops at its true length",()=>{
  for(const song of Object.keys(tracks)) {
    assert.equal(loop(song).length,2);
    for(const side of loop(song)) {
      assert.equal(side.length,6*rate);
      assert.ok(side.some(n=>Math.abs(n)>.1));
      assert.ok(side.every(n=>Number.isFinite(n) && Math.abs(n)<=1));
    }
    for(const side of mix(loop(song),9,.5)) {
      assert.equal(side.length,9*rate);
      assert.equal(Math.abs(side[0]),0);
      assert.ok(Math.abs(side.at(-1))<.001);
      assert.ok(side.slice(rate,2*rate).every((v,i)=>v===side[7*rate+i]));
    }
  }
  assert.equal(loop("missing"),null);
});
test("a one-off audio file pads with silence and never repeats into the next line",()=>{
  const source=new Float32Array(rate).fill(.8);
  const [side]=mix([source,source],3,.5,false);
  assert.ok(Math.abs(side[rate/2]-.4)<.001);
  assert.ok(side.subarray(rate).every(n=>n===0));
});
test("session audio respects offset and preserves beat timing even when reopening without the file",()=>{
  const config={...sequence.options({transition:"beat",bpm:100}),song:"local",offset:.2};
  const shots=[shot("a"),shot("b")];
  const p=sequence.plan(shots,config);
  assert.equal(p.seconds,4.8);
  const source=new Float32Array(rate*5).fill(.6,rate/5,rate);
  const [data]=sequence.mix(p,[source,source]);
  assert.ok(data[rate/10]>.45);
  assert.ok(data.slice(rate*.8).every(n=>n===0));
  const silent=plan(shots,{...config,song:"none"});
  assert.equal(silent.frames,p.frames);
  assert.equal(sequence.mix(silent),null);
});
test("portable scenes only refer to valid catalog items and preserve safe edit controls",()=>{
  assert.equal(shot("http://example.org/foreign.mp4"),null);
  assert.equal(sequence.scene([],ids),null);
  const local=shot("b",9,{song:"local",offset:10,enter:1,exit:-1,volume:300,zoom:-.4,hit:90,
    quality:"1080",fileName:"private.wav"},{title:"a".repeat(80),accent:"red",ratio:"0:0",file:"blob:private"});
  assert.ok(!JSON.stringify(local).includes("private"));
  assert.equal(local.cut.song,"none");
  assert.equal(local.cut.offset,0);
  assert.equal(local.duration,6);
  assert.equal(local.cut.quality,"1080");
  assert.deepEqual([local.ratio,local.accent,local.title.length],["16:9",null,36]);
  assert.equal(Math.round((local.cut.exit-local.cut.enter)*6*30),6);
  assert.deepEqual([local.cut.volume,local.cut.zoom,local.cut.hit],[100,0,10]);
  assert.deepEqual(sequence.scene(local,ids),local);
  assert.equal(sequence.options({song:"toString"}).song,"scene");
});
test("cut boundaries are half-open, preserve order, skip muted scenes and clamp scrubbing at the last frame",()=>{
  const p=plan([shot("c",5),shot("a",6,{}, {enabled:false}),shot("b",8)]);
  assert.equal(p.frames,390);
  const at=n=>sequence.layers(p,n).map(layer=>layer.track.index);
  assert.deepEqual(at(0),[0]);
  assert.deepEqual(at(149),[0]);
  assert.deepEqual(at(150),[2]);
  assert.deepEqual(at(390),[2]);
  assert.equal(sequence.mix(p),null);
  assert.deepEqual(sequence.layers(plan([]),0),[]);
});
test("dissolves overlap by 12 frames and align 48 kHz audio to the same boundaries",()=>{
  const rows=[shot("a",3,{song:"prism"}),shot("b",3,{song:"pulse"}),shot("c",3,{song:"tide"})];
  const p=plan(rows,{transition:"fade",ratio:"9:16",volume:100});
  assert.equal(p.seconds,8.2);
  assert.deepEqual(p.tracks.map(t=>t.start),[0,78,156]);
  assert.equal(p.tracks[0].settings.ratio,"9:16");
  assert.equal(rows[0].ratio,"16:9");
  for(let n=0;n<p.frames;n++) {
    const layers=sequence.layers(p,n);
    assert.equal(layers.length,n>=78&&n<90||n>=156&&n<168?2:1);
    assert.ok(layers.every(l=>l.progress>=0 && l.progress<1 && l.alpha>0 && l.alpha<=1));
  }
  const alpha=n=>sequence.layers(p,n)[1].alpha;
  assert.ok(alpha(83)<.5 && alpha(84)>.5 && alpha(89)>.99);
  const [left]=sequence.mix(p);
  assert.equal(left.length,246*1600);
  assert.ok(left.every(n=>Math.abs(n)<=1));
  const offset=84*1600;
  const expected=(loop("prism")[0][offset]+loop("pulse")[0][6*1600])*.75/2;
  assert.ok(Math.abs(left[offset]-expected)<1e-6);
});
test("four-beat cuts follow the chosen score and one continuous soundtrack spans edits",()=>{
  const rows=[shot("a",10),shot("b",5)];
  for(const [song,duration] of [["prism",4],["tide",6]]) {
    const p=plan(rows,{transition:"beat",song});
    assert.equal(p.seconds,duration);
    assert.equal(p.tracks[1].settings.cut.bpm,tracks[song].bpm);
    assert.deepEqual(sequence.mix(p),mix(loop(song),duration,.8));
  }
  assert.equal(sequence.mix(plan(rows,{song:"prism",volume:0})),null);
  const p=plan([shot("c",6,{song:"pulse"}),shot("a",3,{bpm:107})],{transition:"beat"});
  assert.equal(sequence.mix(p)[0].length,p.frames*1600);
});
