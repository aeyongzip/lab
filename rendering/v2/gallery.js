"use strict";

// Keep a single active video. The rest of the stack is made of real stills
// from the same films, so swiping does not start seven decoders.
const featured = [
  ["prism-loop","프리즘 루프","3D Loop"],
  ["type-beat","리듬 타이포","Typography"],
  ["watercolor-bay","포구의 아침","Watercolor"],
  ["mv-remix","별빛 배달부","Character MV"],
  ["shadow-theatre","달빛 아래 나룻배","Paper Cut"],
  ["codex-style-clay-diorama","작업대의 작은 불빛","Clay"],
  ["light-tide","빛의 조류","Particles"],
  ["afterglow","해 질 녘의 등대","Illustration"]
];
const feature = document.querySelector(".feature");
const deck = document.querySelector("#feature-deck");
const featureMotion = document.querySelector("#feature-motion");
const dotGroup = document.querySelector("#feature-picks");
let current = 0, film, featureVisible = false;
let featurePlaying = !reducedMotion.matches && !navigator.connection?.saveData;

function syncFeature() {
  const run = featureVisible && featurePlaying && !feature.hidden && !document.hidden &&
    !document.querySelector("dialog[open]");
  if (run) {
    if (!film) {
      const {item} = recordById.get(featured[current][0]);
      const target = frames[current].querySelector(".deck-image");
      film = item.id === "type-beat" ? makeVideo({
        title:item.title, poster:"media/styles/type-beat-square.webp",video:"media/styles/type-beat-square.mp4"
      },"experiments") : previewVideo(item);
      film.setAttribute("aria-hidden","true");
      film.muted = film.loop = true;
      target.append(film);
    }
    const active = film;
    film.play().catch(error => {
      if (film !== active || error.name === "AbortError") return;
      featurePlaying = false;
      syncFeature();
    });
  } else film?.pause();
  featureMotion.replaceChildren(icon(featurePlaying ? "pause" : "play"));
  featureMotion.setAttribute("aria-label", featurePlaying ? "추천 영상 일시 정지" : "추천 영상 재생");
  feature.classList.toggle("running",!!run);
}

function playFeature(trigger) {
  const {item,name} = recordById.get(featured[current][0]);
  openDetail(item,name,trigger,true);
}

let drag, ignoreClick = false;
const frames = featured.map(([id,title,tag],i) => {
  const {item,name} = recordById.get(id);
  const frame = action("deck-card","","",event=>{
    if(ignoreClick && event.detail) return;
    if(i===current) playFeature(frame);
    else selectFeature(i);
  });
  const art = element("span","deck-image");
  const poster = id==="type-beat"
    ? makeImage("media/styles/type-beat-square.webp","experiments","",false)
    : previewImage(item,name,false);
  poster.draggable=false;
  if(i===0) poster.fetchPriority="high";
  art.append(poster);
  const caption=element("span","deck-caption");
  const copy=element("span");
  copy.append(element("strong","",title),element("span","deck-credit",tag+"  /  0:"+String(item.seconds).padStart(2,"0")));
  caption.append(copy,element("b","",String(i+1).padStart(2,"0")));
  frame.append(art,caption);
  frame.dataset.scene=id;
  frame.tabIndex=-1;
  deck.append(frame);
  const dot=action("","","",()=>selectFeature(i));
  dot.setAttribute("aria-label",title);
  dot.title=title;
  dotGroup.append(dot);
  return frame;
});

function selectFeature(index) {
  const n=frames.length;
  current=(index+n)%n;
  film?.pause();
  film?.remove();
  film=null;
  frames.forEach((frame,i)=>{
    const delta=(i-current+n*1.5)%n-n/2;
    const depth=Math.abs(delta);
    const visible=depth<=2;
    const active=!delta;
    frame.style.setProperty("--depth",Math.min(depth,3));
    frame.style.setProperty("--slot",Math.min(3,Math.max(-3,delta)));
    frame.style.zIndex=String(n-depth);
    frame.classList.toggle("out",!visible);
    frame.classList.toggle("front",active);
    frame.setAttribute("aria-hidden",String(!visible));
    frame.setAttribute("aria-label",featured[i][1]+(active?" 미리보기":" 선택"));
    frame.inert=!visible;
    dotGroup.children[i].setAttribute("aria-pressed",String(active));
  });
  const title=featured[current][1];
  document.querySelector("#feature-create").setAttribute("aria-label",title+" 장면으로 만들기");
  document.querySelector("#feature-play").setAttribute("aria-label",title+" 미리보기");
  document.querySelector("#feature-state").textContent=(current+1)+" / "+n+" · "+title;
  syncFeature();
}

