"""OpenGL studies. See research.py for fonts and encoder setup.

Requires ModernGL 5.13 and an OpenGL 3.3 standalone context. All scenes
are procedural. The camera follows a centerline in a three-dimensional
distance field. The robot uses hard-surface solid geometry and studio lights.
"""
import sys
import math
import moderngl as gl
from PIL import Image, ImageDraw

from research import W, H, box, disk, lerp, mix, pointer, run, step, txt

VERT = """#version 330
void main(){
    vec2 xy=vec2(ivec2(gl_VertexID<<1,gl_VertexID)&ivec2(2));
    gl_Position=vec4(xy*2.-1.,0.,1.);
}
"""

COMMON = """#version 330
out vec4 outColor;
uniform float frame;
const vec2 resolution = vec2(1920.,1080.);
const float PI=3.14159265359;
#define sat(x) clamp(x,0.,1.)
float sq(float x) { return x*x; }
float hash(vec2 q) {
    vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
}
float noise(vec2 uv) {
    vec2 i=floor(uv), f=fract(uv);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p) {
    return noise(p)*.55+noise(p*2.13)*.25+noise(p*4.23)*.12+noise(p*8.76)*.08;
}
vec3 camera(vec3 ro,vec3 target,vec2 uv,float lens) {
    vec3 forward=normalize(target-ro);
    vec3 right=normalize(cross(forward,vec3(0,1,0)));
    return normalize(lens*forward+right*uv.x+cross(right,forward)*uv.y);
}
"""

SHADER = """
void main() {
    vec2 p=(gl_FragCoord.xy-vec2(675,540))/504.;
    float t=frame/30.;
    float opening=1.-smoothstep(15.,25.,frame);
    float warp=opening+smoothstep(55.,81.,frame);
    float illuminate=opening+smoothstep(92.,115.,frame);
    float r=length(p), a=atan(p.y,p.x);
    // An angular phase offset bends a radial wave. Two different harmonics
    // move at opposite speeds. The attenuation keeps the center continuous.
    float phase=3.3*r-t*1.9;
    float wave=sin(7.*a+phase)+.36*sin(14.*a-5.*r+t*1.5);
    float radial=r+.119*warp*wave*smoothstep(.0,.47,r);
    float rings=radial*6.6-t*.68;
    float sd=abs(fract(rings+.5)-.5);
    float aa=max(.009,min(.042,fwidth(rings)));
    float core=1.-smoothstep(.011,.011+aa,sd);
    vec3 color=.55+.45*cos(6.28318*(radial*.69-t*.16+vec3(.09,.48,.73)));
    color=mix(vec3(.89,.94,1.),color*1.8,illuminate);
    float glow=.46*exp(-sd*7.)+1.34*exp(-sd*31.);
    vec3 bg=vec3(.038,.039,.095);
    vec3 col=bg+color*(core+illuminate*glow)+core*illuminate*.33;
    col+=.095*illuminate*color*exp(-sq(r-.68)*2.);
    col=mix(bg,col,(1.-smoothstep(1.03,1.47,r))*smoothstep(.0,.064,r));
    col+=.14*illuminate*vec3(.45,.25,.89)*exp(-r*4.);
    col+=.015*(hash(gl_FragCoord.xy)-.5);
    outColor=vec4(mix(col,bg,smoothstep(1150.,1385.,gl_FragCoord.x)),1.);
}
"""

