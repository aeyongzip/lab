#version 330
// "Seedlight" and "Night operator". Coordinates in tabletop units.
// A rounded solid scene, analytic bulb cover, one key and an animated practical.
uniform vec2 params;
out vec4 col;
float T,flow,light,press,load,blink;
bool dark;
vec3 lamp=vec3(2.12,1.72,0.0),coin;
const float PI=3.14159265;
mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float box(vec3 p,vec3 b,float r){
    vec3 q=abs(p)-b+r;
    return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;
}
float disk(vec3 p,float r,float h,float edge){
    vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+edge;
    return min(max(d.x,d.y),0.)+length(max(d,0.))-edge;
}
float tor(vec3 p,float r,float h){return length(vec2(length(p.xz)-r,p.y))-h;}
float bar(vec3 p, vec3 a,vec3 b,float r){
    vec3 s=b-a;
    return length(p-a-s*clamp(dot(p-a,s)/dot(s,s),0.,1.))-r;
}
vec2 pick(vec2 a,float b,float m){return a.x<b?a:vec2(b,m);}
vec2 map(vec3 p){
    vec2 a=vec2(p.y+.59,0.);
    a=pick(a,box(p+vec3(0,.175,0),vec3(3.91,.17,1.73),.15),1.);
    a=pick(a,box(p+vec3(0,.29,0),vec3(3.8,.09,1.64),.075),2.);
    vec3 q=p;q.xz=abs(q.xz);
    a=pick(a,disk(q-vec3(3.34,-.4,1.27),.23,.185,.07),3.);
    a=pick(a,disk(q-vec3(3.58,0,1.41),.077,.018,.016),2.);
    // Charger plate and kick switch.
    a=pick(a,disk(p-vec3(-3.03,.056,0),.55,.075,.06),3.);
    a=pick(a,disk(p-vec3(-3.03,.148,0),.43,.075,.063),4.);
    // The coin flips about its own axis and is clipped by the entry slot.
    if(T<1.38){
        vec3 k=p-coin;
        k.xz=R(6.28318*smoothstep(.03,.91,T)+.08)*k.xz;
        k.xy=R(.45*sin(5.*T))*k.xy;
        float m=disk(k.xzy,.345,.082,.036);
        m=min(m,tor(vec3(k.xy,abs(k.z)-.079).xzy,.287,.024));
        vec3 e=k;e.z=abs(e.z);
        float badge=box(vec3(e.x,e.y,e.z-.084),vec3(.078,.173,.026),.021);
        float cutoff=(T>.9?1.81-press*.14-p.y:-8.);
        a=pick(a,max(m,cutoff),4.);
        a=pick(a,max(badge,cutoff),5.);
    }
    vec3 body=p-vec3(-.92,-press*.14,-.12);
    if(p.x<.64){
        vec3 b=body; b.x=abs(b.x);
        a=pick(a,box(body-vec3(0,.82,0),vec3(1.11,.82,.725),dark?.16:.34),6.);
        a=pick(a,box(body-vec3(0,.16,0),vec3(1.16,.14,.76),.12),3.);
        a=pick(a,box(body-vec3(0,1.61,0),vec3(.82,.115,.465),.1),2.);
        a=pick(a,box(body-vec3(0,1.732,0),vec3(.56,.047,.21),.045),3.);
        a=pick(a,box(body-vec3(0,1.78,0),vec3(.442,.016,.128),.015),7.);
        a=pick(a,box(body-vec3(0,1.8,0),vec3(.447,.025,.11),.024),7.);
        if(!dark){
            a=pick(a,length(b-vec3(.84,1.53,-.3))-.251,6.);
            a=pick(a,length(b-vec3(.84,1.53,-.12))-.114,8.);
            vec3 v=b-vec3(0,.905,.673);
            a=pick(a,box(v,vec3(.89,.448,.12),.119),5.);
            a=pick(a,box(v-vec3(.391,.037,.114),vec3(.086,.14-.11*blink,.05),.028),7.);
            if(blink<.38) a=pick(a,length(v-vec3(.363,.097,.161))-.026,5.);
            a=pick(a,box(v-vec3(.573,-.121,.116),vec3(.106,.065,.034),.031),8.);
            a=pick(a,bar(v,vec3(0,-.121,.124),vec3(.107,-.071-.043*(1.-load),.124),.026),7.);
            a=pick(a,disk((b-vec3(.81,.343,.723)).xzy,.066,.035,.021),4.);
        }else{
            vec3 v=body-vec3(-.277,.927,.706);
            a=pick(a,disk(v.xzy,.572,.079,.048),2.);
            a=pick(a,disk((v-vec3(0,0,.084)).xzy,.505,.026,.023),7.);
            a=pick(a,disk((v-vec3(0,0,.115)).xzy,.461,.013,.011),5.);
            float theta=atan(v.x,v.y);
            if(abs(theta)<1.46){
                float n=round(theta/.13);
                vec2 r=R(n*.13)*v.xy;
                a=pick(a,box(vec3(r,v.z)-vec3(0,.382,.131),vec3(.008,mod(n,3.)==0.?.05:.025,.006),.004),7.);
            }
            vec2 arm=R(-1.15+2.24*load+.061*sin(35.*T)*load)*v.xy;
            a=pick(a,bar(vec3(arm,v.z),vec3(0,-.117,.146),vec3(0,.36,.146),.019),8.);
            a=pick(a,disk((v-vec3(0,0,.145)).xzy,.074,.025,.018),2.);
            v=body-vec3(.592,.81,.717);v.y-=.115*clamp(round(v.y/.115),-3.,2.);
            a=pick(a,box(v,vec3(.205,.029,.035),.019),3.);
            a=pick(a,disk((body-vec3(.59,1.29,.723)).xzy,.121,.048,.027),2.);
            a=pick(a,length(body-vec3(.59,1.29,.773))-.076,9.);
        }
    }
    // Continuous travel along a three-piece bus.
    float m=bar(p,vec3(-.92,.11,.5),vec3(-.92,.11,1.16),.066);
    m=min(m,bar(p,vec3(-.92,.11,1.16),vec3(2.12,.11,1.16),.066));
    m=min(m,bar(p,vec3(2.12,.11,1.16),vec3(2.12,.11,.49),.066));
    float u=(p.x+.92+clamp((p.x-.55)*3.,-1.,1.)*(1.16-p.z)+.66)/4.36;
    a=pick(a,m,u<flow&&T>1.17?10.:3.);
    q=p-lamp;
    if(p.x>.86){
        a=pick(a,disk(p-vec3(2.12,.093,0),.783,.122,.082),6.);
        a=pick(a,disk(p-vec3(2.12,.244,0),.604,.103,.066),2.);
        a=pick(a,disk(p-vec3(2.12,.52,0),.369,.26,.064),3.);
        vec3 v=p-vec3(2.12,.41,0);v.y-=.099*clamp(round(v.y/.099),0.,4.);
        a=pick(a,tor(v,.367,.056),2.);
        if(dark){
            v=q;v.x=abs(v.x);
            a=pick(a,bar(v,vec3(.112,-.976,0),vec3(.278,.041,0),.016),2.);
            a=pick(a,bar(v,vec3(.278,.041,0),vec3(.136,-.118,0),.024),11.);
            a=pick(a,bar(v,vec3(.136,-.118,0),vec3(0,.072,0),.024),11.);
            a=pick(a,tor(q+vec3(0,-.765,0),.159,.033),2.);
        }else{
            a=pick(a,length(q)-.697,11.);
            a=pick(a,disk(q+vec3(0,.707,0),.319,.289,.097),11.);
            v=q;v.x=abs(v.x);
            a=pick(a,length(v-vec3(.236,0,.653))-.057,7.);
            a=pick(a,length(v-vec3(.352,-.1,.576))-.069,8.);
            a=pick(a,bar(v,vec3(0,-.13,.675),vec3(.092,-.081,.675),.019),7.);
            // Petals open in response to current.
            float angle=round(atan(q.y,q.x)*5.0/PI)*PI*.2;
            v=q;v.xy=R(-angle)*v.xy;
            v.yz=R(.81*(1.-light))*v.yz;
            v.x-=.704+.095*light;
            a=pick(a,length(v*vec3(.78,1.,1.22))-.248,4.);
        }
    }
    return a;
}
vec3 normal(vec3 p){
    const vec2 e=vec2(.002,-.002);
    return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x
                   + e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
}
float shadow(vec3 p,vec3 l){
    float s=1.,x=.027;
    for(int i=0;i<26;i++){
        float h=map(p+l*x).x;
        s=min(s,8.*h/x);
        x+=clamp(h,.022,.42);
        if(s<.018||x>5.)break;
    }
    return clamp(s,0.,1.);
}
vec3 color(int m){
    if(m==0)return dark?vec3(.026,.067,.074):vec3(.684,.316,.256);
    if(m==1)return dark?vec3(.069,.111,.101):vec3(.96,.72,.47);
    if(m==2)return dark?vec3(.48,.261,.076):vec3(.95,.424,.213);
    if(m==3)return dark?vec3(.029,.034,.036):vec3(.024,.23,.194);
    if(m==4)return dark?vec3(.94,.51,.099):vec3(1.,.475,.041);
    if(m==5)return dark?vec3(.67,.525,.317):vec3(1.,.883,.657);
    if(m==6)return dark?vec3(.027,.12,.127):vec3(.105,.655,.473);
    if(m==7)return vec3(.031,.022,.027);
    if(m==8)return dark?vec3(.63,.032,.014):vec3(1.,.187,.126);
    if(m==11)return dark?vec3(.44,.235,.064):vec3(.994,.655,.173);
    return vec3(.035,.453,.354);
}
float hash(vec2 uv){return fract(52.982*(fract(dot(uv,vec2(.06711056,.00583715)))));}
void main(){
    T=params.x;dark=params.y>.5;
    float flight=clamp(T/.957,0.,1.);
    coin=mix(vec3(-3.03,.596,0),vec3(-.92,2.23,-.12),flight);
    coin.y+=4.*flight*(1.-flight)*1.31-1.35*pow(max(T-.957,0.)/.402,1.5);
    flow=smoothstep(1.31,3.57,T);
    press=smoothstep(1.07,1.27,T)*(1.-smoothstep(1.27,1.65,T));
    load=smoothstep(1.16,1.67,T);
    blink=smoothstep(.0,.074,.081-min(abs(T-1.21),abs(T-3.56)));
    light=smoothstep(3.32,3.64,T)*(1.+.064*sin(T*13.6));
    vec2 uv=(gl_FragCoord.xy-vec2(960,540))/1080.;
    uv.y=-uv.y;
    vec3 target=vec3(-.31+.65*flow,1.12+.17*sin(PI*flight),0.);
    float turn=dark?mix(-.259,.232,smoothstep(0.,5.,T)):mix(.231,-.167,T/5.);
    vec3 eye=target+vec3(8.14*sin(turn),dark?1.93+flow*.38:3.27,8.14*cos(turn));
    vec3 f=normalize(target-eye),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);
    vec3 d=normalize(r*uv.x+v*uv.y+f*(dark?1.643:1.68));
    float dist=3.36;
    vec2 h=vec2(0);
    for(int i=0;i<106;i++){
        h=map(eye+dist*d);
        if(h.x<.0014||dist>26.)break;
        dist+=h.x*.874;
    }
    vec3 p=eye+d*dist,n=normal(p),l=normalize(vec3(-3.4,5.4,3.3));
    vec3 base=color(int(h.y));
    vec3 reflected=reflect(d,n);
    vec3 emission=vec3(1.,.415,.075);
    float ao=clamp(.49+.25*map(p+n*.082).x/.082+.26*map(p+n*.38).x/.38,.28,1.);
    float sh=shadow(p+n*.006,l);
    float key=max(dot(n,l),0.)*sh;
    vec3 L=lamp-p;
    float len2=dot(L,L);
    float point=light*(.06+max(dot(n,normalize(L)),0.))*2.46/(.35+len2);
    float fres=pow(1.-max(-dot(n,d),0.),3.);
    float spec=pow(max(dot(l,reflected),0.),dark?74.:18.);
    float edge=max(dot(n,normalize(vec3(2.,3.,-3.))),0.);
    vec3 c;
    if(dark){
        float blinds=.18+.82*smoothstep(-.38,.32,sin(4.*(p.z-p.x*.495-p.y*.836)));
        c=base*(vec3(.044,.089,.11)+vec3(1.28,.858,.561)*key*blinds+vec3(.104,.477,.611)*edge*edge);
        c+=vec3(.053,.222,.286)*fres*(.28+.72*edge);
        c+=mix(base,vec3(.94,.754,.435),.47)*spec*sh*.93;
        c+=emission*light*pow(max(dot(reflected,normalize(L)),0.),32.)*1.21;
        if(h.y==0.){float depth=smoothstep(1.6,6.,-p.z); c=mix(c,vec3(.0008,.008,.013),depth); c+=vec3(.004,.016,.021)*depth*(.5+.5*cos(31.*uv.x+5.*uv.y));}
    }else{
        c=base*(vec3(.318,.282,.243)+vec3(.974,.883,.81)*key+.24*edge);
        c+=vec3(.157,.127,.089)*(spec*sh+fres);
        c*=.992+.008*sin(103.*p.y+2.*sin(14.*p.x)+4.*cos(p.z*13.));
    }
    c+=base*point*emission;
    c*=ao;
    if(h.y==10.||h.y==9.)c+=vec3(.095,1.45,1.17)*(h.y==10.?1.:load);
    if(h.y==11.)c+=emission*light*(dark?15.:1.12);
    // Transparent blown glass, with specular highlights on its external interface.
    vec3 delta=eye-lamp;
    float proj=-dot(delta,d);
    vec3 closest=delta+proj*d;
    float rho=length(closest);
    if(dark&&proj<dist+1.){
        if(rho<.783){
            vec3 gn=normalize(closest-d*sqrt(.783*.783-rho*rho));
            vec3 gr=reflect(d,gn);
            float w=pow(1.-max(0.,-dot(d,gn)),2.);
            float streak=exp(-pow(abs(gr.x+.87)*19.,2.))*smoothstep(.0,.54,gr.y);
            c+=vec3(.49,.81,1.)*(streak*.375+pow(max(dot(l,gr),0.),95.)*.801+.46*w);
            c+=emission*light*(.032+w*.64);
        }
        c+=emission*light*(1.34*exp(-rho*4.3)+.205*exp(-rho*1.15)+.095*exp(-abs(closest.y)*91.-2.*rho));
    }
    if(!dark)c+=light*vec3(.14,.068,.021)*exp(-rho*1.52);
    c*=1.-(dark?.438:.184)*dot(uv,uv);
    if(dark)c=1.-exp(-c*1.22);
    else c=c*(1.+.327*c)/(1.+.6*c);
    c=pow(max(c,vec3(.0)),vec3(.476));
    c+=(hash(gl_FragCoord.xy)-.5)*(dark?.019:.014);
    col=vec4(c,1.);
}
