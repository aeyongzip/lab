"use strict";

// Original miniature studies for the resource shelf. No remote logos, social
// embeds or tracking pixels are loaded when browsing this collection.
function toolArt(item) {
  const canvas = element("canvas","tool-art");
  canvas.width=480; canvas.height=316;
  canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d");
  const pi=Math.PI;
  const fill=(color)=>{ctx.fillStyle=color;ctx.fill();};
  function rect(x,y,w,h,r,color) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    fill(color);
  }
  function ball(x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,pi*2);
    fill(color);
  }
  function gradient(x,y,u,v,...colors) {
    const g=ctx.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function line(color,width,...points){
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function shadow(blur=23) {
    ctx.shadowColor="#0b143b30";ctx.shadowOffsetY=12;ctx.shadowBlur=blur;
  }
  function sphere(x,y,r,color,shade) {
    const g=ctx.createRadialGradient(x-r*.38,y-r*.46,1,x,y,r);
    g.addColorStop(0,"white");g.addColorStop(.29,color);g.addColorStop(.86,shade);g.addColorStop(1,color);
    ball(x,y,r,g);
  }
  function diamond(x,y,w,h,color) {
    ctx.save();ctx.translate(x,y);ctx.scale(1,h/w);ctx.rotate(pi/4);
    rect(-w*.71,-w*.71,w*1.42,w*1.42,15,color);ctx.restore();
  }

  const {order:i}=item;
  const back=["#2836df","#e9edfd","#f6cf91","#ffdb4e","#c7f1ff","#141532","#411c53","#e8f3f5","#08152a","#e6eafb",
    "#f0eee6","#fff2e2","#14251f","#ffd630","#31248a","#ff6b4d","#1d2035","#e6ecff","#3174ff","#a1eecb"];
  ctx.fillStyle=back[i-1];ctx.fillRect(0,0,480,316);
  ctx.translate(240,158);
  ctx.lineJoin=ctx.lineCap="round";
  switch(i) {
    case 1:
      ctx.rotate(-.12);
      for(let k=4;k>=0;k--) {
        ctx.save();shadow(14);
        rect(-140+k*9,-100+k*10,245,164,26,k?"#919eff":gradient(-120,-100,60,80,"white","#c4d2ff"));
        ctx.restore();
      }
      line("#2d40e9",15,-86,-54,-48,-19,-86,15);
      rect(-23,8,74,14,7,"#2d40e9");break;
    case 2:
      for(let k=3;k>=0;k--) {
        ctx.save();shadow(17);
        diamond(0,-74+47*k,143,68,["#fafbff","#a4b5ff","#354bff","#101741"][k]);
        ctx.restore();
      }
      for(const x of [-32,0,32]) ball(x,-74,9,"#334bff");
      break;
    case 3:
    case 7: {
      const day=i===3;
      ctx.fillStyle=day?gradient(0,-150,0,160,"#4898ce","#ffd693","#ffb170"):
        gradient(0,-170,0,160,"#150d3e","#e45472","#fb8243");
      ctx.fillRect(-240,-158,480,316);
      ctx.save();ctx.shadowColor="#ffc883";ctx.shadowBlur=45;
      ball(day?76:0,-29,day?46:75,day?"#fffada":"#ffd59d");
      ctx.restore();
      for(let k=0;k<5;k++){
        ctx.beginPath();ctx.moveTo(-241,159);
        for(let x=-241;x<242;x+=2) {
          const y=26+k*25+26*Math.sin(x/79+k*1.25)+12*Math.cos(x/41+k*.36)+5*Math.sin(x/12+k)+2*Math.cos(x/5);
          ctx.lineTo(x,y);
        }
        ctx.lineTo(241,159);
        fill((day?["#fdbe7a","#92b3ae","#407f90","#1b5376","#142e55"]:
          ["#ed765d","#b53e4d","#791e48","#401745","#150c32"])[k]);
      }
      if(day) for(const x of [-88,-58,-23]) line("#133549",2,x-8,-60-x*.32,x,-56-x*.32,x+9,-62-x*.32);
      else for(let k=0;k<41;k++) ball(220*Math.sin(k*76),-158+(k*61)%84,.6+(k%3)*.44,"#ffffffc4");
      break;
    }
    case 4: {
      const pixels=[
        "   XX       XX   ","  XWWX     XWWX  ","  XWWWXXXXXWWWX  "," XWWWWWWWWWWWWWX ",
        " XWWWWWWWWWWWWWX ","XWWWXXWWWWWXXWWWX","XWWWXXWWWWWXXWWWX","XWPPWWWXXXWWWPPWX",
        "XWWWWWWWWWWWWWWWX"," XWWWXXXXXXXWWWX ","  XXXBBBYBBBXXX  ","    XBBBBBBBX    ","    XXX   XXX    "
      ];
      const colors={X:"#16141a",W:"#fffdf7",P:"#ff8b91",Y:"#ffd22e",B:"#5341dc"};
      pixels.forEach((row,y)=>[...row].forEach((v,x)=>{
        if(colors[v])rect((x-8.5)*15,(y-6.5)*15,15.5,15.5,0,colors[v]);
      }));
      break;
    }
    case 5:
      ctx.rotate(-.16);
      for(let k=5;k>=0;k--) {
        ctx.save();shadow(14);ctx.translate(k*12-28,k*9-22);
        rect(-127,-86,254,172,23,k?"#2d8eff":"#152041");
        ctx.restore();
      }
      ctx.beginPath();ctx.moveTo(-46,-65);ctx.lineTo(24,-22);ctx.lineTo(-46,21);fill("#90e9ff");break;
    case 6:
      ctx.rotate(-.17);
      for(let k=0;k<13;k++) {
        ctx.translate(10,-4);ctx.rotate(.044);
        ctx.lineWidth=4;ctx.strokeStyle="hsl("+(174+k*6)+" 98% 68%)";
        ctx.beginPath();ctx.roundRect(-216,-58,266,168,16);ctx.stroke();
      }
      break;
    case 8:
      for(const [x,y,c] of [[0,-52,"#60bedb"],[-70,-14,"#3286fa"],[70,-14,"#fc925d"],[0,24,"#5364fe"]]) {
        for(let k=44;k>=0;k-=2) diamond(x,y+k,69,36,k?c:"#fff");
      }
      ctx.save();shadow();sphere(0,-82,39,"#a2ffbe","#25b290");ctx.restore();
      break;
    case 9:
      ctx.rotate(-.31);
      for(let k=0;k<56;k++){
        const t=k/55*pi;
        ctx.beginPath();ctx.ellipse(Math.sin(t*2)*20,113*Math.cos(t),Math.sin(t)*(107+24*Math.cos(t*5)),Math.sin(t)*30,0,0,2*pi);
        ctx.lineWidth=1.1;ctx.strokeStyle=gradient(-120,0,130,0,"#51d9ff","#fff","#355aff");ctx.stroke();
      }
      break;
    case 10: {
      const poster=makeImage(mediaUrl("media/styles/prism-loop.webp","experiments"),"experiments","",true);
      poster.className="tool-art"; return poster;
    }
    case 11:
      ctx.rotate(-.18);
      for (let k=0;k<3;k++) {
        ctx.save();ctx.translate((k-1)*104,0);shadow(18);
        rect(-46,-94,92,188,12,k===1?"#121317":"white");ctx.shadowColor="transparent";
        rect(-34,-79,45,6,3,k===1?"white":"#262733");
        rect(-34,-61,68,62,9,["#ffc166","#825df8","#5bcdc6"][k]);
        ball(0,-30,17,"white");rect(-34,17,67,4,2,"#a3a4b6");rect(-34,28,41,4,2,"#bebdcc");
        rect(-34,58,68,19,10,k===1?"white":"#262733");
        ctx.restore();
      }
      break;
    case 12:
      line("#bdac96",1.5,-152,-98,-152,92,151,92,151,-98);
      for(let k=0;k<=14;k++) {
        const t=k/14;const x=-150+300*t,y=85-175*t*t*(3-2*t);
        if(k>0) line("#50424d",2,x,y,x-300/14,85-175*(t-1/14)**2*(3-2*(t-1/14)));
        ball(x,y,3+k*.42,"#413049");
      }
      ctx.save();shadow(14);sphere(-105,76,24,"#ff9366","#dc451b");
      sphere(91,-64,39,"#ff9366","#ee4416");ctx.restore();break;
    case 13:
      ctx.rotate(-.32);
      for(let k=0;k<11;k++) {
        const top=32-Math.sin((k+1)*.38)*66-41;
        rect(-160+29*k,top-46,21,122-top,10,gradient(0,top-46,0,121,"#e3ff65","#73fa63","#144535"));
      }
      break;
    case 14:
      ctx.rotate(.26);
      for(let k=0;k<21;k++) {
        const x=-151+k*15;
        ctx.beginPath();ctx.ellipse(x,Math.sin(x*.026)*32,24,63,-.36,0,pi*2);
        ctx.strokeStyle=gradient(0,-88,0,84,"#171822","#6953d7","#14131c");ctx.lineWidth=5;ctx.stroke();
      }
      break;
    case 15:
      for(let k=0;k<35;k++){
        const f=Math.sin(k*.61)**2,h=8+(31+47*f)*(1+Math.sin(k*.44)*.68);
        rect(-183+k*10.6,-h,7,h*2,4,gradient(0,-117,0,117,"#ff6ab6","#ffeaf6","#9663ff"));
      }
      break;
    case 16:
      ctx.save();shadow();ball(0,0,123,"#1f151b");ctx.restore();
      for(let k=0;k<22;k++){
        ctx.beginPath();ctx.arc(0,0,40+3.7*k,0,pi*2);
        ctx.strokeStyle=gradient(-98,-61,98,55,"#0f1015","#6d6170","#17151d","#5e6170","#121319");
        ctx.lineWidth=2;ctx.stroke();
      }
      ball(0,0,42,"#ffdba0");ball(0,0,6,"#221a23");break;
    case 17:
      for(let y=0;y<3;y++){
        for(let x=0;x<48;x++) {
          const h=2+19*Math.abs(Math.cos(x*4.5+y))*Math.sin(x/47*pi);
          rect(x*8-192,69*y-78-h,4,h*2,2,y===1?"#a6f4ed":"#555b8b");
        }
      }
      rect(-130,15,140,17,6,"#897fff");rect(20,15,102,17,6,"#bfb8ff");
      line("white",2,45,-114,45,105);ball(45,-114,6,"white");break;
    case 18:
      for(const [x,y,w,c] of [[-157,-96,213,"#335dff"],[-34,-20,187,"#fff"],[-118,58,205,"#10172c"]]){
        ctx.save();shadow(17);rect(x,y,w,61,21,c);ctx.restore();
        const ink=c==="#fff"?"#2f4bfe":"#ecf1ff";
        ball(x+32,y+30,11,ink);rect(x+56,y+26,w-80,9,5,ink);
      }
      break;
    case 19:
      for(let k=0;k<5;k++){
        ctx.save();ctx.translate((k-2)*39,0);shadow();
        ctx.beginPath();ctx.moveTo(-54,-96);ctx.lineTo(81,0);ctx.lineTo(-54,96);ctx.closePath();
        fill(["#10193b","#182d76","#7bb4fd","#adeaff","#fff"][k]);ctx.restore();
      }
      break;
    case 20:
      ctx.transform(1,0,-.32,1,0,0);
      for(let k=0;k<4;k++){
        ctx.save();ctx.translate((k-1.5)*58,0);
        for(let j=0;j<3;j++) {
          const x=-24,y=-92+j*65;
          rect(x,y,48,54,6,gradient(x,y,x+48,y+54,"#052e2f","#368a77"));
          rect(x+8,y+7,32,39,4,"#81dab2");
        }
        ctx.restore();
      }
      break;
  }
  return canvas;
}

function toolCard(item) {
  const card=element("article","card resource");
  card.dataset.id=item.id;
  const art=element("div","tool-cover");
  art.append(toolArt(item));
  const copy=element("div","card-content");
  const heading=element("h3");
  const button=action("card-title","",item.title,event=>openDetail(item,"tools",event.currentTarget));
  button.setAttribute("aria-haspopup","dialog");
  heading.append(button);
  const info=element("div","tool-type");
  info.append(element("span","",String(item.order).padStart(2,"0")+"  /  "+labelFor(item,"tools")),element("small","",item.owner));
  copy.append(heading,element("p","card-description",item.task),info);
  card.append(art,copy,saveButton(item));
  return card;
}

function renderTool(item) {
  const source=element("a","primary","GitHub 열기");
  source.append(icon("upRight"));
  source.href=item.url;
  source.target="_blank";
  source.rel="noopener noreferrer";
  const link=element("div","tool-by");
  link.append(element("span","",item.owner),element("span","",labelFor(item,"tools")));
  const introduction=element("div","tool-intro");
  introduction.append(link,element("h3","",item.task),element("p","",item.summary),source);
  const hero=element("div","tool-hero");
  const picture=element("div","tool-cover");
  picture.append(toolArt(item));
  hero.append(picture,introduction);
  detailMedia.replaceChildren(hero);
  document.querySelector("#detail-tools").replaceChildren(saveButton(item));
  const note=element("p","tool-needs");
  note.append(element("strong","","준비물")," "+item.requires);

  const brief=element("section","tool-brief");
  const header=element("div","brief-head");
  const copy=element("button","small-button");
  copy.type="button";copy.append(icon("copy"),"복사");
  const field=element("textarea");
  field.rows=5;
  field.setAttribute("aria-label","편집 가능한 요청문");
  field.value=item.prompt;
  const status=element("span","");
  status.setAttribute("role","status");
  copy.addEventListener("click",async()=>{
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent="복사했어요.";
    } catch {
      field.focus();field.select();
      status.textContent="선택한 문구를 복사하세요.";
    }
  });
  field.addEventListener("input",()=>{ status.textContent=""; });
  header.append(element("h3","","제작 요청문"),status,copy);
  brief.append(header,field);

  const {item:sample,name}=recordById.get(item.example);
  const example=action("resource-example","","",()=>openStudio([sample.id]));
  example.setAttribute("aria-haspopup","dialog");
  const title=element("span");
  title.append(element("small","","에용.zip에서 비슷한 연출 만들기"),element("strong","",sample.title));
  example.append(previewImage(sample,name,false),title,icon("arrow"));
  const hint=element("p","resource-hint","예제는 애용랩 편집기에서 열립니다. 외부 도구를 실행하거나 요청문을 전송하지 않습니다.");
  detailBody.replaceChildren(note,brief,example,hint);
}