TERRAIN = """
const vec3 sun = vec3(-.603,.670,-.433);
float course(float z) {
    return 2.65*sin(z*.178+.49)+1.28*sin(.295*z-1.5);
}
float widthAt(float z) {
    return 2.27+.24*sin(z*.74)+.42*sin(z*.31);
}
float shape(vec3 p) {
    float s=p.x-course(p.z);
    float dx=abs(s);
    float phase=p.z+(s>0.?21.4:0.);
    float h=p.y+.087*sin(p.z*.74)+.054*sin(s*2.);
    float layer = .092*sin(h*5.+phase*.11)+.044*cos(h*9.+phase*.23);
    float wall=widthAt(p.z)+.13*h+.49*smoothstep(1.3,1.7,h)
               +.61*smoothstep(3.93,4.4,h)+layer
               +.36*sin(.93*phase+.17*h)+.14*cos(2.35*phase-.2*h);
    wall+=.36*noise(vec2(phase*1.9,h*.81))-.18;
    float top=4.83+1.21*sin(phase*.42)+.5*cos(phase*1.1)+.7*noise(p.xz*1.6);
    // A pair of walls, a lower shelf, and a second line of mesas.
    float cliff=max(wall-dx,h-top);
    float shelf=max(widthAt(p.z)*.68+.16*sin(phase*3.)-dx+h*1.89,h-1.12);
    float mesa=max(6.5+.46*h+1.7*cos(phase*.23)-dx,
                   h-7.1-1.42*sin(s*.57+phase*.43)-2.*noise(p.xz*.62));
    return min(min(cliff,shelf),mesa);
}
vec3 normal(vec3 p,float e) {
    vec2 k=vec2(1.,-1.);
    return normalize(k.xyy*shape(p+k.xyy*e)+k.yyx*shape(p+k.yyx*e)+
                     k.yxy*shape(p+k.yxy*e)+k.xxx*shape(p+k.xxx*e));
}
float shadow(vec3 p) {
    float res=1., dist=.095;
    for(int j=0; j<21; j++){
        float h=shape(p+sun*dist);
        res=min(res,7.*h/dist);
        dist+=clamp(.53*h,.09,.83);
        if(h<.02||dist>10.) break;
    }
    return sat(res);
}
vec3 horizon(vec3 rd) {
    vec3 sky=mix(vec3(1.,.805,.62),vec3(.22,.63,.78),smoothstep(-.06,.48,rd.y));
    vec2 coord=rd.xz*4./max(.06,rd.y);
    float cloud=smoothstep(.56,.81,fb(coord*vec2(.14,.37)));
    return mix(sky,vec3(1.,.96,.86),.72*cloud)+.28*pow(max(0.,dot(sun,rd)),6.);
}
vec3 canyon(vec3 p,vec3 dir,float t) {
    vec3 n=normal(p,.012+.0011*t);
    vec2 uv=vec2(.72*p.z+.63*p.x,p.y);
    uv.y+=.078*sin(p.z*.77)+.072*cos(uv.x*1.43)+.042*noise(uv*3.);
    float strata=fb(uv*vec2(.76,8.2));
    float marks=fb(uv*vec2(3.5,50.));
    float blotch=fb(p.xz*1.54+uv*1.4);
    float band=smoothstep(.28,.57,strata+.13*cos(uv.y*3.53));
    vec3 rock=mix(vec3(.54,.235,.18),vec3(.94,.535,.31),band);
    rock+=.08*cos(uv.y*3.8)+.23*(marks-.5)+.23*(blotch-.5);
    float shelf=smoothstep(.45,.84,n.y);
    rock=mix(rock,vec3(.93,.755,.52)*(.76+.38*blotch),shelf);
    float greenery=shelf*smoothstep(.57,.72,blotch)*smoothstep(.17,1.,p.y);
    rock=mix(rock,vec3(.34,.43,.21),greenery*.88);
    float occ=clamp(shape(p+n*.49)*2.7,.23,1.);
    float light=shadow(p+n*.082)*max(0.,dot(n,sun));
    vec3 ambient=mix(vec3(.40,.31,.36),vec3(.71,.75,.89),n.y*.5+.5);
    vec3 shade=rock*(ambient*mix(.73,1.,occ)+light*vec3(.85,.71,.55));
    shade*=.73+.27*smoothstep(.0,.45,p.y);
    return shade;
}
vec3 river(vec3 p,vec3 rd,float t) {
    float tm=frame/30.;
    float d=abs(p.x-course(p.z))/widthAt(p.z);
    vec2 uv=p.xz*vec2(3.,6.8)+vec2(tm*.21,tm*1.9);
    float ripple=fb(uv)+.18*noise(uv*2.2-vec2(0.,tm*4.));
    float lit=shadow(p+vec3(0,.1,0));
    float coast=smoothstep(.15,.78,d);
    vec3 col=mix(vec3(.035,.355,.402),vec3(.33,.75,.68),coast);
    vec3 n=normalize(vec3(.12*(ripple-.54),1.,.16*(noise(uv*2.2)-.5)));
    float fresnel=pow(1.-sat(dot(-rd,n)),4.);
    vec3 ref=reflect(rd,n);
    vec3 sky=horizon(ref);
    vec3 reflected=mix(vec3(.68,.32,.16),sky,smoothstep(.2,.8,ref.y+.3-.55*d));
    col*=.82+.42*lit+.23*(ripple-.5);
    col=mix(col,reflected,.73*fresnel);
    col+=.19*lit*smoothstep(.69,.85,ripple);
    float foam=smoothstep(.57,.63,d)*smoothstep(.67,.83,ripple);
    col+=.48*foam;
    return col;
}
void main(){
    float u=frame/149.;
    float z=4.-u*29.;
    float altitude=1.55+9.45*(1.-u)*(1.-u);
    vec3 eye=vec3(course(z)+.33*sin(z*.45),altitude,z);
    vec3 at=vec3(course(z-5.)*.8+.2*course(z),.40+.45*u,z-5.);
    vec2 xy=(gl_FragCoord.xy-.5*resolution)/resolution.y;
    vec3 rd=camera(eye,at,xy,.84);
    float waterT=rd.y<0.?-eye.y/rd.y:90.;
    float t=.08;
    bool hit=false;
    for(int j=0; j<140; j++){
        float dist=shape(eye+rd*t);
        if(dist < .004+.0006*t){ hit=true;break; }
        t+=dist*.44;
        if(t>min(waterT,66.)) break;
    }
    vec3 col;
    if(hit)
        col=canyon(eye+rd*t,rd,t);
    else if(waterT<60.){
        t=waterT;
        col=river(eye+rd*t,rd,t);
    }
    else { t=67.;col=horizon(rd); }
    col=mix(col,vec3(1.,.807,.651),min(.91,1.-exp(-.016*t))*.86);
    col=pow(max(vec3(0.),col),vec3(.91,1.,1.04));
    col*=1.-.12*dot(xy,xy);
    col+=.012*(hash(gl_FragCoord.xy)-.5);
    outColor=vec4(col,1.);
}
"""