function resetDrag() {
  drag=null;
  deck.classList.remove("dragging");
  deck.style.removeProperty("--drag");
}
deck.addEventListener("pointerdown",event=>{
  if (!event.isPrimary || event.button!==0) return;
  ignoreClick=false;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY};
});
deck.addEventListener("pointermove",event=>{
  if (drag?.id !== event.pointerId) return;
  const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
  if(!ignoreClick && Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>7) return resetDrag();
  if(Math.abs(dx)>6 && !ignoreClick) {
    ignoreClick=true;
    deck.setPointerCapture(event.pointerId);
    deck.classList.add("dragging");
  }
  if(ignoreClick) deck.style.setProperty("--drag",Math.max(-100,Math.min(100,dx*.7))+"px");
});
// Chrome can otherwise treat the next tap as a request to stop a fling.
// Only consume a horizontal, single-finger drag that this deck already owns.
deck.addEventListener("touchmove",event=>{
  if(drag && ignoreClick && event.touches.length===1 && event.cancelable) event.preventDefault();
},{passive:false});
deck.addEventListener("pointerup",event=>{
  if (drag?.id !== event.pointerId) return;
  const distance=event.clientX-drag.x;
  if(Math.abs(distance)>Math.min(46,deck.clientWidth*.1)) selectFeature(current-Math.sign(distance));
  resetDrag();
});
deck.addEventListener("pointercancel",resetDrag);
// Touch starts with implicit capture on the child under the finger. Its
// bubbling loss when the deck takes over must not end the active swipe.
deck.addEventListener("lostpointercapture",event=>{ if(event.target===deck) resetDrag(); });
deck.addEventListener("pointerleave",()=>{ if(!ignoreClick) resetDrag(); });
feature.addEventListener("keydown",event=>{
  if(event.key==="ArrowRight" || event.key==="ArrowLeft") {
    event.preventDefault();
    selectFeature(current+(event.key==="ArrowRight"?1:-1));
    if(dotGroup.contains(event.target)) dotGroup.children[current].focus({preventScroll:true});
  } else if(event.target===deck && (event.key==="Enter" || event.key===" ")) {
    event.preventDefault();
    playFeature(deck);
  }
});
document.querySelector("#feature-next").addEventListener("click",()=>selectFeature(current+1));
document.querySelector("#feature-prev").addEventListener("click",()=>selectFeature(current-1));
document.querySelector("#feature-play").addEventListener("click",event=>playFeature(event.currentTarget));
document.querySelector("#feature-create").addEventListener("click",()=>openStudio([featured[current][0]]));
featureMotion.addEventListener("click",()=>{ featurePlaying=!featurePlaying; syncFeature(); });
reducedMotion.addEventListener("change",()=>{
  featurePlaying=!reducedMotion.matches && !navigator.connection?.saveData;
  syncFeature();
  refreshPreviews();
});
new IntersectionObserver(entries=>{
  featureVisible=entries.at(-1).isIntersecting;
  syncFeature();
}).observe(feature);
const modalObserver=new MutationObserver(()=>{ refreshPreviews(); syncFeature(); });
document.querySelectorAll("dialog").forEach(modal=>modalObserver.observe(modal,{attributes:true,attributeFilter:["open"]}));
document.addEventListener("visibilitychange",syncFeature);

