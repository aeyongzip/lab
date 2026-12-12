"""Draw the animated instruments in calibrated, comic, etching, pastoral and pixel styles."""
from math import sin,cos,pi,hypot,exp
from functools import lru_cache
import os, random
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont

W,H=1920,1080
def smooth(t,a,b):
    x=max(0,min(1,(t-a)/(b-a)))
    return x*x*(3-2*x)

def mix(a,b,v):
    return tuple(round(x*(1-v)+y*v) for x,y in zip(bytes.fromhex(a[1:]),bytes.fromhex(b[1:])))

def ray(x,y,r,a):
    return (x+r*cos(a), y+r*sin(a))

def line(d,pts,c,w=1):
    d.line(pts,c,w,joint='curve')

def box(d,x,y,w,h,r,c,b=None,k=1):
    d.rounded_rectangle((round(x),round(y),round(x+w),round(y+h)),round(r),c,b,k)

def dot(d,x,y,r,c,b=None,k=1,ry=None):
    h=r if ry is None else ry
    d.ellipse((round(x-r),round(y-h),round(x+r),round(y+h)),c,b,k)

def poly(d,pts,c,b=None,w=1):
    d.polygon(pts,c)
    if b: line(d,[*pts,pts[0]],b,w)

def star(d,x,y,r,c,n=4,a=0,inner=.32):
    poly(d,[ray(x,y,r*(1 if not j%2 else inner),a+j*pi/n) for j in range(n*2)],c)

