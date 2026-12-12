"""Five 5s studies. Run with Python 3.11+, Pillow 11, numpy, Node 24, FFmpeg.
Set FFMPEG to the executable if needed. Windows Noto Sans KR VF, Noto Serif KR VF,
Consolas and Arial are used. The output is local, with no source media inputs."""
import os, sys, time, json, random, subprocess, argparse
from functools import lru_cache
from pathlib import Path
from math import sin, cos, pi, sqrt, hypot, atan2, exp
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageColor

W,H = 1920,1080
FF = os.getenv('FFMPEG','ffmpeg')
BASE = Path(__file__).resolve().parents[2] / 'media' / 'codex63'
C='consolab.ttf'
A='arialbd.ttf'
K='NotoSansKR-VF.ttf'
S='NotoSerifKR-VF.ttf'
tau=2*pi
def rgb(c): return c if isinstance(c,tuple) else ImageColor.getrgb(c)
draw=ImageDraw.Draw
def ease(v):
    u=max(0,min(1,v))
    return u*u*(3-2*u)
def step(t,start,end):
    return ease((t-start)/(end-start))
def pop(t,start,d=.48):
    u=max(0,min(1,(t-start)/d))
    return 1+(u-1)**2*(2.55*u-1)
def mix(a,b,r):
    return tuple(int(x+(y-x)*r) for x,y in zip(rgb(a),rgb(b)))
@lru_cache(maxsize=128)
def font(size,face=K,weight=800):
    f=ImageFont.truetype(face,size)
    if face in [K,S]:
        f.set_variation_by_axes([weight])
    return f
def txt(d,x,y,v,z,col,align='m',face=K,w=800,stroke=0,out=None):
    f=font(z,face,w)
    bx,by,ex,ey=f.getbbox(str(v))
    xx=x-{'m':(ex+bx)/2,'l':bx,'r':ex}[align]
    d.text((round(xx),round(y-(by+ey)/2)),str(v),fill=col,font=f,
           stroke_width=stroke,stroke_fill=out)
def circ(d,x,y,r,col,edge=None,n=1):
    d.ellipse((x-r,y-r,x+r,y+r),col,edge,n)
def ln(d,p,c,n=2):
    d.line(p,c,n,joint='curve')
def poly(d,p,c,e=None,n=1):
    d.polygon(p,c)
    if e: ln(d,p+[p[0]],e,n)
def grad(w,h,stops):
    y=np.linspace(0,1,h)
    a=np.array([rgb(c) for p,c in stops])
    b=np.stack([np.interp(y,[p for p,c in stops],v) for v in a.T],1).astype(np.uint8)
    return Image.fromarray(b[:,None,:]).resize((w,h))
def grain(im,density=4):
    a=np.asarray(im).astype(np.int16)
    noise=np.random.default_rng(501).normal(0,density,a.shape[:2]).astype(np.int16)
    a[:,:,:3]+=noise[:,:,None]
    return Image.fromarray(a.clip(0,255).astype(np.uint8))
def curve(points,steps=24):
    p=np.array([points[0],*points,points[-1]],dtype=float)
    t=np.arange(steps)[:,None]/steps
    m=[]
    for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
        m.extend(map(tuple,b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))))
    return m+[points[-1]]
def portion(p,r):
    n=min(len(p)-1,max(0,r)*(len(p)-1))
    i=int(n)
    return p[:i+1]+[tuple(a+(b-a)*(n-i) for a,b in zip(p[i],p[min(i+1,len(p)-1)]))]
def pin(d,x,y,word,width,ink):
    d.rounded_rectangle((x-width/2,y-42,x+width/2,y+42),16,ink)
    poly(d,[(x-16,y+40),(x+16,y+40),(x,y+56)],ink)
    txt(d,x,y,word,53,'#fffdf1')
