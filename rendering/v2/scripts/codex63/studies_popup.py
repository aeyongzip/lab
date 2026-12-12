"""Three original popup scenes of a fictional diversion. Run with python -B."""
from studies import (W,H,K,S,A,C,rgb,draw,ease,step,pop,mix,txt,circ,ln,poly,grad,
                     grain,curve,portion,deliver,pi,tau,cos,sin,exp,atan2,
                     random,np,Image,ImageFilter)
from studies import terrain_profile

def star(d,x,y,n,r,short,ink,light):
    for i in range(n):
        a=i*tau/n
        v=r if i%2==0 else r*.59
        p=(x+v*cos(a),y+v*sin(a))
        p0=(x+short*cos(a-pi/n),y+short*sin(a-pi/n))
        p1=(x+short*cos(a+pi/n),y+short*sin(a+pi/n))
        poly(d,[(x,y),p0,p],ink)
        poly(d,[(x,y),p,p1],light,ink,2)

def map_popup():
    ink='#32291f'
    red='#af331e'
    cream='#fff3cf'
    teal='#005459'
    ochre='#b78447'
    land='#dcb779'
    rng=random.Random(817)
    sea=grad(W,H,[(0,'#78b7b7'),(.44,'#a2ccc2'),(1,'#79b3b2')])
    d=draw(sea)
    for x,y in [(1452,917),(235,187),(1759,224),(80,654)]:
        for i in range(16):
            ln(d,[(x,y),(x+2800*cos(i*pi/8),y+2800*sin(i*pi/8))],'#8bb9ac',2)
    for _ in range(630):
        x=rng.randint(-20,W)
        y=rng.randint(0,H)
        ln(d,[(x,y),(x+rng.randint(8,46),y-1)],rng.choice(['#a6d0c3','#78aba2']),2)
    # Cartographic stippling, engraved coast hachures, and small port blocks.
    coastlines=[([(-40,642),(75,562),(148,557),(222,459),(346,432),(406,345),(501,385),
                  (526,345),(695,318),(761,204),(844,237),(941,154),(947,95),(1107,-40)],[(-40,-40)]),
                ([(1950,261),(1844,373),(1870,518),(1765,558),(1721,648),(1681,655),(1680,716),
                 (1562,767),(1523,909),(1450,951),(1481,1160)],[(2000,1150)])]
    for points,corners in coastlines:
        p=terrain_profile(points,rng,.056) if points[0][0]<0 else [
            (x,y) for y,x in terrain_profile([(b,a) for a,b in points],rng,.042)]
        for i in range(7,0,-1):
            dx,dy=(i*7,i*8) if len(points)>12 else (-i*10,-i*5)
            ln(d,[(x+dx,y+dy) for x,y in p],'#60998e' if i%3==0 else '#86afa0',2)
        poly(d,p+corners,'#daae75',ink,5)
        mask=Image.new('L',(W,H))
        poly(draw(mask),p+corners,255)
        hills=Image.new('RGB',(W,H),'#e6c88d')
        u=draw(hills)
        for _ in range(7500):
            x,y=rng.randrange(W),rng.randrange(H)
            if not mask.getpixel((x,y)):continue
            v=rng.randint(5,14)
            ln(u,[(x,y),(x+v,y-v*.6)],rng.choice(['#d7b573','#dec084','#cdad72']),2)
        for y in range(45,1200,61):
            for x in range(-51,2110,70):
                xx=x+rng.randint(-24,25)
                if not (1<xx<W-1 and 0<y<H and mask.getpixel((xx,y))) or rng.random()<.46:continue
                h=rng.randint(30,87)
                p0=xx+rng.uniform(-8,7)
                p=[(xx-h*.86,y),(p0,y-h),(xx+h*.77,y)]
                poly(u,p,'#b49f6b')
                poly(u,[p[0],p[1],(xx-h*.12,y)],'#f0d99c')
                ln(u,p,'#79633e',3)
                for k in range(6):
                    ln(u,[(p0+h*.089*k,y-h+h*.122*k),(xx+h*(.03+.09*k),y-h*.18)],'#887948',2)
        sea.paste(hills,(0,0),mask)
        ln(d,p,'#514830',4)
        ln(d,[(x-4,y-7) for x,y in p],cream,3)
    for x,y,fac in [(741,202,1),(1711,690,-1)]:
        for j in [0,1,2]:
            xx=x+fac*j*24
            ln(d,[(xx,y),(xx+fac*24,y+fac*38)],ink,6)
        for i in range(19):
            u=x-fac*rng.randint(14,113)
            v=y-fac*rng.randint(0,70)
            d.rectangle((u,v,u+14,v+13),cream,ink,2)
            poly(d,[(u-2,v),(u+7,v-12),(u+16,v)],red,ink,2)
    # Compass.
    x,y=1163,876
    for radius,width in [(122,2),(102,4),(83,2)]:circ(d,x,y,radius,None,teal,width)
    for i in range(64):
        a=tau*i/64
        ln(d,[(x+r*cos(a),y+r*sin(a)) for r in [106,119]],teal,4 if i%4==0 else 1)
    star(d,x,y,16,136,29,teal,cream)
    circ(d,x,y,12,cream,teal,4)
    txt(d,x,y-159,'N',29,teal,face='timesbd.ttf')
    # Port names stay where they are while the vessel changes course.
    for x,y,name,col in [(533,110,'물결항',ink),(1702,879,'솔곶항',teal)]:
        d.rectangle((x-173,y-65,x+173,y+66),cream,col,5)
        d.rectangle((x-165,y-57,x+165,y+58),None,col,2)
        txt(d,x,y-2,name,80,col,face=S,w=900)
    for w,c in [(36,ink),(29,'#b27d45'),(21,cream),(14,ink)]:
        d.rectangle((w,w,W-w,H-w),None,c,5)
    for i in range(4):
        a,b=(53,53) if i==0 else [(1867,53),(1867,1027),(53,1027)][i-1]
        star(d,a,b,8,31,9,ink,cream)
    txt(d,83,998,'가상 항해도',43,ink,'l',S,800,3,cream)
    sea=grain(sea,8)
    # Letter with a deckled lower edge.
    notice=Image.new('RGBA',(807,474))
    d=draw(notice)
    p=[(20,26),(762,26),(762,399)]+[(x,415+rng.randint(-7,7)) for x in range(760,16,-6)]
    poly(d,[(x+16,y+19) for x,y in p],'#38291872')
    poly(d,p,'#faebbf','#916d41',4)
    d.rectangle((45,50,737,388),None,'#826339',3)
    d.rectangle((51,56,731,382),None,'#826339',1)
    txt(d,389,118,'물결항 공고',60,ink,face=S)
    for u in [101,601]:ln(d,[(u,119),(u+81,119)],ochre,4)
    txt(d,389,256,'입항 중단',123,red,face=S,w=900)
    for i in [0,1]:
        ln(d,[(135,347+i*7),(646,347+i*7)],red,3)
    circ(d,688,373,67,red,'#963621',5)
    circ(d,688,373,53,red,cream,3)
    txt(d,688,371,'인',59,cream,face=S,w=800)
    notice=grain(notice,6).rotate(-3,resample=Image.Resampling.BICUBIC,expand=True)
    start=curve([(298,939),(393,829),(505,721),(556,648)])
    old=curve([(556,648),(620,522),(701,394),(781,251)])
    new=curve([(556,648),(636,594),(819,587),(1010,647),(1214,694),(1379,712),(1499,701),(1632,708)])
    ship=Image.new('RGBA',(296,261))
    d=draw(ship)
    for x,y,col in [(89,59,'#d6b176'),(147,26,cream),(202,80,'#eee3ba')]:
        ln(d,[(x,y),(x,215)],ink,5)
        poly(d,[(x,y),(x+54,y+13),(x,y+24)],red,ink,3)
        for k in range(2):
            z=y+31+48*k
            if z+33>202:continue
            poly(d,[(x-29,z),(x+27,z),(x+40,z+26),(x+36,z+44),(x-29,z+44),(x-22,z+19)],col,ink,4)
            ln(d,[(x+12,z+4),(x+20,z+24),(x+18,z+38)],ochre,2)
    poly(d,[(32,182),(81,189),(85,202),(215,202),(272,175),(236,229),(84,233)],ink)
    ln(d,[(54,196),(84,215),(227,215),(251,197)],cream,4)
    for i in range(8):circ(d,88+i*20,224,3,cream)
    def frame(t):
        im=sea.copy()
        d=draw(im)
        # Fixed old course, with a red line through the blocked harbour.
        for i in range(0,len(old)-5,8):ln(d,old[i:i+5],red,8)
        v=step(t,-.3,1.55)
        u=step(t,1.76,4.31)
        path=portion(start,v)+(portion(new,u) if u else [])
        ln(d,path,cream,25)
        ln(d,path,teal,14)
        x,y=path[-1]
        if t>.65:
            a=pop(t,.65)
            c,z=781,251
            circ(d,c,z,65*a,cream,red,10)
            for i in [1,-1]:
                ln(d,[(c-32*a,z-i*32*a),(c+32*a,z+i*32*a)],red,15)
        if t>.53:
            a=pop(t,.53,.61)
            sheet=notice.resize((max(1,round(a*notice.width)),max(1,round(a*notice.height))),Image.Resampling.BILINEAR) if a!=1 else notice
            im.paste(sheet,(1001+(notice.width-sheet.width)//2,33+(notice.height-sheet.height)//2),sheet)
        if u>.68:
            circ(d,1632,708,31+32*sin(t*6)**2,None,teal,6)
        tilt=17*(1-step(t,1.4,2.43))-5*step(t,2.5,4.35)+3*sin(6*t)
        boat=ship.rotate(tilt,resample=Image.Resampling.BICUBIC,expand=True)
        im.paste(boat,(round(x-boat.width/2),round(y-boat.height/2-80+7*cos(t*6))),boat)
        if u>.17:
            txt(d,805,824,'솔곶항으로',60,teal,face=S,w=900,stroke=3,out=cream)
            c=step(t,2.51,3.09)
            xx=666+278*c
            ln(d,[(666,891),(xx,891)],teal,6)
            poly(d,[(xx+19,891),(xx-27,874),(xx-18,891),(xx-27,908)],teal)
        return im
    return frame

SCENES={'map-document-pop-in':(map_popup,3.64)}



def stickman():
    ink='#12243c'
    cream='#fffbec'
    red='#eb432d'
    gold='#ffbe31'
    green='#118d80'
    def skies(wide):
        sky=grad(W,H,[(0,'#80d4ed'),(.75,'#d8f3e9'),(1,'#ffefc7')])
        d=draw(sky)
        circ(d,1424,338,213,'#ffe485')
        for x,y in [(-57,360),(380,390),(1582,202),(733,299),(71,125)]:
            for a,r in [(0,43),(64,77),(144,58),(208,35)]:
                circ(d,x+a,y-r*.46,r,cream)
            d.rounded_rectangle((x-68,y-15,x+270,y+38),30,cream)
        for i in range(0,1920,24):
            for j in range(8):
                circ(d,i+(j%2)*12,24*j,5-j*.6,'#a8e6ee')
        for x,y in [(839,147),(913,86),(996,161),(247,250)]:
            ln(d,curve([(x-33,y-7),(x-20,y-9),(x,y+9),(x+23,y-11),(x+40,y-11)]),ink,6)
        base=706 if wide else 773
        for j in range(2):
            q=[(x,base-75+39*j-48*sin(x*.006+j)-24*cos(x*.012)) for x in range(0,1932,12)]
            poly(d,q+[(W,H),(0,H)],['#7cc1bf','#52aaaa'][j])
        d.rectangle((0,base,W,H),'#2bafbc')
        ln(d,[(0,base),(W,base)],ink,6)
        return grain(sky,2)
    sky,sea=skies(False),skies(True)
    def boom():
        b=Image.new('RGBA',(980,770))
        d=draw(b)
        pts=[]
        for i in range(36):
            k=1 if i%2==0 else .80
            a=i*tau/36
            pts.append((490+468*k*cos(a),380+362*k*sin(a)))
        poly(d,[(x+11,y+18) for x,y in pts],ink)
        poly(d,pts,cream,ink,14)
        txt(d,489,279,'물결항',104,ink,w=900)
        txt(d,489,439,'입항 중단',128,red,w=900)
        ln(d,curve([(241,542),(436,520),(661,524),(738,540)]),ink,10)
        return b
    notice=boom()
    def sailor(d,x,y,s,t):
        shock=step(t,.28,.5)*(1-step(t,1.16,1.67))
        f=step(t,1.52,2.26)
        a=sin(t*6)*.05+1.41*(step(t,1.37,2.27)+.12*sin(step(t,1.37,2.27)*pi))
        def point(xx,yy):return (x+s*xx,y+s*yy)
        def line(p,c,n):
            pts=[point(*v) for v in p]
            ln(d,pts,c,max(1,round(n*s)))
            for aa,bb in pts:
                circ(d,aa,bb,n*s/2,c)
        def circle(xx,yy,r,c,e=None,n=1):circ(d,*point(xx,yy),r*s,c,e,max(1,round(n*s)))
        def shape(p,c,n=10):poly(d,[point(*q) for q in p],c,ink,max(1,round(n*s)))
        hx=-38-66*shock+91*f
        hy=-457-37*shock+36*f
        line([(hx,hy+101),(-25,-111),(-40,138)],ink,31)
        line([(-40,138),(-171,269)],ink,29)
        line([(-40,138),(107,280)],ink,29)
        # Neckerchief pointed leeward.
        shape([(hx-21,hy+167),(hx-165,hy+150+22*sin(t*8)),(hx-142,hy+198),(hx-207,hy+224),
               (hx-96,hy+221),(hx+23,hy+185)],red,8)
        circle(hx,hy,177,cream,ink,16)
        for i in [-1,1]:
            u,v=hx+54+i*52,hy-8
            if shock>.4:
                circle(u,v,32,'white',ink,8)
                circle(u+9,v,10,ink)
                line([(u-21,v-54),(u+11,v-64)],ink,8)
            elif 1.21<t<1.37:
                line([(u-16,v),(u+15,v-5)],ink,10)
            else:
                line([(u,v-14),(u,v+9)],ink,21)
                if f>.2:line([(u-20,v-56+12*i),(u+23,v-55-14*i)],ink,11)
        if shock>.4:circle(hx+62,hy+84,32,ink)
        else:line([(hx+9,hy+72),(hx+47,hy+84),(hx+83,hy+73),(hx+103,hy+53)],ink,10)
        line([(hx-72,hy+44),(hx-47,hy+41)],'#f1956a',15)
        # Cap physically jumps clear of the head at the warning.
        hh=hy-124-75*sin(pi*step(t,.28,.87))
        shape([(hx-141,hh+14),(hx-194,hh-91),(hx-126,hh-132),(hx+40,hh-131),
               (hx+134,hh-91),(hx+98,hh+11)],cream,14)
        shape([(hx-140,hh-21),(hx+103,hh-29),(hx+178,hh-15),(hx+125,hh+10),(hx-132,hh+19)],ink,8)
        circle(hx-18,hh-73,29,gold,ink,6)
        line([(hx-18,hh-83),(hx-18,hh-62)],ink,5)
        line([(hx-32,hh-71),(hx-18,hh-62),(hx-4,hh-71)],ink,5)
        # Turning wheel, both wrists pinned to real opposite handles.
        wx,wy=159,11
        def handle(angle,r):
            return wx+r*cos(angle),wy+r*sin(angle)
        for k in [1,-1]:
            hand=handle(a+pi*(k==1),190)
            line([(hx/2,-229),(-145 if k>0 else 186,-134 if k>0 else -263),hand],ink,27)
        for i in range(8):
            b=a+i*pi/4
            line([handle(b,21),handle(b,232)],ink,34)
            line([handle(b,21),handle(b,228)],gold if i==0 else '#bc6539',16)
        circle(wx,wy,192,None,ink,43)
        circle(wx,wy,182,None,'#d68847',24)
        circle(wx,wy,52,gold,ink,12)
        circle(wx,wy,15,ink)
        for b in [a,a+pi]:circle(*handle(b,191),34,cream,ink,10)
    def waves(d,t,j):
        base=[725,934,1002][j]
        for k in range(2):
            z=base+48*k
            pts=[(x,z+14*sin(x*.014+5*t+j)+7*sin(x*.023+3*t)) for x in range(-5,1940,7)]
            poly(d,pts+[(W,1130),(0,1130)],['#48bcc0','#158eb0','#1579a0'][j])
            ln(d,pts,'#e4ffef' if not k else '#77d6d4',9 if j else 6)
    def tower(d,x,y):
        poly(d,[(x-106,y),(x-61,y-398),(x+61,y-398),(x+106,y)],cream,ink,10)
        for h in [67,237]:
            r=99-h*.1
            poly(d,[(x-r,y-h),(x-r+10,y-h-76),(x+r-10,y-h-76),(x+r,y-h)],red,ink,8)
        d.rectangle((x-66,y-495,x+66,y-398),gold,ink,12)
        ln(d,[(x,y-493),(x,y-400)],ink,8)
        d.rounded_rectangle((x-96,y-422,x+96,y-390),12,ink)
        poly(d,[(x-92,y-490),(x,y-581),(x+92,y-490)],red,ink,10)
        circ(d,x,y-581,14,ink)
        for i in [1,-1]:
            for ang in [-.35,0,.35]:
                ln(d,[(x+i*r*cos(ang),y-454+r*sin(ang)) for r in [99,162]],ink,8)
        for i in range(9):
            r=79+18*cos(i*5)
            circ(d,x-221+i*57,y+54+36*sin(i*2),r,green,ink,9)
        d.rectangle((x-244,y+42,x+280,y+149),green)
    def frame(t):
        if t<2.46:
            im=sky.copy()
            d=draw(im)
            waves(d,t,0)
            for j in range(7):
                ln(d,[(j*348,807),(j*348,1110)],ink,18)
            ln(d,[(0,802),(W,802)],ink,31)
            ln(d,[(0,800),(W,800)],gold,11)
            sailor(d,546+25*sin(4*t),842+11*sin(5*t),1,t)
            if .27<t<1.62:
                txt(d,234,303,'!',182,red,face=A,stroke=9,out=cream)
                for k in range(3):
                    ln(d,[(191+12*k,426+k*39),(102,404+k*67)],ink,12)
            r=pop(t,.07,.57)
            if r>0:
                z=notice.resize((max(1,round(980*r)),max(1,round(770*r))),Image.Resampling.BILINEAR)
                im.paste(z,(1420-z.width//2,421-z.height//2),z)
            if t>1.45:
                for j in range(4):
                    b=1.86+j*.25+2*step(t,1.45,2.38)
                    ln(d,[(700+r*cos(b),825+r*sin(b)) for r in [271,306]],cream,11)
            return im
        im=sea.copy()
        d=draw(im)
        u=step(t,2.45,4.97)
        tower(d,1656,749)
        waves(d,t,0)
        r=pop(t,2.44,.41)
        if r>.05:
            x=round(121+295*(1-r))
            poly(d,[(x,75),(x+842,75),(x+961,186),(x+842,296),(x,296)],gold,ink,15)
            txt(d,x+437,179,'솔곶항으로!',133,ink,w=900)
        # Heading rotates from a bow-on view to a full broadside.
        yaw=step(t,2.47,3.42)*pi*.5
        s=sin(yaw)
        x=401+701*u
        y=870+18*sin(6*t)-66*u
        for j in range(4):
            i=(j+t*3.2)%4
            circ(d,x-165*s-i*46,y-255-i*47,20+i*10,cream,ink,6)
        d.rectangle((x-190*s-54,y-300,x-190*s+58,y-147),red,ink,10)
        d.rectangle((x-190*s-66,y-300,x-190*s+68,y-249),ink)
        sailor(d,x+24*s,y-207,.345,2.3+sin(t*5)*.12)
        d.rectangle((x-183,y-193,x+201,y-40),cream,ink,12)
        for j in range(4):
            circ(d,x-120+j*86,y-141,26,'#99d9f2',ink,10)
        hull=[(x-220-152*s,y-86),(x+183+227*s,y-86-27*s),(x+158+145*s,y+71),(x-155-142*s,y+71)]
        poly(d,hull,red,ink,14)
        ln(d,[(x-210-145*s,y-51),(x+172+213*s,y-55-27*s)],cream,21)
        ln(d,[(x+153*s,y-89),(x+133*s,y+57)],ink,10)
        for k in [-1,1]:
            xx=x+k*(133+137*s)
            circ(d,xx,y+13,55,ink)
            circ(d,xx,y+13,24,red)
        for j in range(10):
            q=(t*2.1+j*.1)%1
            xx=x-142-121*s-390*q
            yy=y+63-73*sin(pi*q)+19*cos(j)
            circ(d,xx,yy,42*(1-q)+6,cream)
        waves(d,t,1)
        waves(d,t,2)
        return im
    return frame
SCENES.update({'stickman-pop-in':(stickman,1.01)})



def paper_popup():
    # In book space, x runs across the gutter, y runs toward the back edge
    # and z is measured up from the page. The eye is 30 degrees above it.
    def project(x,y,z=0):
        s=2940/(2940+.8660254*y-.5*z)
        return 960+s*x,648-s*(.5*y+.8660254*z)
    def ground(points,z=0):
        return [project(x,y,z) for x,y in points]
    rng=random.Random(281)
    cream='#ffedc8'
    ivory='#fff5dc'
    ink='#132f44'
    blue='#135572'
    red='#cd3b23'
    green='#216a55'
    gold='#f8ae32'
    desk=grad(W,H,[(0,'#0c3540'),(.5,'#23636b'),(1,'#143e48')])
    d=draw(desk)
    for i in range(880):
        x,y=rng.randrange(-300,W),rng.randrange(H)
        ln(d,[(x,y),(x+rng.randint(21,484),y-rng.randint(19,22))],mix('#194950','#18414b',rng.random()),1)
    # Book and gilt title ribbons.
    def page(a,b,c):
        pg=[(-a,-b),(0,-b),(a,-b),(a,c),(0,c),(-a,c)]
        return pg
    board=page(859,476,670)
    for i in [86,62,41]:
        poly(d,ground(board,-i),'#0b222c' if i>50 else '#853a29')
    poly(d,ground(board,-35),'#b0643c',gold,4)
    poly(d,ground([(-498,-420),(-357,-438),(-370,-584),(-427,-548),(-501,-586)],-6),red)
    for i in range(13):
        z=-33+i*3.2
        for side in [-1,1]:
            pg=[(0,-445),(side*56,-446),(side*361,-453),(side*826,-453),(side*826,645),
                (side*342,645),(side*95,636),(0,621)]
            points=[project(x,y,z+(16 if x else 0)) for x,y in pg]
            poly(d,points,['#d7b785','#f9e4be','#e7c891'][i%3])
            ln(d,points[:4],'#cca673',1)
    for side in [-1,1]:
        pg=[(0,-450),(side*75,-455),(side*841,-455),(side*841,655),(side*81,653),(0,624)]
        poly(d,ground(pg,13),cream,'#8a6546',2)
        water=[(side*x,y) for x,y in [(0,-383),(777,-383),(777,569),(0,569)]]
        poly(d,ground(water,14),'#62b8ba','#d49e44',4)
        for k in range(3):
            p=[(side*777,182+k*63),(side*671,257+k*63),(side*503,240+k*63),
               (side*326,310+k*63),(side*154,333+k*63),(0,300+k*63),(0,564),(side*777,564)]
            poly(d,ground(p,15),['#bee3c9','#f0d29d','#87b672'][k])
        for j in range(98):
            x,y=rng.randint(30,709),rng.randint(-370,211)
            pts=[(side*(x+l),y+4.6*sin(l*.16)) for l in range(0,rng.randint(20,60),2)]
            ln(d,ground(pts,16),rng.choice(['#348f9e','#a0e5d4','#d3eee2']),3)
        ln(d,ground([(side*801,-403),(side*801,595),(side*58,595)],18),'#ad8047',2)
        star(d,*project(side*694,-303,16),8,38,10,ink,ivory)
    for i in range(84,-1,-1):
        x=i*.88
        a=round(153*exp(-i/18))
        c=draw(desk,'RGBA')
        for s in [1,-1]:
            ln(c,[project(x*s,y,15) for y in [-448,624]],(42,28,25,a),2)
    desk=grain(desk,4.2)

    def notice_sign():
        art=Image.new('RGBA',(1032,675))
        a=draw(art)
        poly(a,[(30,7),(999,7),(999,596),(934,663),(30,663)],ivory)
        a.rectangle((58,35,970,629),None,red,7)
        a.rectangle((72,50,957,615),None,red,3)
        for x in [110,921]:
            for y in [96,564]:circ(a,x,y,11,red)
        txt(a,514,198,'물결항',127,ink,face=S,w=900)
        ln(a,[(193,305),(835,305)],'#b1773a',5)
        star(a,514,305,8,47,10,'#b1773a',cream)
        txt(a,514,452,'입항 중단',173,red,w=900)
        poly(a,[(904,563),(1000,596),(934,663)],'#d6ac7f')
        return grain(art,3.4)
    card=notice_sign()
    label=Image.new('RGBA',(796,236))
    u=draw(label)
    poly(u,[(9,0),(790,0),(745,117),(790,232),(9,232),(58,117)],ink,cream,9)
    txt(u,398,112,'솔곶항',158,cream,w=900)
    label=grain(label,3)
    def stamp(im,img,quad):
        # Inverse homography derived from the four corners of the hinged page.
        xmin=min(x for x,y in quad)
        ymin=min(y for x,y in quad)
        mat=[]
        uv=[]
        for (x,y),(a,b) in zip(quad,[(0,0),(img.width,0),(img.width,img.height),(0,img.height)]):
            x,y=x-xmin,y-ymin
            mat.extend([[x,y,1,0,0,0,-a*x,-a*y],[0,0,0,x,y,1,-b*x,-b*y]])
            uv.extend([a,b])
        coeff=np.linalg.solve(mat,uv)
        size=(int(max(x for x,y in quad)-xmin)+2,int(max(y for x,y in quad)-ymin)+2)
        layer=img.transform(size,Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BILINEAR)
        im.paste(layer,(round(xmin),round(ymin)),layer)
    def frame(t):
        im=desk.copy()
        d=draw(im)
        shadows=draw(im,'RGBA')
        def hinge(x,y,angle,z=19):
            def xy(a,b):
                return project(x+a,y+b*cos(angle),z+b*sin(angle))
            def coords(p):
                return [xy(a,b) for a,b in p]
            def paper(p,col,edge=None,n=3):
                poly(d,coords(p),col,edge,n)
            def line(p,col,n=4):
                ln(d,coords(p),col,n)
            def shadow(p):
                q=[(x+a+b*.29*sin(angle),y+b*cos(angle)+b*.56*sin(angle)) for a,b in p]
                poly(shadows,ground(q,z),(42,31,40,65))
            return coords,paper,line,shadow
        def rectangle(x0,y0,x1,y1):
            return [(x0,y1),(x1,y1),(x1,y0),(x0,y0)]
        def sign(tex,x,y,w,h,s):
            co,p,l,sh=hinge(x,y,s*pi*.5)
            rect=rectangle(-w/2,0,w/2,h)
            sh(rect)
            p([(-w*.46,0),(w*.46,0),(w*.41,39),(-w*.41,39)],'#9d714c')
            corners=co(rect)
            poly(d,[(a+5,b+5) for a,b in corners],'#97754f')
            stamp(im,tex,corners)
        sign(card,-414,137,703,452,pop(t,-.05,1.13))
        # Printed route is progressively exposed as the ship leaves the first folio.
        move=step(t,1.27,4.14)
        rail=curve([(-529,-279),(-420,-290),(-238,-245),(-40,-115),
                    (120,-78),(225,-52),(318,-30),(403,-32)])
        plan=portion(rail,move)
        for i in range(0,len(plan)-1,9):ln(d,ground(plan[i:i+6],20),ivory,10)
        # Backdrop of folded hills.
        for j,(x,y,w,h,b) in enumerate([(225,310,209,203,1.83),(488,360,189,284,2.05),(670,350,115,181,2.3)]):
            a=pop(t,b,.76)
            co,p,l,sh=hinge(x,y,a*pi*.5)
            pts=[(-w,0),(-w+9,h*.53),(-w*.62,h*.85),(-w*.21,h),(w*.22,h),(w*.56,h*.76),(w,h*.46),(w,0)]
            sh(pts)
            p(pts,['#36795e','#539657','#225949'][j],ivory,7)
            p([(0,0),(-w*.21,h),(w*.22,h),(w*.56,h*.76),(w,h*.46),(w,0)],['#215e4c','#477a46','#173d30'][j])
            for k in range(4):
                u=-w*.59+.3*w*k
                l([(u,35),(u-8,h*.59)],'#a1c178',4)
                for n in range(3):
                    v=54+n*14
                    l([(u-21,v+25),(u-3,v),(u+16,v+22)],'#a1c178',4)
        def cottage(x,y,w,h,a,c):
            co,p,l,sh=hinge(x,y,a*pi*.5)
            face=[(-w,0),(-w,h),(0,h+64),(w,h),(w,0)]
            sh(face)
            p(face,ivory,cream,6)
            p(rectangle(w*.41,0,w,h),'#e5b87a')
            p(rectangle(-w*.74,h-15,-w*.54,h+52),c)
            p([(-w-12,h),(-4,h+81),(w+13,h),(w,h-17),(0,h+46),(-w,h-16)],c,cream,5)
            for u in [-.62,.13,.64]:
                p(rectangle(w*u-13,h-61,w*u+13,h-28),blue)
            p(rectangle(-w*.38,0,-w*.01,61),c)
        cottage(136,212,83,142,pop(t,2.18,.66),red)
        cottage(292,167,83,173,pop(t,2.45,.66),blue)
        cottage(462,162,104,134,pop(t,2.63,.66),red)
        # Foldout lighthouse with a separate fold for the roof and lantern.
        rise=pop(t,2.67,.87)
        co,p,l,sh=hinge(640,131,rise*pi/2)
        tower=[(-90,0),(-50,316),(-76,316),(-76,344),(-55,344),(-55,426),(-80,426),
                (0,491),(80,426),(55,426),(55,344),(76,344),(76,316),(50,316),(90,0)]
        sh(tower)
        p(tower,ivory,cream,9)
        for i in [36,170,280]:
            u=90-i*.126
            j=min(i+67,316)
            v=90-j*.126
            p([(-u,i),(-v,j),(v,j),(u,i)],red)
        p([(24,0),(19,316),(50,316),(90,0)],'#d9946d')
        p(rectangle(-76,315,76,344),ink)
        p(rectangle(-47,344,47,425),gold,ink,7)
        p([(-79,426),(0,491),(80,426)],red,cream,5)
        p(rectangle(-21,0,21,66),blue)
        l([(0,344),(0,424)],ink,6)
        p(rectangle(-12,228,12,267),ink)
        if t>3.4:
            for side in [-1,1]:
                e=step(t,3.41,3.89)
                p([(side*75,381),(side*(75+117*e),413),(side*(75+118*e),356)],'#ffe586')
        # Second quay, sign and boat stand at different depths.
        for j in range(3):
            co,p,l,sh=hinge(190+j*215,78,pop(t,2.69+.14*j,.62)*pi/2)
            form=[(-117,0),(-92,26),(-34,40),(24,25),(72,54),(119,0)]
            p(form,green,cream,7)
        x,y=plan[-1]
        # The hull and sail are cut as one strip on a sliding tab.
        angle=pop(t,-.44,.8)*pi/2
        co,p,l,sh=hinge(x,y,angle)
        ship=[(-162,75),(-69,75),(-69,96),(-117,96),(1,248),(76,191),(14,198),
              (14,179),(129,91),(31,91),(31,77),(174,90),(112,0),(-112,0)]
        sh(ship)
        p(ship,ivory,ivory,10)
        p([(-153,75),(48,75),(168,90),(110,0),(-108,0)],blue)
        p([(-129,36),(134,36),(108,0),(-106,0)],red)
        for k in [-92,-56,-20,16,52,88]:
            p(rectangle(k-6,48,k+6,61),cream)
        l([(0,79),(0,239)],ink,9)
        p([(8,239),(76,209),(8,200)],red)
        p([(-15,214),(-108,101),(-15,101)],ivory)
        p([(14,177),(115,96),(14,96)],gold)
        p([(-105,97),(-49,97),(-12,197)],'#efc589')
        for j,x0 in enumerate([x-98,x+61]):
            co,p,l,sh=hinge(x0,y-36,pi*.48)
            p([(-104,0),(-72,17),(-27,38),(-36,24),(0,7),(44,35),(73,48),(66,28),(95,0)],'#1688a2',ivory,5)
        sign(label,344,-321,522,154,pop(t,2.87,.82))
        return im
    return frame
SCENES.update({'paper-popup-book':(paper_popup,4.32)})
if __name__=='__main__':
    deliver(SCENES)