class Scene:
    def __init__(self, ctx, fragment):
        self.program = ctx.program(vertex_shader=VERT, fragment_shader=COMMON+fragment)
        self.quad = ctx.vertex_array(self.program, [])
        self.buffer = ctx.simple_framebuffer((W, H), components=3)
        self.buffer.use()

    def render(self, i):
        self.buffer.use()
        self.program['frame'].value = float(i)
        self.quad.render(vertices=3)
        pixels = self.buffer.read(components=3, alignment=1)
        return Image.frombytes('RGB', (W, H), pixels, 'raw', 'RGB', 0, -1)


def shader(im, i):
    d = ImageDraw.Draw(im)
    q = 3 if i<23 else 0 if i<55 else 1 if i<92 else 2
    white, mint, pale = '#f6f4ff', '#84f3da', '#9196b8'
    txt(d, 1317, 161, '파동의 세 겹', 78, white, 820)
    for j, (title, code) in enumerate([('동심원', 'length(p)'), ('각도 왜곡', 'sin(7a + phase)'), ('색과 빛', 'exp(-7d)')]):
        x, y = 1327, 341+j*220
        c = mint if j==q or q==3 else pale
        disk(d, x+17, y+2, 13, c if j<=q else None, c, 3)
        txt(d, x+60, y, title, 58, c)
        txt(d, x+60, y+78, code, 41, pale, family='m')
    return im