def coastline():
    sea='#73bcd3'
    im=Image.new('RGB',(960,900),sea)
    d=draw(im)
    rng=random.Random(21)
    for j in range(0,900,45):
        for i in range(-40,900,75):
            x=i+20*(j%2)
            ln(d,[(x+u,j+4*cos(u*pi/17)) for u in range(34)],'#96d3df',2)
    p=curve([(518,-24),(461,81),(477,147),(414,206),(318,252),(314,353),(244,396),
        (173,424),(207,501),(178,549),(90,580),(44,641),(103,690),(199,716),(234,803),(176,930)])
    for size,col in [(127,'#97dbe3'),(78,'#aee3e6'),(42,'#fbf3d0')]:
        poly(d,[(x-size*.5,y) for x,y in p]+[(1000,930),(1000,-24)],col)
    poly(d,p+[(1000,930),(1000,-24)],'#e8e7cc')
    for i in range(7):
        pp=curve([(440+50*i,930),(460+50*i,800),(580+42*i,720),(611+40*i,614),
                  (740+42*i,526),(850+34*i,516),(986,448+42*i)])
        poly(d,pp+[(990,940)],['#c8d9ac','#accd98','#98c08b','#84b17c','#6da371','#619660','#589262'][i])
        ln(d,pp,'#d4e5bb',3)
    for i in range(200):
        x=rng.randint(400,960)
        y=rng.randint(500,930)
        if x+y<1340:continue
        s=rng.randint(8,19)
        poly(d,[(x-s,y),(x,y-2*s),(x+s,y)],rng.choice(['#5a9668','#89b678','#48875d']))
        poly(d,[(x,y),(x,y-2*s),(x+s,y)],'#3f8259')
    for i in range(110):
        x,y=rng.randint(150,940),rng.randint(0,890)
        if not (680<x+y*.85<1190): continue
        a,b=rng.randint(10,37),rng.randint(9,23)
        d.rectangle((x,y+4,x+a,y+b+4),'#c7b694')
        d.rectangle((x,y,x+a,y+b),rng.choice(['#d8cca9','#e0b99a','#efc4a4']))
    for p in [[(530,-20),(563,198),(515,295),(450,442),(320,570),(361,779),(296,910)],
              [(114,655),(294,638),(456,687),(539,824),(600,910)],
              [(320,347),(480,436),(740,361),(848,300),(950,335)],
              [(512,294),(724,286),(815,152),(993,85)],[(366,903),(420,596),(750,474),(990,204)]]:
        ln(d,curve(p),'#fffaf0',14)
    for x,y in [(222,347),(174,423),(100,581),(306,260)]:
        if (x,y)==(222,347):continue
        ln(d,[(x,y),(x-44,y-33),(x-82,y-33)],'#427882',8)
    for x,y in [(137,154),(242,224),(84,319)]:
        poly(d,[(x-20,y),(x,y-54),(x,y)],'#fffceb')
        poly(d,[(x+5,y),(x+5,y-47),(x+24,y)],'#f9a974')
        poly(d,[(x-26,y+4),(x+30,y+4),(x+16,y+14),(x-18,y+14)],'#284b5b')
    return grain(im,4)
def route():
    m=coastline()
    navy='#10364a'
    base=Image.new('RGB',(W,H),'#fffbed')
    d=draw(base)
    for i,(a,b) in enumerate([('A','전체 경로'),('B','이동 순서')]):
        x=960*i
        base.paste(m,(x,149))
        circ(d,x+93,77,48,navy)
        txt(d,x+93,78,a,58,'#fffbed',face=A)
        txt(d,x+177,73,b,69,navy,'l',w=900)
        txt(d,x+894,75,'해안 산책로',36,'#3a7379','r',w=600)
    p=curve([(279,811),(280,758),(239,672),(292,602),(392,564),(460,500),
             (499,439),(602,399),(672,338),(701,280),(782,208)])
    def frame(t):
        im=base.copy()
        d=draw(im)
        for i,r in enumerate([1,.5*step(t,.22,1.92)+.5*step(t,2.31,4)]):
            q=portion([(x+i*960,y+149) for x,y in p],r)
            for col,n in [('#fffdf4',33),('#ec4a2e',20)]:ln(d,q,col,n)
            if i:
                x,y=q[-1]
                circ(d,x,y,33+8*sin(t*7),None,'#ec4a2e',5)
            for j,(x,y,word) in enumerate([(279,811,'등대'),(460,500,'시장'),(782,208,'전망대')]):
                if r<j/2:break
                x+=960*i
                y+=149
                circ(d,x,y,25,'#fffbed','#e94726',10)
                a=1 if i==0 else pop(t,[-1,1.92,4][j])
                pin(d,x-49 if j==1 else x+49 if j==0 else x,y-97-48*(1-a),word,218 if j==2 else 173,navy)
        ln(d,[(960,0),(960,H)],'#fffbed',12)
        return im
    return frame
