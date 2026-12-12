"use strict";

(() => {
  // .aeyong v1 = magic, JSON byte count (LE), SHA-256 of JSON, UTF-8
  // manifest, then the original image bytes in the manifest's resource order.
  // File offsets never come from the manifest. A slot is local to this file.
  const magic=new TextEncoder().encode("AEYONG01");
  const prefix=magic.length+4+32;
  const maxSceneCount=2400, MiB=1024**2, maxBytes=1024*MiB;
  const maxJson=32*MiB, maxImage=24*MiB;
  const styles=["ink","watercolor","shadow","blueprint","pixel","chalk","flat","engraving"];
  const motions=["push","pull","left","right","up","down","still"];
  const effects=["none","rain","snow","dust","fireflies","stars","mist"];
  const invalid="프로젝트 형식이 맞지 않거나 파일이 손상됐습니다. 원본 .aeyong 파일을 확인해 주세요.";
  const tooLarge="프로젝트 한 편은 1GB까지 저장할 수 있습니다. 대본과 장면을 여러 편으로 나눠 주세요.";
  const quota="이 기기의 저장 공간이 부족합니다. 여유 공간을 확보한 뒤 다시 시도해 주세요.";
  const unavailable="자동 저장소를 사용할 수 없습니다. 사이트 데이터 저장을 허용하거나 프로젝트 파일로 저장해 주세요.";

  function check(ok,message=invalid){
    if(!ok)throw new Error(message);
  }
  function string(s,limit){
    check(typeof s==="string"&&s.length<=limit*2&&(s.length<=limit||Array.from(s).length<=limit));
    return s;
  }
  function member(value,choices){
    check(choices.includes(value));
    return value;
  }
  function number(value,min,max){
    check(Number.isFinite(value)&&value>=min&&value<=max);
    return value;
  }

  // Whitelist only project content. Connection settings, audio data and
  // incidental UI state are never copied into drafts or portable files.
  function snapshot(input,convert){
    check(input?.version===1&&Array.isArray(input.shots));
    check(input.shots.length<=maxSceneCount,"프로젝트 한 편에 최대 2,400장면을 담을 수 있습니다.");
    return {
      version:1,script:string(input.script,120000),grouped:member(input.grouped??"1",["1","2","3","paragraph"]),
      theme:member(input.theme,styles),notes:string(input.notes??"",4000),guide:string(input.guide??"",2000),
      captions:input.captions!==false,audio:input.audio===true,
      shots:input.shots.map(s=>{
        check(s&&typeof s==="object");
        let asset=null;
        if(s.asset!=null){
          const a=s.asset;
          asset={
            source:member(a.source,["ai","upload"]),
            style:member(a.style??"",["",...styles]),
            signature:string(a.signature??"",10000),
            ...convert(a)
          };
        }
        return {
          text:string(s.text,350),seconds:number(s.seconds,Number.MIN_VALUE,1800),
          prompt:string(s.prompt??"",2000),planned:s.planned===true,
          motion:member(s.motion,motions),effect:member(s.effect,effects),
          x:number(s.x,0,1),y:number(s.y,0,1),asset
        };
      })
    };
  }
  function localId(asset){
    check(typeof asset.id==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(asset.id));
    return asset.id;
  }
  async function hash(bytes){
    check(globalThis.crypto?.subtle,"보안 연결에서만 프로젝트 파일을 확인할 수 있습니다. HTTPS나 localhost에서 열어 주세요.");
    return new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  }
  const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
  async function describe(blob){
    check(blob instanceof Blob&&blob.size>=12&&blob.size<=maxImage,"이미지 원본을 확인해 주세요. 장면마다 최대 24MB를 저장할 수 있습니다.");
    const bytes=await blob.arrayBuffer();
    const b=new Uint8Array(bytes,0,12),tag=String.fromCharCode(...b);
    let type;
    if(b[0]===255&&b[1]===216&&b[2]===255)type="image/jpeg";
    else if(tag.startsWith("\x89PNG\r\n\x1a\n"))type="image/png";
    else if(tag.startsWith("GIF87a")||tag.startsWith("GIF89a"))type="image/gif";
    else if(tag.startsWith("RIFF")&&tag.slice(8)==="WEBP")type="image/webp";
    check(type);
    return {type,sha256:hex(await hash(bytes)),size:blob.size};
  }
  function fileError(error){
    if(error?.name==="QuotaExceededError")return new Error(quota);
    if(error?.constructor===Error&&/[가-힣]/.test(error.message))return error;
    return new Error("프로젝트 파일을 읽거나 저장할 수 없습니다. 파일과 기기의 여유 공간을 확인해 주세요.");
  }
  async function save(input){
    try{
      const slots=new Map(),resources=[],parts=[];
      const content=snapshot(input,asset=>{
        const id=localId(asset);
        if(!slots.has(id))slots.set(id,slots.size);
        return {slot:slots.get(id)};
      });
      let bytes=prefix;
      for(const id of slots.keys()){
        const blob=await window.aiAssets.blob(id);
        bytes+=blob.size;
        check(bytes<=maxBytes,tooLarge);
        resources.push(await describe(blob));
        parts.push(blob);
      }
      const json=new TextEncoder().encode(JSON.stringify({content,resources}));
      check(json.length<=maxJson,"프로젝트 설명이 너무 깁니다. 대본과 장면을 여러 편으로 나눠 주세요.");
      check(bytes+json.length<=maxBytes,tooLarge);
      const header=new Uint8Array(prefix);
      header.set(magic);
      new DataView(header.buffer).setUint32(magic.length,json.length,true);
      header.set(await hash(json),magic.length+4);
      return new Blob([header,json,...parts],{type:"application/octet-stream"});
    }catch(e){throw fileError(e);}
  }
  async function readManifest(file){
    check(file instanceof Blob&&file.size>prefix);
    check(file.size<=maxBytes,tooLarge);
    const header=new Uint8Array(await file.slice(0,prefix).arrayBuffer());
    check(magic.every((v,i)=>header[i]===v));
    const size=new DataView(header.buffer).getUint32(magic.length,true);
    check(size>0&&size<=maxJson&&prefix+size<=file.size);
    const bytes=await file.slice(prefix,prefix+size).arrayBuffer();
    check((await hash(bytes)).every((v,i)=>header[magic.length+4+i]===v));
    const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
    const resources=data?.resources;
    check(Array.isArray(resources)&&resources.length<=maxSceneCount);
    const used=new Set();
    const content=snapshot(data.content,asset=>{
      const slot=asset.slot;
      check(Number.isInteger(slot)&&slot>=0&&slot<resources.length);
      used.add(slot);
      return {slot};
    });
    check(used.size===resources.length);
    let offset=prefix+size;
    const images=resources.map(row=>{
      check(Number.isInteger(row?.size)&&row.size>=12&&row.size<=maxImage);
      check(typeof row.sha256==="string"&&/^[0-9a-f]{64}$/.test(row.sha256));
      const start=offset;
      offset+=row.size;
      check(offset<=file.size);
      return {start,end:offset,sha256:row.sha256,type:row.type};
    });
    check(offset===file.size);
    return {content,images};
  }
  async function open(file){
    const added=[];
    try{
      const {content,images}=await readManifest(file);
      // Verify and decode sequentially. Never materialize a whole movie in RAM.
      for(const row of images){
        const part=file.slice(row.start,row.end);
        const info=await describe(part);
        check(info.sha256===row.sha256&&info.type===row.type);
        added.push(await window.aiAssets.put(part.slice(0,part.size,info.type)));
      }
      for(const shot of content.shots){
        if(!shot.asset)continue;
        const {slot,...metadata}=shot.asset;
        const {id,thumb,animated}=added[slot];
        shot.asset={...metadata,id,thumb,animated};
      }
      return content;
    }catch(e){
      // Only delete ids allocated by this call. Existing drafts are untouched.
      for(const entry of added){
        try{await window.aiAssets.remove(entry.id);}catch{/* Preserve the import failure. */}
      }
      throw fileError(e);
    }
  }

  function draft(input){
    return snapshot(input,a=>{
      const thumb=string(a.thumb??"",96000);
      check(!thumb||/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(thumb));
      return {id:localId(a),thumb,animated:a.animated===true};
    });
  }
  const dbName="aeyong.lab.ai.projects";
  function connect(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(dbName,1);
      let blocked=false;
      req.onupgradeneeded=()=>req.result.createObjectStore("drafts");
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>{blocked=true;reject(new Error(unavailable));};
      req.onsuccess=()=>{
        if(blocked)req.result.close();
        else resolve(req.result);
      };
    });
  }
  async function transact(value){
    let db;
    try{
      db=await connect();
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction("drafts",value===undefined?"readonly":"readwrite");
        const store=tx.objectStore("drafts");
        const op=value===undefined?store.get("active"):store.put(value,"active");
        tx.oncomplete=()=>resolve(op.result);
        tx.onabort=()=>reject(tx.error||op.error);
      });
    }catch(e){
      throw new Error(e?.name==="QuotaExceededError"?quota:unavailable);
    }finally{db?.close();}
  }
  // Snapshot before awaiting I/O. Queue transactions in edit order, including
  // reads, and allow the next save even when the previous commit failed.
  let pending=Promise.resolve();
  function enqueue(job){
    const next=pending.then(job);
    pending=next.catch(()=>{});
    return next;
  }
  async function saveDraft(input){
    const value=draft(input);
    await enqueue(()=>transact(value));
  }
  function loadDraft(){
    return enqueue(async()=>{
      const value=await transact();
      return value===undefined?null:draft(value);
    });
  }
  window.aiProject=Object.freeze({save,open,saveDraft,loadDraft});
})();
