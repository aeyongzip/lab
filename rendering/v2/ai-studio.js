"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const {storyPlan:plan,storyPaint:paint,aiAssets:assets,aiProject:projects}=window;
  const script=$("script"), sound=$("sound"), strip=$("cuts"), output=$("out");
  const ctx=$("monitor").getContext("2d",{alpha:false});
  const motions={push:"다가가기",pull:"멀어지기",left:"왼쪽으로",right:"오른쪽으로",up:"위로",down:"아래로",still:"고정"};
  const effects={none:"없음",rain:"비",snow:"눈",dust:"먼지",fireflies:"반딧불이",stars:"별빛",mist:"안개"};
  const examples=[
    "바다 밑 도서관에서는 왜 밤마다 책이 한 권씩 사라질까요?\n해가 지자 문어 사서가 청록색 유리등을 들고 빈 서가를 살핍니다.\n바닥에는 진주 가루로 찍은 듯한 작은 발자국이 이어집니다.\n발자국 끝의 산호 동굴에서 아기 게가 조개껍데기 책을 읽고 있습니다.\n글을 모르는 동생들에게 그림을 보여 주려고 매일 한 권씩 빌려 갔던 겁니다.\n다음 날 문어 사서는 산호 동굴 앞에 작은 이동 도서관을 열었습니다.",
    "오래된 빙하의 얼음 속에는 수천 년 전 공기가 갇혀 있습니다.\n연구원은 설원 한가운데서 기다란 얼음 기둥을 꺼냅니다.\n얼음에 비친 빛을 따라가면 작은 공기 방울들이 줄지어 나타납니다.\n연구실에서는 얼음에서 얻은 기체를 분석해 당시 대기의 조성을 알아봅니다."
  ];
  const artSamples=["styles/ink","longform/watercolor-bay","longform/shadow-theatre","longform/lens-blueprint",
    "styles/pixel-quest","longform/chalk-orbit","styles/soft-flat","styles/vintage-engraving"];
  let theme=plan.themes[1], shots=[], film, selected=0, position=0, soundFile, needsAudio=false;
  let code="", models, busy=false, task, movieURL, playing=false, playback=0, frameId;
  let initialized=false, saveTimer, messageTimer, revision=0, renderTick=0;
  const pad=n=>String(n).padStart(2,"0");
  const clock=t=>pad(Math.floor(t/60))+":"+pad(Math.floor(t%60));
  const current=()=>shots[selected];
  const apiMode=()=>models?.provider==="api";
  const animationAvailable=()=>apiMode()&&models.supportsAnimation!==false&&assets.supportsAnimation;
  const editing=()=>!$("work").hidden;
  const narration=()=>shots.map(s=>s.text).join("\n");
  const style=()=>theme.id;
  const audioLength=()=>soundFile?sound.duration:0;
  const signature=s=>JSON.stringify([s.text,s.prompt.trim(),style(),$("guide").value.trim()]);
  const stale=s=>s.asset?.source==="ai"&&s.asset.signature!==signature(s);
  function notice(message){
    clearTimeout(messageTimer);
    $("report").textContent=message;
    $("report").hidden=false;
    messageTimer=setTimeout(()=>$("report").hidden=true,6500);
  }
  function download(blob,name){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),120000);
  }
  function pick(btn,input,fn){
    $(btn).onclick=()=>$(input).click();
    $(input).onchange=async()=>{
      const file=$(input).files[0];
      $(input).value="";
      if(!file||busy)return;
      try{await fn(file);}catch(e){notice(e.message);}
    };
  }
  const snapshot=()=>({version:1,script:editing()?narration():script.value,grouped:$("grouping").value,
    notes:$("notes").value,theme:style(),guide:$("guide").value,captions:$("cc").checked,
    audio:!!soundFile||needsAudio,shots});
  async function save(){
    clearTimeout(saveTimer);
    saveTimer=0;
    const next=++revision;
    try{
      await projects.saveDraft(snapshot());
      if(revision===next)$("saved-hint").textContent="이 기기에 저장됨";
      return true;
    }catch{
      $("saved-hint").textContent="자동 저장 실패";
      notice("자동 저장 공간이 부족하거나 사용할 수 없습니다. 프로젝트를 파일로 저장해 주세요.");
      return false;
    }
  }
  async function checkpoint(){
    if(!await save())throw new Error("이 기기에 저장할 수 없어 다음 요청을 중단했습니다. 현재 작업을 프로젝트 파일로 저장해 주세요.");
  }
  function changed(){
    if(!initialized)return;
    clearTimeout(saveTimer);
    $("saved-hint").textContent="저장 중";
    saveTimer=setTimeout(save,350);
  }
  function makeShot(text){
    return {text,seconds:plan.seconds(text),prompt:"",planned:false,motion:"push",effect:"none",x:.5,y:.5,asset:null};
  }
  function parse(){
    const raw=script.value.trim();
    if(!raw)return [];
    const setting=$("grouping").value;
    const result=[];
    for(const paragraph of raw.split(/\r?\n\s*\r?\n/)){
      const parts=plan.split(paragraph);
      const step=setting==="paragraph"?5:Number(setting);
      for(let i=0;i<parts.length;i+=step){
        result.push(makeShot(parts.slice(i,i+step).join(" ")));
      }
    }
    return result;
  }
  function validate(list){
    if(!list.length)throw new Error("대본을 넣거나 예시를 선택해 주세요.");
    if(list.length>2400||list.some(s=>s.text.length>350))throw new Error("문장이나 대본을 조금 더 짧게 나눠 주세요.");
    const duration=audioLength()||list.reduce((n,s)=>n+s.seconds,0);
    if(duration>1800.001)throw new Error("한 편에 30분까지 만들 수 있습니다. 대본을 나눠 주세요.");
    if(soundFile&&duration<list.reduce((n,s)=>n+Math.max(.5,s.text.replace(/\s/g,"").length/14),0))
      throw new Error("대본에 비해 녹음이 짧습니다. 녹음 파일을 확인해 주세요.");
  }
  function choose(t){
    theme=t;
    $("style-name").textContent=t.name;
    for(const b of $("theme-wall").children)b.setAttribute("aria-pressed",String(b.dataset.theme===t.id));
    changed();
  }
  plan.themes.forEach((t,i)=>{
    const button=document.createElement("button"),img=document.createElement("img"),label=document.createElement("span");
    img.alt="";img.src="media/"+artSamples[i]+".webp";
    button.dataset.theme=t.id;label.textContent=t.name;
    button.append(img,label);button.onclick=()=>choose(t);
    $("theme-wall").append(button);
  });
  for(const [k,labels] of Object.entries({motion:motions,effect:effects}))
    for(const [value,label] of Object.entries(labels))$(k).add(new Option(label,value));
  function estimate(){
    const list=script.value===narration()&&shots.length?shots:parse();
    const secs=audioLength()||list.reduce((n,s)=>n+s.seconds,0);
    $("manual").textContent=list===shots?"장면 열기":"장면만 나누기";
    $("analyze").textContent=list===shots&&shots.every(s=>s.planned||s.asset)?"이어서 편집 →":"AI로 대본 분석 →";
    $("estimate").textContent=script.value.trim().length.toLocaleString("ko-KR")+"자 · "+list.length+"장면 · "+clock(Math.round(secs*30)/30)+" 예상";
    changed();
  }
  script.oninput=estimate;
  $("grouping").onchange=()=>{
    if(shots.length&&script.value===narration())script.value+="\n";
    estimate();
  };
  $("notes").oninput=()=>{
    if(shots.length)$("guide").value=$("notes").value;
    changed();
  };
  function replace(text){
    if(text.length>60000)return notice("60,000자 이하의 대본을 선택하세요.");
    if(script.value.trim()&&!confirm("현재 대본과 장면을 바꿀까요? 보관할 작업은 먼저 프로젝트로 저장해 주세요."))return;
    shots=[];script.value=text;$("guide").value="";
    estimate();
  }
  $("example").onclick=()=>replace(examples[0]);
  $("example2").onclick=()=>replace(examples[1]);
  $("clear-text").onclick=()=>replace("");
  try{
    const previous=JSON.parse(localStorage.getItem("aeyong.lab.script.v1"));
    if(typeof previous?.script==="string"&&previous.script.trim()){
      $("from-story").hidden=false;$("from-story").onclick=()=>replace(previous.script);
    }
  }catch{}
  pick("open-text","text-file",async f=>{if(f.size>250000)throw new Error("텍스트 파일이 너무 큽니다.");replace(await f.text());});
  function detach(){
    if(sound.hasAttribute("src")){
      sound.pause();URL.revokeObjectURL(sound.src);sound.removeAttribute("src");sound.load();
    }
    soundFile=null;needsAudio=false;
    $("audio-select").textContent="파일 선택";
    $("sound-title").textContent="내레이션 (선택)";
    $("sound-info").textContent="녹음이 없으면 무음으로 저장합니다.";
  }
  pick("audio-select","audio",async file=>{
    $("setup").inert=true;
    try{
      await new Promise((resolve,reject)=>{
        sound.onloadedmetadata=resolve;
        sound.onerror=()=>reject(new Error("MP3나 WAV 파일을 선택해 주세요."));
        sound.src=URL.createObjectURL(file);sound.load();
      });
      if(!Number.isFinite(sound.duration)||sound.duration<=0||sound.duration>1800)
        throw new Error("30분 이하의 녹음만 연결할 수 있습니다.");
      soundFile=file;needsAudio=false;
      $("sound-title").textContent=file.name;
      $("sound-info").textContent=clock(sound.duration)+" · 녹음 길이에 맞춤";
      $("audio-select").textContent="빼기";
    }catch(e){detach();throw e;}
    finally{sound.onerror=sound.onloadedmetadata=null;$("setup").inert=false;estimate();}
  });
  $("audio-select").onclick=()=>{if(soundFile){detach();estimate();}else $("audio").click();};

  // The bridge chooses its provider at startup. Never switch on a failed request.
  const codexNote=$("provider-note").textContent;
  function refreshProvider(){
    const api=apiMode();
    $("connect").textContent=!models?"AI 연결":api?"API 연결됨":"Codex 연결됨";
    $("connect").classList.toggle("live",!!models);
    $("unlink").hidden=!models;
    $("provider-note").textContent=api?"OpenAI API를 사용합니다. 대본 분석과 그림 생성은 각각 비용이 발생하며 요청 전 횟수를 확인할 수 있습니다.":codexNote;
    $("image-settings").hidden=!api;
    $("quality").disabled=$("format").disabled=!api;
    $("format").options[1].disabled=!animationAvailable();
    if(!animationAvailable())$("format").value="still";
    if(!api)$("quality").value="low";
    showFormat();
  }
  function pairing(){
    stop();$("code").value="";
    $("api-help").open=apiMode();
    $("pair-status").classList.toggle("live",!!models);
    $("pair-status").textContent=models?$("connect").textContent+" · "+models.textModel+" / "+models.imageModel:"연결 코드는 PC 연결 프로그램을 종료하면 만료됩니다.";
    $("pairing").showModal();
  }
  function unlink(){
    models=null;code="";
    refreshProvider();
  }
  async function call(endpoint,body,signal,token=code){
    let res;
    try{
      res=await fetch("http://127.0.0.1:43821/v1/"+endpoint,{
        method:"POST",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",redirect:"error",
        headers:{"Content-Type":"application/json","X-Scene-Code":token},
        body:JSON.stringify(body),signal
      });
    }catch{
      if(signal?.aborted)throw signal.reason;
      throw new Error("PC 연결 프로그램과 브라우저의 로컬 네트워크 권한을 확인해 주세요.");
    }
    if(res.status===401)unlink();
    const result=await res.json();
    if(!res.ok)throw new Error(result.error||"요청을 완료할 수 없습니다.");
    return result;
  }
  $("connect").onclick=$("help-connect").onclick=pairing;
  $("close-pair").onclick=()=>$("pairing").close();
  $("pairing").onclose=()=>{$("code").value="";};
  $("unlink").onclick=()=>{unlink();$("pairing").close();};
  $("pair").onclick=async()=>{
    const token=$("code").value.trim();
    $("code").value="";
    $("pair-status").classList.remove("live");
    if(!/^[\da-f]{32}$/i.test(token)){
      $("pair-status").textContent="터미널에 표시된 32자리 연결 코드만 입력하세요.";return;
    }
    unlink();
    $("pair-status").textContent="PC와 연결하는 중입니다.";
    $("pair").disabled=true;
    try{
      const result=await call("connect",{},AbortSignal.timeout(30000),token);
      if(!$("pairing").open)return;
      // Versions predating provider negotiation were API-only.
      const provider=result.provider===undefined?"api":result.provider;
      if(!["api","codex"].includes(provider)||!result.textModel||!result.imageModel)
        throw new Error("최신 연결 프로그램을 받아 다시 실행하세요.");
      code=token;models={...result,provider};
      refreshProvider();
      $("pairing").close();notice(apiMode()?"OpenAI API에 연결했습니다. 요청마다 별도 요금이 발생합니다.":"PC의 Codex와 연결했습니다. 대본 분석과 그림 생성에 구독 사용량을 씁니다.");
    }catch(e){$("pair-status").textContent=e.message;}
    finally{$("pair").disabled=false;}
  };
  $("bridge").onclick=async()=>{
    try{
      const files=await Promise.all(["ai-bridge.mjs","studio-ai-provider.mjs","studio-codex-provider.mjs"].map(async name=>{
        const r=await fetch(name+"?v=codex1",{cache:"no-store"});
        if(!r.ok)throw new Error();
        return r.text();
      }));
      const withApi=files[0].replace(/^import .* from "\.\/studio-ai-provider\.mjs";$/m,()=>files[1]);
      const bundle=withApi.replace(/^import .* from "\.\/studio-codex-provider\.mjs";$/m,()=>files[2]);
      if(withApi===files[0]||bundle===withApi||files.slice(1).some(text=>!text.trim()||/^\s*</.test(text)))throw new Error();
      download(new Blob([bundle],{type:"application/javascript"}),"aeyong-ai.mjs");
      $("pair-status").textContent="다운로드한 폴더에서 node aeyong-ai.mjs를 실행하면 Codex를 사용합니다.";
    }catch{$("pair-status").classList.remove("live");$("pair-status").textContent="연결 프로그램을 받을 수 없습니다. 인터넷 연결을 확인하세요.";}
  };
  async function approve(title,body,terms){
    if(!models){pairing();return false;}
    const d=$("approval");
    $("confirm-title").textContent=title;
    $("confirm-body").textContent=body;
    $("confirm-terms").textContent=terms+(apiMode()?" 이미 접수된 요청은 중단해도 요금이 청구될 수 있습니다.":" 구독 사용량이 차감됩니다. 한도에 도달하면 중단되며 API로 자동 전환하지 않습니다.");
    $("api-price").hidden=!apiMode();
    $("codex-usage").hidden=apiMode();
    $("accept").textContent=apiMode()?"유료 요청 시작":"Codex로 시작";
    $("accept").onclick=()=>d.close("start");
    $("decline").onclick=()=>d.close("cancel");
    d.returnValue="";d.showModal();
    return new Promise(resolve=>d.addEventListener("close",()=>resolve(d.returnValue==="start"),{once:true}));
  }
  function progress(p,message){
    $("progress").value=Math.round(p*100);
    $("out-message").textContent=message;
  }
  function abort(){task?.abort();}
  $("cancel").onclick=abort;
  $("dismiss").onclick=()=>output.close();
  output.oncancel=e=>{if(task){e.preventDefault();abort();}};
  output.onclose=()=>{
    $("finished").pause();$("finished").removeAttribute("src");$("finished").load();
    if(movieURL)URL.revokeObjectURL(movieURL);
    movieURL=null;
  };
  async function run(label,fn){
    if(busy)return;
    stop();busy=true;
    task=new AbortController();
    $("dismiss").hidden=$("finished").hidden=$("download").hidden=$("proof").hidden=true;
    $("cancel").hidden=$("progress").hidden=false;
    $("out-heading").textContent=label;
    $("report").hidden=true;
    progress(0,"준비하고 있습니다.");output.showModal();
    try{
      await fn(task.signal);
      if(!movieURL)output.close();
    }catch(e){
      if(task.signal.aborted){output.close();notice("작업을 중단했습니다. 완료한 장면은 남아 있습니다.");}
      else{$("out-heading").textContent="작업을 멈췄습니다";$("out-message").textContent=e.message;}
    }finally{
      task=null;busy=false;
      $("progress").hidden=$("proof").hidden=$("cancel").hidden=true;
      $("dismiss").hidden=false;
      if(editing())rebuild();
    }
  }

  function summary(){
    const done=shots.filter(s=>s.asset).length;
    $("completed").textContent=done+" / "+shots.length+"장면 완성";
    $("overview").textContent=theme.name+" · "+shots.length+"장면 · "+clock(film.duration);
    $("sound-state").textContent=soundFile?"녹음 연결됨":needsAudio?"녹음 연결 필요":"무음";
    $("generate-rest").disabled=done===shots.length;
    $("generate-rest").textContent=done===shots.length?"모든 장면 완성":"남은 "+(shots.length-done)+"장면 그리기";
    $("plan").hidden=shots.every(s=>s.planned||s.asset);
    $("timing").hidden=!soundFile;
  }
  function list(){
    const rows=shots.map((s,i)=>{
      const btn=document.createElement("button"),info=document.createElement("span");
      const num=document.createElement("b"),line=document.createElement("em");
      if(s.asset){
        const img=document.createElement("img");img.src=s.asset.thumb;img.alt="";img.loading="lazy";btn.append(img);
      }else{
        const placeholder=document.createElement("span");
        placeholder.className="missing";placeholder.textContent=pad(i+1);btn.append(placeholder);
      }
      num.textContent=pad(i+1)+" · "+clock(film.scenes[i].start)+" · "+(s.asset?(s.asset.animated?"모션":"그림"):s.planned?"연출":"대본");
      line.textContent=s.text;info.append(num,line);btn.append(info);
      btn.onclick=()=>jump(i);
      return btn;
    });
    strip.replaceChildren(...rows);
  }
  function revisionNote(){
    const s=current();
    const message=stale(s)?"대본이나 연출이 바뀌었습니다. 그림 설명을 확인한 뒤 다시 그리세요.":
      s.asset?.source==="upload"?"직접 넣은 원본을 사용합니다.":!s.planned&&s.prompt?"대본이나 연출이 바뀌었습니다. 그림 설명을 확인하세요.":"";
    $("revision").hidden=!message;$("revision").textContent=message;
  }
  function inspect(){
    const s=current(),scene=film.scenes[selected];
    $("shot-name").textContent=pad(selected+1)+"  /  "+(s.asset?(s.asset.animated?"반복 애니메이션":"이미지"):"그림 준비");
    $("shot-label").textContent="장면 "+pad(selected+1);
    $("current-number").textContent=(selected+1)+" / "+shots.length;
    for(const key of ["line","prompt","motion","effect"])$(key).value=key==="line"?s.text:s[key];
    for(const key of ["x","y"])$(key).value=Math.round(100*s[key]);
    $("length").value=(scene.end-scene.start).toFixed(1);
    $("length").disabled=!!soundFile&&selected===shots.length-1;
    $("generate-one").textContent=s.asset?"이 장면 다시 그리기":"이 장면 그리기";
    $("download-art").disabled=!s.asset;
    $("prev").disabled=$("move-up").disabled=!selected;
    $("next").disabled=$("move-down").disabled=selected===shots.length-1;
    $("remove").disabled=shots.length===1;
    revisionNote();
    strip.querySelector("[aria-current]")?.removeAttribute("aria-current");
    strip.children[selected].setAttribute("aria-current","step");
    showSelection();
  }
  function showSelection(){
    const b=strip.children[selected];
    if(!b||!editing())return;
    const a=b.getBoundingClientRect(),r=strip.getBoundingClientRect();
    if(a.left<r.left||a.right>r.right)strip.scrollLeft+=a.left-r.left-10;
    if(a.top<r.top||a.bottom>r.bottom)strip.scrollTop+=a.top-r.top-6;
  }
  window.addEventListener("resize",showSelection);
  function draw(context,scene,s,t,image){
    scene.mode="image";
    scene.actors=[];
    scene.ai=s;
    scene.image=assets.frame(image,Math.max(0,t-scene.start));
    paint.draw(context,scene,t,theme,$("cc").checked);
    scene.image=null;
  }
  function preview(t){
    position=Math.min(film.duration,Math.max(0,t));
    const scene=paint.at(film,position);
    if(scene.index!==selected){selected=scene.index;inspect();}
    const s=current(),id=s.asset?.id;
    const tick=++renderTick;
    $("clock").textContent=clock(position)+" / "+clock(film.duration);
    $("seek").value=position;
    $("empty").hidden=!!id;
    if(!id){ctx.clearRect(0,0,1280,720);return;}
    const cached=assets.current(id);
    if(cached)draw(ctx,scene,s,position,cached);
    else{
      ctx.clearRect(0,0,1280,720);
      assets.load(id).then(img=>{
        if(tick===renderTick)draw(ctx,scene,s,position,img);
      }).catch(e=>{if(tick===renderTick){stop();notice(e.message);}});
    }
  }
  function jump(i){
    stop();selected=Math.min(shots.length-1,Math.max(0,i));inspect();
    preview(film.scenes[selected].start);
  }
  function rebuild(){
    stop();
    film=plan.timeline(shots,1,audioLength());
    $("seek").max=film.duration;
    summary();list();jump(selected);changed();
  }
  function stop(){
    playing=false;playback++;
    sound.pause();cancelAnimationFrame(frameId);
    $("play").textContent="▶";$("play").setAttribute("aria-label","재생");
  }
  $("play").onclick=async()=>{
    if(playing){stop();return;}
    if(!current().asset)return notice("이 장면에 그림을 먼저 넣어 주세요.");
    if(position>=film.duration-.02)jump(0);
    playing=true;
    const token=++playback;
    $("play").textContent="Ⅱ";$("play").setAttribute("aria-label","일시 정지");
    const start=performance.now()-position*1000;
    if(soundFile){
      sound.currentTime=position;
      try{await sound.play();}catch{if(token===playback){stop();notice("녹음을 재생할 수 없습니다.");}return;}
    }
    function next(){
      if(!playing||token!==playback)return;
      const t=soundFile?(sound.ended?film.duration:sound.currentTime):(performance.now()-start)/1000;
      preview(t);
      if(t>=film.duration||!current().asset){stop();return;}
      const upcoming=shots[selected+1]?.asset;
      if(upcoming&&film.scenes[selected].end-position<.45)assets.load(upcoming.id).catch(()=>{});
      frameId=requestAnimationFrame(next);
    }
    next();
  };
  $("seek").oninput=()=>{stop();preview(Number($("seek").value));};
  $("prev").onclick=()=>jump(selected-1);
  $("next").onclick=()=>jump(selected+1);
  $("cc").onchange=()=>{preview(position);changed();};
  $("guide").oninput=()=>{revisionNote();changed();};
  document.querySelector(".inspector").addEventListener("focusin",stop);
  $("line").onchange=()=>{
    const text=$("line").value.trim().replace(/\s+/g," ");
    if(!text){$("line").value=current().text;return notice("한 장면에는 대본이 필요합니다.");}
    const before={...current()};
    current().text=text;current().planned=false;
    if(!soundFile)current().seconds=plan.seconds(text);
    try{validate(shots);}catch(e){Object.assign(current(),before);notice(e.message);}
    rebuild();
  };
  $("prompt").oninput=()=>{current().prompt=$("prompt").value;revisionNote();changed();};
  for(const key of ["motion","effect","x","y"]){
    $(key).onchange=()=>{
      const v=$(key).value;
      if(key==="x"||key==="y"){
        current()[key]=Math.min(1,Math.max(0,Number(v)/100));
        $(key).value=Math.round(current()[key]*100);
      }else current()[key]=v;
      preview(position);changed();
    };
  }
  $("monitor").onclick=e=>{
    if(!current().asset)return;
    stop();
    const r=e.currentTarget.getBoundingClientRect();
    current().x=(e.clientX-r.left)/r.width;current().y=(e.clientY-r.top)/r.height;
    inspect();preview(position);changed();
  };
  $("length").onchange=()=>{
    const s=current(),v=Number($("length").value);
    if(v<.5||v>120){inspect();return notice("0.5초에서 120초 사이로 입력하세요.");}
    if(soundFile){
      const next=shots[selected+1];
      const total=next&&film.scenes[selected+1].end-film.scenes[selected].start;
      if(!next||total-v<.5){inspect();return notice("다음 장면에 0.5초 이상을 남겨 주세요.");}
      const sum=s.seconds+next.seconds;s.seconds=sum*v/total;next.seconds=sum-s.seconds;
    }else{
      const old=s.seconds;s.seconds=v;
      try{validate(shots);}catch(e){s.seconds=old;notice(e.message);}
    }
    rebuild();
  };
  function move(n){
    const i=selected+n;
    if(!shots[i])return;
    [shots[i],shots[selected]]=[shots[selected],shots[i]];
    selected=i;rebuild();
  }
  $("move-up").onclick=()=>move(-1);$("move-down").onclick=()=>move(1);
  $("insert").onclick=()=>{
    const copy=shots.slice();
    copy.splice(selected+1,0,makeShot("새 장면"));
    try{validate(copy);}catch(e){return notice(e.message);}
    shots=copy;selected++;rebuild();$("line").select();
  };
  $("remove").onclick=()=>{
    if(shots.length>1&&confirm("이 장면과 그림을 프로젝트에서 뺄까요?")){
      shots.splice(selected,1);rebuild();
    }
  };
  $("back-script").onclick=()=>{
    stop();script.value=narration();
    $("notes").value=$("guide").value;
    $("setup").hidden=false;$("work").hidden=true;
    estimate();window.scrollTo(0,0);
  };
  function prepare(){
    const list=script.value===narration()&&shots.length?shots:parse();
    if(list!==shots){
      const keep=new Map();
      for(const s of shots){
        if(!keep.has(s.text))keep.set(s.text,[]);
        keep.get(s.text).push(s);
      }
      for(const [i,s] of list.entries())list[i]=keep.get(s.text)?.shift()||s;
    }
    validate(list);
    return list;
  }
  function enter(list=prepare()){
    const retained=new Set(list);
    if(shots.some(s=>s.asset&&!retained.has(s))&&!confirm("대본이 바뀐 장면의 그림은 새 목록에서 빠집니다. 계속할까요?"))return false;
    shots=list;
    selected=0;
    $("setup").hidden=true;$("work").hidden=false;
    if(!$("guide").value.trim())$("guide").value=$("notes").value.trim();
    rebuild();window.scrollTo(0,0);
    return true;
  }
  $("manual").onclick=()=>{try{enter();}catch(e){notice(e.message);}};

  async function analyze(fromSetup=false,one=false){
    stop();
    let pending=shots;
    try{if(fromSetup)pending=prepare();else validate(pending);}catch(e){notice(e.message);return;}
    const target=pending.map((s,i)=>i).filter(i=>one?i===selected:!pending[i].planned&&!pending[i].asset);
    if(!target.length){
      if(fromSetup&&!enter(pending))return;
      notice("이전 연출을 불러왔습니다. 원하는 장면에서 다시 분석을 누르세요.");
      return;
    }
    const count=Math.ceil(target.length/24);
    const confirmed=await approve("대본을 분석할까요?",
      theme.name+" · "+target.length+"장면 · 최대 "+count+(apiMode()?"회 유료 분석":"회 분석")+"\n"+(models?.textModel||""),
      "선택한 대본, 공통 연출과 앞뒤 문맥을 "+(apiMode()?"OpenAI API":"Codex")+"에 보냅니다. 그림은 별도 확인 후 생성합니다."+(one?" 이 장면의 그림 설명과 모션이 바뀝니다.":""));
    if(!confirmed)return;
    if(fromSetup&&!enter(pending))return;
    const indexes=shots.map((s,i)=>i).filter(i=>one?i===selected:!shots[i].planned&&!shots[i].asset);
    if(!indexes.length)return;
    await run("대본에서 장면을 찾고 있습니다",async signal=>{
      await checkpoint();
      for(let offset=0;offset<indexes.length;offset+=24){
        signal.throwIfAborted();
        const group=indexes.slice(offset,offset+24);
        progress(offset/indexes.length,(offset+1)+"~"+(offset+group.length)+"번째 장면의 구도와 동작을 설계하고 있습니다.");
        const before=shots[group[0]-1]?.text||"";
        const after=shots[group.at(-1)+1]?.text||"";
        const notes=["공통 연출 "+$("guide").value,"이전 문장 "+before,"다음 문장 "+after].join("\n").slice(0,4000);
        const result=await call("plan",{style:style(),notes,lines:group.map(i=>shots[i].text),confirmed:true},signal);
        if(result.shots?.length!==group.length||!result.guide)throw new Error("분석한 장면 수가 맞지 않습니다.");
        if(!one&&offset===0&&(!shots.some(s=>s.planned)||!$("guide").value.trim()))$("guide").value=result.guide;
        for(const [j,i] of group.entries()){
          const {prompt,motion,effect,x,y}=result.shots[j];
          if(typeof prompt!=="string"||!prompt.trim()||!Object.hasOwn(motions,motion)||!Object.hasOwn(effects,effect)||
            ![x,y].every(n=>typeof n==="number"&&n>=0&&n<=1))throw new Error("응답에 필요한 그림 설명이 빠졌습니다.");
          Object.assign(shots[i],{prompt,motion,effect,x,y,planned:true});
        }
        await checkpoint();
      }
    });
  }
  $("analyze").onclick=()=>analyze(true);
  $("plan-one").onclick=()=>analyze(false,true);
  $("plan").onclick=()=>analyze();
  function showFormat(){
    if(!apiMode()){
      $("format-note").textContent="Codex가 장면마다 새 그림을 그립니다. 카메라 이동과 화면 효과는 편집실에서 적용합니다. 직접 만든 GIF도 넣을 수 있어요.";
      return;
    }
    $("format-note").textContent=$("format").value==="gif"?
      "AI가 피사체의 움직임을 8장으로 그립니다. 1.6초 동작이 장면 끝까지 반복되며 이미지 한 장보다 비용이 높을 수 있습니다.":
      "장면마다 새 그림 한 장을 만듭니다. 카메라와 화면 효과는 추가 비용 없이 바꿀 수 있습니다.";
  }
  $("format").onchange=showFormat;refreshProvider();
  async function generate(single){
    stop();
    const indexes=single?[selected]:shots.map((s,i)=>i).filter(i=>!shots[i].asset);
    if(!indexes.length)return;
    const missing=indexes.find(i=>!shots[i].prompt.trim());
    if(missing!==undefined){
      jump(missing);
      return notice((missing+1)+"번 장면의 그림 설명을 적거나 먼저 AI로 분석해 주세요.");
    }
    const animated=animationAvailable()&&$("format").value==="gif",quality=apiMode()?$("quality").value:"low";
    const useRef=$("use-first").checked&&indexes.some(i=>i>0);
    if(useRef&&!shots[0].asset&&!indexes.includes(0))return notice("참고할 첫 번째 그림을 먼저 생성하거나 선택을 해제해 주세요.");
    const label=animated?"반복 애니메이션 8프레임":"이미지 한 장";
    const rest=single&&current().asset?"새 결과가 도착하면 이 장면의 기존 그림을 교체합니다. ":"";
    const confirmed=await approve(single?(selected+1)+"번 장면을 그릴까요?":"남은 장면을 그릴까요?",
      theme.name+(apiMode()?" · "+$("quality").selectedOptions[0].textContent:"")+" · 장면마다 "+label+"\n"+(models?.imageModel||"")+" · 최대 "+indexes.length+(apiMode()?"회 유료 요청":"회 생성 요청"),
      rest+"그림 설명과 공통 연출"+(useRef?", 첫 장면의 참고 이미지를 ":"을 ")+(apiMode()?"OpenAI API":"Codex")+"에 보냅니다. 녹음은 전송하지 않습니다.");
    if(!confirmed)return;
    await run("장면을 그리고 있습니다",async signal=>{
      let reference;
      await checkpoint();
      for(const [j,i] of indexes.entries()){
        signal.throwIfAborted();
        const s=shots[i];
        progress(j/indexes.length,(i+1)+"번 장면 · "+j+" / "+indexes.length+" 완료\n한 장씩 저장합니다. 이 탭을 열어 두세요.");
        if(useRef&&i>0&&!reference)reference=await assets.reference(shots[0].asset.id);
        const result=await call("image",{confirmed:true,prompt:s.prompt.trim(),guide:$("guide").value.trim(),
          quality,animated,style:style(),reference:i>0?reference:undefined},signal);
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(result.base64):Uint8Array.from(atob(result.base64),c=>c.charCodeAt(0));
        const blob=new Blob([bytes],{type:result.mime});
        try{
          const image=await assets.put(blob);
          s.asset={...image,style:style(),source:"ai",signature:signature(s)};
        }catch(e){
          const extension={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif"}[result.mime]||"bin";
          download(blob,"shot-"+pad(i+1)+"."+extension);
          throw new Error("생성한 원본을 파일로 내려받도록 요청했습니다. "+e.message);
        }
        await checkpoint();
        if(single||!j)selected=i;
      }
    });
  }
  $("generate-one").onclick=()=>generate(true);
  $("generate-rest").onclick=()=>generate(false);
  pick("upload","art",async file=>{
    stop();
    const s=current();
    if(s.asset&&!confirm("이 장면의 기존 그림을 바꿀까요?"))return;
    await run("그림을 불러옵니다",async signal=>{
      const image=await assets.put(file);
      if(signal.aborted){await assets.remove(image.id);return;}
      s.asset={...image,style:"",source:"upload",signature:""};
      await save();
    });
  });
  $("download-art").onclick=async()=>{
    try{
      const file=await assets.blob(current().asset.id);
      download(file,"shot-"+pad(selected+1)+"."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[file.type]||"bin"));
    }catch(e){notice(e.message);}
  };
  $("save-srt").onclick=()=>download(new Blob(["\ufeff"+plan.srt(film.scenes)],{type:"application/x-subrip;charset=utf-8"}),"aeyong-film.srt");
  $("render").onclick=async()=>{
    stop();
    const missing=shots.findIndex(s=>!s.asset);
    if(missing>=0){jump(missing);return notice((missing+1)+"번 장면에 그림을 넣어 주세요. 빈 장면은 영상에 포함할 수 없습니다.");}
    if(needsAudio&&!confirm("녹음을 아직 다시 연결하지 않았습니다. 무음으로 저장할까요?"))return;
    if(shots.some(stale)&&!confirm("대본이나 연출을 바꾼 뒤 다시 그리지 않은 장면이 있습니다. 현재 보이는 그림으로 저장할까요?"))return;
    const canvas=$("proof"),context=canvas.getContext("2d",{alpha:false});
    await run("한 편의 영상으로 저장합니다",async signal=>{
      canvas.hidden=false;
      const result=await window.exportStoryVideo({
        canvas,duration:film.duration,audioFile:soundFile,signal,
        async drawFrame(t){
          const scene=paint.at(film,t),s=shots[scene.index];
          const image=assets.current(s.asset.id)||await assets.load(s.asset.id);
          draw(context,scene,s,t,image);
        },
        onProgress:p=>progress(p,Math.round(p*100)+"% · 인코딩이 끝날 때까지 탭을 열어 두세요.")
      });
      $("out-heading").textContent="영상이 완성됐습니다";
      $("out-message").textContent=clock(film.duration)+" · 1280 × 720 · 30fps · "+(soundFile?"녹음 포함":"무음")+" · "+(result.size/1e6).toFixed(1)+" MB";
      $("finished").src=$("download").href=movieURL=URL.createObjectURL(result);
      $("finished").hidden=$("download").hidden=false;
    });
  };
  function restore(data){
    if(!data)return;
    if(data.shots.some(s=>!s.text.trim()||s.seconds<=0))throw new Error("프로젝트에 빈 장면이 있습니다.");
    detach();
    needsAudio=data.audio;
    if(needsAudio)$("sound-info").textContent="녹음 파일을 다시 연결하세요.";
    $("cc").checked=data.captions;
    $("guide").value=data.guide;
    $("notes").value=data.notes;
    $("grouping").value=["1","2","3","paragraph"].includes(data.grouped)?data.grouped:"1";
    choose(plan.themes.find(t=>t.id===data.theme));
    shots=data.shots;selected=0;
    script.value=data.script;
    $("work").hidden=true;$("setup").hidden=false;
    $("manual").textContent=shots.length?"장면 열기":"장면만 나누기";
    $("analyze").textContent=shots.length&&shots.every(s=>s.planned||s.asset)?"이어서 편집 →":"AI로 대본 분석 →";
    estimate();window.scrollTo(0,0);
  }
  $("save-file").onclick=async()=>{
    stop();
    if(!editing()&&!script.value.trim())return notice("대본을 먼저 입력하세요.");
    await run("프로젝트를 저장합니다",async signal=>{
      const file=await projects.save(snapshot());
      signal.throwIfAborted();
      download(file,"aeyong-story.aeyong");
    });
  };
  pick("open-file","file",async file=>{
    stop();
    if((script.value.trim()||shots.length)&&!confirm("현재 작업을 선택한 프로젝트로 바꿀까요?"))return;
    await run("프로젝트를 엽니다",async signal=>{
      const data=await projects.open(file);
      signal.throwIfAborted();restore(data);
    });
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden&&initialized&&editing()&&document.activeElement===$("line"))$("line").blur();
    if(document.hidden&&initialized&&saveTimer)save();
  });
  async function init(){
    document.querySelector("main").inert=true;
    choose(theme);estimate();
    try{
      const data=await projects.loadDraft();
      if(data){
        restore(data);$("saved-hint").textContent="저장된 작업";
        if(shots.length&&!needsAudio&&script.value===narration()){
          validate(shots);
          $("setup").hidden=true;$("work").hidden=false;rebuild();
        }
      }
    }catch(e){notice(e.message);}
    finally{initialized=true;document.querySelector("main").inert=false;}
  }
  init();
})();