def code():
    fixture='  SEO  '
    before='clean'
    after='clean.toLowerCase()'
    js=f'const query={json.dumps(fixture)};const clean=query.trim();console.log(JSON.stringify([{before},{after}]))'
    old,new=json.loads(subprocess.check_output(['node','-e',js],text=True))
    assert [old,new]==['SEO','seo']
    bg='#0e1526'
    ink='#fbfafb'
    muted='#9fb5d1'
    lime='#a2efb1'
    oldc='#ffab9a'
    base=Image.new('RGB',(W,H),bg)
    d=draw(base)
    for i,(tag,head) in enumerate([('A','코드와 결과를 함께'),('B','코드부터 차례로')]):
        x=i*960
        circ(d,x+102,115,46,lime)
        txt(d,x+102,115,tag,54,bg,face=A)
        txt(d,x+183,109,head,63,ink,'l')
        ln(d,[(x+58,218),(x+895,218)],'#33415c',3)
        txt(d,x+65,302,'입력',41,muted,'l')
        txt(d,x+824,302,json.dumps(fixture),64,ink,'r',C)
        txt(d,x+65,425,'const clean = query.trim()',50,'#bbcff7','l',C)
        txt(d,x+72,536,'−',60,oldc,'l',A)
        txt(d,x+147,535,before,57,oldc,'l',C)
        txt(d,x+65,833,'실행 결과',38,muted,'l')
        ln(d,[(x+65,760),(x+895,760)],'#33415c',3)
    ln(d,[(960,80),(960,1000)],'#415269',3)
    def frame(t):
        im=base.copy()
        d=draw(im)
        for i in range(2):
            x=i*960
            r=step(t,.18,1.4) if i else 1
            f=step(t,2.21,2.58) if i else 1
            if r:
                d.rounded_rectangle((x+47,592,x+57+840*r,705),14,'#1e423a')
            txt(d,x+72,647,'+',59,lime,'l',A)
            txt(d,x+147,647,after,57,lime,'l',C)
            if i:
                q=portion([(x+737,688),(x+737,755),(x+737,835)],step(t,1.40,2.3))
                ln(d,q,lime,5)
                circ(d,*q[-1],9,lime)
            if not f:
                for j in range(3):
                    circ(d,x+435+j*45,944-12*sin(8*t-j),10,muted)
            else:
                y=932+(1-f)*35
                txt(d,x+221,y,old,118,mix(bg,oldc,f),face=C)
                col=mix(bg,ink,f)
                ln(d,[(x+405,y),(x+539,y)],col,9)
                ln(d,[(x+505,y-31),(x+540,y),(x+505,y+31)],col,9)
                txt(d,x+737,y,new,128,mix(bg,lime,f),face=C)
        return im
    return frame
def chart():
    ink='#17233b'
    blue='#2448d6'
    bg='#f7f6ef'
    nums=[20,31,41,35,56,68]
    pts=[(238+282*i,895-7.7*v) for i,v in enumerate(nums)]
    base=Image.new('RGB',(W,H),bg)
    d=draw(base)
    txt(d,96,132,'회차별 변화',87,ink,'l',w=900)
    txt(d,1786,135,'가상 데이터',43,'#546277','r',w=600)
    for i in range(0,81,20):
        y=895-i*7.7
        ln(d,[(178,y),(1796,y)],'#bbc3cc' if i else ink,2 if i else 4)
        txt(d,137,y,i,42,'#596674','r',A)
    for i,(x,_) in enumerate(pts):
        txt(d,x,979,f'{i+1}회',49,ink)
    ramp=grad(W,H,[(0,'#889fff'),(.29,'#99b0fa'),(.83,'#e7ebfa'),(1,bg)])
    def frame(t):
        im=base.copy()
        r=sum(step(t,.17+i*.76,.85+i*.76) for i in range(5))
        pp=portion(pts,r/5)
        x,y=pp[-1]
        if r>0:
            mask=Image.new('L',im.size)
            poly(draw(mask),pp+[(x,894),(pts[0][0],894)],195)
            im.paste(ramp,(0,0),mask)
        d=draw(im)
        for i,(a,b) in enumerate(zip(pp,pp[1:])):
            ln(d,[a,b],'#df552e' if i==2 else blue,15)
        circ(d,x,y,36+5*sin(7*t),None,blue,4)
        for i,(xx,yy) in enumerate(pts[:int(r)+1]):
            circ(d,xx,yy,21,bg,blue,10)
            off=1-pop(t,[-1,.85,1.61,2.37,3.13,3.89][i])
            if i==5:
                d.rounded_rectangle((xx-99,yy-182,xx+99,yy-63),22,blue)
                txt(d,xx,yy-122-28*off,'68',95,'white',face=A)
            else:
                txt(d,xx,yy+81 if i==3 else yy-85-25*off,nums[i],65,'#cb481e' if i==3 else ink,face=A)
        return im
    return frame