// Header disclosures keep the navigation and the two script editors reachable
// on narrow screens without duplicating links, focus targets or keyboard paths.
for (const [trigger,id] of [["#create-toggle","#create-menu"],["#nav-toggle","#nav-links"]]) {
  const button=document.querySelector(trigger);
  const panel=document.querySelector(id);
  const nav=trigger==="#nav-toggle";
  function setOpen(open) {
    button.setAttribute("aria-expanded",String(open));
    if(nav) {
      panel.classList.toggle("open",open);
      button.replaceChildren(icon(open?"close":"menu"));
    } else panel.hidden=!open;
  }
  button.addEventListener("click",event=>{
    const open=button.getAttribute("aria-expanded")!=="true";
    setOpen(open);
    if (open && nav && !event.detail) panel.querySelector("a").focus();
  });
  document.addEventListener("click",event=>{
    if(button.getAttribute("aria-expanded")==="true" && !event.composedPath().includes(button)) setOpen(false);
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape" && button.getAttribute("aria-expanded")==="true") {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("focusin",event=>{
    if(button.getAttribute("aria-expanded")==="true" && !panel.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
}
document.querySelectorAll(".site-header a[data-library],.brand").forEach(link=>{
  link.addEventListener("click",()=>{
    if(link.hash===location.hash) window.scrollTo({top:0,behavior:"instant"});
  });
});

const finder=document.querySelector("#finder");
const findAll=document.querySelector("#find-all");
const queryField=document.querySelector("#find-query");
const choices=document.querySelector("#find-options");
const normalizeSearch = value => value.normalize("NFC").toLowerCase().replace(/\s+/g," ").trim();
const findEntries = allCards.map(item=>{
  const {name}=recordById.get(item.id);
  const library=libraries[name];
  const words=[item.title,item.id,library.title,item.owner,item.keywords,item.summary,item.path,item.task,styleNotes[item.id],
    item.source,item.engine,item.model,item.placement,item.topics.map(topic=>library.topics[topic]).join(" ")];
  return {name,item,group:library.title,terms:normalizeSearch(words.join(" "))};
});
const shortcuts=[
  ["film","짧은 영상 만들기","편집기",()=>openStudio()],
  ["reel","장면 잇기","내 장면",()=>{ location.hash="reel"; }],
  ["book","단계별 따라 만들기","튜토리얼",()=>openStudio([starterScene.id],true)],
  ["script","대본으로 만들기","롱폼",()=>location.assign("story-ai.html")],
  ["bookmark","보관함 열기","내 작업",()=>{ location.hash="saved"; }]
].map(([glyph,title,group,run])=>({glyph,title,group,run,terms:normalizeSearch(title+" "+group)}));
let selectedResult=0, matches=[];
function focusResult(index) {
  if(!matches.length) {
    queryField.removeAttribute("aria-activedescendant");
    return;
  }
  selectedResult=(index+matches.length)%matches.length;
  for(const [i,row] of [...choices.children].entries()) row.setAttribute("aria-selected",String(i===selectedResult));
  const row=choices.children[selectedResult];
  queryField.setAttribute("aria-activedescendant",row.id);
  row.scrollIntoView({block:"nearest"});
}
function chooseResult(index) {
  const entry=matches[index];
  if(!entry) return;
  finder.close();
  if(entry.run) return entry.run();
  const {item,name}=entry;
  openDetail(item,name,findAll,false);
}
function showResults() {
  const q=normalizeSearch(queryField.value);
  const words=q.split(" ");
  function score(entry) {
    const title=normalizeSearch(entry.item?.title??entry.title);
    return title===q ? 3 : title.startsWith(q) ? 2 : title.includes(q) ? 1 : 0;
  }
  matches = q ? [...shortcuts,...findEntries].filter(entry=>words.every(word=>entry.terms.includes(word)))
    .sort((a,b)=>score(b)-score(a))
    : [...shortcuts,...findEntries.slice(0,4)];
  const caption=document.querySelector("#find-caption");
  caption.textContent= q ? (matches.length ? "검색 결과 "+matches.length+"개" : "검색 결과가 없어요. 다른 단어를 입력해 보세요.") : "바로가기";
  choices.replaceChildren(...matches.map(({item,name,group,glyph,title},i)=>{
    const row=element("div","find-option");
    row.id="result-"+i;
    row.setAttribute("role","option");
    const thumb=element("span","find-thumb");
    if (!item) thumb.append(icon(glyph));
    else if (name==="tools") thumb.append(toolArt(item));
    else {
      const sample=localSample(item);
      thumb.append(previewImage(sample,recordById.get(sample.id).name));
    }
    row.append(thumb,element("strong","",item?.title??title),element("small","",group));
    row.addEventListener("click",()=>chooseResult(i));
    return row;
  }));
  focusResult(0);
}
function openFinder() {
  if(document.querySelector("dialog[open]")) return;
  queryField.value="";
  finder.showModal();
  queryField.focus();
  showResults();
}
findAll.addEventListener("click",openFinder);
queryField.addEventListener("input",showResults);
queryField.addEventListener("keydown",event=>{
  if (event.isComposing || event.keyCode===229) return;
  if(event.key==="Enter") {
    event.preventDefault();
    chooseResult(selectedResult);
  } else if(event.key==="ArrowUp"||event.key==="ArrowDown") {
    event.preventDefault();
    focusResult(selectedResult+(event.key==="ArrowDown"?1:-1));
  }
});
finder.addEventListener("click",event=>{ if(event.target===finder) finder.close(); });
document.addEventListener("keydown",event=>{
  if(event.defaultPrevented || event.isComposing || document.querySelector("dialog[open]")) return;
  if(((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k") ||
    (event.key==="/" && !event.target.closest("input,textarea,select,[contenteditable]"))) {
    event.preventDefault();
    openFinder();
  }
});

updateSaved();
selectFeature(0);
handleLocation();
