"use strict";

(() => {
  const $=id=>document.getElementById(id);
  const seq=window.motionSequence;
  const ids=new Set([...sourceA.options].map(o=>o.value));
  const key="reel", version="aeyong-motion-1";
  const root=$("reel"), list=$("reel-list"), results=$("reel-download");
  const picture=$("reel-picture"), bar=$("reel-seek"), stage=$("reel-screen");
  const state=$("reel-state"), status=$("reel-status"), play=$("reel-play");
  const controls=["ratio","song","transition","quality","volume"];
  const palette=["#445cff","#8657e9","#1f9d9b","#db5f77","#c48328"];
  const time=n=>(n/seq.fps).toFixed(2);
  const short=n=>Number(time(n))+"초";
  const nameOf=scene=>scene.title.trim() || recordById.get(scene.ids[0]).item.title;
  const defaults=()=>({scenes:[],config:seq.options()});
  let scenes=[],config,edits=[],editing,stored=true,external=false;
  let plan,preview,frame=0,playbackId,rendering,now=-1,buffer;
  const posters=new WeakMap();
  const music=$("reel-song");
  const ownFile=$("reel-file");
  let audio,decoding;
  for(const [id,song] of Object.entries(window.motionScore.tracks)) {
    music.append(new Option(song.name+" · "+song.bpm,id));
  }

  function parse(data,strict=false) {
    if(data?.version!==version||!Array.isArray(data.scenes)||data.scenes.length>seq.maxScenes) {
      if(strict) throw new Error("에용 모션 스튜디오의 프로젝트 파일을 선택해 주세요.");
      return defaults();
    }
    const scenes=data.scenes.map(row=>seq.scene(row,ids)).filter(Boolean);
    if(strict && (!scenes.length || scenes.length!==data.scenes.length)) {
      throw new Error("현재 편집실에서 열 수 없는 장면이 포함되어 있습니다.");
    }
    return {scenes,config:seq.options(data.config||{})};
  }
  function pack(){
    const saved=config.song==="local"?seq.options({...config,song:"none"}):config;
    return {version,scenes,config:saved};
  }
  function clearResult() {
    if(results.hasAttribute("href")) {
      URL.revokeObjectURL(results.href);
      results.removeAttribute("href");
    }
    results.hidden=true;
  }
  function reload() {
    clearResult();
    ({scenes,config}=parse(readLocal(key,null)));
    edits=[];editing=undefined;external=false;
    refreshShelf();
    if(root.open) rebuild();
  }
  function remember() {
    if(external) reload();
    edits.push({scenes:scenes.slice(),config});
    if(edits.length>24) edits.shift();
  }
  function persist() {
    stored=writeLocal(key,pack());
    state.textContent=stored?"이 브라우저에 저장됨":"이 창에서만 유지";
    state.title=stored?"":"파일로 저장해 주세요.";
    $("reel-undo").disabled=!edits.length;
    clearResult();
    refreshShelf();
  }
  function refreshActions() {
    if(!scenes.includes(editing)) editing=undefined;
    const add=$("scene-add");
    add.querySelector("span").textContent=editing?"변경 저장":"장면 보관";
    add.querySelector(".icon").replaceWith(icon(editing?"check":"plus"));
    add.title=editing?"선택한 장면의 설정을 변경합니다.":"문구와 설정만 보관합니다. 직접 넣은 파일은 제외됩니다.";
    $("scene-copy").hidden=!editing;
    $("scene-open").querySelector("b").textContent=scenes.length;
  }
  function label(scene) {
    const {item}=recordById.get(scene.ids[0]);
    const text=element("span","reel-info");
    const main=nameOf(scene);
    const detail=[main!==item.title?item.title:"",scene.ratio,scene.duration+"초"].filter(Boolean);
    text.append(element("b","",main),element("small","",detail.join(" · ")));
    return text;
  }
  function thumb(scene) {
    const {item,name}=recordById.get(scene.ids[0]);
    const img=item.kind==="archive-clip"?makeImage(item.poster,name,""):previewImage(item,name);
    img.alt="";
    // Keep typography, palette and framing identifiable across variants.
    // Never reach into the live studio or decode private media for a poster.
    if(item.kind==="graphic") {
      if(!posters.has(scene)) {
        const c=element("canvas");
        [c.width,c.height]=dimensions(scene.ratio).map(n=>n/5);
        const context=c.getContext("2d",{alpha:false});
        window.drawMotionGraphic(context,{...scene,style:item.id,progress:.5,titleProgress:.5});
        posters.set(scene,c.toDataURL("image/webp",.85));
      }
      img.src=posters.get(scene);
      img.className="scene-cover";
    }
    return img;
  }
  function refreshShelf() {
    refreshActions();
    $("scene-count").textContent=scenes.length;
    $("saved-count").dataset.scenes=scenes.length;
    updateSaved();
    paintShelf();
  }
  function paintShelf() {
    const shelf=$("scene-shelf");
    if($("my-scenes").hidden) {shelf.replaceChildren();return;}
    if(scenes.length) {
      shelf.replaceChildren(...scenes.map(scene=>{
        const button=action("shelf-item","","",()=>edit(scene));
        button.append(thumb(scene),label(scene),icon("pen"));
        button.setAttribute("aria-label",nameOf(scene)+" 편집");
        return button;
      }));
    } else {
      const guide=element("p","","편집실에서 장면을 보관하면 이곳에서 이어서 편집할 수 있어요.");
      const link=element("a","","6초 예시로 시작하기");
      link.href="#reel";
      shelf.replaceChildren(guide,link);
    }
  }
  function edit(scene) {
    if(rendering || exportRun) return;
    if(root.open) leave();
    if(studio.open && !scene) return;
    editing=scene;
    refreshActions();
    if(!studio.open) openStudio(scene?.ids,false,scene??{});
    else if(scene) {
      stopPreview();
      guided=false;
      loadDraft(scene,scene.ids);
      cutDesk.restore(scene.cut);
      cutDesk.tab("base",true);
      untouched=true;
      position=.5;
      updateDraft(true);
      studio.scrollTop=0;
    }
    if(scene) titleField.focus({preventScroll:true});
  }
  function addScene(asCopy) {
    if(exportRun || cutDesk.pending || window.mvInputs.pending) return;
    const data=draft();
    const both=outputField.value==="pair";
    const chosen=both?data.ids:[data.ids[Number(outputField.value)]];
    const index=asCopy||both?-1:scenes.indexOf(editing);
    if(scenes.length+chosen.length-(index>=0?1:0)>seq.maxScenes) {
      notifyUser("한 프로젝트에 최대 "+seq.maxScenes+"개까지 보관할 수 있어요.");
      return;
    }
    const rows=chosen.map(id=>seq.scene({...data,ids:[id],
      sampleText:data.sampleText && id===data.ids[0],
      enabled:index<0||editing.enabled},ids));
    remember();
    if(!scenes.length) config={...config,ratio:data.ratio,quality:data.cut.quality};
    if(index<0) {
      scenes.push(...rows);
      editing=undefined;
    } else scenes[index]=editing=rows[0];
    persist();
    const files=data.cut.song==="local" || (chosen.includes("mv-remix")&&
      [...$("mv-fields").querySelectorAll("input")].some(input=>input.files?.length));
    const message=!stored?"이 창에만 담았어요. 프로젝트 파일로 저장하세요."
      :files?"내 파일을 제외한 장면 설정만 보관했어요."
      :both?"A와 B를 두 장면으로 보관했어요.":index>=0?"장면의 변경사항을 저장했어요.":"내 장면에 보관했어요. 장면 잇기에서 확인하세요.";
    notifyUser(message);
  }
  $("scene-add").addEventListener("click",()=>addScene(false));
  $("scene-copy").addEventListener("click",()=>addScene(true));
  $("scene-open").addEventListener("click",()=>open());
  $("reel-add").addEventListener("click",()=>edit());
  $("reel-create").addEventListener("click",()=>edit());
  studio.addEventListener("close",()=>{if(!studio.open){editing=undefined;refreshActions();}});

  // The sequence renderer is independent of live inspector values and of
  // uploaded assets. Hold at most two sources while blending adjacent scenes.
  function renderer(p,canvas,full=false) {
    [canvas.width,canvas.height]=dimensions(p.config.ratio,full);
    const ctx=canvas.getContext("2d",{alpha:false});
    const sources=new Map();
    let disposed=false;
    async function draw(n) {
      const layers=seq.layers(p,n);
      for(const [track,source] of sources) {
        if(!layers.some(l=>l.track===track)) {
          source.dispose();
          sources.delete(track);
        }
      }
      await Promise.all(layers.map(({track,progress})=>{
        if(!sources.has(track)) {
          sources.set(track,sourceRenderer(track.settings.ids[0],full,p.config.ratio,true));
        }
        return sources.get(track).draw(track.settings,progress);
      }));
      if(disposed) return;
      for(const {track,alpha} of layers) {
        ctx.globalAlpha=alpha;
        ctx.drawImage(sources.get(track).canvas,0,0);
      }
      ctx.globalAlpha=1;
    }
    function dispose() {
      disposed=true;
      for(const source of sources.values()) source.dispose();
      sources.clear();
    }
    return {draw,dispose,canvas};
  }
  function halt() {
    if(playbackId!==undefined) cutDesk.silence();
    cancelAnimationFrame(playbackId);
    playbackId=undefined;
    play.setAttribute("aria-label","이어 재생");
    play.replaceChildren(icon("play"));
  }
  async function paint(active) {
    active.busy=true;
    try {
      while(active===preview && active.next!=null) {
        const n=active.next;
        active.next=null;
        await active.draw(n);
        if(active===preview) stage.classList.remove("pending");
      }
    } catch(error) {
      if(preview===active && error.name!=="AbortError") {
        halt();
        status.textContent="장면을 열지 못했어요. 다른 장면을 선택해 주세요.";
      }
    } finally {active.busy=false;}
  }
  function seek(n) {
    if(!plan.frames || !preview) return;
    frame=Math.max(0,Math.min(plan.frames,Math.round(n)));
    bar.value=frame;
    const caption=time(frame)+" / "+time(plan.frames);
    $("reel-clock").textContent=caption;
    bar.setAttribute("aria-valuetext",short(frame)+" / "+short(plan.frames));
    const layers=seq.layers(plan,frame);
    const current=layers.at(-1).alpha>=.5?layers.at(-1).track:layers[0].track;
    if(now!==current.index) {
      now=current.index;
      $("reel-now").textContent=String(plan.tracks.indexOf(current)+1).padStart(2,"0")+"  /  "+nameOf(current.settings);
      [...list.children].forEach((li,i)=>li.classList.toggle("current",i===now));
    }
    preview.next=frame;
    if(!preview.busy) paint(preview);
  }
  function toggle() {
    if(!plan.frames || rendering || decoding) return;
    if(playbackId!==undefined) return halt();
    if(frame>=plan.frames) frame=0;
    const start=frame/plan.frames;
    if(buffer===undefined) buffer=seq.mix(plan,audio?.channels);
    const audioClock=cutDesk.monitor(buffer,plan.seconds,start);
    const begin=performance.now();
    play.setAttribute("aria-label","일시 정지");
    play.replaceChildren(icon("pause"));
    function tick(time) {
      const ratio=audioClock?audioClock():start+Math.max(0,time-begin)/(plan.seconds*1000);
      const n=Math.floor(ratio*plan.frames);
      if(n!==frame) seek(n);
      if(n>=plan.frames) halt();
      else playbackId=requestAnimationFrame(tick);
    }
    playbackId=requestAnimationFrame(tick);
  }
  play.addEventListener("click",toggle);
  picture.addEventListener("click",toggle);
  bar.addEventListener("input",()=>{halt();seek(Number(bar.value));});
  function go(delta) {
    halt();
    const tracks=plan.tracks, i=tracks.findIndex(t=>t.index===now);
    if(i<0) return;
    const next=tracks[(i+delta+tracks.length)%tracks.length];
    seek(next.start+(next.start?plan.overlap:0));
  }
  $("reel-prev").addEventListener("click",()=>go(-1));
  $("reel-next").addEventListener("click",()=>go(1));
  function modified(next) {
    persist();
    rebuild(next);
  }
  function item(scene,index) {
    const li=element("li","reel-item");
    li.style.setProperty("--clip",palette[index%palette.length]);
    const check=element("input");
    check.type="checkbox";
    check.checked=scene.enabled;
    check.setAttribute("aria-label",nameOf(scene)+" 포함");
    check.addEventListener("change",()=>{
      remember();
      scenes[index]={...scene,enabled:check.checked};
      if(scene===editing) editing=scenes[index];
      modified(index);
      list.children[index].querySelector("input").focus({preventScroll:true});
    });
    const choose=action("reel-select","","",()=>{
      const shot=plan.tracks.find(t=>t.index===index);
      if(!shot) return;
      halt();
      seek(shot.start+Math.floor(shot.length/2));
    });
    choose.disabled=!scene.enabled;
    choose.append(thumb(scene),label(scene));
    choose.setAttribute("aria-label",nameOf(scene)+" 미리보기");
    li.append(check,choose);
    function button(symbol,text,handler,disabled=false) {
      const b=action("reel-action",symbol,"",handler);
      b.title=text;
      b.setAttribute("aria-label",(index+1)+"번 장면 "+text);
      b.disabled=disabled;
      li.append(b);
    }
    function move(delta) {
      const to=index+delta;
      if(!scenes[to]) return;
      remember();
      [scenes[index],scenes[to]]=[scenes[to],scenes[index]];
      modified(to);
      const row=list.children[to];
      const b=row.querySelector(delta<0?".icon-up":".icon-down").parentElement;
      (b.disabled?row.querySelector("input"):b).focus();
    }
    button("up","위로 이동",()=>move(-1),index===0);
    button("down","아래로 이동",()=>move(1),index===scenes.length-1);
    button("pen","편집",()=>edit(scene));
    button("trash","보관함에서 삭제",()=>{
      remember();
      scenes.splice(index,1);
      modified(Math.max(0,index-1));
      status.textContent="장면을 뺐어요. 상단의 실행 취소로 되돌릴 수 있습니다.";
      $("reel-undo").focus({preventScroll:true});
    });
    return li;
  }
  function updateOutput() {
    const busy=!!rendering||!!decoding;
    const empty=!plan.frames;
    const ready=!!results.getAttribute("href");
    $("reel-export").disabled=empty;
    $("reel-options").disabled=$("reel-quality").disabled=!scenes.length || busy;
    $("reel-volume").disabled=config.song==="none";
    $("reel-undo").disabled=!edits.length||busy;
    $("project-open").disabled=$("reel-add").disabled=busy;
    $("project-save").disabled=!scenes.length;
    $("reel-export").hidden=$("reel-quality").hidden=busy||ready;
    $("reel-cancel").hidden=$("reel-progress").hidden=!rendering;
    results.hidden=$("reel-review").hidden=!ready;
    list.inert=busy;
    bar.disabled=play.disabled=$("reel-next").disabled=$("reel-prev").disabled=busy||empty;
    root.setAttribute("aria-busy",String(busy));
    const [w,h]=dimensions(config.ratio,config.quality==="1080");
    status.textContent=decoding?"오디오를 확인하고 있어요.":busy?"영상 준비 중…":empty?(scenes.length?"사용할 장면을 체크하세요.":"장면을 보관하면 시작할 수 있어요."):
      w+" × "+h+"  ·  30fps  ·  "+short(plan.frames);
  }
  function updateTrack() {
    const strip=$("reel-strip");
    strip.replaceChildren(...plan.tracks.map(({index,start,length},i)=>{
      const clip=element("span","",String(i+1).padStart(2,"0")+"    "+nameOf(scenes[index]));
      clip.style.setProperty("--clip",palette[index%palette.length]);
      // Align the edges to the 50% cross-fade point under the playhead.
      const a=start+(i?plan.overlap/2:0);
      const b=start+length-(i+1<plan.tracks.length?plan.overlap/2:0);
      clip.style.left=100*a/plan.frames+"%";
      clip.style.width=100*(b-a)/plan.frames+"%";
      return clip;
    }));
    bar.max=Math.max(1,plan.frames);
    $("reel-track").hidden=$("reel-transport").hidden=!plan.frames;
    $("reel-length").textContent=plan.frames?plan.tracks.length+"장면 · "+short(plan.frames):"";
    $("reel-count").textContent=scenes.length;
    $("reel-welcome").hidden=!!scenes.length;
    picture.hidden=!plan.frames;
    if(!plan.frames) $("reel-now").textContent=scenes.length?"장면을 선택하세요":"미리보기";
    stage.classList.toggle("empty",!plan.frames&&!!scenes.length);
    stage.classList.toggle("pending",!!plan.frames);
  }
  function rebuild(index,keep=false) {
    halt();
    if(!root.open) return;
    buffer=undefined;
    preview?.dispose();
    now=-1;
    plan=seq.plan(scenes,config);
    root.classList.toggle("welcome",!scenes.length);
    if(stored) state.textContent=scenes.length?(config.song==="local"?"파일 제외 저장":"이 브라우저에 저장됨"):"";
    $("project-error").hidden=true;
    const own=config.song==="local";
    $("reel-private").hidden=!own && !(config.song==="none"&&config.transition==="beat");
    $("reel-offset").parentElement.hidden=$("reel-audio-hint").parentElement.hidden=!own;
    $("reel-bpm").value=config.bpm;
    if(config.song==="local") {
      $("reel-offset").value=config.offset;
      const remaining=audio.duration-config.offset;
      $("reel-audio-hint").textContent="내 파일 "+audio.duration.toFixed(1)+"초 · 이 탭에서만 사용합니다."+
        (remaining<plan.seconds?" 마지막 "+(plan.seconds-remaining).toFixed(1)+"초는 무음입니다.":"");
    }
    for(const id of controls) $("reel-"+id).value=config[id];
    root.querySelector('output[for="reel-volume"]').textContent=config.volume+"%";
    const y=list.scrollTop;
    list.replaceChildren(...scenes.map(item));
    list.scrollTop=y;
    updateTrack();
    updateOutput();
    root.dataset.ratio=config.ratio;
    $("reel-add").lastChild.textContent=studio.open?"편집실로":"새 장면";
    preview=plan.frames?renderer(plan,picture):undefined;
    if(!plan.frames) return;
    const shot=plan.tracks.find(t=>t.index===index);
    const n=keep?frame:shot?shot.start+Math.floor(shot.length/2):0;
    seek(n);
    const active=preview;
    document.fonts.ready.then(()=>{if(preview===active && playbackId===undefined) seek(frame);});
  }
  $("reel-undo").addEventListener("click",()=>{
    if(!edits.length||rendering) return;
    ({scenes,config}=edits.pop());
    modified();
  });
  // Uploaded audio is scoped to this tab. Undo cannot reattach a released
  // file or silently replace it with a different recording.
  function forgetAudio() {
    audio=null;
    music.querySelector('[value="local"]')?.remove();
    for(const snapshot of edits) {
      if(snapshot.config.song==="local") snapshot.config=seq.options({...snapshot.config,song:"none"});
    }
  }
  $("reel-pick").addEventListener("click",()=>ownFile.click());
  $("reel-remove").addEventListener("click",()=>{
    remember();
    forgetAudio();
    config=seq.options({...config,song:"none"});
    modified();
  });
  ownFile.addEventListener("change",async()=>{
    const file=ownFile.files[0];
    ownFile.value="";
    if(!file || rendering||decoding) return;
    halt();
    const task=decoding=cutDesk.decodeMusic(file);
    updateOutput();
    try {
      const result=await task;
      if(decoding!==task||!root.open) return;
      remember();
      forgetAudio();
      audio=result;
      music.append(new Option("내 오디오","local"));
      $("reel-offset").max=Math.max(0,result.duration-.1).toFixed(2);
      config={...config,song:"local",volume:config.volume||80,offset:0};
      decoding=null;
      modified();
    } catch(error) {
      if(decoding!==task) return;
      decoding=null;
      updateOutput();
      status.textContent=error.message;
    }
  });
  for(const id of [...controls,"offset","bpm"]) {
    const input=$("reel-"+id);
    input.addEventListener("change",()=>{
      if(rendering) return;
      remember();
      const next={...config,[id]:["volume","bpm","offset"].includes(id)?+input.value:input.value};
      config=seq.options(next);
      if(next.song==="local"&&audio) {
        config.song="local";
        config.bpm=Math.max(50,Math.min(210,Math.round(+next.bpm||120)));
        config.offset=Math.max(0,Math.min(+$("reel-offset").max,+next.offset||0));
      }
      persist();
      rebuild(null,true);
    });
  }
  $("reel-volume").addEventListener("input",event=>{
    root.querySelector('output[for="reel-volume"]').textContent=event.target.value+"%";
  });
  $("reel-sample").addEventListener("click",()=>{
    if(scenes.length) return;
    remember();
    scenes=[
      ["type-beat","PRISM","01   /   LIGHT STUDY","#ff542c",0,4],
      ["prism-loop","빛의 궤적","02   /   REFRACTION","#7952dd",10,4],
      ["light-tide","Afterglow","03   /   잔광","#37deeb",8,1]
    ].map(([id,title,subtitle,accent,zoom,hit])=>seq.scene({
      ids:[id],duration:3,title,subtitle,accent,cut:{song:"prism",zoom,hit}
    },ids));
    config=seq.options({song:"prism",transition:"beat",quality:"1080"});
    modified();
    toggle();
  });

  $("project-open").addEventListener("click",()=>$("project-file").click());
  $("project-file").addEventListener("change",async event=>{
    const file=event.target.files[0];
    event.target.value="";
    if(!file || rendering) return;
    try {
      if(file.size>131072) throw new Error("128KB 이하의 프로젝트 파일을 선택해 주세요.");
      const project=parse(JSON.parse(await file.text()),true);
      if(!root.open||rendering) return;
      if(scenes.length+project.scenes.length>seq.maxScenes) throw new Error("최대 "+seq.maxScenes+"개까지 담을 수 있어요. 기존 장면을 먼저 정리하세요.");
      remember();
      const count=scenes.length;
      if(!count) config=project.config;
      scenes.push(...project.scenes);
      modified(count);
      status.textContent=count?"기존 장면 뒤에 추가했어요. 전환과 음악은 현재 설정을 유지합니다.":"프로젝트를 불러왔어요.";
    } catch(error) {
      status.textContent=error instanceof SyntaxError?"올바른 프로젝트 파일을 선택해 주세요.":error.message;
      $("project-error").textContent=status.textContent;
      $("project-error").hidden=false;
    }
  });
  $("project-save").addEventListener("click",()=>{
    const file=new Blob([JSON.stringify(pack(),null,2)],{type:"application/json"});
    const link=element("a");
    link.href=URL.createObjectURL(file);
    link.download="aeyong-"+scenes.length+"-scenes.json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    if(config.song==="local") status.textContent="프로젝트에는 음원 파일이 포함되지 않습니다. 다시 열 때 음원을 선택하세요.";
  });
  async function render() {
    if(rendering || decoding || !plan.frames) return;
    halt();
    const task=rendering=new AbortController();
    const signal=task.signal;
    const movie=plan;
    let engine;
    $("reel-progress").value=0;
    updateOutput();
    try {
      await document.fonts.ready;
      signal.throwIfAborted();
      const full=movie.config.quality==="1080";
      engine=renderer(movie,element("canvas"),full);
      const blob=await window.exportStoryVideo({
        canvas:engine.canvas,duration:movie.seconds,signal,
        bitrate:full?12_000_000:6_000_000,
        pcm:buffer??seq.mix(movie,audio?.channels),
        drawFrame:t=>engine.draw(Math.round(t*seq.fps)),
        onProgress:p=>{
          if(task!==rendering||signal.aborted) return;
          $("reel-progress").value=p;
          status.textContent="영상 만드는 중  "+Math.floor(100*p)+"%";
        }
      });
      signal.throwIfAborted();
      results.href=URL.createObjectURL(blob);
      results.download="aeyong-reel-"+movie.tracks.length+"-"+Number(time(movie.frames))+"s.mp4";
      recordUsage([...new Set(movie.tracks.map(row=>row.settings.ids[0]))],"export");
      rendering=null;
      updateOutput();
      results.focus({preventScroll:true});
      status.textContent="MP4  ·  "+(blob.size/1048576).toFixed(1)+" MB  ·  "+short(movie.frames);
    } catch(error) {
      if(task!==rendering) return;
      rendering=null;
      updateOutput();
      status.textContent=signal.aborted?"영상 만들기를 중단했어요.":error.message;
    } finally {
      engine?.dispose();
      if(external&&root.open) {
        reload();
        status.textContent="다른 탭에서 저장한 장면을 반영했어요.";
      }
    }
  }
  $("reel-export").addEventListener("click",render);
  $("reel-cancel").addEventListener("click",()=>rendering?.abort());
  $("reel-review").addEventListener("click",()=>{halt();cutDesk.reviewFile(results);});
  function open() {
    if(root.open||exportRun||cutDesk.pending||window.mvInputs.pending) return;
    stopPreview();
    pauseDetailVideos();
    if(external) reload();
    root.showModal();
    root.scrollTop=0;
    rebuild();
  }
  function leave() {
    halt();
    decoding=null;
    rendering?.abort();
    rendering=null;
    buffer=undefined;
    preview?.dispose();
    preview=null;
    if(location.hash==="#reel") history.replaceState(null,"","#"+activeLibrary);
    if(root.open) root.close();
  }
  root.addEventListener("close",()=>{ if(!root.open) leave(); });
  root.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||event.target.closest("input,select,textarea")) return;
    if(event.code==="Space" && !event.target.closest("button,a")) {
      event.preventDefault();toggle();
    }
  });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&root.open) halt(); });
  function checkRoute() {
    if(location.hash==="#reel") open();
    else if(root.open) leave();
  }
  window.addEventListener("hashchange",checkRoute);
  window.addEventListener("storage",event=>{
    if(event.key && event.key!=="aeyong.lab."+key) return;
    if(rendering) {external=true;return;}
    reload();
  });
  document.addEventListener("DOMContentLoaded",checkRoute,{once:true});
  new MutationObserver(paintShelf).observe($("my-scenes"),{attributes:true,attributeFilter:["hidden"]});
  reload();
})();