def terrain(im, i):
    d = ImageDraw.Draw(im)
    box(d, 76, 63, 503, 165, '#182d32', 11)
    txt(d, 105, 106, '가상 협곡   /   하강', 43, '#fff2cf', 710)
    h = 1.55+9.45*(1-i/149)**2
    box(d, 76, 879, 477, 1005, '#182d32', 11)
    txt(d, 104, 918, f'상대 고도    {round(100*h/11)}%', 40, '#fff5dc')
    box(d, 106, 967, 443, 975, '#556563', 4)
    box(d, 106, 967, 106+337*h/11, 975, '#9bedd9', 4)
    return im


ROBOT = """
float roundBox(vec3 p,vec3 b,float r) {
    vec3 d=abs(p)-b+r;
    return min(max(d.x,max(d.y,d.z)),0.)+length(max(d,0.))-r;
}
float drum(vec3 p,float h,float r,float edge) {
    vec2 q=abs(vec2(length(p.xz),p.y))-vec2(r,h)+edge;
    return min(max(q.x,q.y),0.)+length(max(q,0.))-edge;
}
vec2 closer(vec2 a,float d,float id){ return a.x<d?a:vec2(d,id); }
float choice(){ return smoothstep(74.,86.,frame); }
vec2 model(vec3 p){
    vec3 m=abs(p);
    vec2 s=vec2(p.y,0.);
    // The shadow rays and the camera must use the same continuous field.
    vec3 g=vec3(abs(p.x),p.y,p.z);
    // An enamel shell, flexible bumper and a separate line of trim.
    s=closer(s,roundBox(p-vec3(0,.405,0),vec3(.962,.24,1.35),.155),2.);
    s=closer(s,roundBox(p-vec3(0,.56,0),vec3(1.028,.125,1.425),.118),3.);
    s=closer(s,roundBox(p-vec3(0,.712,0),vec3(1.005,.104,1.4),.1),4.);
    s=closer(s,roundBox(p-vec3(0,1.01,0),vec3(.98,.341,1.355),.219),1.);
    // A pair of optical sensors behind a black glass face.
    s=closer(s,roundBox(p-vec3(0,1.,1.306),vec3(.788,.259,.089),.086),5.);
    s=closer(s,roundBox(g-vec3(.331,1.,1.392),vec3(.066,.125,.016),.015),6.);
    s=closer(s,roundBox(g-vec3(.66,.975,1.398),vec3(.047,.02,.009),.008),4.);
    // Side cooling slots and a pair of status lights.
    vec3 vent=g-vec3(.979,1.013,0.);
    vent.y-=clamp(round(vent.y/.066),-1.,1.)*.066;
    s=closer(s,roundBox(vent,vec3(.017,.013,.257),.011),2.);
    s=closer(s,roundBox(g-vec3(.98,.996,.872),vec3(.021,.043,.2),.019),4.);
    // Four wheels, molded tread, aluminum hubs and axle caps.
    vec3 wheel=vec3(m.z-.828,m.x-1.02,p.y-.396);
    float angle=atan(wheel.x,wheel.z);
    float tireRadius=.389+.009*cos(angle*38.);
    s=closer(s,drum(wheel,.146,tireRadius,.055),2.);
    s=closer(s,drum(wheel-vec3(0,.138,0),.028,.284,.023),3.);
    s=closer(s,drum(wheel-vec3(0,.167,0),.026,.194,.016),1.);
    s=closer(s,drum(wheel-vec3(0,.187,0),.023,.099,.012),4.);
    s=closer(s,drum(wheel-vec3(0,.209,0),.014,.046,.006),5.);
    // Service hatch and rear louvers.
    s=closer(s,roundBox(p-vec3(0,1.346,0),vec3(.79,.044,1.136),.042),3.);
    s=closer(s,roundBox(p-vec3(0,1.386,0),vec3(.748,.04,1.079),.038),1.);
    vec3 rib=p-vec3(0,1.421,-.823);
    rib.z-=clamp(round(rib.z/.065),-1.,1.)*.065;
    s=closer(s,roundBox(rib,vec3(.46,.014,.019),.011),2.);
    s=closer(s,drum(vec3(m.x-.592,p.y-1.421,m.z-.924),.016,.042,.006),3.);
    // The selected marker settles into the top mount. A pair of dark rings
    // makes the target legible from both oblique and overhead views.
    s=closer(s,drum(p-vec3(0,1.430,0),.024,.513,.022),3.);
    float u=choice();
    vec3 q=p-vec3(0,1.464+.22*(1.-u),0);
    if(frame>=73.){
        s=closer(s,drum(q,.047,.442*u,.018*u),4.);
        s=closer(s,drum(q-vec3(0,.047,0),.009,.312*u,.008*u),2.);
        s=closer(s,drum(q-vec3(0,.054,0),.008,.232*u,.006*u),4.);
        s=closer(s,drum(q-vec3(0,.060,0),.006,.105*u,.005*u),2.);
    }
    return s;
}
vec3 norm(vec3 p,float t){
    vec2 d=vec2(max(.0014,t*.00035),0.);
    return normalize(vec3(model(p+d.xyy).x-model(p-d.xyy).x,
                          model(p+d.yxy).x-model(p-d.yxy).x,
                          model(p+d.yyx).x-model(p-d.yyx).x));
}
float occlusion(vec3 p,vec3 n){
    float sum=0.;
    for(int i=1;i<=5;i++){
        float d=.017*float(i*i);
        sum+=sat(1.-model(p+n*d).x/d);
    }
    return 1.-.143*sum;
}
float keyShadow(vec3 p,vec3 light){
    float t=.023, q=1.;
    for(int i=0;i<24;i++){
        float h=model(p+light*t).x;
        q=min(q,4.3*h/t);
        t+=max(.008,h);
        if(h<.001||t>4.9)break;
    }
    return sat(q);
}
vec3 material(float i){
    if(i<1.5) return vec3(.947,.935,.892);
    if(i<2.5) return vec3(.112,.135,.164);
    if(i<3.5) return vec3(.38,.448,.494);
    if(i<4.5) return vec3(1.,.59,.075);
    if(i<5.5) return vec3(.015,.066,.083);
    return vec3(.275,1.,.927);
}
vec3 studio(vec3 ro,vec3 rd,vec2 uv){
    float t=0.;
    vec2 h;
    for(int k=0;k<112;k++){
        h=model(ro+t*rd);
        if(h.x<.00085||t>19.)break;
        t+=.79*h.x;
    }
    vec3 p=ro+t*rd;
    vec3 L=normalize(vec3(-.54,.91,.46));
    if(t>19. || h.y<.5 || h.x>.007){
        vec3 bg=mix(vec3(.69,.78,.84),vec3(.915,.963,.95),sat(uv.y+.49));
        float rad=length(p.xz);
        if(t>19.||rad>5.)return bg;
        float ring=smoothstep(.0,.017,abs(rad-2.12));
        float arc=1.-smoothstep(.0,.016,abs(rad-2.33));
        float d=atan(p.x,p.z);
        float tick=1.-smoothstep(.018,.036,abs(fract(d*64./PI)-.5));
        vec3 col=mix(vec3(.906,.934,.914),bg,smoothstep(2.12,2.14,rad));
        col-=.18*(1.-ring)+.27*arc+.31*tick*step(2.26,rad)*step(rad,2.33);
        col*=.73+.27*keyShadow(p+vec3(0,.003,0),L);
        col*=1.-.55*exp(-.82*(p.x*p.x+p.z*p.z*.79));
        col*=.36+.64*occlusion(p,vec3(0,1,0));
        return col;
    }
    vec3 n=norm(p,t), ref=reflect(rd,n);
    float ao=occlusion(p,n);
    float key=keyShadow(p+n*.009,L)*max(0.,dot(n,L));
    float edge=pow(1.-sat(-dot(n,rd)),4.);
    vec3 color=material(h.y);
    vec3 c=color*(vec3(.696,.732,.771)+key*vec3(.44,.365,.313)+.123*n.y)*ao;
    float coat=(h.y==5.?1.:.34);
    c+=coat*(.68*pow(max(dot(ref,L),0.),25.)+edge*.35);
    c+=coat*vec3(.74,.88,1.)*.42*smoothstep(.17,.24,ref.y)*(1.-smoothstep(.4,.48,ref.y));
    c+=vec3(.79,.87,.96)*pow(max(dot(n,normalize(vec3(.93,.33,-.86))),0.),8.)*.29;
    if(h.y==6.) c=vec3(.34,1.,.91);
    if(h.y==4.) c=mix(c,color,.39);
    return c;
}
void main(){
    float u=frame/149.;
    float menu=smoothstep(27.,52.,frame)-smoothstep(95.,127.,frame);
    float top=smoothstep(90.,145.,frame);
    float azimuth=.94-.91*u;
    float elevation=mix(.46+.22*u,1.37,top);
    vec3 point=vec3(0.,.706,0.);
    vec3 ro=point+(5.47+.91*menu)*vec3(sin(azimuth)*cos(elevation),sin(elevation),cos(azimuth)*cos(elevation));
    vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;
    vec3 rd=camera(ro,point,uv+vec2(.318*menu,.025),1.28);
    vec3 col=studio(ro,rd,uv);
    col+=.012*(hash(gl_FragCoord.xy)-.5);
    outColor=vec4(col,1.);
}
"""