def deliver(scenes):
    parser=argparse.ArgumentParser()
    parser.add_argument('names',nargs='*')
    parser.add_argument('--preview',type=Path)
    parser.add_argument('--output',type=Path,default=BASE)
    opts=parser.parse_args()
    opts.output.mkdir(exist_ok=True,parents=True)
    for name in opts.names or scenes:
        start=time.perf_counter()
        maker,ts=scenes[name]
        render=maker()
        if opts.preview:
            sheet=Image.new('RGB',(1440,540))
            for j,t in enumerate([0,.8,1.75,2.5,3.4,4.8]):
                sheet.paste(render(t).resize((480,270),Image.Resampling.LANCZOS),(j%3*480,j//3*270))
            sheet.save(opts.preview/(name+'.png'))
            continue
        video=opts.output/(name+'.mp4')
        args=[FF,'-nostdin','-loglevel','error','-y','-filter_threads','2','-f','rawvideo','-pix_fmt','rgb24',
              '-s','1920x1080','-r','30','-i','pipe:0','-an','-c:v','libx264','-threads','3',
              '-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(video)]
        with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
            for k in range(150):
                im=render(k/30)
                assert im.size==(W,H) and im.mode=='RGB'
                proc.stdin.write(im.tobytes())
            proc.stdin.close()
            if proc.wait(): raise RuntimeError(name)
        subprocess.run([FF,'-loglevel','error','-y','-threads','3','-ss',str(ts),'-i',str(video),
                        '-vf','scale=960:540:flags=lanczos','-frames:v','1','-quality','90',
                        str(video.with_suffix('.webp'))],check=True)
        print(name,video.stat().st_size,round(time.perf_counter()-start,2),flush=True)
SCENES={'route-reveal':(route,2.23),'code-focus':(code,2.1),'chart-reveal':(chart,4.56)}



def fir(d,rng,x,y,h,col,tip=None):
    ww=h*rng.uniform(.14,.23)
    ln(d,[(x,y),(x,y-h)],col,max(1,round(h*.022)))
    for k in range(15):
        t=(1+k)/18
        start=y-h+t*h*.83
        for side in [-1,1]:
            l=ww*(t+.11)**.8*rng.uniform(.72,1.15)
            reach=start+h*(.08+.09*t)
            p=[(x,start-.072*h),(x+l*side*.50,start+.03*h),
               (x+l*side*.76,reach-.03*h),(x+l*side,reach),
               (x+l*side*.77,reach-.004*h),(x+l*side*.81,reach+.024*h),
               (x+l*side*.56,reach-.007*h),(x+l*side*.52,reach+.017*h),
               (x,start+.09*h)]
            poly(d,p,col)
            if tip and side==1:
                poly(d,[p[0],p[1],p[3],(p[1][0],p[1][1]+.023*h)],tip)
def terrain_profile(points,rng,detail=.042):
    # Fractal subdivision keeps each ridge deterministic between shots.
    def part(a,b):
        if b[0]-a[0]<3:return [a]
        u=rng.uniform(.4,.6)
        half=(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+rng.gauss(0,(b[0]-a[0])*detail))
        return part(a,half)+part(half,b)
    return sum((part(a,b) for a,b in zip(points,points[1:])),[])+points[-1:]
def alpine():
    rng=random.Random(125)
    sky=grad(W,H,[(0,'#151942'),(.22,'#503d88'),(.39,'#bc6e9c'),(.54,'#f7947c'),
                  (.68,'#ffce84'),(1,'#ffe2b5')])
    yy,xx=np.ogrid[:H,:W]
    glow=np.hypot(yy-225,xx-1293)
    aa=np.array(sky,dtype=np.float32)
    aa+=(66*np.exp(-glow/235)+80*np.exp(-np.abs(glow-114)/21))[:,:,None]*np.array([1,.67,.44])
    sky=Image.fromarray(aa.clip(0,255).astype('uint8'))
    d=draw(sky)
    for i in range(460):
        x,y=rng.randrange(W),rng.randrange(470)
        r=rng.uniform(.38,1.8)
        col=mix('#736ca1','#fffaeb',rng.random())
        if i%27==0:
            poly(d,[(x,y-8),(x+1.5,y-2),(x+6,y),(x+1.5,y+2),(x,y+8),
                    (x-1.5,y+2),(x-6,y),(x-1.5,y-2)],col)
        else:circ(d,x,y,r,col)
    circ(d,1293,225,115,'#fff3ce')
    for i in range(23):
        x,y=rng.randint(-120,1950),rng.randint(203,559)
        l=rng.randint(55,407)
        c=mix('#875396','#ffd59d',(y-203)/356)
        if (x+l*2>1220 and x-l<1390 and y<308) or y<226:continue
        for j in range(9):
            left=x+rng.randrange(-l,l)
            row=y+rng.randint(-10,10)
            d.ellipse((left,row,left+l*rng.uniform(.25,1),row+rng.uniform(1,8)),c)
        ln(d,[(x-l,y+14),(x+1.4*l,y+9)],mix(c,'#ffbd92',.18),2)
    for x,y,h in [(967,294,22),(1042,267,11),(1084,311,14),(1128,263,7)]:
        poly(d,[(x-h,y-h*.4),(x-h*.5,y-h*.43),(x,y),(x+h*.5,y-h*.42),(x+h,y-h*.3),
                (x+h*.44,y-h*.22),(x,y+h*.26),(x-h*.55,y-h*.25)],'#34274c')
    layers=[]
    for j,(travel,points,c0,c1) in enumerate([
        (85,[(0,533),(215,405),(350,501),(540,378),(772,547),(1010,390),(1230,554),(1463,450),(1620,537),(1880,345),(2040,501)],'#945484','#f39d86'),
        (215,[(0,560),(270,484),(380,590),(607,501),(781,382),(1050,595),(1208,509),(1410,638),(1620,461),(1830,509),(2136,383)],'#5f457d','#d4768f'),
        (380,[(0,463),(322,625),(491,654),(827,747),(1175,675),(1379,685),(1594,617),(1958,676),(2304,497)],'#433772','#ae6487'),
        (615,[(0,568),(302,681),(590,729),(830,715),(1092,789),(1311,899),(1484,953),(1717,846),(1937,809),(2103,721),(2557,520)],'#232a57','#62406d'),
        (1050,[(0,739),(290,771),(564,873),(786,994),(1110,1040),(1326,1085),(1577,1152),(1880,1109),(2174,1034),(2410,917),(2640,785),(2992,641)],'#101830','#121732')
    ]):
        w=travel+W+3
        plane=grad(w,H,[(0,c0),(.34+j*.14,c0),(.63+j*.122,c1),(1.3,c1)])
        plane=plane.convert('RGBA')
        ridge=terrain_profile(points,rng,.057 if j<2 else .033)
        mask=Image.new('L',(w,H))
        poly(draw(mask),ridge+[(w,H),(0,H)],255)
        plane.putalpha(mask)
        d=draw(plane)
        if j<2:
            for a,b in zip(points,points[1:]):
                if a[1]>=b[1]:continue
                spine=[(x,y) for x,y in ridge if a[0]<=x<=b[0]]
                shadow='#f5ae94' if j==0 else '#e28089'
                for k in range(len(spine)-1):
                    x,y=spine[k]
                    x1,y1=spine[k+1]
                    l=rng.uniform(.11,.62)*max(10,x-a[0])
                    shade=mix(shadow,c0,rng.uniform(.08,.62))
                    poly(d,[(x,y),(x1,y1),(x-l*.31,y+l*.55),(x-l*.9,y+l)],shade)
                for k in range(0,len(spine)-4,7):
                    x,y=spine[k]
                    btm=(x+rng.randint(40,180),y+rng.randint(88,181))
                    poly(d,[(x,y),spine[k+4],btm,(x+27,y+65)],mix(c0,shadow,.38))
        if j>=2:
            for k in range([0,0,470,280,118][j]):
                x,y=rng.choice(ridge)
                h=rng.uniform(.35,1)*[0,0,41,92,230][j]
                if j==3 and 552<x<865: h*=.2
                fir(d,rng,x,y+10,h,c0)
        if j==3:
            # Fire lookout, with cross bracing, lantern windows and antenna.
            u,v=701,554
            metal='#161c40'
            for n in range(3):
                a=v+n*66
                l,r=u-59-6*n,u+59+6*n
                for q,b in [(l,l-6),(r,r+6)]:ln(d,[(q,a),(b,a+67)],metal,11)
                for q,b in [(l,r+6),(r,l-6)]:ln(d,[(q,a),(b,a+67)],metal,6)
                ln(d,[(l,a),(r,a)],metal,8)
            for x in [u-95,u+91]:ln(d,[(x,v-31),(x,v)],metal,5)
            ln(d,[(u-97,v-30),(u+94,v-30)],metal,5)
            d.rectangle((u-105,v-8,u+104,v+5),metal)
            d.rectangle((u-66,v-74,u+66,v),metal)
            for i in range(5):
                x=u-60+25*i
                d.rectangle((x,v-67,x+19,v-28),['#feb365','#ffd776','#ffefa3','#ffcb6e','#ffa665'][i])
            poly(d,[(u-89,v-71),(u-3,v-115),(u+90,v-71)],metal)
            ln(d,[(u-2,v-115),(u+90,v-71)],'#ffab85',5)
            ln(d,[(u-38,v-93),(u-38,v-167)],metal,4)
            ln(d,[(u-57,v-156),(u-21,v-156)],metal,4)
            circ(d,u-38,v-167,4,'#ff684c')
            ln(d,[(u+88,v+5),(u-69,v+77),(u+67,v+150),(u-20,v+204)],metal,10)
            poly(d,[(u-93,v+161),(u+99,v+161),(u+133,v+215),(u-92,v+224)],c0)
            for x in [429,523,993,1057]:
                fir(d,rng,x,781,rng.randint(122,245),metal,'#55395b')
        if j==4:
            for x,h in [(193,832),(341,629),(598,537),(815,262),(1109,271),(1167,173),
                        (2153,376),(2290,581),(2395,377),(2508,790),(2685,614),(2826,877)]:
                basey=min(ridge,key=lambda p:abs(p[0]-x))[1]
                fir(d,rng,x,basey+79,h,'#0a152c','#17203b')
        layers.append((plane,travel))
    sky=grain(sky,2.4)
    def frame(t):
        f=sky.copy()
        # Low acceleration near the seams, no independent movement within a layer.
        u=t*30/149
        a=.46*u+.54*ease(u)
        for ly,dist in layers:
            f.paste(ly,(-round(dist*a),0),ly)
        return f
    return frame
def evidence():
    # A single oversampled editing sheet, animated solely by the camera.
    precut=alpine()
    board=grad(3840,2160,[(0,'#2d3456'),(1,'#101628')])
    d=draw(board)
    for yy in range(0,2160,90):
        for xx in range(0,3840,90):
            circ(d,xx,yy,3,'#49506c')
    paper='#fbf6e9'
    ink='#16213e'
    red='#bd4023'
    d.rectangle((263,195,3660,2065),'#0e1323')
    d.rectangle((228,153,3621,2010),paper)
    d.rectangle((228,153,3621,177),red)
    txt(d,387,389,'오프닝 편집 기록',153,ink,'l',w=900)
    txt(d,3478,386,'가상 메모     /     04',75,'#746956','r')
    ln(d,[(388,578),(3473,578)],ink,7)
    for j in range(3):
        y=746+384*j
        d.rectangle((388,y-46,1068,y+345),ink)
        board.paste(precut([.4,2.43,4.6][j]).resize((606,315)),(425,y-10))
        for i in range(11):
            x=422+57*i
            for n in [y-36,y+315]:
                d.rounded_rectangle((x,n,x+34,n+19),6,paper)
        txt(d,1150,y+146,('00:00','00:06','00:12')[j],84,red,'l',C)
        txt(d,1455,y+139,['질문','설명','완성'][j],78,ink,'l')
    ln(d,[(1787,691),(1787,1847)],'#c4baab',4)
    txt(d,1990,825,'첫 장면 교체',114,ink,'l')
    txt(d,1990,1103,'첫 12초를 덜어내고',90,'#423e47','l',w=500)
    poly(d,[(1936,1294),(3426,1279),(3405,1503),(1922,1517)],'#fed858')
    txt(d,1981,1397,'완성 화면을 앞에 둔다',139,ink,'l',w=900)
    ln(d,curve([(1974,1534),(2298,1512),(2714,1518),(3347,1500),(3421,1503)]),red,10)
    ln(d,[(1989,1747),(2052,1798),(2156,1668)],red,22)
    txt(d,2221,1746,'수정안',62,red,'l')
    board=grain(board,1.25)
    def frame(t):
        a=step(t,.68,3.5)
        z=1+1.30*a
        x,y=1920+753*a,1080+95*a
        return board.transform((W,H),Image.Transform.AFFINE,
               (2/z,0,x-W/z,0,2/z,y-H/z),Image.Resampling.BILINEAR)
    return frame
SCENES.update({'evidence-crop':(evidence,4.2),'parallax':(alpine,1.1)})
if __name__=='__main__':
    deliver(SCENES)