@lru_cache(None)
def font(size,face):
    return ImageFont.truetype(str(Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'/(face+'.ttf')),size)

def word(d,x,y,msg,size,c,face='consolab',anchor='mm'):
    d.text((round(x),round(y)),msg,font=font(size,face),fill=c,anchor=anchor)

def path(d,pts,f,c,w):
    lengths=[hypot(x1-x0,y1-y0) for (x0,y0),(x1,y1) in zip(pts,pts[1:])]
    dist=f*sum(lengths)
    point=pts[0]
    for idx,k in enumerate(lengths):
        a,b=pts[idx:idx+2]
        z=min(1,max(0,dist/k))
        point=(a[0]+z*(b[0]-a[0]),a[1]+z*(b[1]-a[1]))
        if dist>0:
            line(d,[a,point],c,w)
            dot(d,*a,w*.47,c)
        if dist<=k: break
        dist-=k
    return point

def coin_arc(t,x0,x1,y0,y1,peak):
    s=min(1,t/1.04)
    return x0+(x1-x0)*s,y0+(y1-y0)*s-peak*4*s*(1-s)+185*max(0,(t-1.04)/.254)**1.4

def token(d,t,x0,x1,y0,y1,peak,c,b,w,face=False):
    if t>1.31:return
    x,y=coin_arc(t,x0,x1,y0,y1,peak)
    sx=.23+.77*abs(cos(t*5.87))
    rx=95*sx
    dot(d,x+14,y,rx,b,b,w,95)
    dot(d,x,y,rx,c,b,w,95)
    if sx>.32:
        dot(d,x,y,rx*.765,None,b,max(2,w//2),72)
        if face:
            for s in [-1,1]:dot(d,x+s*22*sx,y-9,6,b,ry=12)
            d.arc((x-21*sx,y-3,x+21*sx,y+25),0,180,b,6)
        else:
            poly(d,[(x+dx*sx,y+dy) for dx,dy in [(7,-51),(-30,9),(-5,9),(-12,51),(32,-9),(5,-9)]],b)

def meter(d,x,y,r,v,c,b,w,red):
    dot(d,x,y,r,c,b,w)
    for i in range(23):
        a=pi*(1.125+.75*i/22)
        line(d,[ray(x,y,r*(.72 if i%2 else .62),a),ray(x,y,r*.84,a)],red if i>18 else b,max(2,w//2))
    a=pi*(1.19+.644*v)
    line(d,[(x,y),ray(x,y,.78*r,a)],red,w+3)
    dot(d,x,y,r*.13,b)
    dot(d,x,y,r*.056,c)

def comic_bg():
    bg=Image.new('RGB',(W,H),'#f8edcf')
    d=ImageDraw.Draw(bg)
    b='#121d2d'
    for x in range(-160,2060,16):
        for y in range(10,1060,14):
            if y<510-.375*x or y>1260-.31*x:
                dot(d,x+(y%4)*4,y,1+max(0,round((500-y-.32*x)/165)),'#e8ca91')
    box(d,43,43,1834,994,6,None,b,10)
    poly(d,[(43,43),(616,43),(570,142),(43,142)],b)
    word(d,78,93,'SIGNAL   /   01',53,'#fff7e5','arialbd','lm')
    # Inked vanishing lines, rivets and a shadow under the workbench.
    poly(d,[(143,914),(1829,914),(1678,788),(265,788)],b)
    poly(d,[(180,832),(1721,832),(1721,902),(180,902)],'#325996',b,11)
    poly(d,[(180,832),(321,665),(1617,665),(1721,832)],'#fff9e4',b,11)
    for x in [216,1682]:
        dot(d,x,867,14,'#fff9e4',b,5)
        line(d,[(x-7,874),(x+7,860)],b,4)
    for x in range(375,1550,23):line(d,[(x,886),(x+18,850)],b,4)
    dot(d,340,729,103,b,ry=31)
    box(d,242,683,185,43,12,'#ff6840',b,10)
    dot(d,333,684,91,'#ffdf66',b,9,23)
    for i in range(3):
        line(d,[(223+i*31,481-i*22),(250+i*31,540-i*22)],b,7)
    for x in range(420,750,20):
        y=coin_arc((x-332)*1.04/(748-332),332,748,572,386,244)[1]
        dot(d,x,y,4,b)
    return bg

def comic(d,t):
    b='#121d2d';blue='#2053b5';aqua='#32e0bb';paper='#fff9e4';yellow='#ffda5b';red='#ff623e'
    flow=smooth(t,1.34,3.52)
    v=smooth(t,1.13,1.63)
    on=smooth(t,3.36,3.65)
    hop=round(24*sin(20*(t-1.2))*exp(-5*max(t-1.2,0))) if t>1.2 else 0
    # Lamp housing with a moving halftone reflection and impact rays.
    x,y=1475,416
    if on:
        for i in range(19):
            a=2*pi*i/19-.09
            if sin(a)>.83:continue
            col=red if i%3==1 else b
            r=183+on*(54+53*(i%2)+23*sin(10*t+i))
            poly(d,[ray(x,y,201,a-.027),ray(x,y,r,a),ray(x,y,201,a+.027)],col)
    dot(d,x+23,712,176,b,ry=35)
    box(d,x-140,649,280,69,24,blue,b,12)
    box(d,x-80,531,160,139,23,b)
    for j in range(3):
        box(d,x-90,552+31*j,180,28,11,aqua if flow>.97 else paper,b,7)
    dot(d,x+10,y+8,180,b)
    dot(d,x,y,180,mix('#fff9e4',yellow,on),b,13)
    for yy in range(-148,149,14):
        for xx in range(-151,161,14):
            if xx**2+yy**2<157**2 and xx+yy>86:
                dot(d,x+xx,y+yy,3,'#d07c33' if on else '#c0b999')
    d.arc((x-139,y-139,x+139,y+139),193,255,'#ffffff' if on else blue,14)
    line(d,[(x-32,y+142),(x-58,y-26),(x-14,y+6),(x+14,y-33),(x+53,y-4),(x+34,y+142)],b,12)
    # Oversized relay with stamped side vents.
    dot(d,820,726,307,b,ry=40)
    poly(d,[(966,416+hop),(1059,470+hop),(1059,683),(960,732)],'#152e5d',b,12)
    poly(d,[(509,433+hop),(603,365+hop),(965,365+hop),(1059,470+hop),(528,478+hop)],'#558ef5',b,12)
    box(d,610,375+hop,280,45,20,b)
    for i in range(5):line(d,[(991,519+29*i),(1032,499+29*i)],b,8)
    for i in range(4):
        tt=t-.057*(4-i)
        if 0<tt<.94:
            a1,b1=coin_arc(tt,332,748,572,386,244)
            dot(d,a1,b1,6+i*6,red)
    token(d,t,332,748,572,386+hop,244,yellow,b,10)
    box(d,590,397+hop,322,39,14,'#87a7ea',b,10)
    box(d,490,426+hop,483,305-hop,36,blue,b,14)
    box(d,515,451+hop,432,254-hop,20,None,'#6495f4',5)
    meter(d,658,574+hop,110,v+.105*sin(22*t)*v*exp(-2*max(0,t-1.64)),paper,b,10,red)
    for i in range(3):
        box(d,800,490+hop+i*66,112,49,10,aqua if t>1.22+i*.17 else b,b,8)
    trace=[(774,716),(774,791),(1048,791),(1114,733),(1218,733),(1282,791),(1475,791),(1475,715)]
    path(d,trace,1,b,43)
    path(d,trace,1,paper,18)
    p=path(d,trace,flow,aqua,24)
    if 0<flow<1:
        dot(d,*p,28,yellow,b,9)
        star(d,*p,55,b,4,pi/4,.13)
        dot(d,*p,15,yellow)
    for x,y,when in [(1048,791,.313),(1218,733,.548)]:
        dot(d,x,y,22,aqua if flow>=when else paper,b,8)
    if on:
        s=min(1,on*1.4)+.055*sin(12*t)
        for j in range(2): star(d,1252+j*394,246-j*63,s*(24+j*20),red)
    word(d,105,971,'TOKEN',39,b,'arialbd','lm')
    line(d,[(308,970),(1504,970)],b,6)
    z=308+1196*flow
    line(d,[(308,970),(z,970)],aqua,10)
    poly(d,[(z+28,970),(z-10,951),(z-10,989)],b)
    word(d,1813,971,'LAMP',39,b,'arialbd','rm')

def info_bg():
    bg=Image.new('RGB',(W,H),'#f6f7f5')
    d=ImageDraw.Draw(bg)
    ink='#20282f';gray='#a8b2b9'
    for x in range(10,W,50):line(d,[(x,0),(x,H)],'#dbe0e0' if (x-10)%250==0 else '#eceeed',2)
    for y in range(40,H,50):line(d,[(0,y),(W,y)],'#dbe0e0' if (y-40)%250==0 else '#eceeed',2)
    for x in [85,1835]:
        for y in [187,905]:
            line(d,[(x-13,y),(x+13,y)],gray,3)
            line(d,[(x,y-13),(x,y+13)],gray,3)
    word(d,89,99,'신호가 이동하는 경로',58,ink,'malgunbd','lm')
    word(d,1820,105,'FIG. 02     /     SIGNAL ROUTING',31,ink,'consola','rm')
    line(d,[(95,865),(1825,865)],gray,2)
    for i in range(74):
        x=108+i*23
        line(d,[(x,865),(x,865-(20 if i%5==0 else 8))],ink,2)
    for j in range(34):
        dot(d,*coin_arc(j/33*1.04,248,748,610,449,235),4,gray)
    for x in [248,748,1531]:
        for y in range(299,796,17):line(d,[(x,y),(x,y+7)],'#c6ced2',2)
    box(d,113,712,270,29,12,'#ffffff',ink,4)
    box(d,198,743,100,9,4,ink)
    return bg

def info(d,t):
    ink='#20282f';gray='#8f9aa2';white='#ffffff';orange='#fb5011'
    v=smooth(t,1.18,1.5)
    flow=smooth(t,1.38,3.63)
    on=smooth(t,3.45,3.66)
    ranges=[smooth(t,0,1.25),flow,on]
    for j,(x,label) in enumerate([(88,'토큰 투입'),(686,'신호 전달'),(1284,'램프 점등')]):
        a=ranges[j]
        c=orange if a>0 else ink
        word(d,x,942,'0'+str(j+1),34,c,'consolab','lm')
        word(d,x+85,940,label,40,ink,'malgunbd','lm')
        word(d,x+537,942,f'{round(100*a):03d}%',34,c,'consola','rm')
        line(d,[(x,1000),(x+537,1000)],'#ced5d8',9)
        if a:line(d,[(x,1000),(x+round(a*537),1000)],orange,10)
    box(d,520,414,456,300,30,'#e0e5e7',ink,5)
    box(d,585,427,326,50,21,ink)
    token(d,t,248,748,610,449,235,orange,ink,5)
    box(d,536,456,424,245,24,white,ink,5)
    for x in [560,936]:
        for y in [480,676]:dot(d,x,y,6,white,ink,3)
    word(d,589,520,'IN   /   01',29,ink,'consolab','lm')
    dot(d,882,520,13,orange if v else gray)
    for j in range(31):
        x=598+j*10
        h=4+v*(13+32*sin(j*.36+t*6)**4)*(.4+.6*sin(j*pi/30))
        line(d,[(x,609-h),(x,609+h)],orange if v else gray,6)
    x,y=1531,434
    for r in [192,205]:
        d.arc((x-r,y-r,x+r,y+r),154,327,gray,2)
        d.arc((x-r,y-r,x+r,y+r),-26,33,gray,2)
    for j in range(31):
        a=pi*(.86+j*.045)
        line(d,[ray(x,y,199,a),ray(x,y,216 if j%5==0 else 202,a)],ink,3)
    dot(d,x,y,166,white,ink,5)
    dot(d,x,y,145,mix('#e6ebed',orange,on))
    line(d,[(x-41,581),(x-67,397),(x-22,454),(x+8,383),(x+56,443),(x+33,581)],white if on else ink,9)
    box(d,1450,575,162,85,19,white,ink,5)
    for i in range(3):line(d,[(1481,597+19*i),(1581,597+19*i)],ink,4)
    box(d,1491,659,80,19,7,ink)
    if on:
        for i in range(8):
            a=pi*(.87+i*.194)
            line(d,[ray(x,y,230,a),ray(x,y,230+on*(38+7*sin(8*t)),a)],orange,8)
    trace=[(748,712),(748,783),(1079,783),(1146,716),(1146,566),(1217,495),(1265,495),(1332,562),(1332,692),(1387,747),(1531,747),(1531,678)]
    path(d,trace,1,ink,25)
    path(d,trace,1,white,18)
    p=path(d,trace,flow,orange,20)
    for x,y,when in [(1079,783,.311),(1217,495,.571),(1387,747,.829)]:
        dot(d,x,y,22,white,ink,4)
        dot(d,x,y,10,orange if flow>=when else gray)
    if 0<flow<1:
        dot(d,*p,24,white,orange,6)
        dot(d,*p,11,orange)
        dot(d,*p,39,None,orange,2)
    for xx in [391,1045]:
        for i in range(3):
            x=xx+i*20
            line(d,[(x-9,563),(x+3,578),(x-9,593)],orange if (v if xx<500 else flow) else gray,4)

def make(name):
    if name=='pixel-quest':return pixel_scene()
    if name=='ink':bg,paint=comic_bg,comic
    elif name=='clean-info':bg,paint=info_bg,info
    elif name=='soft-flat':bg,paint=flat_bg,flat
    else:bg,paint=plate_bg,plate
    still=bg()
    def token_print(im,t):
        if t>=1.25:return
        q=min(1,t/1.04)
        cx,cy=coin_arc(t,308,773,568,352,157)
        rx=round(18+62*abs(cos(6*q)))
        tile=Image.new('RGBA',(200,180))
        d=ImageDraw.Draw(tile)
        x,y=96,90
        dot(d,x+9,y,rx,UMBER,ry=83)
        dot(d,x,y,rx,PAPER,UMBER,5,83)
        for j in range(39):
            a=pi*j*2/39
            line(d,[(x+rx*.78*cos(a),y+65*sin(a)),(x+rx*.88*cos(a),y+73*sin(a))],UMBER,2)
        dot(d,x,y,rx*.714,None,UMBER,3,59)
        if rx>38:star(d,x,y,35,BRICK,8,pi*q,.42)
        if t>.89:
            cut=max(0,min(180,round(362-cy+90)))
            if not cut:return
            tile=tile.crop((0,0,200,cut))
        im.paste(tile,(round(cx-x),round(cy-y)),tile)
    def paint_frame(n):
        im=still.copy()
        paint(ImageDraw.Draw(im),n/30.)
        if name=='vintage-engraving':token_print(im,n/30.)
        return im.tobytes()
    return paint_frame



def pixel_scene():
    """Native 320x180 artwork with separate skyline, water, rooftop and actors."""
    dark='#161433'; shade='#2a2954'; jade='#83f5d5';pink='#ff837d';white='#fff0c9';gold='#ffbc58'
    mid='#51437b';cyan='#5cbad4'; shadow='#382b62'
    sky=Image.new('RGB',(320,180))
    d=ImageDraw.Draw(sky)
    rng=random.Random(185)
    for y in range(180):
        if y<50:c=mix('#171742','#6d4f9b',int(y/4)*4/50)
        elif y<114:c=mix('#6d4f9b','#ff8d80',int((y-50)/3)*3/64)
        else:c=mix('#9a578a','#242445',(y-114)/65)
        line(d,[(0,y),(320,y)],c)
    dot(d,225,78,33,'#ffe9aa')
    for y in [75,80,85,90,96,102]:
        line(d,[(191,y),(260,y)],mix('#ffbf89','#ee7d87',(y-75)/28),1+(y-75)//10)
    stars=[(rng.randint(1,318),rng.randint(2,64),rng.random()) for _ in range(87)]
    horizons=[]
    for depth,(color,top) in enumerate([('#965689',92),('#584277',103),('#362e62',117)]):
        layer=Image.new('RGBA',(410,145))
        g=ImageDraw.Draw(layer)
        x=0
        while x<410:
            w=rng.randint(9,22)
            y=top-rng.randint(0,29)
            box(g,x,y,w,143-y,0,color)
            if rng.randrange(3):
                h=rng.randint(2,9)
                box(g,x+3,y-h,w-6,h,0,color)
                line(g,[(x+w//2,y-h),(x+w//2,y-h-6)],color)
                dot(g,x+w//2,y-h-6,1,pink)
            for i in range(x+2,x+w-1,4):
                for j in range(y+3,138,5):
                    if rng.random()<.34:
                        line(g,[(i,j),(i+1,j)],rng.choice([gold,'#db82a4','#7473ad',cyan]))
            x+=w+1
        horizons.append(layer)
    pix={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],
         '/':['001','001','010','100','100']}
    def frame(n):
        t=n/30
        im=sky.copy()
        d=ImageDraw.Draw(im)
        flow=smooth(t,1.39,3.56)
        on=smooth(t,3.42,3.7)
        for x,y,p in stars:
            if sin(3*t+31*p)>.72:
                line(d,[(x-1,y),(x+1,y)],'#ae95db')
                line(d,[(x,y-1),(x,y+1)],'#ae95db')
            d.point((x,y),white if p>.57 else '#9189ca')
        for j in range(9):
            x=round(((j*73+t*(5+j*.5))%432)-60);y=37+(j*19)%39
            box(d,x,y,37,1,0,'#d0749d')
            box(d,x+6,y-2,24,2,0,'#d0749d')
            line(d,[(x+14,y-3),(x+24,y-3)],'#f193a8')
        for i,layer in enumerate(horizons):
            im.paste(layer,(-round((i+1)*t*2.84),0),layer)
        # Articulated rooftop bridge with a power duct.
        box(d,0,141,321,39,0,dark)
        box(d,0,141,321,3,0,'#9e81be')
        box(d,0,145,321,3,0,mid)
        for x in range(-5,330,27):
            box(d,x,151,24,10,1,shade)
            box(d,x+1,152,21,1,0,mid)
            box(d,x+10,164,24,10,1,shade)
            box(d,x+11,165,20,1,0,mid)
        for x in (5,300):
            line(d,[(x,92),(x,140)],dark,4)
            line(d,[(x-8,94),(x+8,94)],dark,2)
            for i in range(2): dot(d,x-5+i*10,92,1,cyan)
        for k in range(2):
            line(d,[(x,round(95+k*9+20*sin((x-4)*pi/296))) for x in range(320)],dark)
        box(d,20,18,77,18,2,dark)
        for i in range(3):
            x=27+12*i
            poly(d,[(x,32),(x-5,27),(x-5,24),(x-2,23),(x,25),(x+2,23),(x+5,24),(x+5,27)],pink)
            line(d,[(x-4,25),(x-3,25)],white)
        for j,code in enumerate('1/1' if on else '0/1'):
            for v,row in enumerate(pix[code]):
                for u,val in enumerate(row):
                    if val=='1':box(d,64+9*j+2*u,22+2*v,1,1,0,white if not on else jade)
        # Gold token, launched with a flash from the pad.
        box(d,34,131,35,9,2,dark)
        box(d,37,129,29,6,1,gold)
        line(d,[(39,130),(64,130)],white)
        if t<1.35:
            for i in range(5):
                q=max(0,min(1,(t-i*.049)/1.071))
                x=round(51+82*q)
                y=round(116-47*q-172*q*(1-q)+max(0,t-1.07)*119)
                if not i:ox,oy=x,y
                elif t<1:dot(d,x,y,3-i*.5,gold)
            rx=round(3+8*abs(cos(t*6)))
            dot(d,ox,oy,rx+2,dark,ry=14)
            dot(d,ox,oy,rx,gold,ry=12)
            dot(d,ox,oy,rx-1,None,white,1,10)
            box(d,ox-1,oy-6,2,12,0,'#d56d53')
            if rx>6:star(d,ox-rx+1,oy-8,5,white)
        # Eight-bit relay with braces, a flapping antenna and blinking bars.
        a=round(4*sin(max(0,t-1.21)*23)*exp(-max(0,t-1.21)*5))
        box(d,94,68+a,78,73-a,6,dark)
        box(d,98,71+a,70,64-a,4,mid)
        box(d,100,72+a,66,59-a,3,'#9285c4')
        line(d,[(103,73+a),(164,73+a)],white,2)
        box(d,112,67+a,42,6,1,dark)
        line(d,[(113,73+a),(152,73+a)],pink)
        box(d,104,80+a,58,32,3,dark)
        box(d,107,83+a,52,26,2,shade)
        for i in range(10):
            h=round(2+smooth(t,1.22,1.46)*(4+13*(.5+.5*sin(7*t+i*.751))))
            box(d,109+i*5,107+a-h,2,h,0,jade if i<8 else gold)
        for i in range(3):
            line(d,[(106,118+i*4),(128,118+i*4)],shade,2)
            dot(d,139+i*9,122,3,dark)
            dot(d,139+i*9,122,2,jade if t>1.26+i*.12 else pink)
        for x in [100,157]:box(d,x,134,9,6,0,dark)
        # Beacon and travelled signal.
        x=252
        box(d,x-18,128,36,12,2,dark)
        box(d,x-15,130,30,4,0,mid)
        box(d,x-9,91,18,39,0,dark)
        box(d,x-5,95,4,34,0,'#736594')
        circuit=[(135,134),(135,147),(196,147),(207,136),(252,136),(252,110)]
        path(d,circuit,1,dark,7)
        path(d,circuit,1,mid,3)
        p=path(d,circuit,flow,jade,3)
        if 0<flow<1:star(d,*p,7,white)
        if on:
            for rr,fac in [(39,.09),(33,.18),(27,.35)]:
                m=Image.new('RGBA',(320,180))
                dot(ImageDraw.Draw(m),x,74,rr+round(sin(7*t)),(255,183,59,round(255*fac*on)))
                im.paste(m,(0,0),m)
        dot(d,x,74,21,dark,ry=23)
        dot(d,x,73,18,mix('#9283c0','#ffe589',on),ry=20)
        line(d,[(x-12,66),(x-7,61),(x-3,61)],white,3)
        line(d,[(x-4,93),(x-8,70),(x,79),(x+8,70),(x+5,93)],'#fffbe2' if on else shadow,2)
        box(d,x-13,91,26,15,1,dark)
        for j in range(3):line(d,[(x-10,94+j*4),(x+10,94+j*4)],gold if on else mid,2)
        if on:
            for j in range(9):
                a=pi*(.83+.17*j)
                line(d,[ray(x,73,28,a),ray(x,73,28+on*(6+sin(t*9+2*j)*2),a)],gold,2)
            for j in range(5):
                star(d,223+13*j,38-12*on+sin(j*17+t*3)*5,2+abs(2*cos(j+t*5)),white)
        # Observer cat follows the spark, then jumps on contact.
        x=192; y=139-round(11*max(0,sin(pi*min(1,max(0,(t-3.48)/.52)))))
        line(d,[(x-7,y-3),(x-13,y-5),(x-15,y-12+round(2*sin(5*t)))],dark,3)
        dot(d,x,y-7,8,dark)
        box(d,x-8,y-20,16,12,2,dark)
        for s in [-1,1]:
            poly(d,[(x+s*8,y-18),(x+s*8,y-24),(x+s*2,y-19)],dark)
            dot(d,x+s*4+round(2*flow),y-15,1,gold)
        line(d,[(x-4,y-8),(x+5,y-8)],pink,2)
        return im.resize((W,H),Image.Resampling.NEAREST).tobytes()
    return frame



def flat_bg():
    bg=Image.new('RGB',(W,H),'#fce3b8')
    d=ImageDraw.Draw(bg)
    dot(d,1104,339,174,'#ffb17d')
    for i in range(4):
        dot(d,i*670,616,548,'#eaa19e',ry=175+68*(i%2))
        dot(d,167+i*590,640,454,'#b88dad',ry=144+46*(i%2))
    box(d,0,608,W,410,0,'#73c2bf')
    for x,y in [(92,583),(1145,588),(1690,584)]:
        box(d,x,y-69,54,74,0,'#fff3ca')
        poly(d,[(x-10,y-69),(x+27,y-107),(x+64,y-69)],'#945072')
        box(d,x+18,y-35,16,24,8,'#986d90')
        dot(d,x+88,y-16,18,'#5b7491',ry=67)
        dot(d,x+119,y-7,13,'#5b7491',ry=43)
    dot(d,196,625,342,'#5e94a3',ry=39)
    dot(d,1197,620,269,'#5e94a3',ry=34)
    dot(d,1730,619,253,'#5e94a3',ry=31)
    return bg

def flat(d,t):
    b='#48385b';teal='#298a87';cream='#fff7dc';red='#ee6f60';pink='#ff9b92';yellow='#ffce57'
    flow=smooth(t,1.35,3.65)
    on=smooth(t,3.47,3.77)
    for j in range(6):
        x=((j*351+103+22*t)%2290)-180;y=102+(j*77%264)
        box(d,x,y,206,32,16,cream)
        dot(d,x+69,y,31,cream)
        dot(d,x+122,y,47,cream)
    for j in range(5):
        x=868+j*63+t*61;y=176+43*sin(j)+12*sin(t*2+j)
        line(d,[(x-17,y),(x,y+12+6*sin(t*8+j)),(x+17,y)],b,5)
    if on:
        reach=810*on
        poly(d,[(1489,349),(1489-reach,263+69*sin(4*t)),(1489-reach,464+69*sin(4*t))],'#ffe887')
        poly(d,[(1489,349),(1489+reach,245-69*sin(4*t)),(1489+reach,468-69*sin(4*t))],'#ffe887')
    for i in range(31):
        x=(283*i+41*t)%2010-100;y=658+59*sin(i*4)+5*sin(t*5+i)
        box(d,x,y,42+33*i%116,8,4,'#a7e1cb')
    x=87+t*71;y=684+7*sin(t*5)
    poly(d,[(x-70,y),(x+70,y),(x+46,y+24),(x-46,y+24)],b)
    poly(d,[(x-53,y-9),(x,y-89),(x,y-9)],cream)
    poly(d,[(x+9,y-9),(x+9,y-67),(x+56,y-9)],red)
    line(d,[(x+2,y-100),(x+2,y)],b,5)
    dot(d,1000,1038,1517,'#ffcc9e',ry=302)
    dot(d,978,948,1461,'#ffdeb0',ry=201)
    # A press, a sleeping mailbox and its lighthouse.
    dot(d,293,829,146,'#e9a37c',ry=22)
    box(d,180,770,226,59,29,teal)
    box(d,180,750,226,66,33,'#89d5ac')
    x=1501
    dot(d,x,829,251,'#e9a37c',ry=32)
    poly(d,[(x-94,440),(x+94,440),(x+166,827),(x-166,827)],cream)
    for u in [0,2]:
        a=465+u*91
        poly(d,[(x-99-u*17,a),(x+99+u*17,a),(x+116+u*17,a+91),(x-116-u*17,a+91)],red)
    box(d,x-180,797,360,38,19,b)
    box(d,x-44,703,88,94,42,b)
    box(d,x-44,761,88,36,2,b)
    dot(d,x,603,25,b)
    dot(d,x,603,14,'#91c5c4')
    if on:
        for j in range(9):
            a=pi*(.94+j*.14)
            line(d,[ray(x,337,179,a),ray(x,337,179+on*(37+12*sin(t*8+j)),a)],'#f98b55',12)
    box(d,x-112,259,224,191,22,b)
    box(d,x-93,282,186,147,12,mix('#94ced1','#fff797',on))
    dot(d,x,357,53,mix('#d8f0df','#ffce31',on))
    line(d,[(x-13,405),(x-23,349),(x,370),(x+23,349),(x+13,405)],cream,8)
    box(d,x-165,421,330,45,22,b)
    poly(d,[(x-149,261),(x,158),(x+149,261)],red)
    box(d,x-154,249,308,28,14,red)
    dot(d,x,164,26,b)
    # The mailbox reacts to impact and changes its gaze with the signal.
    h=round(37*exp(-6*max(0,t-1.15))*sin(max(t-1.15,0)*19))
    x=763
    dot(d,x,837,278,'#e9a37c',ry=36)
    for s in [-1,1]:
        box(d,x+s*124-35,736,70,104,34,b)
        box(d,x+s*141-60,787,120,61,30,b)
        dot(d,x+s*210,674+h,66,teal,ry=88)
    box(d,532,450+h,462,311-h,104,teal)
    box(d,532,424+h,462,307-h,101,'#6ed2ac')
    box(d,608,447+h,310,56,28,b)
    for j in range(4):
        tt=t-.054*(4-j)
        if 0<tt<.87:
            p=coin_arc(tt,293,763,645,462,303)
            dot(d,*p,7+4*j,'#fff5cc')
    token(d,t,293,763,645,462+h,303,yellow,b,5,True)
    box(d,583,476+h,360,96,45,'#6ed2ac')
    box(d,570,519+h,386,179,79,cream)
    for s in [-1,1]:
        x=763+s*86
        rx=x-9+20*flow
        blink=min(abs(1.23-t),abs(3.53-t))
        if blink<.09:
            box(d,x-21,600+h,42,10,5,b)
        else:
            dot(d,rx,600+h,17,b,ry=29)
            dot(d,rx+5,589+h,6,cream)
        dot(d,x+s*37,638+h,28,pink,ry=13)
    d.arc((728,586+h,798,649+h),20,160,b,11)
    if t>1.19:
        for j in range(4):
            v=smooth(t,1.19,1.64)
            star(d,705+j*58,435-v*(71+53*(j%2)),23*(1-v),red)
    pts=[(763,747),(763,899),(949,899),(1012,833),(1113,833),(1176,899),(1501,899),(1501,807)]
    path(d,pts,1,'#eaad86',37)
    path(d,pts,1,cream,22)
    p=path(d,pts,flow,red,23)
    if 0<flow<1:
        dot(d,*p,34,yellow,cream,8)
        star(d,*p,19,red)
    for j in range(4):
        x=82+j%2*1760+48*(j//2)
        for k in range(5):
            a=-2.52+.461*k+.064*sin(t*3+j)
            xx,yy=ray(x,1058,149+70*sin(k*2+j),a)
            line(d,[(x,1058),(xx,yy)],teal,24)
            dot(d,xx,yy,22,'#4ab59f',ry=38)
    for j in range(14):
        x=187+122*j;y=978+28*sin(12*j)
        dot(d,x,y,18,'#efb880',ry=8)
    if on:
        for j in range(8):
            x=1224+79*j
            y=144+76*cos(j*4.67)+14*cos(4*t+j)
            star(d,x,y,on*(18+7*cos(8*t+j)),cream)


# The etched plate uses two sets of lines clipped to every solid's silhouette.
PAPER='#f5e6c5'; UMBER='#3f2c23'; BRICK='#aa3626'; SIENNA='#9f764d'
def engrave(d,x,y,w,h,r,dense=False):
    box(d,x,y,w,h,r,PAPER,UMBER,5)
    for s in range(7,w+h-5,6):
        a=max(5,s-h+6);b=min(w-5,s-5)
        if b<a:continue
        line(d,[(x+a,y+s-a),(x+b,y+s-b)],SIENNA,1 if not dense else 2)
    for j in range(7,w-6,6):
        v=round(h*(.19+.43*(j/w)**2))
        line(d,[(x+j,y+h-v),(x+j,y+h-6)],UMBER,2)
    line(d,[(x+5,y+5),(x+w-5,y+5)],'#fffbdf',3)
    box(d,x,y,w,h,r,None,UMBER,4)

def collar(d,x,y,w,h):
    dot(d,x,y+h,w,UMBER,ry=w*.185)
    box(d,x-w,y,2*w,h,0,PAPER,UMBER,4)
    for j in range(-w+6,w-4,5):
        line(d,[(x+j,y),(x+j,y+h+w*.175*(1-(j/w)**2)**.5)],UMBER,2 if j>-w*.22 else 1)
    dot(d,x,y,w,PAPER,UMBER,4,w*.185)
    dot(d,x,y,w*.84,None,SIENNA,2,w*.142)

def plate_bg():
    bg=Image.new('RGB',(W,H),PAPER)
    d=ImageDraw.Draw(bg)
    rng=random.Random(782)
    # Guilloché border, register marks, fine fibres, ruled ground.
    for j in (34,43,58):
        box(d,j,j,W-2*j,H-2*j,1,None,UMBER,5 if j==43 else 2)
    for x in [59,W-59]:
        for y in [59,H-59]:
            for i in range(6):
                dot(d,x,y,26-i*4,None,UMBER,2)
            star(d,x,y,16,BRICK,8)
    for x in [131,1789]:
        dot(d,x,130,39,None,UMBER,3)
        for i in range(24):
            a=pi*i/12
            line(d,[ray(x,130,19,a),ray(x,130,35,a)],UMBER,2)
        star(d,x,130,14,BRICK,6)
    for x0,x1 in [(203,570),(1350,1717)]:
        line(d,[(x0,127),(x1,127)],UMBER,3)
        line(d,[(x0+36,135),(x1-36,135)],UMBER,1)
    word(d,960,124,'THE  ELECTRIC  LAMP',54,UMBER,'georgiab')
    word(d,960,182,'A  STUDY  IN  TRANSMISSION',23,SIENNA,'georgia')
    for i in range(44):
        y=828+2*i
        x=184+3*i+rng.randint(-24,24)
        line(d,[(x,y),(1764-i*2+rng.randint(-29,29),y)],UMBER,1)
    for x in range(196,1770,4):
        line(d,[(x,807),(x+74,888)],SIENNA,2)
    engrave(d,160,817,1570,58,7,True)
    engrave(d,141,795,1608,23,4)
    for x in [216,1594]:engrave(d,x,873,102,26,3,True)
    for i in range(8):
        y=790-i*12
        x=146+round(i*12.8)
        line(d,[(x,y),(1750-round(i*12.8),y)],SIENNA,1)
    line(d,[(141,795),(247,698),(1647,698),(1749,795)],UMBER,4)
    collar(d,308,698,91,31)
    collar(d,308,661,69,32)
    dot(d,308,664,45,UMBER,ry=8)
    # Transmission housing, slip rings, drive gear and isolator.
    engrave(d,531,700,524,50,9,True)
    engrave(d,557,417,467,290,8)
    engrave(d,540,408,504,26,5)
    engrave(d,569,383,450,26,3)
    engrave(d,624,356,298,31,6,True)
    box(d,652,353,240,15,6,UMBER)
    engrave(d,575,449,432,238,6)
    for x in [588,995]:
        for y in [463,672]:
            dot(d,x,y,7,PAPER,UMBER,2)
            line(d,[(x-4,y+4),(x+4,y-4)],UMBER,2)
    for x in [1115,1173,1231]:
        collar(d,x,717,32,18)
        for j in range(10):collar(d,x,706-j*10,21,8)
        dot(d,x,596,22,UMBER)
        dot(d,x-6,590,7,PAPER)
    line(d,[(1023,574),(1079,574),(1115,596),(1231,596),(1287,698),(1364,706)],UMBER,6)
    # Blown-glass bulb drawn with etched contours.
    x,y=1482,429
    collar(d,x,684,155,49)
    collar(d,x,639,115,41)
    collar(d,x,583,75,51)
    for j in range(5):collar(d,x,535+16*j,74,11)
    dot(d,x,y,158,PAPER,UMBER,6)
    dot(d,x,y,146,None,SIENNA,2)
    for j in range(28):
        r=142-3*j
        d.arc((x-r,y-r,x+r,y+r),-10+j*2,143-j*2,UMBER if j<12 else SIENNA,1 if j%4 else 2)
    for j in range(13):
        r=141-4*j
        d.arc((x-r,y-r,x+r,y+r),151+j*2,197-j,SIENNA,2)
    for j in range(5):
        r=137-4*j
        d.arc((x-r,y-r,x+r,y+r),207+j*3,247-j,'#fff9df',3)
    for k in range(-3,4):
        line(d,[(x+11*k,550),(x+8*k,577)],UMBER,2)
    line(d,[(116,925),(1804,925)],UMBER,2)
    for x,c,s in [(311,'I.','Token'),(795,'II.','Relay'),(1480,'III.','Incandescence')]:
        word(d,x-100,972,c,34,BRICK,'georgiab')
        word(d,x-48,973,s,35,UMBER,'georgiai','lm')
    word(d,157,307,'A',33,BRICK,'georgiai')
    line(d,[(175,308),(231,308),(300,435)],UMBER,2)
    word(d,1065,310,'B',33,BRICK,'georgiai')
    line(d,[(1046,311),(986,311),(898,357)],UMBER,2)
    word(d,1743,593,'C',33,BRICK,'georgiai')
    line(d,[(1723,592),(1651,592),(1593,539)],UMBER,2)
    # Dry paper grain remains locked to the printing plate.
    a=np.asarray(bg).astype('int16')
    noise=np.random.default_rng(9982).normal(0,4.2,(H,W,1)).astype('int16')
    return Image.fromarray(np.clip(a+noise,0,255).astype('uint8'))

def gear(d,x,y,r,teeth,a):
    poly(d,[ray(x,y,r*(1. if j%4 in (0,1) else .857),a+pi*j/(2*teeth)) for j in range(teeth*4)],PAPER,UMBER,4)
    dot(d,x,y,r*.719,None,UMBER,3)
    dot(d,x,y,r*.629,None,SIENNA,2)
    for j in range(6):
        rot=a+pi*j/3
        line(d,[ray(x,y,r*.2,rot),ray(x,y,r*.623,rot)],UMBER,5)
    dot(d,x,y,r*.231,PAPER,UMBER,3)
    dot(d,x,y,r*.124,UMBER)

def plate(d,t):
    v=smooth(t,1.16,1.8)
    flow=smooth(t,1.36,3.56)
    on=smooth(t,3.43,3.679)
    meter(d,696,567,99,v+.066*sin(17*t)*v*exp(-2*max(0,t-1.76)),PAPER,UMBER,5,BRICK)
    a=(t-1.18)*v
    gear(d,869,584,75,20,a)
    gear(d,940,498,45,12,-a*20/12)
    circuit=[(823,713),(823,777),(1038,777),(1075,743),(1253,743),(1291,777),(1482,777),(1482,732)]
    path(d,circuit,1,UMBER,16)
    path(d,circuit,1,PAPER,9)
    point=path(d,circuit,flow,BRICK,10)
    if 0<flow<1:
        dot(d,*point,22,PAPER,BRICK,4)
        star(d,*point,15,BRICK,7,t*4)
    for j in range(3):
        if flow>.48+.065*j:dot(d,1115+58*j,596,14,BRICK)
    x,y=1482,429
    fil=[(x-27,562),(x-61,403),(x-27,430),(x,388),(x+32,430),(x+61,403),(x+27,562)]
    if on:
        for i in range(72):
            a=i*pi/36
            if sin(a)>.677:continue
            r=163+on*(29+29*(i%3)+13*cos(9*t+i))
            line(d,[ray(x,y,168,a),ray(x,y,r,a)],BRICK if i%4==0 else UMBER,4 if i%4==0 else 2)
        line(d,fil,'#fcd286',21)
    line(d,fil,BRICK if on else UMBER,7)
    if on:
        star(d,x,y-20,22+3*sin(10*t),BRICK,8,t*.1)