def robot(im, i):
    d = ImageDraw.Draw(im)
    navy, gold, ivory = '#16303b', '#ffb739', '#f9faf3'
    menu = step(i, 27, 52)-step(i, 95, 127)
    box(d, 68, 61, 485, 170, navy, 14)
    txt(d, 104, 110, '가상 운반 로봇', 49, ivory)
    x = 1261+737*(1-menu)
    if menu:
        box(d, x+11, 260, x+582, 828, '#738790', 33)
        box(d, x, 247, x+571, 815, navy, 33)
        txt(d, x+67, 348, '표식 위치', 68, ivory)
        for j, text in enumerate(['상단 중앙', '전면']):
            y = 509+162*j
            selected = j==0 and i>=73
            box(d, x+47, y-66, x+524, y+65, gold if selected else '#2c4854', 20)
            disk(d, x+108, y, 22, None, navy if selected else '#abc1c9', 5)
            if selected:
                disk(d, x+108, y, 10, navy)
            txt(d, x+159, y-5, text, 55, navy if selected else ivory)
        if 48<=i<=93:
            v = step(i, 48, 73)
            pointer(d, x+458-138*v, 704-154*v+17*step(i, 71, 75))
    if i>=117:
        box(d, 72, 868, 573, 989, navy, 17)
        disk(d, 139, 927, 24, gold)
        disk(d, 139, 927, 11, navy)
        txt(d, 193, 923, '상단 중앙 선택', 48, ivory)
    return im


def main():
    ctx = gl.create_standalone_context(require=330)
    print('OpenGL', ctx.info['GL_VERSION'], ctx.info['GL_RENDERER'], flush=True)
    choices = {'shader': (SHADER, shader), 'terrain': (TERRAIN, terrain), 'robot': (ROBOT, robot)}
    for k in sys.argv[1:] or choices:
        fragment, overlay = choices[k]
        scene = Scene(ctx, fragment)
        run([k], {k: lambda i: overlay(scene.render(i), i)})


if __name__ == '__main__':
    main()
