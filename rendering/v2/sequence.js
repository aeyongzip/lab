"use strict";

// All edits live on an integer frame grid. At 48 kHz every frame spans
// exactly 1600 samples, even at the midpoint of a dissolve.
(() => {
  const score=globalThis.motionScore;
  const fps=30, samples=score.rate/fps, maxScenes=20;
  const allowed=(values,x,fallback)=>values.includes(x)?x:fallback;
  const clamp=(v,lo,hi,def)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):def;
  const string=(v,n)=>typeof v==="string"?v.slice(0,n):"";
  const ratio=v=>allowed(["16:9","9:16","1:1"],v,"16:9");
  const quality=v=>v==="1080"?"1080":"720";
  const songs=Object.keys(score.tracks);
  function options(data={}) {
    return {ratio:ratio(data.ratio),quality:quality(data.quality),
      transition:allowed(["cut","fade","beat"],data.transition,"cut"),
      song:allowed(["scene","none",...songs],data.song,"scene"),
      bpm:Math.round(clamp(data.bpm,50,210,120)),
      volume:Math.round(clamp(data.volume,0,100,80))};
  }

  // A strict allowlist for local storage and portable project files. In
  // particular, URLs, image and audio blobs and file names cannot become
  // scene sources. IDs are always resolved against this version's catalog.
  function scene(raw,allowedIds) {
    const id=raw?.ids?.[0];
    if(!Array.isArray(raw?.ids)||!allowedIds.has(id)) return null;
    const duration=allowed([3,5,6,8,10],raw.duration,6);
    const count=duration*fps;
    const cut=raw.cut||{};
    const enter=Math.round(clamp(cut.enter,0,1-6/count,0)*count);
    const exit=Math.round(clamp(cut.exit,(enter+6)/count,1,1)*count);
    const song=allowed(songs,cut.song,"none");
    return {
      ids:[id],title:string(raw.title,36),subtitle:string(raw.subtitle,64),
      ratio:ratio(raw.ratio),duration,enabled:raw.enabled!==false,
      accent:/^#[a-f0-9]{6}$/i.test(string(raw.accent,8))?raw.accent:null,
      position:allowed(["top","center","bottom"],raw.position,"bottom"),
      sampleText:raw.sampleText===true,
      cut:{enter:enter/count,exit:exit/count,song,offset:0,
        look:allowed(["natural","pop","film","cool","mono"],cut.look,"natural"),
        zoom:Math.round(clamp(cut.zoom,0,14,0)),hit:Math.round(clamp(cut.hit,0,10,0)),
        ease:allowed(["soft","out","linear","loop"],cut.ease,"soft"),
        volume:Math.round(clamp(cut.volume,0,100,75)),snap:cut.snap===true,
        bpm:score.tracks[song]?.bpm??Math.round(clamp(cut.bpm,50,210,120)),
        quality:quality(cut.quality)}
    };
  }
  function plan(scenes,config) {
    const tracks=[];
    const overlap=config.transition==="fade"?12:0;
    let frames=0;
    scenes.forEach((source,index)=>{
      if(!source.enabled) return;
      const bpm=config.song==="scene"?source.cut.bpm:(score.tracks[config.song]?.bpm??config.bpm);
      const beats=config.transition==="beat";
      const length=beats?Math.round(240*fps/bpm):source.duration*fps;
      const start=frames-(tracks.length?overlap:0);
      frames=start+length;
      const settings={...source,ratio:config.ratio,duration:length/fps,
        cut:{...source.cut,bpm}};
      tracks.push({index,start,length,end:frames,settings});
    });
    return {frames,seconds:frames/fps,overlap,tracks,config};
  }
  function layers(plan,frame) {
    frame=clamp(Math.round(frame),0,plan.frames-1,0);
    const active=plan.tracks.filter(t=>frame>=t.start&&frame<t.end);
    return active.map((track,i)=>{
      const offset=frame-track.start;
      const x=i?(offset+0.5)/plan.overlap:0;
      return {track,progress:offset/track.length,alpha:i?x*x*(3-2*x):1};
    });
  }
  function mix({frames,seconds,overlap,tracks,config},personal) {
    const {song,volume}=config;
    if(!tracks.length || song==="none" || !volume) return null;
    if(song==="local") {
      if(!personal) throw new Error("내 오디오를 다시 선택하세요.");
      const offset=Math.round(config.offset*score.rate);
      return score.mix(personal.map(c=>c.subarray(offset)),seconds,volume/100,false);
    }
    if(song!=="scene") return score.mix(score.loop(song),seconds,volume/100);
    if(!tracks.some(t=>t.settings.cut.song!=="none" && t.settings.cut.volume)) return null;
    const output=[new Float32Array(frames*samples),new Float32Array(frames*samples)];
    tracks.forEach(({start,settings},index)=>{
      const {song,volume:gain}=settings.cut;
      if(song==="none"||!gain) return;
      const input=score.mix(score.loop(song),settings.duration,gain*volume/10000);
      const fade=overlap*samples;
      for(let side=0;side<2;side++) {
        const src=input[side],dst=output[side];
        const from=start*samples;
        for(let j=0;j<src.length;j++) {
          let k=1;
          if(index && j<fade) k=j/fade;
          if(index<tracks.length-1 && src.length-j<fade) k=(src.length-j)/fade;
          dst[from+j]+=src[j]*k;
        }
      }
    });
    return output;
  }
  globalThis.motionSequence={fps,maxScenes,options,scene,plan,layers,mix};
})();
