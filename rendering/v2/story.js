"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const {storyPlan: plan, storyPaint: paint} = window;
  const sound = $("sound"), script = $("script"), strip = $("cuts");
  const monitor = $("monitor").getContext("2d",{alpha:false});
  const examples = {
    port: [
      "배가 끊긴 작은 항구에 누가 편지를 보냈을까요?",
      "새벽 안개 속에서 빨간 배 한 척이 항구로 들어왔습니다.",
      "선장이 부두에서 나무 상자를 열었습니다.",
      "상자 안에는 오래된 편지 한 통이 들어 있었습니다.",
      "소녀는 등대 앞에서 편지를 펼쳤습니다.",
      "편지에는 마을에서 숲으로 이어지는 지도가 그려져 있었습니다.",
      "소녀는 강아지와 함께 숲길을 달렸습니다.",
      "숲이 끝나는 곳에 작은 기차역이 보였습니다.",
      "기차역에서 할아버지가 손을 흔들었습니다.",
      "할아버지는 주머니에서 작은 열쇠를 꺼냈습니다.",
      "비가 내리자 소녀는 우산을 쓰고 마을을 걸었습니다.",
      "집 안에서 할아버지가 낡은 상자를 열었습니다.",
      "사진 속 파란 배는 먼 바다를 건너고 있었습니다.",
      "사진 한쪽에는 항구에서 손을 흔드는 할머니가 있었습니다.",
      "할머니는 오래전 이 바다에서 편지를 썼습니다.",
      "저녁 항구에서 소녀는 답장을 썼습니다.",
      "밤이 되자 등대 곁을 빨간 배가 지나갔습니다."
    ],
    science: [
      "로켓을 타고 지구를 떠나면 가장 먼저 무엇이 보일까요?",
      "과학자는 연구실에서 컴퓨터로 궤도를 확인합니다.",
      "새벽 하늘로 로켓이 솟아오릅니다.",
      "구름 위로 올라가자 하늘이 점점 어두워집니다.",
      "우주에서 내려다본 지구는 푸른 공처럼 보입니다.",
      "우주비행사는 작은 카메라로 지구를 찍습니다.",
      "먼 우주에서 달이 모습을 드러냅니다.",
      "지구의 연구실로 사진 한 장이 도착합니다.",
      "아이들이 교실에서 지구본을 가리킵니다.",
      "그 작은 별 안에 우리 집이 있습니다."
    ],
    economy: [
      "매일 마시는 커피가 천 원 오르면 한 달에 얼마를 더 쓸까요?",
      "가게에서 커피 한 잔을 3,000원에 샀다고 가정해 봅시다.",
      "다음 날 같은 커피의 가격이 4,000원으로 올랐습니다.",
      "커피를 사러 가는 날은 한 달에 스무 번입니다.",
      "한 달 커피값은 60,000원에서 80,000원이 됩니다.",
      "차이는 한 달에 20,000원입니다.",
      "이 습관을 일 년 내내 유지하면 240,000원을 더 씁니다.",
      "오늘 마신 커피 한 잔을 장부에 적어 봅니다."
    ]
  };
  const modes = {scene:"삽화",data:"수치 강조",type:"움직이는 글자"};
  const fields = {mode:modes,place:plan.places,actor:{none:"없음",...plan.names},
    time:plan.times,weather:plan.weathers,action:plan.actions};
  const projectKey = "aeyong.lab.script.v1";
  let theme=plan.themes[0], cuts=[], film=null, selected=0, position=0, original="";
  let audioFile=null, audioLen=0, needsAudio=false, picking=false, controller=null, resultUrl="";
  let playing=false, dirty=false, initializing=true, frameId, noticeTimer, saveTimer, previewTimer;
  const photos=new Map();
  const pad=v=>String(v).padStart(2,"0");
  const clock=t=>pad(Math.floor(t/60))+":"+pad(Math.floor(t%60));
  const pace=()=>Number($("pace").value);
  const working=()=>!$("work").hidden;
  const joined=()=>cuts.map(c=>c.text).join("\n");
  const rate=()=>audioFile?1:pace();
  function notice(message){
    clearTimeout(noticeTimer);
    $("report").textContent=message;
    $("report").hidden=false;
    noticeTimer=setTimeout(()=>$("report").hidden=true,6000);
  }
  function saveBlob(content,type,name){
    const link=document.createElement("a");
    link.download=name;
    link.href=URL.createObjectURL(new Blob([content],{type}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  function pick(button,input,handler){
    $(button).onclick=()=>$(input).click();
    $(input).onchange=async()=>{
      const file=$(input).files[0];
      $(input).value="";
      if(!file)return;
      try{await handler(file);}catch(e){notice(e.message);}
    };
  }
  function state(){
    return {
      version:1,script:working()?joined():script.value,theme:theme.id,pace:pace(),cc:$("cc").checked,
      revised:!working()&&original!==script.value,
      cuts:cuts.map(c=>({text:c.text,direction:c.direction,seconds:c.seconds,
        override:c.override,photo:photos.has(c)||!!c.photo})), audio:!!audioFile||needsAudio
    };
  }
  function saveLocal(){
    clearTimeout(saveTimer);
    if(!dirty)return;
    try{
      if(!script.value.trim()&&!working()&&!cuts.length) localStorage.removeItem(projectKey);
      else localStorage.setItem(projectKey,JSON.stringify(state()));
      $("saved-hint").textContent=working()||script.value.trim()?"이 기기에 저장됨":"";
      dirty=false;
    }catch{$("saved-hint").textContent="파일로 저장해 주세요";}
  }
  function saveSoon(){
    if(initializing)return;
    dirty=true;
    clearTimeout(saveTimer);
    saveTimer=setTimeout(saveLocal,400);
  }
  function forgetPhotos(){
    for(const im of photos.values())im.close();
    photos.clear();
  }
  function loadProject(input){
    const invalid=()=>{throw new Error("이 편집실에서 저장한 프로젝트 JSON 파일을 열어 주세요.");};
    if(input?.version!==1||typeof input.script!=="string"||input.script.length>100000||
        !Array.isArray(input.cuts)||input.cuts.length>2400)invalid();
    const restored=input.cuts.map(c=>{
      if(typeof c?.text!=="string"||!c.text.trim()||Array.from(c.text).length>80||
          typeof c.direction!=="string"||c.direction.length>240||!Number.isFinite(c.seconds)||
          c.seconds<=0||c.seconds>1800)invalid();
      const override={};
      for(const [key,options] of Object.entries(fields)){
        const val=c.override?.[key];
        if(typeof val==="string"&&Object.hasOwn(options,val))override[key]=val;
      }
      return {text:c.text,direction:c.direction,seconds:c.seconds,override,photo:!!c.photo};
    });
    if(!input.script.trim()&&!restored.length)invalid();
    stop();
    forgetPhotos();
    detach();
    cuts=restored;
    original=joined();
    script.value=input.revised||!cuts.length?input.script:original;
    needsAudio=!!input.audio;
    if(needsAudio)$("audio-hint").textContent="프로젝트에 쓰던 녹음을 다시 연결해 주세요.";
    selected=0;
    $("pace").value=[.8,1,1.25].includes(input.pace)?String(input.pace):"1";
    $("cc").checked=input.cc!==false;
    chooseTheme(plan.themes.find(t=>t.id===input.theme)||plan.themes[0]);
    showSetup();
    if(input.audio||cuts.some(c=>c.photo))notice("대본과 연출을 불러왔습니다. 녹음과 이미지는 다시 연결해 주세요.");
    else notice("저장한 대본과 화풍을 불러왔습니다.");
  }
  pick("open-project","project-file",async file=>{
    if(file.size>4000000)throw new Error("프로젝트 파일이 너무 큽니다.");
    let value;
    try{value=JSON.parse(await file.text());}catch{throw new Error("JSON 파일을 읽을 수 없습니다.");}
    if(script.value.trim()&&!confirm("지금 편집 중인 내용을 열려는 프로젝트로 바꿀까요?"))return;
    loadProject(value);
  });
  $("save-project").onclick=()=>{
    if(!working()&&!script.value.trim())return notice("먼저 대본을 넣어 주세요.");
    saveBlob(JSON.stringify(state(),null,2),"application/json","aeyong-story.json");
    notice("대본과 연출을 저장했습니다. 녹음과 이미지 원본은 따로 보관해 주세요.");
  };

  function detach(){
    sound.pause();
    const url=sound.getAttribute("src");
    if(url){sound.removeAttribute("src");sound.load();URL.revokeObjectURL(url);}
    audioFile=null;audioLen=0;needsAudio=false;
    $("audio-name").textContent="내레이션 (선택)";
    $("audio-hint").textContent="녹음 길이에 비례해 장면 시간을 나눕니다.";
    $("attach").textContent="파일 선택";
  }
  pick("attach","audio-file",async file=>{
    picking=$("attach").disabled=$("make-story").disabled=$("open-project").disabled=true;
    try{
      await new Promise((resolve,reject)=>{
        sound.onloadedmetadata=resolve;
        sound.onerror=()=>reject(new Error("이 녹음을 열 수 없어요. MP3나 WAV 파일을 선택해 주세요."));
        sound.src=URL.createObjectURL(file);
        sound.load();
      });
      if(!Number.isFinite(sound.duration)||sound.duration<=0||sound.duration>1800)
        throw new Error("길이를 확인할 수 있는 30분 이내의 녹음을 넣어 주세요.");
      audioLen=sound.duration;audioFile=file;needsAudio=false;
      $("audio-name").textContent=file.name;
      $("audio-hint").textContent=clock(audioLen)+" · 문장 길이에 따라 시간을 나눕니다.";
      $("attach").textContent="빼기";
    }catch(e){detach();throw e;}
    finally{
      sound.onerror=sound.onloadedmetadata=null;
      picking=$("attach").disabled=$("make-story").disabled=$("open-project").disabled=false;
      estimate();
    }
  });
  $("attach").onclick=()=>{
    if(audioFile){detach();estimate();}
    else $("audio-file").click();
  };

  const sample=document.createElement("canvas");
  sample.width=448;sample.height=252;
  const sampleCtx=sample.getContext("2d",{alpha:false});
  let lastPreview;
  function refreshWall(){
    const first=script.value.trim().slice(0,160).split("\n")[0];
    let scene=first&&plan.timeline(plan.create(first)).scenes[0];
    if(!scene||scene.mode!=="scene")scene=plan.timeline(plan.create("해 질 무렵 항구로 빨간 배 한 척이 들어옵니다.")).scenes[0];
    if(lastPreview===scene.seed)return;
    lastPreview=scene.seed;
    plan.themes.forEach((t,i)=>{
      paint.draw(sampleCtx,scene,scene.end*.52,t,false);
      $("theme-wall").children[i].firstChild.getContext("2d").drawImage(sample,0,0);
    });
  }
  function chooseTheme(t){
    theme=t;
    $("style-name").textContent=t.name;
    $("work-theme").value=t.id;
    for(const btn of $("theme-wall").children)btn.setAttribute("aria-pressed",String(btn.dataset.theme===t.id));
    saveSoon();
  }
  for(const t of plan.themes){
    const tile=document.createElement("button"), canvas=document.createElement("canvas");
    canvas.width=sample.width;canvas.height=sample.height;
    tile.dataset.theme=t.id;
    tile.append(canvas,document.createElement("span"));
    tile.lastChild.textContent=t.name;
    tile.onclick=()=>chooseTheme(t);
    $("theme-wall").append(tile);
    $("work-theme").add(new Option(t.name,t.id));
  }
  function estimate(){
    const raw=script.value.trim();
    const list=original===script.value&&cuts.length?cuts:raw.length>100000?[]:plan.create(raw);
    const duration=audioLen||list.reduce((n,c)=>n+c.seconds,0)/rate();
    $("estimate").textContent=raw.length>100000?"대본을 여러 편으로 나눠 주세요.":
      raw.length.toLocaleString("ko-KR")+"자 · "+list.length+"장면 · "+clock(Math.round(duration*30)/30)+" 예상";
    clearTimeout(previewTimer);
    previewTimer=setTimeout(refreshWall,220);
    saveSoon();
  }
  function setScript(text){
    if((cuts.length||script.value.trim()&&!Object.values(examples).some(rows=>rows.join("\n")===script.value))&&
        !confirm("현재 대본과 장면별 수정 내용을 바꿀까요?"))return;
    if(text.length>100000)return notice("대본을 여러 편으로 나눠 주세요.");
    script.value=text;
    original="";
    forgetPhotos();
    cuts=[];selected=0;
    estimate();
  }
  script.oninput=estimate;
  for(const b of document.querySelectorAll("[data-example]"))b.onclick=()=>setScript(examples[b.dataset.example].join("\n"));
  pick("open-text","text-file",async file=>{
    if(file.size>400000)throw new Error("대본을 여러 편으로 나눠 주세요.");
    setScript(await file.text());
  });
  $("clear-text").onclick=()=>setScript("");
  function showSetup(){
    $("setup").hidden=false;$("work").hidden=true;
    estimate();window.scrollTo(0,0);
  }
  $("back-script").onclick=()=>{
    stop();
    original=script.value=joined();
    showSetup();
  };

  const thumb=document.createElement("canvas");
  thumb.width=288;thumb.height=162;
  const miniature=thumb.getContext("2d",{alpha:false});
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      if(!entry.isIntersecting||!el.isConnected)continue;
      const scene=film.scenes[Number(el.dataset.index)];
      paint.draw(miniature,scene,(scene.start+scene.end)/2,theme,false);
      el.firstChild.src=thumb.toDataURL("image/jpeg",.84);
      observer.unobserve(el);
    }
  },{root:strip,rootMargin:"100px"});
  function listShots(){
    observer.disconnect();
    const items=film.scenes.map((scene,i)=>{
      const button=document.createElement("button");
      button.dataset.index=i;
      button.onclick=()=>jump(i);
      const img=document.createElement("img");
      img.alt="";
      const label=document.createElement("span");
      const num=document.createElement("b"),title=document.createElement("em");
      num.textContent=pad(i+1)+"  ·  "+clock(scene.start)+(cuts[i].photo&&!scene.image?"  이미지 필요":"");
      title.textContent=scene.text;
      label.append(num,title);
      button.append(img,label);
      observer.observe(button);
      return button;
    });
    strip.replaceChildren(...items);
  }
  for(const [key,labels] of Object.entries(fields)){
    const menu=$(key);
    menu.add(new Option("자동",""));
    for(const [value,label] of Object.entries(labels))menu.add(new Option(label,value));
    menu.onchange=()=>{
      const override=cuts[selected].override;
      if(menu.value)override[key]=menu.value;
      else delete override[key];
      if(key!=="mode"&&menu.value)override.mode="scene";
      build();
    };
  }
  function inspect(){
    const scene=film.scenes[selected], cut=cuts[selected];
    const auto=plan.analyze({...cut,override:{}},film.scenes[selected-1]);
    $("current-number").textContent=(selected+1)+" / "+cuts.length;
    $("line").value=cut.text;
    $("direction").value=cut.direction;
    $("length").value=(scene.end-scene.start).toFixed(1);
    $("length").disabled=!!audioFile&&selected===cuts.length-1;
    $("length").min=audioFile?".5":"1";
    $("length").max=audioFile?"1800":"120";
    for(const [key,labels] of Object.entries(fields)){
      const value=key==="actor"?auto.actors[0]?.kind||"none":auto[key];
      $(key).options[0].textContent="자동 · "+(labels[value]||"없음");
      $(key).value=cut.override[key]||"";
      $(key).disabled=!!scene.image;
    }
    $("direction").disabled=!!scene.image;
    $("photo").textContent=scene.image?"이미지 빼기":"내 이미지 넣기";
    $("photo-info").textContent=scene.image?"화면에 맞춰 확대":cut.photo?"다시 연결해 주세요":"";
    $("move-up").disabled=$("prev").disabled=!selected;
    $("move-down").disabled=$("next").disabled=selected===cuts.length-1;
    $("remove").disabled=cuts.length===1;
    strip.querySelector("[aria-current]")?.removeAttribute("aria-current");
    const button=strip.children[selected];
    button.setAttribute("aria-current","step");
    const a=button.getBoundingClientRect(), b=strip.getBoundingClientRect();
    if(a.left<b.left||a.right>b.right)strip.scrollLeft+=a.left-b.left-12;
    if(a.top<b.top||a.bottom>b.bottom)strip.scrollTop+=a.top-b.top-6;
  }
  function preview(t){
    position=Math.min(Math.max(0,t),film.duration);
    const scene=paint.at(film,position);
    if(scene.index!==selected){selected=scene.index;inspect();}
    paint.draw(monitor,scene,position,theme,$("cc").checked);
    $("seek").value=position;
    $("clock").textContent=clock(position)+" / "+clock(film.duration);
  }
  function jump(index){
    stop();
    selected=Math.max(0,Math.min(index,cuts.length-1));
    inspect();
    preview(film.scenes[selected].start);
  }
  function validate(list){
    if(!list.length)throw new Error("대본을 붙여 넣거나 예시를 골라 주세요.");
    const length=audioLen||list.reduce((n,c)=>n+c.seconds,0)/rate();
    if(length>1800.001)throw new Error("30분을 넘습니다. 대본을 나누거나 진행 속도를 올려 주세요.");
    const min=list.reduce((n,c)=>n+Math.max(.65,c.text.replace(/\s/g,"").length/14),0);
    if(audioFile&&audioLen<min)throw new Error("대본에 비해 녹음이 너무 짧아요. 녹음 파일이나 대본을 확인해 주세요.");
  }
  function build(){
    stop();
    film=plan.timeline(cuts,rate(),audioLen);
    const counts={scene:0,type:0,data:0,image:0};
    for(const s of film.scenes){
      const photo=photos.get(cuts[s.index]);
      if(photo){s.mode="image";s.image=photo;}
      counts[s.mode]++;
    }
    $("overview").textContent=cuts.length+"장면 · "+clock(film.duration);
    $("summary-note").textContent=Object.entries({...modes,image:"내 이미지"}).filter(([k])=>counts[k])
      .map(([k,v])=>v+" "+counts[k]).join(" · ")+(counts.type?"\n글자로만 나온 장면은 연출 지시에 원하는 모습을 적어 보세요.":"");
    $("audio-state").textContent=audioFile?"녹음 길이에 맞춤 · "+clock(audioLen):needsAudio?"녹음 연결 필요 · 무음":"무음";
    $("audio-timing").hidden=!audioFile;
    $("pace").disabled=!!audioFile;
    $("seek").max=film.duration;
    listShots();
    jump(selected);
    saveSoon();
  }
  $("make-story").onclick=()=>{
    if(picking)return;
    try{
      if(script.value.length>100000)throw new Error("대본을 여러 편으로 나눠 주세요.");
      if(original!==script.value||!cuts.length){
        const proposed=plan.create(script.value);
        if(!proposed.length)return notice("대본을 붙여 넣거나 예시를 골라 주세요.");
        // Preserve edits and images when surrounding sentences were revised.
        const kept=new Map();
        for(const c of cuts){
          if(!kept.has(c.text))kept.set(c.text,[]);
          kept.get(c.text).push(c);
        }
        const merged=proposed.map(c=>kept.get(c.text)?.shift()||c);
        validate(merged);
        cuts=merged;
        const active=new Set(cuts);
        for(const [c,img] of photos)if(!active.has(c)){img.close();photos.delete(c);}
        selected=0;
        original=script.value;
      }
      validate(cuts);
      $("report").hidden=true;
      $("setup").hidden=true;$("work").hidden=false;
      build();window.scrollTo(0,0);
    }catch(e){notice(e.message);}
  };
  function stop(){
    cancelAnimationFrame(frameId);
    playing=false;
    sound.pause();
    $("play").setAttribute("aria-label","전체 재생");
    $("play").querySelector("use").setAttribute("href","#i-play");
  }
  $("play").onclick=async()=>{
    if(playing){stop();return;}
    if(position>=film.duration-.02)preview(0);
    playing=true;
    $("play").setAttribute("aria-label","일시 정지");
    $("play").querySelector("use").setAttribute("href","#i-pause");
    const start=performance.now()-position*1000;
    if(audioFile){
      sound.currentTime=position;
      try{await sound.play();}catch{if(playing){stop();notice("녹음을 재생할 수 없습니다.");}return;}
    }
    function tick(){
      if(!playing)return;
      const t=audioFile?(sound.ended?film.duration:sound.currentTime):(performance.now()-start)/1000;
      preview(t);
      if(t>=film.duration)stop();
      else frameId=requestAnimationFrame(tick);
    }
    tick();
  };
  $("seek").oninput=()=>{stop();preview(Number($("seek").value));};
  $("prev").onclick=()=>jump(selected-1);
  $("next").onclick=()=>jump(selected+1);
  $("cc").onchange=()=>{preview(position);saveSoon();};
  $("work-theme").onchange=()=>{
    chooseTheme(plan.themes.find(t=>t.id===$("work-theme").value));
    listShots();inspect();preview(position);
  };
  let lastPace="1";
  $("pace").onfocus=()=>{lastPace=$("pace").value;};
  $("pace").onchange=()=>{
    try{validate(cuts);lastPace=$("pace").value;build();}
    catch(e){$("pace").value=lastPace;notice(e.message);}
  };
  document.querySelector(".inspector").addEventListener("focusin",stop);
  $("line").onchange=()=>{
    const value=$("line").value.trim().replace(/\s+/g," ");
    const cut=cuts[selected];
    if(!value||Array.from(value).length>80){
      $("line").value=cut.text;
      return notice("한 장면은 1~80자로 적어 주세요. 긴 문장은 장면을 추가해 나눌 수 있습니다.");
    }
    const before={...cut};
    cut.text=value;
    if(!audioFile)cut.seconds=plan.seconds(value);
    try{validate(cuts);}catch(e){Object.assign(cut,before);notice(e.message);}
    build();
  };
  $("direction").maxLength=240;
  $("direction").onchange=()=>{
    const c=cuts[selected];
    c.direction=$("direction").value.trim();
    c.override={};
    build();
  };
  $("length").onchange=()=>{
    const v=Number($("length").value);
    if(audioFile){
      // Move this cut point; the audio and all later cut points stay fixed.
      const current=film.scenes[selected], next=film.scenes[selected+1];
      const boundary=current.start+v;
      if(!next||v<.5||boundary>next.end-.5){
        notice("지금 장면과 다음 장면에 각각 0.5초 이상 남겨 주세요.");
        inspect();return;
      }
      const sum=cuts[selected].seconds+cuts[selected+1].seconds;
      cuts[selected].seconds=sum*v/(next.end-current.start);
      cuts[selected+1].seconds=sum-cuts[selected].seconds;
      build();return;
    }
    const before=cuts[selected].seconds;
    if(v>=1&&v<=120)cuts[selected].seconds=Math.round(v*rate()*1000)/1000;
    else notice("장면 길이는 1초에서 120초 사이로 정해 주세요.");
    try{validate(cuts);}catch(e){cuts[selected].seconds=before;notice(e.message);}
    build();
  };
  function clearPhoto(c){
    photos.get(c)?.close();
    photos.delete(c);c.photo=false;
  }
  $("reset-scene").onclick=()=>{
    const cut=cuts[selected];
    clearPhoto(cut);cut.override={};cut.direction="";
    build();
  };
  pick("photo","image-file",async file=>{
    const c=cuts[selected];
    if(!["image/png","image/jpeg","image/webp"].includes(file.type))throw new Error("PNG, JPG, WebP 파일만 사용할 수 있습니다.");
    const full=await createImageBitmap(file);
    const scale=Math.min(1,1920/Math.max(full.width,full.height));
    let image=full;
    if(scale<1){
      image=await createImageBitmap(full,{resizeWidth:Math.max(1,Math.round(full.width*scale)),resizeHeight:Math.max(1,Math.round(full.height*scale))});
      full.close();
    }
    if(!cuts.includes(c)||controller||!working()){image.close();return;}
    clearPhoto(c);photos.set(c,image);c.photo=true;build();
  });
  $("photo").onclick=()=>{
    const c=cuts[selected];
    if(photos.has(c)){clearPhoto(c);build();}
    else $("image-file").click();
  };
  function move(delta){
    const i=selected+delta;
    if(i<0||i>=cuts.length)return;
    [cuts[i],cuts[selected]]=[cuts[selected],cuts[i]];
    selected=i;build();
  }
  $("move-up").onclick=()=>move(-1);
  $("move-down").onclick=()=>move(1);
  $("insert").onclick=()=>{
    const next=cuts.slice();
    next.splice(selected+1,0,plan.create("새 장면")[0]);
    try{validate(next);}catch(e){notice(e.message);return;}
    cuts=next;selected++;build();
    $("line").focus();$("line").select();
  };
  $("remove").onclick=()=>{
    if(cuts.length<=1||!confirm("선택한 장면을 대본에서 삭제할까요?"))return;
    clearPhoto(cuts[selected]);cuts.splice(selected,1);
    build();
  };

  $("save-srt").onclick=()=>saveBlob("\ufeff"+plan.srt(film.scenes),"application/x-subrip;charset=utf-8","aeyong-story.srt");
  const dialog=$("out"), player=$("finished");
  function release(){
    player.pause();player.removeAttribute("src");player.load();
    if(resultUrl)URL.revokeObjectURL(resultUrl);
    resultUrl="";
    $("download").removeAttribute("href");
  }
  $("dismiss").onclick=()=>dialog.close();
  $("cancel").onclick=()=>controller?.abort();
  dialog.oncancel=e=>{if(controller){e.preventDefault();controller.abort();}};
  dialog.onclose=release;
  $("render").onclick=async()=>{
    stop();
    try{validate(cuts);}catch(e){notice(e.message);return;}
    if(needsAudio&&!confirm("녹음을 다시 연결하지 않았습니다. 무음 영상으로 저장할까요?"))return;
    if(cuts.some(c=>c.photo&&!photos.has(c))&&!confirm("다시 연결하지 않은 이미지가 있습니다. 해당 장면은 자동으로 그려서 저장할까요?"))return;
    saveLocal();
    controller=new AbortController();
    const canvas=$("proof"), ctx=canvas.getContext("2d",{alpha:false});
    const captions=$("cc").checked;
    $("dismiss").hidden=player.hidden=$("download").hidden=true;
    $("cancel").hidden=canvas.hidden=$("progress").hidden=false;
    $("progress").value=0;
    $("out-heading").textContent="영상을 그리고 있습니다";
    $("out-message").textContent="이 탭을 열어 두세요.";
    paint.draw(ctx,film.scenes[0],0,theme,captions);
    dialog.showModal();
    try{
      let previous=-1;
      const result=await window.exportStoryVideo({
        canvas,duration:film.duration,signal:controller.signal,audioFile,
        drawFrame:t=>paint.draw(ctx,paint.at(film,t),t,theme,captions),
        onProgress:f=>{
          const percent=Math.floor(f*100);
          if(previous===percent)return;
          previous=percent;
          $("progress").value=percent;
          $("out-message").textContent=percent+"% · "+(audioFile&&f<.08?"녹음을 준비하고 있습니다.":"작업이 끝날 때까지 이 탭을 열어 두세요.");
        }
      });
      resultUrl=URL.createObjectURL(result);
      player.src=$("download").href=resultUrl;
      $("download").download="aeyong-"+theme.id+".mp4";
      player.hidden=$("download").hidden=false;
      $("out-heading").textContent="영상이 완성됐습니다";
      $("out-message").textContent=clock(film.duration)+" · 1280 × 720 · 30fps · "+(audioFile?"녹음 포함":"무음")+" · "+(result.size/1e6).toFixed(1)+" MB";
    }catch(e){
      if(controller.signal.aborted){dialog.close();notice("영상 만들기를 중단했습니다. 장면은 그대로 남아 있어요.");}
      else{
        $("out-heading").textContent="영상을 저장하지 못했습니다";
        $("out-message").textContent=e.message||"최신 데스크톱 Chrome 또는 Edge에서 다시 시도해 주세요.";
      }
    }finally{
      controller=null;
      $("dismiss").hidden=false;
      $("cancel").hidden=canvas.hidden=$("progress").hidden=true;
    }
  };
  function flush(){
    if(working()&&document.activeElement?.closest(".inspector"))document.activeElement.blur();
    saveLocal();
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)flush();});
  window.addEventListener("pagehide",()=>{stop();flush();});
  chooseTheme(theme);
  try{
    const cached=localStorage.getItem(projectKey);
    if(cached)loadProject(JSON.parse(cached));
  }catch{notice("저장된 내용을 열지 못했습니다. 프로젝트 파일을 불러와 주세요.");}
  refreshWall();estimate();
  initializing=false;
})();
