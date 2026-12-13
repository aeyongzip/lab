"use strict";

// The transport and the renderer use the same 30 fps boundaries. A text cue
// is a half-open interval [in, out) on that grid, stored as relative positions
// to preserve it when the duration changes.
const cutDesk = (() => {
  const $ = id => document.getElementById(id);
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const frameCount = () => Number(durationField.value)*30;
  const seconds = frame => (frame/30).toFixed(2);
  const score = window.motionScore;
  const looks = [
    ["natural","원본","none"],["pop","선명","contrast(1.13) saturate(1.36)"],
    ["cool","새벽","saturate(.84) hue-rotate(18deg) contrast(1.1)"],
    ["film","필름","sepia(.33) saturate(1.08) contrast(.91)"],
    ["mono","흑백","grayscale(1) contrast(1.13)"]
  ];
  const filterFor = key => looks.find(look=>look[0]===key)?.[2] ?? "none";
  const ruler=$("ruler"), region=$("title-region"), area=region.closest(".track-area");
  const trimIn=$("trim-in"), trimOut=$("trim-out"), start=$("cut-in"), finish=$("cut-out");
  const quality=$("studio-quality");
  const soundButtons = $("music-tracks");
  const repeat = $("studio-loop");
  const review = $("movie-review");
  const player = review.querySelector("video");
  const zoom=$("cut-zoom"),hit=$("cut-hit"),ease=$("cut-ease"),volume=$("cut-level");
  const offset=$("cut-offset"), tempo=$("cut-tempo");
  const fileInput=$("cut-file"), fileMessage=$("file-message");
  let enter=0,exit=1,look="natural",song="none",snap=false,section="base";
  let personal=null, loading=false, audio=null, transport, cachedMix, waveformKey, uiKey;
  let thumbnailId=null, dragging=null, looping=false;
  let history=[], index=-1, lastField="", lastAt=0, restoring=false;

  function read() {
    return {
      enter,exit,look,zoom:Number(zoom.value),ease:ease.value,hit:Number(hit.value),snap,
      song,volume:Number(volume.value),offset:Number(offset.value),quality:quality.value,
      bpm:score.tracks[song]?.bpm || clamp(Math.round(Number(tempo.value)||120),50,210)
    };
  }
  function restore(value={}) {
    const v = value&&typeof value==="object" ? value : {};
    const count=frameCount();
    enter=clamp(Math.round((Number(v.enter)||0)*count),0,count-6)/count;
    exit=clamp(Math.round((Number(v.exit)||1)*count),Math.round(enter*count)+6,count)/count;
    zoom.value=v.zoom??0;
    hit.value=v.hit??0;
    ease.value="soft";
    selectValue(ease,v.ease);
    look=looks.some(([k])=>v.look===k)?v.look:"natural";
    snap=v.snap===true;
    song=Object.hasOwn(score.tracks,v.song)||(v.song==="local"&&personal) ? v.song:"none";
    volume.value=v.volume??75;
    tempo.value=clamp(Number(v.bpm)||120,50,210);
    offset.value=v.offset??0;
    quality.value=v.quality==="1080"?"1080":"720";
    uiKey=null;
  }
  function tab(value, focus=false) {
    section=guided?"base":value;
    studio.dataset.tab=section;
    $("motion-fields").hidden=section!=="motion";
    $("sound-fields").hidden=section!=="sound";
    studio.querySelectorAll(".edit-tabs button").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.show===section)));
    if(focus) {
      fields.scrollTop=0;
      if(matchMedia("(max-width:860px)").matches) studio.querySelector(".edit-tabs").scrollIntoView({block:"nearest"});
    }
  }
  for (const button of studio.querySelectorAll("[data-show]")) {
    button.addEventListener("click",()=>tab(button.dataset.show,true));
  }
  function init(value) {
    history=[];index=-1;lastField="";
    restore(value);
    tab("base");
    studio.classList.remove("focus-mode");
    $("studio-focus").setAttribute("aria-pressed","false");
    $("studio-focus").setAttribute("aria-label","미리보기 확대");
    fields.scrollTop=0;
    $("mv-fields").open=false;
    $("studio-loop").setAttribute("aria-pressed","false");
    looping=false;
  }

  function record(settings) {
    if(restoring || dragging) return;
    const snapshot=JSON.stringify({ ...settings, output:outputField.value });
    if (snapshot===history[index]) return;
    const target=document.activeElement;
    const field=target?.matches("input:not([type=file]),textarea")?target.id:"";
    const now=performance.now();
    history.splice(index+1);
    if(field && field===lastField && now-lastAt<750 && index>0) history[index]=snapshot;
    else {
      history.push(snapshot);
      if(history.length>60) history.shift();
      index=history.length-1;
    }
    lastField=field;
    lastAt=now;
    updateHistory();
  }
  function updateHistory() {
    $("undo").disabled=!!exportRun||index<1;
    $("redo").disabled=!!exportRun||index>=history.length-1;
  }
  function jump(delta) {
    if(exportRun || loading || dragging || !history[index+delta]) return;
    stopPreview();
    restoring=true;
    lastField="";
    const data=JSON.parse(history[index+=delta]);
    try {
      loadDraft(data,data.ids);
      selectValue(outputField,data.output);
      restore(data.cut);
      updateDraft(true);
    } finally { restoring=false;updateHistory(); }
  }
  $("undo").addEventListener("click",()=>jump(-1));
  $("redo").addEventListener("click",()=>jump(1));

  function labelSong() {
    if (song==="local" && personal) return "내 오디오";
    return score.tracks[song]?.name || "무음";
  }
  function soundtrack(settings) {
    const cut=settings.cut;
    if(cut.song==="none" || !cut.volume) return null;
    const key=[cut.song,cut.volume,cut.offset,settings.duration].join("/");
    if(cachedMix?.key===key) return cachedMix.channels;
    const own=cut.song==="local";
    const input=own?personal?.map(channel=>channel.subarray(Math.round(cut.offset*score.rate))):score.loop(cut.song);
    if(!input) return null;
    const channels=score.mix(input,settings.duration,cut.volume/100,!own);
    cachedMix={key,channels};
    return channels;
  }
  function silence() {
    if (transport) {
      transport.stop();
      transport.disconnect();
      transport=null;
    }
  }
  function startAudio(settings,from) {
    return monitor(soundtrack(settings),settings.duration,from,looping);
  }
  function monitor(channels,duration,from,repeat=false) {
    silence();
    if(!channels) return null;
    try {
      audio??=new AudioContext();
      if(audio.state==="suspended") audio.resume().catch(()=>{});
      const clip=audio.createBuffer(2,channels[0].length,score.rate);
      channels.forEach((channel,i)=>clip.copyToChannel(channel,i));
      const sound=audio.createBufferSource();
      sound.buffer=clip;
      sound.connect(audio.destination);
      sound.loop=repeat;
      const begin=audio.currentTime;
      sound.start(begin,from*duration);
      transport=sound;
      return ()=>from+(audio.currentTime-begin)/duration;
    } catch {
      studioStatus.textContent="오디오 미리보기를 시작하지 못했습니다. 소리 재생 권한을 확인하세요.";
      return null;
    }
  }
  function selectSong(next) {
    if(exportRun||loading) return;
    stopPreview();
    song=next;
    if(score.tracks[song]) tempo.value=score.tracks[song].bpm;
    if(song!=="none" && Number(volume.value)===0) volume.value=75;
    updateDraft();
  }
  for(const [id,track] of Object.entries(score.tracks)) {
    const button=action("score-button","","",()=>selectSong(id));
    button.dataset.song=id;
    const artwork=element("span","record-sleeve");
    const graphic={prism:"prism-loop",pulse:"type-beat",tide:"light-tide",starlight:"mv-remix"}[id];
    artwork.append(previewImage(recordById.get(graphic).item,"original"));
    button.append(artwork,element("strong","",track.name),element("small","",track.bpm+" BPM"),icon("check"));
    soundButtons.append(button);
  }
  $("no-sound").addEventListener("click",()=>selectSong("none"));
  $("file-use").addEventListener("click",()=>{ if(personal) selectSong("local"); });
  async function decodeMusic(file) {
    if(file.size>20*1024*1024 || !file.type.startsWith("audio/")) throw new Error("20MB 이하의 오디오 파일을 선택하세요.");
    const ctx=new OfflineAudioContext(2,1,score.rate);
    const data=await ctx.decodeAudioData(await file.arrayBuffer()).catch(()=>{
      throw new Error("오디오를 열 수 없어요. 다른 MP3 또는 WAV 파일을 선택하세요.");
    });
    if(data.numberOfChannels>2 || !data.length) throw new Error("모노 또는 스테레오 파일을 선택하세요.");
    return {channels:[data.getChannelData(0),data.getChannelData(data.numberOfChannels-1)],duration:data.duration};
  }
  fileInput.addEventListener("change",async()=>{
    const file=fileInput.files[0];
    if(!file || loading || exportRun) return;
    stopPreview();
    loading=true;
    exportButton.disabled=fileInput.disabled=true;
    fileMessage.textContent="오디오를 확인하고 있어요.";
    try {
      const data=await decodeMusic(file);
      personal=data.channels;
      cachedMix=waveformKey=null;
      offset.max=Math.max(0,data.duration-.1).toFixed(2);
      offset.value=0;
      song="local";
      fileMessage.textContent=data.duration.toFixed(1)+"초 · 영상 길이만큼 사용합니다. 짧으면 남은 구간은 무음입니다.";
    } catch(error) {
      fileInput.value="";
      fileMessage.textContent=error.name==="Error"?error.message:"오디오를 열 수 없어요. 다른 MP3 또는 WAV 파일을 선택하세요.";
    } finally {
      loading=false;
      fileInput.disabled=false;
      exportButton.disabled=!!exportRun;
      if(studio.open) updateDraft();
    }
  });
  quality.addEventListener("input",()=>updateDraft());
  for(const [key,name,filter] of looks) {
    const button=action("look","","",()=>{look=key;updateDraft();});
    button.dataset.look=key;
    const preview=element("span");
    preview.style.filter=filter;
    button.append(preview,name);
    $("look-buttons").append(button);
  }
  $("effects-reset").addEventListener("click",()=>{
    enter=0;exit=1;look="natural";snap=false;
    hit.value=zoom.value=0;
    ease.value="soft";
    uiKey=null;
    updateDraft();
  });
  $("trim-snap").addEventListener("click",()=>{ snap=!snap;updateDraft(); });

  function limits() {
    const count=frameCount();
    const a=clamp(Math.round(enter*count),0,count-6);
    const b=clamp(Math.round(exit*count),a+6,count);
    return [a,b,count];
  }
  function seek(frame) {
    stopPreview();
    untouched=false;
    updatePosition(clamp(frame/frameCount(),0,1));
  }
  function trim(left,frame,magnet=false) {
    if(exportRun) return;
    let [a,b,count]=limits();
    if(snap&&magnet) {
      const length=30*60/read().bpm;
      if(frame>2 && frame<count-2) frame=Math.round(frame/length)*length;
    }
    if(left) a=clamp(Math.round(frame),0,b-6);
    else b=clamp(Math.round(frame),a+6,count);
    enter=a/count;
    exit=b/count;
    uiKey=null;
    seek(left?a:b-1);
    updateDraft();
  }
  function atPointer(event) {
    const box=area.getBoundingClientRect();
    return Math.round((event.clientX-box.left)*frameCount()/box.width);
  }
  area.addEventListener("pointerdown",event=>{
    if (event.button!==0 || !event.isPrimary) return;
    const node=event.target;
    const edge=node===trimIn||node===trimOut;
    if(edge && (guided || exportRun)) return;
    const target=edge?node:area;
    target.setPointerCapture(event.pointerId);
    if(edge) node.focus({preventScroll:true});
    dragging={id:event.pointerId,mode:edge?"trim":"seek",left:node===trimIn};
    if(!edge) seek(atPointer(event));
    event.preventDefault();
  });
  area.addEventListener("pointermove",event=>{
    if(dragging?.id!==event.pointerId) return;
    const frame=atPointer(event);
    if(dragging.mode==="trim") trim(dragging.left,frame,true);
    else seek(frame);
  });
  function endDrag(event) {
    if(dragging?.id!==event.pointerId) return;
    const changed=dragging.mode==="trim";
    dragging=null;
    if(changed) record(draft());
  }
  area.addEventListener("pointerup",endDrag);
  area.addEventListener("pointercancel",endDrag);
  area.addEventListener("lostpointercapture",endDrag);
  for(const left of [true,false]) {
    const node=left?trimIn:trimOut;
    const input=left?start:finish;
    node.addEventListener("keydown",event=>{
      const [a,b,count]=limits();
      const step=event.shiftKey?10:1;
      const frame=left?a:b;
      const targets={ArrowLeft:frame-step,ArrowRight:frame+step,ArrowDown:frame-step,ArrowUp:frame+step,Home:0,End:count};
      if(Object.hasOwn(targets,event.key)) {
        event.preventDefault();
        event.stopPropagation();
        trim(left,targets[event.key]);
      }
    });
    input.addEventListener("change",()=>trim(left,Number(input.value)*30));
  }
  function levels() {
    for(const node of [zoom,hit,volume,offset]) {
      const out=studio.querySelector('output[for="'+node.id+'"]');
      out.textContent=node===offset?Number(node.value).toFixed(2)+"초":node.value+"%";
      node.style.setProperty("--amount",100*Number(node.value)/Math.max(1,Number(node.max))+"%");
    }
  }
  function drawWaves(settings) {
    const canvas=$("track-waves");
    const ctx=canvas.getContext("2d");
    const channels=soundtrack(settings);
    const key=channels?cachedMix.key:"silent";
    if(waveformKey===key) return;
    waveformKey=key;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!channels) return;
    const samples=channels[0];
    ctx.fillStyle="#239776";
    const columns=250;
    for(let i=0;i<columns;i++) {
      const from=Math.floor(i*samples.length/columns),to=Math.floor((i+1)*samples.length/columns);
      let peak=0;
      for(let k=from;k<to;k+=8) peak=Math.max(peak,Math.abs(samples[k]),Math.abs(channels[1][k]));
      const h=Math.max(1,Math.min(46,peak*84));
      ctx.fillRect(i*4,26-h/2,2.5,h);
    }
  }
  function sync(settings) {
    if(guided) tab("base");
    studio.querySelector(".track-labels").inert=guided;
    trimIn.disabled=trimOut.disabled=!!exportRun || guided;
    const {cut,duration}=settings;
    const [a,b,count]=limits();
    const audioLabel=cut.volume?labelSong():"무음";
    const brief=settings.title.trim()||settings.subtitle.trim();
    const key=[a,b,count,cut.bpm,cut.snap].join("/");
    if(key!==uiKey) {
      const labels=Array.from({length:duration+1},(_,i)=>{
        const tick=element("span","",i+"s");
        tick.style.left=i/duration*100+"%";
        return tick;
      });
      ruler.replaceChildren(...labels);
      region.style.left=a/count*100+"%";
      region.style.width=(b-a)/count*100+"%";
      area.style.setProperty("--beat",60/cut.bpm/duration*100+"%");
      area.classList.toggle("snapping",cut.snap);
      start.value=seconds(a);finish.value=seconds(b);
      start.max=seconds(b-6);finish.min=seconds(a+6);finish.max=seconds(count);
      for(const [node,min,max,value] of [[trimIn,0,b-6,a],[trimOut,a+6,count,b]]) {
        node.setAttribute("aria-valuemin",min);node.setAttribute("aria-valuemax",max);
        node.setAttribute("aria-valuenow",value);node.setAttribute("aria-valuetext",seconds(value)+"초");
      }
      uiKey=key;
    }
    $("studio-seek").step=String(1/count);
    $("trim-snap").setAttribute("aria-pressed",String(snap));
    $("beat-hint").textContent=cut.bpm+" BPM · 사운드 탭에서 음악이나 기준 박자를 바꿀 수 있어요.";
    const title=recordById.get(settings.ids[0]).item.title;
    area.querySelector(".scene-track span").textContent=comparing?title+" + "+recordById.get(settings.ids[1]).item.title:title;
    area.querySelector(".text-track span").textContent=brief||"문구 없음";
    area.querySelector(".text-track").classList.toggle("empty",!brief);
    area.querySelector(".audio-track span").textContent=audioLabel;
    area.querySelector(".audio-track").classList.toggle("empty",audioLabel==="무음");
    $("studio-sound").replaceChildren(icon(audioLabel==="무음"?"silent":"sound"));
    $("no-sound").setAttribute("aria-pressed",String(song==="none"));
    $("file-start").hidden=song!=="local";
    $("file-use").hidden=!personal||song==="local";
    $("tempo-wrap").hidden=Object.hasOwn(score.tracks,song);
    volume.disabled=song==="none";
    for(const button of soundButtons.children) button.setAttribute("aria-pressed",String(song===button.dataset.song));
    for(const button of $("look-buttons").children) {
      button.setAttribute("aria-pressed",String(look===button.dataset.look));
      if (thumbnailId!==sourceA.value) {
        const {item,name}=recordById.get(sourceA.value);
        const thumb=item.kind==="archive-clip"?makeImage(item.poster,name,""):previewImage(item,name);
        button.querySelector("span").replaceChildren(thumb);
      }
    }
    thumbnailId=sourceA.value;
    quality.hidden=outputField.value==="pair"||!download.hidden;
    $("video-review").hidden=download.hidden;
    levels();
    drawWaves(settings);
    record(settings);
    return audioLabel;
  }
  function setTime(p) {
    area.style.setProperty("--head",p*100+"%");
    const current=Math.round(frameCount()*p);
    clock.textContent=seconds(current)+" / "+durationField.value+".00";
    seekBar.setAttribute("aria-valuetext",seconds(current)+"초, 총 "+durationField.value+"초");
  }
  $("frame-prev").addEventListener("click",()=>seek(Math.round(position*frameCount())-1));
  $("frame-next").addEventListener("click",()=>seek(Math.round(position*frameCount())+1));
  repeat.addEventListener("click",()=>{
    looping=!looping;
    if(transport) transport.loop=looping;
    repeat.setAttribute("aria-pressed",String(looping));
  });
  $("studio-sound").addEventListener("click",()=>tab("sound",true));
  $("studio-focus").addEventListener("click",()=>{
    const full=studio.classList.toggle("focus-mode");
    $("studio-focus").setAttribute("aria-pressed",String(full));
    $("studio-focus").setAttribute("aria-label",full?"편집기로 돌아가기":"미리보기 확대");
    studio.scrollTop=0;
  });
  studio.addEventListener("cancel",event=>{
    if(studio.classList.contains("focus-mode")) {
      event.preventDefault();
      $("studio-focus").click();
    }
  });
  studio.addEventListener("keydown",event=>{
    if(event.defaultPrevented || event.isComposing || event.target.closest("input,textarea,select,[contenteditable]")) return;
    const cmd=event.metaKey||event.ctrlKey;
    if(cmd && ["z","y"].includes(event.key.toLowerCase())) {
      event.preventDefault();jump(event.shiftKey||event.key.toLowerCase()==="y"?1:-1);
    } else if(!cmd && (event.key==="ArrowLeft" || event.key==="ArrowRight")) {
      event.preventDefault();seek(Math.round(position*frameCount())+(event.key==="ArrowLeft"?-1:1)*(event.shiftKey?10:1));
    } else if(event.code==="Space" && !event.target.closest("button,summary,a")) {
      event.preventDefault();startPreview();
    }
  });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) stopPreview(); });
  function reviewFile(result) {
    stopPreview();
    player.src=result.href;
    const link=review.querySelector("a");
    link.href=result.href;link.download=result.download;
    review.showModal();
    player.play().catch(()=>{});
  }
  $("video-review").addEventListener("click",()=>reviewFile(download));
  review.addEventListener("close",()=>{
    player.pause();player.removeAttribute("src");player.load();
    review.querySelector("a").removeAttribute("href");
  });
  studio.addEventListener("close",()=>{
    if(!studio.open) {silence();dragging=null;review.close();}
  });

  // Render before applying the camera and grade. The same path is used by
  // preview, single/paired movies, and PNG export. No CSS-only preview effects.
  function decorate(source) {
    const canvas=element("canvas");
    const width=canvas.width=source.canvas.width;
    const height=canvas.height=source.canvas.height;
    const ctx=canvas.getContext("2d",{alpha:false});
    async function draw(settings,p) {
      const {cut,duration}=settings;
      const count=Math.round(duration*30);
      const a=clamp(Math.round(cut.enter*count),0,count-6);
      const b=clamp(Math.round(cut.exit*count),a+6,count);
      const frame=Math.min(count-1,Math.max(0,Math.round(p*count)));
      const titleProgress=clamp((frame-a)/(b-a),0,1);
      await source.draw({...settings,titleProgress,showTitle:frame>=a&&frame<b},frame/count);
      const t=frame/count;
      const curve={soft:t*t*(3-2*t),linear:t,out:1-(1-t)**3,loop:.5-.5*Math.cos(t*Math.PI*2)}[cut.ease]??t;
      const phase=t*duration*cut.bpm/60%1;
      const pulse=(1-phase)**5;
      const scale=1+(cut.zoom*curve+cut.hit*pulse)/100;
      const crop=1/scale;
      ctx.save();
      ctx.filter=filterFor(cut.look);
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(source.canvas,width*(1-crop)/2,height*(1-crop)/2,width*crop,height*crop,0,0,width,height);
      ctx.restore();
    }
    return {canvas,draw,dispose:source.dispose};
  }
  function busy(value) {
    quality.disabled=value;
    for(const button of $("scene-actions").children) button.disabled=value;
    trimIn.disabled=trimOut.disabled=value||guided;
    $("frame-save").disabled=value;
    for (const button of studio.querySelectorAll(".edit-tabs button,[data-show]")) button.disabled=value;
    $("studio-sound").disabled=value;
    updateHistory();
  }
  $("frame-save").addEventListener("click",async()=>{
    if (exportRun || loading || window.mvInputs.pending) return;
    stopPreview();
    const settings=draft();
    const pair=outputField.value==="pair";
    const id=settings.ids[Number(outputField.value)];
    const control=new AbortController();
    exportRun=control;
    busy(true);fields.disabled=compareDrafts.disabled=exportButton.disabled=true;
    fullEditor.disabled=guidedEditor.disabled=nextButton.disabled=prevButton.disabled=true;
    let frame;
    try {
      const n=Math.min(frameCount()-1,Math.round(position*frameCount()));
      await document.fonts.ready;
      control.signal.throwIfAborted();
      frame=pair?pairRenderer(settings):sourceRenderer(id,settings.cut.quality==="1080");
      await frame.draw(settings,n/frameCount());
      const blob=await new Promise(resolve=>frame.canvas.toBlob(resolve,"image/png"));
      if(!blob) throw new Error("이미지를 저장할 수 없습니다.");
      control.signal.throwIfAborted();
      const link=element("a");
      link.href=URL.createObjectURL(blob);
      link.download="aeyong-"+(pair?"pair":id)+"-"+n+".png";
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      notifyUser("현재 프레임을 PNG로 저장했어요.");
    } catch(error) {
      if(!control.signal.aborted) notifyUser(error.message);
    } finally {
      frame?.dispose();
      if(exportRun===control) {
        exportRun=null;nextButton.disabled=false;setExportState(false);
      }
    }
  });
  return {init,read,restore,tab,sync,setTime,decorate,busy,silence,soundtrack,startAudio,monitor,reviewFile,decodeMusic,
    get loop(){return looping;},get pending(){return loading;}};
})();
