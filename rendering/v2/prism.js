"use strict";

// A closed (2, 3) torus knot. Its normal frame is periodic so the seam stays
// smooth when a non-circular glass section twists around the spine.
(() => {
  const tau = Math.PI * 2;
  const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const unit = v => v.map(n => n / Math.hypot(...v));
  function spine(t) {
    const r = 2.02 + .96 * Math.cos(3*t);
    return [r*Math.cos(2*t), r*Math.sin(2*t), 1.16*Math.sin(3*t)];
  }
  function surface(t, a) {
    const center = spine(t);
    const tangent = unit(spine(t+.0001).map((n,i) => n-spine(t-.0001)[i]));
    const x = unit(cross(tangent,[0,0,1]));
    const y = unit(cross(tangent,x));
    const twist = t*2+.5*Math.sin(3*t);
    const radius = .84 * (1 + .13*Math.cos(2*(a+twist)) + .028*Math.sin(5*a+6*t));
    const dx = radius * Math.cos(a);
    const dy = radius * Math.sin(a);
    return center.map((n,i) => n + x[i]*dx + y[i]*dy);
  }
  function mesh() {
    const vertices = [], indices = [];
    const length = 420, sides = 94;
    for (let i=0; i<length; i++) {
      const t = i/length*tau;
      for (let j=0; j<sides; j++) {
        const a = j/sides*tau;
        const p = surface(t,a);
        const da = surface(t,a+.0005).map((n,k)=>n-p[k]);
        const dt = surface(t+.0005,a).map((n,k)=>n-p[k]);
        vertices.push(...p,...unit(cross(da,dt)));
        const b = (i+1)%length;
        const c = (j+1)%sides;
        indices.push(i*sides+j, i*sides+c, b*sides+j, b*sides+j, i*sides+c, b*sides+c);
      }
    }
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
  }

  const vertex = '#version 300 es\n' + `
    precision highp float;
    layout(location=0) in vec3 p;
    layout(location=1) in vec3 n;
    uniform float t;
    uniform vec3 points[24];
    out vec3 eyeNormal;
    out vec3 pos;
    out float shade;
    mat2 rotate(float a) {
      float s=sin(a), c=cos(a);
      return mat2(c,s,-s,c);
    }
    void main() {
      pos = p;
      eyeNormal = n;
      float ao = 0.;
      for (int i=0;i<24;i++) {
        vec3 d = points[i]-p;
        float r2 = dot(d,d);
        ao += max(dot(n,d)*inversesqrt(r2),0.) / (r2*r2 + .8);
      }
      shade = clamp(exp(-1.25*ao),.2,1.);
      mat2 a = rotate(.42+.32*sin(t));
      mat2 b = rotate(.15+t);
      mat2 c = rotate(1.25+.26*sin(t));
      eyeNormal.xy=a*eyeNormal.xy; pos.xy=a*pos.xy;
      eyeNormal.xz=b*eyeNormal.xz; pos.xz=b*pos.xz;
      eyeNormal.xy=c*eyeNormal.xy; pos.xy=c*pos.xy;
      gl_Position=vec4(pos.xy/4.32, -pos.z/12., 1.-pos.z/22.);
    }`;

  const fragment = '#version 300 es\n' + `
    precision highp float;
    in vec3 eyeNormal;
    in vec3 pos;
    in float shade;
    out vec4 frag;
    uniform vec3 tint;
    uniform float t;
    float band(float x,float r,float feather) {
      return 1.-smoothstep(r,r+feather,abs(x));
    }
    float panel(vec3 r,vec3 dir,float width,float blur) {
      return smoothstep(1.-width-blur,1.-width,dot(r,normalize(dir)));
    }
    void main() {
      vec3 n = normalize(eyeNormal);
      vec3 v = normalize(vec3(0.,0.,22.)-pos);
      float edge = 1.-max(0.,dot(n,v));
      vec3 r = reflect(-v,n);
      vec3 through = refract(-v,n,.67);
      float path = dot(through,vec3(-1.,1.3,-.22)) + .11*pos.y + .13*pos.x;
      float wave = path + .07*sin(pos.z*1.8+t);
      float film = 5.*wave + 2.*r.x + .45*sin(t);
      vec3 blue = tint*.89+vec3(.015,.015,.15);
      vec3 pink = vec3(1.,.48,.85);
      vec3 aqua = vec3(.29,.95,1.);
      vec3 base = mix(.27*blue,blue,smoothstep(-.85,.65,r.y));
      base = mix(base,mix(blue,aqua,.8),pow(.5+.5*cos(film+1.2),3.)*.8);
      base = mix(base,pink,pow(.5+.5*cos(film+4.7),5.)*.73);
      base = mix(base,vec3(1.,.85,.55),pow(.5+.5*cos(film+4.1),18.)*.49);
      base += .28*blue*pow(.5+.5*sin(film*2.9),3.);
      float cut = r.y+.35*r.x+.12*sin(r.z*4.);
      float line = r.x-.48*r.z+.2*r.y;
      base *= .57+.43*smoothstep(-.4,-.22,cut);
      base *= 1.-.7*band(cut+.61,.034,.055);
      base *= 1.-.76*band(line+.61,.048,.14);
      base *= .66+.34*smoothstep(-.12,.35,r.z);
      base += .53*aqua*band(cut+.7,.009,.055);
      base += .7*pink*band(cut+.78,.003,.035);
      vec3 light = vec3(1.)*panel(r,vec3(-.46,.85,.21),.068,.17);
      light += vec3(1.,.85,.93)*panel(r,vec3(.87,.48,-.47),.045,.14);
      light += vec3(.82,.89,1.)*band(line-.58,.043,.085)*smoothstep(-.3,.05,r.y);
      light += .86*vec3(.77,.93,1.)*band(line+.4,.012,.04)*smoothstep(-.35,.62,r.z);
      light += .87*vec3(1.)*band(cut-.21,.008,.029)*smoothstep(.05,.95,-r.z);
      light += vec3(.82,.86,1.)*band(cut+.14,.004,.015)*smoothstep(.2,.92,r.z);
      vec3 col = base*shade + light*(.29+.48*shade);
      col += (.23+pow(edge,2.))*mix(blue,aqua,.65)*band(wave+.43,.06,.22)*shade;
      col += mix(aqua,pink,.5+.5*pos.x/4.) * .5 * pow(edge,2.);
      col += vec3(.93,.99,1.)*smoothstep(.85,1.,edge);
      col = mix(col,1.-.22*exp(-max(vec3(0.),col-.78)*4.54),step(vec3(.78),col));
      frag = vec4(col,1.);
    }`;

  let renderer;
  function init() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!gl) return null;
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); renderer = null; });
    canvas.addEventListener("webglcontextrestored", () => { renderer = undefined; });
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex], [gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(shader));
        return null;
      }
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const data = mesh();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    for (let i=0;i<2;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
    }
    const time = gl.getUniformLocation(program,"t");
    const tint = gl.getUniformLocation(program,"tint");
    const points = Array.from({length:24},(_,i)=>spine(i*tau/24));
    gl.uniform3fv(gl.getUniformLocation(program,"points"),points.flat());
    gl.enable(gl.DEPTH_TEST);
    const count = data.indices.length;
    return function(size,t,color) {
      const resolution = Math.min(1440,Math.ceil(size*1.25));
      if (canvas.width !== resolution || canvas.height !== resolution) {
        canvas.width = canvas.height = resolution;
        gl.viewport(0,0,resolution,resolution);
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time,t);
      gl.uniform3fv(tint,color);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      return canvas;
    };
  }

  // Keep the same loop and framing on devices without WebGL 2.
  function software(ctx,size,t,color) {
    const rotate = (x,y,a) => [x*Math.cos(a)-y*Math.sin(a),y*Math.cos(a)+x*Math.sin(a)];
    const segments = Array.from({length:380},(_,i) => {
      let [x,y,z]=spine(i*tau/380);
      [x,y]=rotate(x,y,.42+.32*Math.sin(t));
      [x,z]=rotate(x,z,.15+t);
      [x,y]=rotate(x,y,1.25+.26*Math.sin(t));
      const scale = size/8.5/(1-z/22);
      return [x*scale,-y*scale,z,scale*.82];
    });
    segments.sort((a,b)=>a[2]-b[2]);
    for (const [x,y,,r] of segments) {
      const g = ctx.createRadialGradient(x-r*.28,y-r*.35,0,x,y,r);
      g.addColorStop(0,"white"); g.addColorStop(.3,"#9edfff");
      g.addColorStop(.74,color); g.addColorStop(.88,"#2b1962"); g.addColorStop(1,"#ffbce8");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x,y,r,0,tau); ctx.fill();
    }
  }

  window.drawPrism = (ctx,{size,x,y,p,color}) => {
    const t = p*tau;
    ctx.save();
    ctx.translate(x,y);
    ctx.save();
    ctx.translate(0,size*.434);
    ctx.scale(1,.115);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,size*.37);
    shadow.addColorStop(0,"#45376d63"); shadow.addColorStop(.5,"#5f58b12c"); shadow.addColorStop(1,"#59558f00");
    ctx.fillStyle=shadow;
    ctx.fillRect(-size/2,-size/2,size,size);
    ctx.restore();
    ctx.translate(0,size*(-.017+.017*Math.sin(t)));
    if (renderer === undefined) renderer = init();
    if (renderer) {
      const rgb = color.slice(1).match(/../g).map(pair=>parseInt(pair,16)/255);
      ctx.drawImage(renderer(size,t,rgb),-size/2,-size/2,size,size);
    } else software(ctx,size,t,color);
    ctx.restore();
  };
})();
