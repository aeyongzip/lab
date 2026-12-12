/* Original articulated figures for the long-form renderer.
 * Local design space has the ground at (0, 180), travel towards +x.
 * A frame depends on score time only, so a seek is identical to a replay. */
"use strict";
(() => {
  const TAU = Math.PI * 2;
  const { sin, cos, abs } = Math;
  const paths = new Map();
  const papers = new WeakMap();
  let sprite;
  function path(d) {
    let item = paths.get(d);
    if (!item) {
      item = new Path2D(d);
      // Some paths are generated from joint positions. Bound the cache on long films.
      if (paths.size >= 640) paths.delete(paths.keys().next().value);
      paths.set(d, item);
    }
    return item;
  }

  function hatch(ctx) {
    if (papers.has(ctx)) return papers.get(ctx);
    const tile = document.createElement("canvas");
    tile.width = tile.height = 5;
    const pen = tile.getContext("2d");
    pen.strokeStyle = "#38262050";
    pen.lineWidth = .6;
    pen.stroke(path("M-1 1L1 -1M-1 6L6 -1M4 6L6 4"));
    const ink = ctx.createPattern(tile, "repeat");
    papers.set(ctx, ink);
    return ink;
  }

  function draw(ctx, actor, theme) {
    const { kind, detail, action = "idle" } = actor;
    const seed = Math.abs(actor.seed | 0);
    const p = Math.max(0, Math.min(1, Number(actor.phase) || 0));
    const t = p * TAU;
    const s = sin(t), b = sin(t * 2);
    const stencil = theme.id === "shadow";
    const print = theme.id === "engraving";
    const chalk = theme.id === "chalk";
    const linework = chalk || theme.id === "blueprint";
    const wash = theme.id === "watercolor";
    const flat = theme.id === "flat";
    const black = theme.ink || "#18263d";
    const white = stencil ? "#fce3a5" : theme.paper || "#fff5de";
    const accent = actor.color || theme.accent || "#e75840";
    const gold = theme.gold || "#ffbc4f";
    const teal = theme.teal || "#168683";
    const blue = theme.secondary || "#3c6db3";
    const leaf = print ? "#b19c67" : "#52ab78";
    const dark = stencil ? "#16132a" : print ? "#634e32" : linework ? white : "#263a54";
    const skin = ["#edaf7d", "#ffce94", "#d68d64", "#bd784c"][seed % 4];
    const edge = stencil ? "#ffc568" : wash ? "#334c58b3" : black;
    ctx.lineCap = ctx.lineJoin = "round";
    const width = flat ? .75 : stencil ? 1 : chalk ? 1.55 : wash ? 1.2 : print ? 1.45 : 2.5;
    function paint(shape, color, stroke = true, size = width) {
      if (color) {
        const ink = color === black || color === dark;
        const light = color === gold || color === white;
        let solid = color;
        if (stencil) solid = ink ? black : light ? "#302033" : "#21172e";
        if (print && !ink) solid = color === accent ? accent : light ? white : color === skin ? "#dcbf90" : "#c2a77a";
        if (linework && !ink && !light) solid = white;
        ctx.fillStyle = solid;
        ctx.fill(shape);
        if (linework && !ink && color !== white) {
          ctx.save();
          ctx.globalAlpha *= color === gold ? .72 : .28;
          ctx.fillStyle = color;
          ctx.fill(shape);
          ctx.restore();
        }
        if (print && !ink && !light) {
          ctx.fillStyle = hatch(ctx);
          ctx.fill(shape);
        }
        if (wash && !ink) {
          ctx.save();
          const glaze = ctx.createLinearGradient(-48,16,49,167);
          glaze.addColorStop(0,"#ffefd399");glaze.addColorStop(.46,"#f8ede935");
          glaze.addColorStop(1,"#16629053");
          ctx.fillStyle = glaze;
          ctx.fill(shape);
          ctx.strokeStyle = "#f6e7d351";
          ctx.lineWidth = 3;
          ctx.stroke(shape);
          ctx.scale(1.018,.989);
          ctx.strokeStyle = "#385e6433";
          ctx.lineWidth = 1.85;
          ctx.stroke(shape);
          ctx.restore();
        }
      }
      if (stroke) {
        ctx.lineWidth = size;
        ctx.strokeStyle = typeof stroke === "string" ? stroke : edge;
        ctx.stroke(shape);
        if (chalk) {
          ctx.save();
          ctx.translate(.8, -.6);
          ctx.globalAlpha *= .45;
          ctx.lineWidth = .7;
          ctx.setLineDash([3, 1.5, .3, 1]);
          ctx.stroke(shape);
          ctx.restore();
        }
      }
    }
    function shape(d, fill, stroke, size) { paint(path(d), fill, stroke, size); }
    function oval(x, y, rx, ry, fill, stroke, size) {
      const a = new Path2D();
      a.ellipse(x,y,rx,ry,0,0,TAU);
      paint(a, fill, stroke, size);
    }
    function rect(x,y,w,h,r,fill,stroke,size) {
      const a = new Path2D();
      a.roundRect(x,y,w,h,r);
      paint(a, fill, stroke, size);
    }
    function dot(x,y,r,fill = gold) {
      ctx.fillStyle = stencil && fill === black ? edge : fill;
      ctx.beginPath();
      ctx.arc(x,y,r,0,TAU);
      ctx.fill();
    }
    function stroke(d, color = edge, size = width) {
      shape(d, null, stencil && color !== gold ? edge : color, size);
    }
    function group(x,y,angle,work,scale = 1) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      work();
      ctx.restore();
    }
    function joint(x,y,a,c,e,f,color,w) {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(a,c);
      ctx.lineTo(e,f);
      ctx.strokeStyle = edge;
      ctx.lineWidth = w + width * 1.65;
      ctx.stroke();
      ctx.strokeStyle = stencil ? "#191526" : print ? "#a28861" : linework ? white : color;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    function eye(x,y,r=3) {
      if (action==="sleep" || ((p+(seed%11)*.014)% .48) > .457) {
        stroke("M"+(x-r)+" "+y+"q"+r+" 3 "+(2*r)+" 0", edge,1.6);
      } else {
        dot(x,y,r, black);
        if (!linework && !stencil && r>=3) dot(x+r*.3,y-r*.4,r*.29,white);
      }
    }
    function shine(x,y,size=1) {
      group(x,y,0,()=>shape("M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z",gold,false),size);
    }


    // Plan the grip in torso space. Hands and object share the same transforms
    // through turns, walking bob, page movements and the camera lift.
    function handProp(swing, seated, suit) {
      const prop = actor.prop;
      const tint = actor.propColor;
      const hand = (x,y)=>oval(x,y,5.6,6.1,suit?white:skin,true,width*.84);
      const forearm = (side,elbowX,elbowY,x,y,coat) => joint(15*side,79,elbowX,elbowY,x,y,coat,10);
      const ease = a => a<=0?0:a>=1?1:a*a*(3-2*a);
      const lift = ease((p-.08)/.3)*(1-ease((p-.76)/.21));
      const reveal = ease((p-.12)/.48);
      const elbow = 96+(seated?3:0);
      const presenting = ["meet","talk","point","open","wave"].includes(action);
      if (prop==="umbrella") {
        const x = 36 + b*1.9, y = 81 + sin(t*3)*1.9;
        return {
          both: false,
          behind() {
            group(x,y,-.175+b*.027,()=>{
              stroke("M-3 10Q-3 20 6 18Q12 17 12 10M-3 10L-3 -134",edge,4);
              stroke("M-3 8Q-3 20 6 18Q12 17 12 10",gold,3);
              group(-3,-135,0,()=>{
                const opening=action==="open" ? .26+.74*reveal : 1;
                ctx.scale(opening,1);
                shape("M-94 62C-89 -14 88 -14 94 62Q71 44 48 61Q26 42 0 61Q-23 43 -48 61Q-72 45 -94 62Z",tint||accent);
                shape("M-48 61Q-47 12 0 5Q44 10 48 61Q24 42 0 61Q-23 43 -48 61Z",white);
                shape("M0 5Q17 15 20 52Q10 53 0 61Q-10 53 -21 52Q-20 14 0 5Z",tint||accent);
                stroke("M0 -1V6",edge,4);
                stroke("M-75 36Q-64 21 -48 18",white,2.3);
                for(const dx of [-94,-48,0,48,94]) dot(dx,61,2.4,edge);
              });
            });
          },
          ahead(coat) {
            forearm(1,27,96,x-3,y,coat);
            hand(x-3,y);
          }
        };
      }
      const both = ["book","map","letter","paper","camera","box"].includes(prop);
      return { both, ahead(coat) {
        if (!both) {
          let x=39+s*3, y=82+b*2;
          if(prop==="bag"){
            x=37+swing*.5;
            y=111+sin(3*t)*2;
          } else if(prop==="key"){
            x=44+sin(t*2)*3;
            y=68-13*lift;
          } else if(prop==="phone"){
            x=39+3*s-(action==="talk"?9*lift:0);
            y=77-((action==="talk"?26:6)*lift);
          } else if(prop==="apple" && action==="eat"){
            x-=21*lift;
            y-=lift;
          } else if((prop==="cup" || prop==="coffee") && ["eat","drink"].includes(action)){
            x-=26*lift;
            y-=13*lift;
          }
          forearm(1,30,prop==="bag"?98:y<69?79:94,x,y,coat);
          group(x,y,prop==="bag"?swing*.007:.05*b,()=>{
            switch(prop) {
              case "bag":
                rect(-13,1,26,16,6,null,edge,3);
                rect(-24,10,48,36,5,tint||teal);
                rect(-24,10,48,15,4,tint||accent);
                rect(-4,20,8,8,1,gold);
                break;
              case "phone":
                group(6,-9,-.14,()=>{
                  rect(-10,-19,20,38,3,tint||dark);
                  rect(-7,-15,14,27,1,teal,false);
                  stroke("M-4 -9H4M-4 -3H1",white,1.8);
                  dot(0,15,1.5,white);
                });
                break;
              case "apple":
                shape("M4 -24C-17 -31 -13 3 3 1C19 4 25 -30 4 -24Z",tint||accent);
                shape("M4 -24Q-7 -24 -5 -35Q4 -34 4 -24Z",leaf);
                stroke("M4 -22L8 -30",edge,2);
                stroke("M-7 -15L-5 -19",white,2);
                break;
              case "coffee":
              case "cup":
                group(10,-5,-.07-.16*lift,()=>{
                  oval(-13,1,6,6,null,edge,2);
                  rect(-10,-12,25,21,5,tint||teal);
                  oval(2,-12,12,3,"#774126");
                  if(prop==="coffee") {
                    stroke("M-4 -20q"+(6*s)+" -4 0 -13M6 -21q"+(6*s)+" -4 0 -10",linework?black:white,1.5);
                  }
                });
                break;
              case "key":
                group(7,1,-.29+.2*b,()=>{
                  shape("M-3 8H3V25H11V31H3V37H-3Z",tint||gold);
                  oval(0,2,10,10,tint||gold);oval(0,2,4,4,white,true,1.3);
                });
                break;
            }
          });
          hand(x,y);
          return;
        }
        const x=7+((presenting && prop==="letter") ? 12*lift : 0);
        const unseal=prop==="letter" && ["open","read"].includes(action);
        const y=prop==="camera" ? 96-49*lift :
          (unseal || prop==="box" ? 102 : 93)+b*2;
        const span=prop==="paper" ? 17 : prop==="map"?29:24;
        const rise=prop==="camera"?lift*18:0;
        const left=[x-span+1,y+6], right=[x+span-1,y+6];
        forearm(1,30,elbow-rise,...right,coat);
        forearm(-1,-26,elbow-rise,...left,coat);
        group(x,y,.028*b,()=>{
          switch(prop){
            case "book":
              shape("M0 19L-29 9V-18L0 -9L29 -18V9Z",tint||blue);
              shape("M-27 -17V-23L0 -14L27 -23V-17L0 -9Z",white,true,1.5);
              stroke("M0 -9V18",gold,2.5);
              stroke("M-21 -7L-7 -3M7 -4L21 -8M7 1L17 -2",white,2);
              if(action==="write") group(-21,6,b*.15,()=>stroke("M0 0L12 -24",gold,4));
              break;
            case "letter":
              rect(-25,-13,50,30,2,tint||white);
              if(unseal){
                shape("M-25 -13L0 "+(4-31*reveal)+"L25 -13Z",gold);
                group(0,-16*reveal,0,()=>{
                  rect(-19,-13,38,24,1,white,true,1.3);
                  stroke("M-11 -7H11M-11 -2H4",edge,1.5);
                });
                shape("M-25 -13L0 4L25 -13V17H-25Z",tint||white);
              } else {
                shape("M-25 -13L0 4L25 -13Z",tint||gold);
                oval(0,3,4,4,accent,true,1.1);
              }
              stroke("M-22 15L-6 1M22 15L6 1",edge,1.1);
              break;
            case "paper":
              rect(-18,-22,36,46,1,tint||white);
              stroke("M-11 -14H7",accent,4);
              stroke("M-11 -6H10M-11 -1H10M-11 4H7M-11 9H0",edge,1.2);
              if(action==="write") group(-13,7,b*.15,()=>stroke("M0 0L7 -21",gold,4.6));
              else oval(7,13,4,4,null,accent,1.5);
              break;
            case "map":
              shape("M-32 -18L-10 -14L11 -20L32 -16V17L11 13L-10 19L-32 15Z",tint||white);
              shape("M-26 -11L-14 -8L-21 7L-28 3ZM15 -10H26V11L12 6Z",teal,false);
              stroke("M-10 -14V19 M11 -20V13", edge,1);
              stroke("M-19 7Q-10 -9 -2 1Q10 13 22 -6",accent,2);
              dot(22,-6,2.8,accent);
              break;
            case "box":
              rect(-24,-14,48,36,2,tint||gold);
              rect(-6,-13,12,35,0,accent,false);
              group(-25,-14,action==="open"?-.4*reveal:0,()=>{
                rect(0,-7,50,12,2,tint||gold);
                rect(19,-6,12,10,0,accent,false);
              });
              break;
            case "camera":
              rect(-10,-19,20,9,2,dark);
              rect(-25,-11,50,28,4,tint||dark);
              rect(-23,-10,46,7,2,white,false);
              dot(18,-6,2,accent);
              oval(0,2,12,12,teal);oval(0,2,8,8,black,true,1.3);
              dot(3,-1,3,white);
              if(p>.41 && p<.61) shine(19,-7,1.35*sin((p-.41)*Math.PI*5));
              break;
          }
        });
        hand(...left);hand(...right);
      }};
    }
    function person() {
      const child = detail==="child" || detail==="girl", elder = detail==="elder" || detail==="grandmother", woman = detail==="woman";
      const suit = detail==="astronaut", royal = detail==="king", cap = detail==="sailor";
      const lab = detail==="scientist", student = detail==="student", farmer = detail==="farmer";
      const hard = detail==="worker", spy = detail==="detective", reading = action==="read" || action==="write";
      const stride = action==="run" ? 24 : action==="walk" ? 15 : 0;
      const sit = action==="sit" || action==="sleep";
      const hop = action==="jump";
      const step = sin(t*(stride===24 ? 4 : 3)), lift = cos(t*(stride===24 ? 4 : 3));
      const bob = (sit ? 26 : 0) - (stride ? abs(lift)*4 : hop ? 12*sin(p*Math.PI) : b*1.3);
      const coat = suit || lab || cap ? white : spy ? "#c8955f" : farmer ? teal : hard ? gold : royal ? accent :
        actor.color || [blue,accent,teal,accent][seed % 4];
      const hair = elder ? "#dce4e4" : ["#33283a","#603825","#392933","#232d44"][seed%4];
      const trouser = suit ? white : dark;
      function leg(side) {
        const off = stride*step*side, height = stride ? Math.max(0,lift*side)*stride*.58 : 0;
        const foot = sit ? 21+side*11 : hop ? side*22 : side*10 + off;
        const y = 172 - height - (hop ? 14*sin(p*Math.PI) : 0);
        const kneeX = sit ? foot+2 : (side*10)+off*.52 + height*.6;
        const kneeY = sit ? 149 : 144+bob*.5;
        joint(side*9,117+bob,kneeX,kneeY,foot,y-1,trouser,13);
        group(foot,y,0,()=>{
          shape("M-8 -4L5 -4Q17 -2 16 5L-8 5Z",suit ? gold : black);
          stroke("M-7 4H14",linework ? teal : white,1.5);
        });
      }
      if (sit) {
        rect(-31,147,49,9,3,teal);
        stroke("M-25 156V178 M11 156V178",edge,6);
      }
      leg(-1);leg(1);
      group(0,bob,0,()=>{
        group(0,115,sit ? .15 : stride ? .09 : 0,()=>{
          ctx.translate(0,-115);
          if (royal || spy) shape("M-15 70Q-25 119 -35 135L10 136L19 78Z",royal?accent:coat);
          if (student || suit) rect(-35,75,30,42,7,suit ? dark : gold);
          function arm(side) {
            const swing = stride*step*side;
            const high = hop || action==="wave" && side>0;
            const prop = ["carry","eat","work","open"].includes(action);
            let a=24*side+swing*.46, c=98, e=25*side-swing, f=115;
            if (high) { a=side*36;c=65;e=side*44+sin(t*4)*8;f=45; }
            else if (reading || prop) {a=side*26;c=102;e=side*16+7;f=98+(action==="write"?b*3:0);}
            else if (side>0 && ["point","talk","meet"].includes(action)) {a=34;c=86;e=51;f=(action==="point"?63:82)+sin(t*3)*3;}
            else if (sit) { e=side*14+8;f=120; }
            else if (stride) { a=side*19-swing*.55;c=96;f=105-swing*.38; }
            if(action==="eat" && side>0){a=34;c=92;e=16;f=74+b*9;}
            joint(side*15,79,a,c,e,f,coat,11);
            oval(e,f,6.6,6.6,suit?white:skin);
            if (action==="eat"&& side>0) oval(e+3,f-5,6,6,accent);
            if (action==="point"&&side>0) stroke("M"+e+" "+f+"l6 -5",edge,2.6);
          }
          const held = props.includes(actor.prop) ? handProp(step,sit,suit) : null;
          if(held) held.behind?.();
          else arm(1);
          shape("M-23 118L-20 82Q-17 68 0 68Q18 68 20 81L23 120Q1 125 -23 118Z",coat);
          if (farmer || student) shape("M-13 75L-9 90H10L14 75L19 76L18 119H-18L-18 76Z",dark);
          if (lab || spy || detail==="merchant") {
            shape("M-10 72L2 99L11 72Z",blue);
            stroke("M-13 74L-6 83L-10 85L2 100V118M15 79L9 85L12 88L2 100",edge,1.2);
            rect(6,98,10,9,1,white);
          } else if (suit) {
            rect(-12,87,25,19,3,blue); dot(-6,93,2,accent);dot(0,93,2,gold);
            stroke("M-7 100H7",white,2);
          } else {
            stroke("M0 76V117",edge,1.2);
            [86,98,110].forEach(y=>dot(3,y,1.7,gold));
          }
          rect(-7,57,15,18,6,skin);
          group(0,59,sit? .19: reading ? .1+sin(t)*.035 : .025*b,()=>{
            ctx.translate(0,-59);
            if(woman) shape("M-25 24Q-29 46 -30 68L23 71Q30 39 23 20Z",hair);
            if(detail==="grandmother") oval(-17,16,14,13,hair);
            if(detail==="girl") {
              shape("M-18 22Q-42 14 -40 53L-24 47Q-35 39 -18 25Z",hair);
              oval(-24,24,6,5,accent);
            }
            if(suit) oval(1,39,38,36,white);
            if(suit) oval(1,39,31,27,dark);
            oval(1,41,child?29:25,child?27:25,skin);
            oval(-22,45,6,7,skin);
            shape("M-24 41Q-33 25 -20 16Q-17 7 -4 12Q8 4 20 13Q29 12 28 25Q26 30 18 31L13 26Q4 36 -11 32L-16 45Z",hair);
            stroke("M-18 23Q-15 18 -5 18",white,1.3);
            if (hard) {
              shape("M-26 27Q-25 4 0 5Q24 5 26 27Z",gold);
              rect(-28,24,60,6,2,gold);rect(-3,4,7,18,2,gold);
            } else if (cap) {
              shape("M-24 23Q-34 3 -8 6Q15 0 28 13L23 22Z",white);
              rect(-23,19,47,7,2,blue);dot(3,17,3.4,gold);
            } else if (royal) {
              shape("M-20 21L-23 1L-10 11L0 0L11 11L24 1L21 21Z",gold);
              dot(2,15,3,accent);
            } else if (farmer || spy) {
              shape("M-20 22L-15 5L16 7L22 24Z",spy?dark:gold);
              oval(0,24,farmer?41:33,5,farmer?gold:dark);
            }
            eye(-5,43,2.8);eye(16,43,2.8);
            if (elder || lab || spy) {
              oval(-5,43,8,8,null,true,1.5);
              oval(16,43,8,8,null,true,1.5);
              stroke("M3 43H8M-13 42L-19 41",edge,1.5);
            }
            if (action==="talk") oval(7,55,4,2.4+b*1.8,dark,false);
            else stroke("M2 54Q7 59 12 54",edge,1.7);
            if (detail==="elder" || royal) shape("M-15 53Q5 65 23 52Q22 68 5 73Q-11 69 -15 53Z",hair);
            if(suit) stroke("M-26 31Q-18 16 -4 15",white,3);
          });
          if(cap || child) shape("M-14 69L0 75L17 68L13 78L1 84L-16 78Z",accent);
          if (held) {
            if (!held.both) arm(-1);
            held.ahead(coat);
            return;
          }
          if (reading) {
            group(7,97,.04*b,()=>{
              shape("M0 13L-22 5V-14L0 -7L22 -14V5Z",blue);
              stroke("M0 -7V12",gold,2);
              stroke("M-17 -6L-5 -2 M6 -2L17 -6",white,1.6);
            });
          } else if (action==="carry"||action==="open") {
            rect(-10,78,35,30,2,gold);rect(4,78,8,30,0,accent);
          } else if(action==="work") { rect(-7,83,32,23,2,teal);dot(9,94,3,white); }
          arm(-1);
          if(action==="write") stroke("M-11 94L-2 76",gold,4);
        });
      });
    }

    function animal() {
      const dog = kind==="dog", cat = kind==="cat", horse = kind==="horse", bear = kind==="bear", rabbit = kind==="rabbit";
      const fur = actor.color || (cat ? gold : dog ? "#c4834d" : bear ? "#875333" : horse ? "#995435" : white);
      const gait = action==="run" ? 23 : action==="walk" ? 12 : 0;
      const step = sin(t*4)*gait;
      const dy = (gait ? -Math.abs(cos(t*4))*4 : b*1.5) - (action==="jump"?14*sin(p*Math.PI):0);
      const shoulder = horse ? 38 : 28;
      if(cat) {
        group(-48,108+dy,.15*s,()=>{
          stroke("M7 10Q-41 -7 -34 -38Q-32 -54 -22 -44",edge,18);
          stroke("M7 10Q-41 -7 -34 -38Q-32 -54 -22 -44",fur,13);
          stroke("M-34 -38Q-32 -54 -22 -44",stencil ? black : dark,10);
        });
      } else if(dog) {
        group(-46,109+dy,.38*sin(t*4),()=>shape("M7 1Q-33 -6 -36 -44Q-12 -27 10 -12Z",fur));
      } else if(horse) {
        group(-52,85+dy,.12*s,()=>shape("M0 0Q-53 -9 -44 78Q-12 64 -13 21L5 17Z",dark));
      } else oval(-50,110+dy,15,16,fur);
      for(const side of [-1,1]) for(const dir of [-1,1]) {
        const x=dir*shoulder+side*9;
        const f=x+step*side*dir;
        const legY=171-Math.max(0,side*dir*cos(t*4))*gait*.7;
        joint(x,111+dy,x+dir*(horse?8:5)+step*side*dir*.56,142+dy,f,legY,fur,horse?11:17);
        oval(f+2,legY,horse?9:13,7,horse ? black : white);
      }
      group(0,dy,0,()=>{
        oval(-4,horse?106:119,horse?71:57,horse?32:35,fur);
        if(cat)shape("M-36 91Q-31 115 -24 89M-14 86Q-9 110 -2 86",dark,false);
        if(horse){
          shape("M9 104Q24 19 66 26L66 111Z",fur);
          shape("M50 24Q17 9 6 42L17 39L0 62L14 57L7 85L29 72Z",dark);
          shape("M-37 74Q-15 79 14 74L12 110H-34Z",accent);
          stroke("M-33 104H8",gold,3);
          group(66,50,b*.05,()=>{
            shape("M-17 -17L-26 -44L-4 -29L6 -48L12 -24Q29 -17 46 12Q60 37 25 37L-16 19Z",fur);
            oval(37,22,16,14,"#d5a365");
            eye(7,-5,4.2);dot(41,20,2.2,black);
          });
          return;
        }
        if(dog) oval(-21,115,25,27,white,false);
        if(cat || dog) {
          rect(6,95,64,10,5,accent);
          dot(53,107,6,gold);
        }
        group(31,69+(rabbit?18:0),sin(t*2)*.08,()=>{
          if(dog){
            shape("M-27 -26Q-59 -37 -53 16Q-37 36 -25 2Z",dark);
            shape("M23 -27Q59 -35 58 9Q46 26 24 3Z",dark);
          } else if (cat) {
            shape("M-35 -2L-45 -55L-6 -35H9L38 -59L42 5Z",fur);
            shape("M-34 -25L-37 -43L-18 -31M22 -30L33 -44L33 -24",accent,false);
          } else if(bear) {
            for(const z of [-1,1]) { oval(z*34,-33,17,17,fur);dot(z*34,-33,8,dark); }
          } else {
            for(const z of [-1,1]) group(z*19,-26,z*.22+sin(3*t)*.04,()=>{
              oval(0,-22,15,38,fur); oval(0,-23,7,27,"#e99d8e",false);
            });
          }
          oval(0,0,46,40,fur);
          if(dog) oval(-13,-5,15,20,dark,false);
          oval(9,12,24,18,white,false);
          eye(-9,-4,4);eye(25,-4,4);
          if(dog)dot(-8,-5,1.5,white);
          shape("M1 7Q8 1 17 7L10 14Z",black);
          stroke("M10 13V18Q16 24 20 18M10 18Q4 24 -1 17",edge,1.8);
          if(cat || rabbit) stroke("M-12 10L-51 3M-10 16L-54 20M26 9L52 1M25 15L53 19",edge,1.8);
          if(dog) shape("M6 22Q8 37 15 28L15 22Z","#ec9187");
          if(cat)shape("M-11 -37L-4 -22L2 -39M6 -39L13 -25L19 -37",dark,false);
        });
      });
    }

    function waterAnimal() {
      const whale = kind==="whale";
      const coat = actor.color || (whale ? blue : accent);
      const tail = whale ? -99 : -62;
      if (whale) {
        group(-5,57,.03*b,()=>{
          for(const dir of [-1,1]){
            group(0,0,dir*(.31+.04*b),()=>{
              shape("M-2 0Q-10 -51 14 -45Q24 -42 27 -29Q4 -41 3 0Z",teal);
              dot(34,-24+5*b,4,teal);
            });
          }
        });
      }
      group(0,whale?106:98,b*.04,()=>{
        group(tail,0,b*.22,()=>{
          if(whale)shape("M8 17Q-47 -2 -39 -31Q-34 -18 -19 -22Q-9 -42 11 -46Q-10 -17 8 17Z",coat);
          else shape("M9 0Q-14 -40 -48 -53Q-32 0 -48 47Q-5 36 9 0Z",gold);
        });
        if(whale){
          shape("M-115 -14Q-63 6 -45 -26Q-24 -73 54 -62Q121 -55 128 -10Q135 44 60 57Q-67 76 -115 -14Z",coat);
          shape("M-67 30Q17 68 128 -7Q131 50 54 58Q-7 68 -67 30Z",white);
          stroke("M56 31Q58 48 67 55M70 27Q74 45 82 51M86 20Q88 37 99 45",edge,1.3);
          eye(60,-5,6);
        } else {
          shape("M-38 -45Q-13 -94 41 -64L62 -40Z",gold);
          shape("M-28 45Q-8 95 37 60L63 31Z",gold);
          shape("M-72 0Q-1 -131 106 0Q7 118 -72 0Z",coat);
          shape("M16 -57Q-3 2 19 54L43 43Q23 -4 44 -49Z",white);
          stroke("M-43 0Q-25 -32 -33 -7M-28 3Q-8 -31 -16 0",gold,3);
          eye(63,-9,7);
          stroke("M73 6Q77 17 89 9",edge,2);
        }
        group(4,12,.12*b,()=>shape("M15 1Q-22 -16 -44 27Q1 27 15 1Z",teal));
      });
    }
    function bird() {
      const wing = sin(4*t);
      group(0,97,b*.05,()=>{
        group(0,-12,.24*wing,()=>shape("M18 18Q20 -37 -18 -76Q-69 -39 8 15Z",teal));
        shape("M-43 -7L-87 -38L-79 5L-89 23L-34 14Z",blue);
        shape("M68 -15L103 -5L67 5Z",gold);
        shape("M-62 -5Q-26 -4 12 -40Q62 -78 74 -15Q60 55 -15 44Q-44 38 -62 -5Z",accent);
        shape("M-42 23Q-4 30 43 -4L69 -3Q43 56 -12 43Z",white,false);
        group(-5,-6,wing*.77,()=>{
          shape("M20 7Q-26 -60 -95 -15Q-58 -14 -67 8Q-26 47 20 7Z",blue);
          stroke("M-56 6Q-43 13 -17 9 M-54 -6Q-35 -2 -21 1",white,2.4);
        });
        eye(46,-23,5);
      });
    }

    function wheel(x,y,r,color=dark,spokes=false) {
      group(x,y,t*3,()=>{
        oval(0,0,r,r,spokes?null:color,edge,spokes?5:2.6);
        if(spokes) {
          for(let i=0;i<10;i++){
            ctx.rotate(TAU/10);stroke("M0 0V"+r,edge,1.6);
          }
        } else oval(0,0,r*.59,r*.59,white);
        dot(0,0,r*.24,gold);
        dot(0,-r*.4,r*.1,accent);
      });
    }

    function vehicle() {
      if(kind==="ship") {
        group(0,4*b,.042*s,()=>{
          shape("M-134 114L-90 163H73Q102 161 140 105L77 114Z",dark);
          stroke("M-117 132H76L117 125",accent,7);
          rect(-80,89,156,24,2,white);
          for(let i=0;i<7;i++)rect(-70+i*20,94,12,12,3,teal);
          rect(-58,61,114,27,2,white);
          for(let i=0;i<5;i++)rect(-49+i*20,67,12,12,2,blue);
          rect(-65,53,129,8,2,accent);
          rect(-48,24,26,29,1,accent);rect(-50,20,30,9,1,dark);
          stroke("M22 52V1",edge,3.5);
          shape("M21 2L-9 12L21 20Z",gold);
          for(let i=0;i<3;i++) {
            const q=(p*2+i/3)%1;
            ctx.save();ctx.globalAlpha*=1-q;
            oval(-34-61*q,16-q*14,5+8*q,4+5*q,linework ? black : white,false);
            ctx.restore();
          }
        });
        group(4*s,0,0,()=>stroke("M-109 164Q-65 152 -23 164T65 164Q108 151 131 164M-72 174H-13M45 176H99",teal,5));
      } else if(kind==="train") {
        for(let i=0;i<4;i++){
          const q=(p*2+i/4)%1;
          ctx.save();ctx.globalAlpha*=1-q;
          oval(77-170*q,47-27*q,13+31*q,9+13*q,white,false);
          ctx.restore();
        }
        rect(-138,49,99,90,3,accent);
        rect(-148,39,121,11,2,dark);
        rect(-117,65,58,42,7,white);rect(-110,71,44,30,4,blue);
        stroke("M-88 69V101",gold,3);
        rect(59,59,29,40,1,dark);
        shape("M58 67L51 46H96L87 67Z",dark);
        rect(-3,61,35,31,14,gold);
        rect(-51,80,170,57,19,teal);
        for (const x of [-36,37,90]) rect(x,80,8,56,2,gold);
        oval(110,106,17,26,dark);
        oval(116,106,9,14,gold);
        dot(117,101,5,white);
        rect(-144,130,273,14,1,accent);
        shape("M104 143H126L151 171H113Z",dark);
        for(const x of [-99,-43,13,70])wheel(x,151,25);
        group(2*cos(t*3),5*sin(t*3),0,()=>rect(-100,149,171,6,2,gold));
      } else if(kind==="plane"){
        group(0,91+b*6,.04*s,()=>{
          shape("M-41 -15L-85 -68H-51L22 -15Z",blue);
          shape("M-124 -55L-94 -54L-55 -17L66 -17Q98 -16 124 11Q72 35 -91 13Z",white);
          shape("M-124 -55H-95L-54 -17H-112Z",accent);
          stroke("M-91 9H113",accent,5);
          for(let i=0;i<8;i++)rect(-53+i*15,-10,9,10,3,blue);
          shape("M72 -11L89 -10L100 -2L70 -2Z",dark);
          shape("M-14 0H36L-59 75L-88 74Z",blue);
          stroke("M-68 52H-34",gold,4);
        });
      } else if(kind==="bicycle") {
        wheel(-67,128,45,null,true);wheel(67,128,45,null,true);
        stroke("M-67 128L-22 64L-3 128H-67M-22 64H45L-3 128M68 128L36 33L54 23M-24 64L-30 45",edge,11);
        stroke("M-67 128L-22 64L-3 128H-67M-22 64H45L-3 128M68 128L36 33L54 23M-24 64L-30 45",accent,6);
        rect(-49,35,39,10,5,black);
        group(-3,128,t*2,()=>{stroke("M0 -20V20",gold,5);dot(0,-20,4,black);dot(0,20,4,black);});
      } else {
        const bus=kind==="bus", truck=kind==="truck";
        if (bus) {
          rect(-122,28,245,123,19,accent);
          for(let i=0;i<5;i++)rect(-111+i*46,45,40,47,6,blue);
          rect(-118,105,235,13,2,white);
          rect(-70,46,43,93,1,white);
          rect(-66,52,35,43,1,teal);
          stroke("M-49 45V136",edge,2.3);
        } else if(truck) {
          rect(-125,17,148,128,5,teal);
          rect(-112,32,123,93,3,white);
          shape("M25 58H80L118 99V143H25Z",accent);
          shape("M39 66H75L100 99H38Z",blue);
        } else {
          shape("M-117 148L-113 93Q-109 80 -80 76L-50 39Q-42 24 -15 23H21Q36 24 48 39L76 79Q114 81 118 105V148Z",accent);
          shape("M-63 75L-37 39Q-34 34 -22 34H19Q28 35 34 43L59 76Z",blue);
          stroke("M0 35V76",edge,6);
          stroke("M-44 66L-24 46M21 65L36 51",white,3);
          rect(-20,87,17,6,2,white);
        }
        rect(-127,138,253,13,5,dark);
        rect(102,111,17,14,3,gold);
        wheel(-73,149,28);wheel(73,149,28);
      }
    }

    function sky() {
      if(kind==="rocket"){
        group(0,2*b,.02*s,()=>{
          shape("M-19 128Q-17 154 0 "+(175+5*sin(7*t))+"Q14 157 19 128Z",gold);
          shape("M-34 86Q-65 109 -55 149L-20 118M34 86Q65 109 55 149L20 118",accent);
          rect(-22,118,44,16,4,dark);
          shape("M-26 120Q-49 43 0 3Q49 43 26 120Z",white);
          shape("M-26 37Q-17 17 0 3Q17 17 26 37Z",accent);
          oval(0,69,19,19,teal);oval(0,69,13,13,blue);
          stroke("M-9 69Q-8 61 -1 60",white,2.8);
          stroke("M-29 107H29",accent,7);
        });
      } else if(kind==="earth" || kind==="globe"){
        oval(0,90,81,81,blue);
        ctx.save();
        ctx.beginPath();ctx.arc(0,90,80.5,0,TAU);ctx.clip();
        group(16*s,0,0,()=>{
          shape("M-80 54L-54 28L-17 35L-21 55L-40 62L-44 78L-25 96L-11 100L-15 125L-37 153L-48 132L-51 102L-70 84Z",leaf);
          shape("M-4 55L10 26L52 15L84 44L66 83L52 73L41 86L31 68L4 67L-13 84L0 112L12 116L12 147L26 141L40 101L21 83L-8 81Z",leaf);
          shape("M45 127L56 109L94 134L78 147L58 135Z",gold);
        });
        ctx.restore();
        if(kind==="globe") {
          for(const dx of [-1,1])group(0,90,0,()=>oval(0,dx*25,77,14,null,white,1.5));
          oval(0,90,35,81,null,white,1.5);stroke("M-80 90H80",white,1.5);
        }
      } else if(kind==="planet"){
        group(0,88,-.32+.05*b,()=>{
          oval(0,0,67,67,accent);
          ctx.save();
          ctx.beginPath();ctx.arc(0,0,66,0,TAU);ctx.clip();
          stroke("M-66 -42Q25 -16 69 -43M-63 45Q11 66 61 27",gold,11);
          stroke("M-76 -29Q25 -1 72 -31",white,4);ctx.restore();
          shape("M-64 -14Q-132 -5 -101 25Q-31 58 97 27Q140 -4 65 -14L68 -6Q109 16 66 19Q-111 39 -83 1L-67 -6Z",gold);
        });
      } else if(kind==="sun"){
        group(0,90,t/12,()=>{
          for(let i=0;i<12;i++){ctx.rotate(TAU/12);shape("M-7 -62L0 -87L7 -62Z",accent);}
          oval(0,0,55,55,gold);stroke("M-38 -15Q-28 -40 -7 -40",white,5);
        });
      } else if(kind==="moon"){
        shape("M31 13Q-48 107 79 130A81 81 0 1 1 31 13Z",gold);
        shine(56,51,1.4+s*.2);shine(20,81,1+.3*b);shine(69,90,.5);
      } else if(kind==="star"){
        group(0,96,.1*b,()=>shape("M0 -91L26 -30L91 -24L44 18L56 80L0 47L-56 80L-44 18L-91 -24L-26 -30Z",gold));
        shine(76,34,1+.3*b);shine(-68,145,.94+s*.2);
      } else if(kind==="cloud"){
        group(0,8*b,0,()=>{
          shape("M-82 132C-151 132 -151 56 -90 60C-89 10 4 -6 33 51C76 23 97 53 93 76C144 71 144 132 98 132Z",white);
          stroke("M-56 62Q-54 44 -25 39",teal,5);
          for(let i=0;i<5;i++)stroke("M"+(-69+32*i)+" "+(142+9*sin(t*3+i))+"l-9 17",teal,5);
        });
      } else {
        group(0,b*4,0,()=>{
          shape("M-61 62A61 57 0 1 1 61 62Q61 95 18 129H-18Q-61 95 -61 62Z",white);
          shape("M-14 127Q-108 28 0 6Q-39 36 -7 127ZM14 127Q108 28 0 6Q39 36 7 127Z",accent);
          shape("M-5 126Q-36 29 0 6Q36 29 5 126Z",teal);
          stroke("M-17 126L-12 151M17 126L12 151",edge,3);
          rect(-20,124,40,7,2,black);rect(-17,149,34,22,3,gold);
        });
      }
    }

    function place() {
      const open = action==="open" ? p : 0;
      if(kind==="lighthouse"){
        shape("M-22 56H22L37 170H-37Z",white);
        shape("M-25 81H25L29 106H-29ZM-32 132H32L35 155H-35Z",accent);
        rect(-19,26,38,26,2,gold);
        shape("M-28 24L0 4L28 24Z",accent);dot(0,5,5,gold);
        stroke("M-8 26V49 M8 26V49",edge,2);
        rect(-33,48,66,9,1,dark);rect(-44,167,88,11,2,dark);
        rect(-7,144,14,25,6,dark);rect(-5,96,10,14,3,blue);
        ctx.save();ctx.globalAlpha*=.22+.12*s;shape("M12 33L145 3V74L12 43Z",gold,false);ctx.restore();
      } else if(kind==="bridge"){
        shape("M-147 171V85H147V171H111C110 82 -111 82 -111 171Z",teal);
        stroke("M-145 73H145",edge,4);
        for(let i=-140;i<=140;i+=20)rect(i,72,4,14,0,white);
        for(const dir of [-1,1])rect(dir*117-17,39,34,133,2,white);
        stroke("M-115 42Q0 105 115 42",edge,4);
        stroke("M-129 174H127",teal,6);
      } else if(kind==="mountain"){
        shape("M-139 171L-68 49L-35 88L14 5L83 122L99 96L145 171Z",blue);
        shape("M-30 79L14 5L51 67L20 51L4 73L-2 55Z",white);
        shape("M-95 95L-68 49L-47 74L-70 71Z",white);
        shape("M14 6L51 67L144 170H84Z",dark,false);
        shine(87,44,1+.2*s);
      } else if(kind==="castle"){
        rect(-45,47,90,127,1,white);shape("M-60 50L0 11L60 50Z",accent);
        stroke("M0 12V0",edge,2);shape("M0 0L24 6L0 10Z",gold);
        for(const x of [-63,63]){
          rect(x-21,79,42,95,2,white);
          shape("M"+(x-32)+" 80l32 -49l32 49Z",blue);
          rect(x-5,102,10,24,5,dark);
        }
        rect(-22,117,44,58,16,dark);
        for(const x of [-19,19])rect(x-6,69,12,21,5,teal);
      } else if(kind==="factory"){
        rect(-89,15,29,142,2,dark);rect(-36,34,29,122,2,teal);
        shape("M-110 175V93L-42 61V93L28 61V93L103 61V175Z",blue);
        for(let i=0;i<5;i++)rect(-99+i*40,111,28,29,2,gold);
        for(let i=0;i<3;i++){const q=(p*2+i/3)%1;oval(-75+q*74,8+q*4,6+q*10,6+q*6,white,false);}
      } else {
        const hall=kind==="school"||kind==="station";
        const w=hall?108:76;
        rect(-w,65,w*2,108,1,white);
        if(!hall)rect(31,23,19,50,2,accent);
        if(hall){
          rect(-w-12,40,w*2+24,27,3,blue);
          if(kind==="station"){
            shape("M-53 62L0 7L53 62Z",accent);
            oval(0,47,18,18,white);stroke("M0 35V47L9 52",edge,2);
          } else {
            stroke("M0 40V2",edge,3);
            shape("M2 3L37 11L2 21Z",accent);
            rect(-39,35,78,36,3,teal);
            shape("M0 64L-23 59V41L0 46L23 41V59Z",white);
            stroke("M0 46V64",edge,1.5);
          }
        } else shape("M-95 77L0 6L95 77L80 86L0 29L-80 86Z",accent);
        rect(-20,105,40,68,4,dark);rect(-18,106,36*(1-open*.95),65,2,teal);
        dot(8-open*26,142,3.6,gold);
        for(const side of [-1,1]){
          const x=(hall?61:47)*side;
          for (let i=0;i<(hall?2:1);i++){
            const y=hall?80+i*41:99;
            rect(x-15,y,30,31,3,blue);
            stroke("M"+x+" "+y+"v30m-14 -15h28",white,2);
          }
        }
        rect(-w-9,169,2*w+18,9,3,dark);
      }
    }
    function nature() {
      if(kind==="tree"){
        shape("M-18 177Q-5 117 -30 67L-3 95L10 33L9 94L42 65L14 120L18 177Z",dark);
        group(0,105,.035*s,()=>{
          shape("M-62 7C-102 4 -97 -49 -63 -49C-73 -101 -18 -112 1 -82C23 -108 62 -91 55 -65C92 -53 92 -21 71 -14C92 27 44 43 25 16C0 38 -26 19 -23 6Z",leaf);
          stroke("M0 20V-60M0 0L-40 -37M0 -20L30 -47",edge,5);
          dot(-24,-65,6,accent);dot(-55,-14,6,accent);dot(45,-27,6,accent);
        });
      } else if (kind==="flower"||kind==="leaf") {
        group(0,178,b*.04,()=>{
          stroke("M0 0Q-8 -52 0 -122",teal,7);
          shape("M-3 -13Q-47 -6 -60 -64Q-8 -60 -3 -13ZM0 -43Q4 -103 57 -83Q42 -43 0 -43Z",leaf);
          if(kind==="flower"){
            group(0,-119,s*.14,()=>{
              for(let i=0;i<8;i++){ctx.rotate(TAU/8);oval(0,-29,17,26,accent);}
              oval(0,0,23,23,gold);
            });
          } else shape("M0 -91Q-55 -127 -28 -175Q28 -145 0 -91Z",leaf);
        });
      } else if(kind==="apple"){
        shape("M0 56Q-68 6 -75 96Q-67 183 -12 166Q0 162 14 169Q66 181 75 95Q76 18 0 56Z",accent);
        stroke("M0 63Q18 35 7 8",dark,6);
        shape("M8 31Q-26 46 -39 4Q-4 2 8 31Z",leaf);
        stroke("M-52 91Q-54 73 -37 68",white,7);
      } else if(kind==="bread"){
        group(0,96,-.16,()=>{
          rect(-109,-55,218,125,51,accent);
          rect(-109,-65,218,111,53,gold);
          for (let i=-75;i<=75;i+=46) stroke("M"+i+" -49q24 20 26 57",white,9);
        });
      } else if(kind==="heart") {
        group(0,90,0,()=>shape("M0 79Q-125 -6 -61 -61Q-26 -83 0 -48Q26 -83 61 -61Q125 -6 0 79Z",accent),.94+.06*sin(3*t));
      } else if(kind==="umbrella"){
        stroke("M0 10V151Q0 191 -31 165",dark,7);
        shape("M-116 92C-113 -20 112 -20 116 92Q74 55 38 92Q0 55 -38 92Q-76 55 -116 92Z",accent);
        shape("M0 10Q40 30 38 92Q0 55 -38 92Q-40 30 0 10Z",white);
      } else {
        oval(66,96,35,26,null,edge,15);
        oval(66,96,35,26,null,white,10);
        rect(-67,55,135,103,27,kind==="cup"?accent:teal);
        oval(0,55,67,17,white);oval(0,57,58,11,"#653c30");
        shape("M0 65Q-25 56 -12 52L0 56Q20 45 16 55Z",white,false);
        for (let x of [-23,1,25]) group(x,33,0,()=>stroke("M0 0q"+(14*b)+" -9 0 -16q-7 -7 1 -14",white,4));
        rect(-89,156,178,13,6,white);
      }
    }

    function tech(){
      if(kind==="robot"){
        rect(-36,83,72,67,11,white);
        rect(-47,24,94,62,17,teal); rect(-37,38,74,34,12,dark);
        stroke("M0 23V10",edge,4);dot(0,7,7,gold);
        for(const side of [-1,1]){
          dot(side*17,55,6+b*1.1,gold);
          rect(side*22-11,149,22,26,6,dark);
          rect(side*22-15,167,30,10,3,blue);
          joint(side*38,98,side*57,107,side*70,side===1?61+12*b:131,teal,13);
          dot(side*70,side===1?61+12*b:131,10,accent);
        }
        rect(-21,101,42,26,5,dark);dot(-7,114,5,gold);dot(8,114,5,accent);
      } else if(kind==="computer"||kind==="phone"){
        const phone=kind==="phone";
        const w=phone?47:110;
        if(!phone){rect(-20,111,40,50,0,dark);rect(-66,156,132,13,4,teal);}
        rect(-w,10,2*w,phone?160:125,10,dark);
        rect(-w+7,17,2*w-14,phone?144:102,6,white);
        rect(-w+14,28,2*w-28,20,3,teal);
        for(let i=0;i<(phone?5:3);i++){
          const len=(w*2-30)*(.38+.56*(.5+.5*sin(i*2+t)));
          rect(-w+15,60+i*19,len,9,3,i===0?accent:blue,false);
        }
        if(!phone)dot(0,127,3,gold);
      } else if(kind==="camera"){
        rect(-88,25,40,27,4,accent);
        rect(-33,14,75,40,4,dark);
        rect(-103,43,206,119,12,teal);
        rect(-103,43,206,36,11,white);
        dot(68,63,8,accent);
        oval(2,102,52,52,dark);oval(2,102,42,42,blue);oval(2,102,29,29,black);
        dot(15,89,9,white);shine(-8,113,.7+.4*s);
      } else if(kind==="chip"){
        for(let i=0;i<4;i++)group(0,91,i*Math.PI/2,()=>{
          for(let j=-42;j<=42;j+=14)rect(j-3,-85,6,30,2,gold);
        });
        rect(-64,27,128,128,6,dark);rect(-45,46,90,90,6,teal);
        rect(-30,61,60,60,5,blue);
        for(let i=0;i<4;i++)rect(-23,68+i*12,35+10*sin(t+i),6,1,gold,false);
      } else if(kind==="server"){
        for(let i=0;i<3;i++){
          rect(-87,17+50*i,174,47,6,dark);
          for(let j=0;j<8;j++)rect(-74+j*10,29+50*i,4,22,1,white,false);
          dot(50,41+50*i,6,cos(t*3+i)>0?gold:accent);dot(69,41+50*i,6,teal);
        }
      } else if(kind==="bulb"){
        group(0,67,0,()=>{
          for(let i=0;i<10;i++)group(0,0,i*.53+.74,()=>stroke("M0 56V"+(72+5*b),gold,5));
        });
        shape("M-23 128Q-23 112 -42 92A53 53 0 1 1 42 92Q23 112 23 128Z",gold);
        rect(-24,130,48,35,10,teal);stroke("M-22 143H22M-20 153H20",edge,3);
        stroke("M-8 128L-18 65L0 86L18 65L8 128",edge,3);
      } else if(kind==="clock"){
        oval(0,90,85,85,accent);oval(0,90,73,73,white);
        group(0,90,0,()=>{
          for(let i=0;i<12;i++){ctx.rotate(TAU/12);stroke("M0 60V67",edge,4);}
          group(0,0,t/12,()=>stroke("M0 0L-32 -20",edge,7));
          group(0,0,t,()=>stroke("M0 0V-54",accent,4));
          dot(0,0,6,black);
        });
      } else if(kind==="telescope"){
        stroke("M0 79L-45 176M0 79L48 176M0 79V174",edge,8);
        group(0,70,-.46+.13*s,()=>{
          rect(-105,-11,64,22,4,teal);
          rect(-64,-21,142,42,4,gold);
          rect(-72,-24,15,48,4,dark);rect(61,-28,30,56,3,accent);oval(91,0,9,27,blue);
        });
        oval(0,84,13,13,teal);
      } else {
        rect(-78,159,154,17,5,teal);
        stroke("M-30 158Q-105 65 -17 52L14 63",edge,24);
        stroke("M-30 158Q-105 65 -17 52L14 63",white,17);
        group(22,53,-.42,()=>{rect(-15,-43,30,92,6,accent);rect(-20,-49,40,15,2,dark);rect(-8,49,16,16,2,blue);});
        oval(-28,75,16,16,teal);
        rect(-7,128,84,12,2,dark);dot(28,150,7,gold);
      }
    }
    function prop(){
      if(kind==="paper" || kind==="book" || kind==="map"){
        if(kind==="paper"){
          rect(-60,9,120,160,3,white);
          rect(-43,23,56,12,2,accent,false);
          for(let i=0;i<6;i++)rect(-43,50+i*14,i===5?56:86,4,2,dark,false);
          oval(30,139,15,15,null,accent,4);
        } else {
          if(kind==="book")rect(-109,30,218,132,7,accent);
          shape("M0 150Q-39 129 -101 147V25Q-42 7 0 31Q51 8 101 25V147Q46 129 0 150Z",white);
          stroke("M0 32V150",edge,1.6);
          if(kind==="book") {
            for(let j of [-91,11])for(let i=0;i<7;i++) rect(j,42+i*13,i===6?46:74,4,1,i===0?teal:black,false);
            shape("M57 18H77V82L67 69L57 82Z",accent);
          } else {
            shape("M-93 34L-46 23L-60 68L-34 100L-60 133L-91 110ZM45 29L91 31V127L52 96L62 71L30 55Z",teal);
            ctx.setLineDash([6,6]);ctx.lineDashOffset=-p*36;
            stroke("M-77 99Q-12 17 -4 75Q9 139 72 50",accent,5);
            ctx.setLineDash([]);dot(-77,98,8,accent);dot(72,50,8,gold);
          }
        }
      } else if(kind==="letter"){
        rect(-101,53,202,112,5,white);
        shape("M-99 55L0 "+(action==="open"?103-99*p:113)+"L99 55Z",gold);
        stroke("M-98 162L-19 105M98 162L19 105");
        if(action!=="open")oval(0,110,17,17,accent);
      } else if(kind==="key"){
        group(0,90,-.54+.12*s,()=>{
          shape("M-37 -13H107V28H84V13H63V30H43V13H-37Z",gold);
          oval(-65,0,48,48,gold);oval(-73,0,18,18,white);
        });
      } else if(kind==="chart"){
        rect(-97,10,194,151,5,white);
        const v=[.2,.43,.35,.64,.93];
        v.forEach((n,i)=>{
          const size=n*(.6+.4*Math.min(1,3*p))*105;
          rect(-78+i*33,141-size,20,size,2,i===4?accent:teal);
        });
        stroke("M-80 96L-36 68L-9 77L72 21M50 22H72V47",accent,4);
      } else if(kind==="coin" || kind==="money"){
        if(kind==="money"){
          for(let i=0;i<4;i++)rect(-105,69-i*10,210,94,8,i===3?leaf:teal);
          rect(-96,48,192,75,4,null,white,3);
          for(let i of [-74,74])dot(i,86,9,white);
        }
        group(0,84,0,()=>{
          oval(0,0,78,78,gold);oval(0,0,65,65,null,accent,4);
          stroke("M-36 -23L-18 29L0 -15L18 29L36 -23M-38 2H38",edge,7);
          shine(55,-45,.88+.35*s);
        },kind==="money" ? .52 : 1);
      } else if(kind==="box"){
        const q=action==="open"?p:0;
        rect(-75,55,150,117,2,gold);
        rect(-12,55,24,117,1,accent);
        group(-78,52,-q*.82,()=>{
          rect(0,-15,157,32,3,white);rect(65,-15,26,32,1,accent);
        });
        rect(29,123,34,23,2,white);
      } else {
        rect(-37,15,74,78,25,null,dark,8);
        rect(-76,55,152,107,15,accent);
        rect(-76,45,152,56,13,teal);
        rect(-14,85,28,30,4,gold);
      }
    }

    const painters = {
      person, animal, waterAnimal, bird, sky, vehicle, place, nature, tech, prop
    };
    painters[groups[kind]]?.();
  }
  const groups = {};
  const assign = (key, names) => names.split(" ").forEach(name => { groups[name] = key; });
  assign("person","person");
  assign("animal","dog cat horse rabbit bear");
  assign("waterAnimal","whale fish");
  assign("bird","bird");
  assign("sky","rocket planet earth globe sun moon star balloon cloud");
  assign("vehicle","ship train car plane bicycle truck bus");
  assign("place","lighthouse house castle factory mountain bridge school station");
  assign("nature","tree flower leaf apple bread coffee cup umbrella heart");
  assign("tech","robot computer phone bulb camera clock server chip telescope microscope");
  assign("prop","paper book map letter key box bag coin money chart");

  window.storyActorKinds = Object.freeze(Object.keys(groups));
  const props = ["umbrella","book","letter","paper","box","apple","coffee","phone","map","key","bag","camera","cup"];
  window.storyActorProps = Object.freeze(props);
  window.drawStoryActor = (ctx, actor, theme) => {
    if (!Object.hasOwn(groups,actor.kind) || !(actor.h>0)) return;
    const growing = actor.action==="grow" ? .45+.55*Math.min(1,actor.phase || 0) : 1;
    const k = actor.h / 180 * growing;
    ctx.save();
    try {
      ctx.translate(actor.x, actor.y);
      ctx.scale(actor.flip ? -k : k, k);
      ctx.translate(0,-180);
      if (theme.id === "pixel") {
        if (!sprite) {
          const sheet = document.createElement("canvas");
          sheet.width=112;sheet.height=96;
          sprite = sheet.getContext("2d");
        }
        sprite.clearRect(0,0,112,96);
        sprite.save();
        try {
          sprite.translate(56,32);sprite.scale(1/3,1/3);
          draw(sprite,actor,theme);
        } finally { sprite.restore(); }
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(sprite.canvas,-168,-96,336,288);
      } else draw(ctx,actor,theme);
    } finally { ctx.restore(); }
  };
})();
