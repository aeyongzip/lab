"""Render seven independent 5 s studies. Run python -B research.py [study ...].

Requirements: Python 3.11+, Pillow 11, NumPy, FFmpeg with libx264 and Node 24.
Set FFMPEG to the executable, RESEARCH_TMP to a scratch directory, and
RESEARCH_FONTS to a directory containing NotoSansKR-VF.ttf, NotoSerifKR-VF.ttf,
consolab.ttf and arialbd.ttf. No previous videos or screenshots are inputs.
All charts, maps, documents and interfaces are illustrative.
"""
from functools import lru_cache
from pathlib import Path
import json
import math
import os
import subprocess as sp
import sys
import tempfile
import time

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont

W, H, N = 1920, 1080, 150
OUT = Path(__file__).resolve().parents[2] / 'media' / 'codex63'
OUT.mkdir(exist_ok=True, parents=True)
TMP = Path(os.getenv('RESEARCH_TMP', Path(tempfile.gettempdir()) / 'cx63-research'))
TMP.mkdir(exist_ok=True, parents=True)
FONTS = Path(os.getenv('RESEARCH_FONTS', 'C:/Windows/Fonts'))
FF = [os.getenv('FFMPEG', 'ffmpeg'), '-nostdin', '-v', 'error', '-y', '-threads', '3', '-filter_threads', '3']
ENC = ['-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-threads', '3',
       '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart']
ASSETS = {
    'ui': ('test-shadcn-ui', 116), 'curve': ('test-motion-canvas-code', 112),
    'bars': ('test-snail-skill-comparison', 34), 'cue': ('test-narration-cue', 132),
    'route': ('test-buried-river-route', 133), 'chapter': ('test-chapter-render', 87),
    'zoom': ('test-ffmpeg-zoompan', 79), 'shader': ('test-kishimisu-shader', 132),
    'terrain': ('test-buried-terrain', 90), 'robot': ('test-dan-3d-open', 87),
}


def output(k):
    return OUT / (ASSETS[k][0] + '.mp4')


def poster(k):
    path = output(k)
    raw = sp.check_output([*FF, '-i', str(path), '-vf', f'select=eq(n\\,{ASSETS[k][1]})',
                           '-frames:v', '1', '-c:v', 'rawvideo', '-threads', '1',
                           '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])
    im = Image.frombytes('RGB', (W, H), raw)
    im.resize((960, 540), Image.Resampling.LANCZOS).save(path.with_suffix('.webp'), quality=91)
    print(path.name, path.stat().st_size, 'bytes', flush=True)


def encode(path, render, count=N):
    start = time.perf_counter()
    args = [*FF, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
            '-r', '30', '-i', 'pipe:0', *ENC, str(path)]
    with sp.Popen(args, stdin=sp.PIPE) as proc:
        for i in range(count):
            frame = render(i)
            assert frame.size == (W, H) and frame.mode == 'RGB'
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('encode failed: ' + path.name)
    print(path.name, count, 'frames in', round(time.perf_counter() - start, 2), 's', flush=True)


def lerp(a, b, t):
    return a + (b-a) * t


def step(x, a=0, b=1):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def mix(a, b, q):
    return tuple(round(lerp(c, d, q)) for c, d in zip(ImageColor.getrgb(a), ImageColor.getrgb(b)))


@lru_cache(180)
def font(sz, weight, family):
    f = ImageFont.truetype(str(FONTS / {'k': 'NotoSansKR-VF.ttf', 's': 'NotoSerifKR-VF.ttf',
                                        'm': 'consolab.ttf', 'a': 'arialbd.ttf'}[family]), round(sz))
    if family in ('k', 's'):
        f.set_variation_by_axes([weight])
    return f


def txt(d, x, y, s, size, c, weight=750, anchor='lm', family='k'):
    d.text((round(x), round(y)), s, c, font(round(size), weight, family), anchor=anchor)


def disk(d, x, y, r, c, line=None, w=1):
    d.ellipse((round(x-r), round(y-r), round(x+r), round(y+r)), fill=c, outline=line, width=w)


def box(d, x, y, r, b, c, radius=12, outline=None, w=1):
    if r > x and b > y:
        d.rounded_rectangle(tuple(map(round, (x, y, r, b))), radius, c, outline, width=w)


def draw(c):
    im = Image.new('RGB', (W, H), c)
    return im, ImageDraw.Draw(im)


def pointer(d, x, y):
    p = [(0, 0), (9, 65), (25, 50), (43, 78), (56, 69), (38, 42), (62, 38)]
    d.polygon([(x+i, y+j+5) for i, j in p], '#1c1c23')
    d.polygon([(x+i, y+j) for i, j in p], 'white', '#161b33', 4)


def zoom():
    """A 3x original, 0.8 s hold, 2.5 s eased raster zoom, 1.7 s hold."""
    ink, navy, rust = '#112c42', '#3d5668', '#c54d2e'
    paper = '#f8f5e9'
    k = 3
    image = Image.new('RGB', (W*k, H*k), '#233d4b')
    d = ImageDraw.Draw(image)

    def rule(p, color=navy, w=2):
        d.line(tuple(v*k for v in p), color, w*k)

    def t(x, y, s, sz, c=ink, weight=760, anchor='lm', family='k'):
        txt(d, x*k, y*k, s, sz*k, c, weight, anchor, family)

    def rect(x, y, r, b, c):
        d.rectangle((x*k, y*k, r*k, b*k), c)

    rect(75, 58, 1845, 1022, paper)
    t(145, 147, '야간 열람실 점검표', 75, family='s')
    t(1775, 146, '시설 기록     /     가상 문서', 39, anchor='rm')
    rule((145, 240, 1775, 240), ink, 5)
    t(145, 325, '01     센서 배치', 47)
    t(1040, 325, '02     조도 측정', 47)
    rule((960, 292, 960, 910), '#cecdbf')
    x0, y0 = 155, 404
    for i in range(23):
        rule((x0+i*32, y0, x0+i*32, y0+480), '#e1dfd2', 1)
    for i in range(16):
        rule((x0, y0+i*32, x0+704, y0+i*32), '#e1dfd2', 1)
    rule((507, 852, 187, 852, 187, 436, 827, 436, 827, 852, 630, 852), ink, 7)
    for row in (493, 698):
        for col in (245, 445, 645):
            rect(col, row, col+117, row+92, '#c7d2c9')
            for h in (col+12, col+68):
                rect(h, row-15, h+37, row-6, navy)
                rect(h, row+98, h+37, row+107, navy)
    rule((190, 641, 565, 641, 565, 876), rust, 4)
    for j, (x, y) in enumerate([(190, 555), (435, 641), (568, 851)]):
        disk(d, x*k, y*k, k*38, rust if j==1 else ink, paper, 4*k)
        t(x, y, str(j+1), 40, 'white', anchor='mm', family='a')
    rect(1024, 416, 1784, 879, '#fae8ce')
    rect(1024, 416, 1035, 879, rust)
    t(1096, 490, '2번 센서   /   통로', 54)
    t(1095, 638, '18', 184, rust, family='a')
    t(1325, 669, 'lx', 97, rust, family='s')
    for r in range(51, 108, 24):
        d.arc(((1610-r)*k, (626-r)*k, (1610+r)*k, (626+r)*k), 200, 340, rust, 5*k)
    disk(d, 1610*k, 626*k, 18*k, rust)
    rule((1550, 665, 1670, 665), ink, 6)
    rule((1570, 688, 1650, 688), ink, 6)
    rule((1096, 760, 1712, 760), '#c8b79f')
    t(1096, 811, '소등 직전     ·     가상 측정값', 36, weight=580)
    rule((145, 931, 1775, 931), ink, 3)
    doc = TMP / 'sensor.png'
    image.save(doc)
    u = 'clip((on-24)/75,0,1)'
    q = f'({u}*{u}*(3-2*{u}))'
    # Pan towards the center of the highlighted box. Use planar 4:4:4
    # throughout the zoom so centering is rounded to a single source pixel.
    vf = (f"format=yuv444p,zoompan=z='1+1.15*{q}':x='iw/2+1332*{q}-iw/zoom/2':"
          f"y='ih/2+321*{q}-ih/zoom/2':s=1920x1080:d=150:fps=30,setsar=1")
    sp.run([*FF, '-i', str(doc), '-vf', vf, *ENC, str(output('zoom'))], check=True)


def chapter():
    """Copy identical outer bitstreams around a corrected middle section."""
    navy, red, mint, cream = '#14283d', '#ed5743', '#9ee4ce', '#fff8eb'

    def render(i, segment, records=3):
        bg = ['#bce6d7', '#ffce80', '#c4dcf3'][segment]
        im, d = draw(bg)
        for x in range(908, W, 50):
            for y in range(50, 920, 50):
                disk(d, x, y, 2, '#818f90')
        txt(d, 118, 130, '편집 기록   /   챕터별 렌더', 49, navy)
        txt(d, 110, 430, ('접수', f'기록 {records}건', '검수')[segment], 159, navy, 900)
        caption = ('첫 구간 재사용', '3건에서 4건으로 수정' if records==4 else '처음 기록한 수량', '끝 구간 재사용')[segment]
        box(d, 120, 607, 145, 675, red if segment==1 else navy, 4)
        txt(d, 180, 632, caption, 58, navy)
        x, y = 1250, 446
        if segment == 0:
            q = step(i, -3, 32)
            d.polygon([(960, 355), (1350, 118), (1740, 355), (1740, 736), (960, 736)], navy)
            y = 70+q*243
            box(d, 1020, y, 1680, y+403, cream, 17)
            for j in range(5):
                box(d, 1087, y+63+57*j, 1580-j%3*57, y+78+57*j, navy, 4)
            d.polygon([(960, 355), (1350, 580), (1740, 355), (1740, 736), (960, 736)], '#549f9c')
            d.polygon([(960, 736), (1350, 532), (1740, 736)], '#367d83')
            disk(d, 1350, 553, 78*step(i, 21, 38), red)
        elif segment == 1:
            for j in range(records):
                x, y = 965+79*j+120*(1-step(i, 1+j*4, 15+j*4)), 135+85*j
                box(d, x+10, y+12, x+567, y+357, '#ae784a', 18)
                box(d, x, y, x+557, y+345, cream, 18, navy, 5)
                box(d, x+36, y+35, x+190, y+99, navy, 8)
                txt(d, x+113, y+63, f'0{j+1}', 44, cream, anchor='mm', family='m')
                for m in range(4):
                    box(d, x+36, y+137+m*44, x+355-(m%2)*77, y+149+m*44, '#677c82', 5)
                for h in range(4):
                    box(d, x+410+h*24, y+261, x+420+h*24, y+304, navy, 1)
        else:
            box(d, 1042, 108, 1690, 770, navy, 48)
            box(d, 1071, 137, 1661, 741, cream, 29)
            box(d, 1240, 70, 1492, 190, navy, 26)
            for j in range(3):
                y = 309+143*j
                disk(d, 1183, y, 46, mint)
                box(d, 1265, y-13, 1566, y+13, '#b3c7c6', 9)
                a, b = step(i, j*11, 5+j*11), step(i, j*11+5, j*11+14)
                d.line((1153, y, 1153+27*a, y+26*a, 1153+27*a+53*b, y+26*a-70*b), navy, 14)
        d.rectangle((0, 853, W, H), navy)
        edges = [108, 653, 1267, 1812]
        for j, label in enumerate(['접수', '정리', '검수']):
            l, r = edges[j]+7, edges[j+1]-7
            col = '#ffbd66' if j==1 else mint
            box(d, l, 897, r, 912, '#425569', 7)
            q = min(1, max(0, (segment-j)+(i+1)/(54 if j==1 else 48)))
            box(d, l, 897, l+(r-l)*q, 912, col, 7)
            txt(d, l, 970, f'0{j+1}     {label}', 44, col if j==segment else '#acbecc')
        return im

    def part(name, step_id, records=3):
        path = TMP / (name+'.mp4')
        encode(path, lambda i: render(i, step_id, records), 54 if step_id==1 else 48)
        return path

    def concat(mid, dest):
        index = TMP / 'segments.txt'
        index.write_text(''.join(f"file '{p.name}'\n" for p in (first, mid, last)), encoding='utf-8')
        sp.run([*FF, '-f', 'concat', '-i', str(index), '-c', 'copy', '-movflags', '+faststart', str(dest)], check=True)
        data = sp.check_output([*FF, '-i', str(dest), '-f', 'framemd5', '-']).decode('ascii')
        (TMP / (dest.stem+'.framemd5')).write_text(data, encoding='ascii')
        return [s.split(',')[-1].strip() for s in data.splitlines() if s and not s.startswith('#')]

    first, old, last = part('start', 0), part('before', 1), part('finish', 2)
    before = concat(old, TMP / 'baseline.mp4')
    after = concat(part('replacement', 1, 4), output('chapter'))
    assert len(before) == len(after) == N
    changed = [i for i, (a, b) in enumerate(zip(before, after)) if a != b]
    assert changed == list(range(48, 102))
    print('Decoded MD5 changes only in frames 48..101 inclusive (zero based).', flush=True)


def run(names, renderers):
    for name in names or renderers:
        if name in ('chapter', 'zoom'):
            renderers[name]()
        else:
            encode(output(name), renderers[name])
        poster(name)


def ui(i):
    ink, accent, bg = '#181a32', '#6034f0', '#f5f4ff'
    im, d = draw(bg)
    # A note in nine strips contracts to three. The headline moves into
    # its final position before the two lines of copy rise independently.
    p = step(i, 33, 63)
    txt(d, 108, 120, '작업 노트   /   가상 기능', 44, ink, 650)
    for j in range(3):
        box(d, 113, 254+j*24, 212-j*21, 268+j*24, accent, 6)
    txt(d, 91, lerp(550, 389, p), '압축', lerp(370, 106, p), ink, 900)
    for j, text in enumerate(['긴 작업 기록을', '세 줄로 줄입니다.']):
        q = step(i, 56+j*7, 81+j*7)
        if q:
            txt(d, 101, 582+125*j+67*(1-q), text, 101, mix(bg, ink if j==0 else accent, q), 840)
    x = 1057
    for j in reversed(range(4)):
        box(d, x+j*14, 154+j*17, 1740+j*14, 909+j*17,
            ['#ffffff', '#cec8fe', '#ddd9fc', '#e8e5fe'][j], 44)
    for j in range(3):
        disk(d, x+70+34*j, 222, 10, '#ddd9f9' if j else accent)
    d.line((x+56, 276, 1685, 276), '#e5e6f2', 3)
    for j in range(9):
        a, b = divmod(j, 3)
        q = step(i, 22+a*13, 60+a*13)
        y = lerp(337+59*j, 365+112*a, q)
        length = lerp([515, 394, 479, 488, 375, 543, 437, 501, 392][j], [434, 362, 409][a], q)
        start = lerp(x+63, x+135, q)
        color = mix('#2f3350' if not b else '#bec0d6', accent, q)
        box(d, start, y, start+length, y+22+10*q, color, 11)
        if b==0 and q>.8:
            disk(d, x+87, y+15, 20*step(q, .8, 1), accent)
    q = step(i, 85, 104)
    if q:
        box(d, x+61, 738, 1664, 837, mix('#ffffff', bg, q), 21)
        txt(d, 1363, 781, '9줄    →    3줄', 51, mix('#ffffff', accent, q), 800, 'mm')
    box(d, 110, 912, 730, 922, '#d9d8ee', 5)
    box(d, 110, 912, 110+620*step(i, -3, 108), 922, accent, 5)
    return im


def bars(i):
    bg, ink, active = '#121d28', '#f8f6ea', '#cbfc71'
    im, d = draw(bg)
    heights = [.49, .67, .83, 1, .87, .69, .56]
    q = step(i, 44, 69)
    txt(d, 95, 112, '같은 막대, 다른 순서', 88, ink, 850)
    if i>44:
        txt(d, 1815, 131, '0.23초 간격', 53, mix(bg, active, q), anchor='rm')
    for j, name in [(0, '동시에'), (2, '가운데부터'), (1, '왼쪽부터')]:
        accent = ['#c4b3fe', active, '#ffab85'][j]
        x = 94+592*j+((j-1)*720*q if j!=1 else -592*q)
        width = 548+(1184*q if j==1 else 0)
        if x+width<0 or x>W:
            continue
        picked = j==1 and i>=34
        box(d, x, 253, x+width, 979, '#263930' if picked else '#202c38', 36,
            active if picked else '#42505b', 6 if picked else 2)
        txt(d, x+50, 335, name, 57, accent)
        if picked:
            disk(d, x+width-76, 338, 33, active)
            d.line((x+width-93, 337, x+width-79, 349, x+width-57, 325), bg, 8)
        for k, h in enumerate(heights):
            order = [1, k+1, abs(k-3)+1][j]
            offset = (width-91)/7
            cx = x+45+(k+.5)*offset
            progress = 1
            if j==1:
                progress = 1-step(i, 59, 73)+step(i, 77+k*7, 95+k*7)
            half = offset*.35
            box(d, cx-half, 827-374*h, cx+half, 827, '#435048' if picked else '#33414b', 15)
            box(d, cx-half, 827-max(8, 374*h*progress), cx+half, 827, accent, 15)
            txt(d, cx, 900, str(order), 45, accent if progress>.05 else '#83998c', anchor='mm', family='m')
    if i<48:
        p = step(i, 0, 34)
        pointer(d, 1400-p*275, 722-337*p+12*step(i, 34, 39))
    return im


@lru_cache(None)
def positions():
    js = """const distance = 400;
const progress = t => 1 - (1 - t) ** 3;
const x = t => distance * progress(t);
console.log(JSON.stringify(Array.from({length:241}, (_, i) => x(i/240))));"""
    version = sp.check_output(['node', '--version'], text=True).strip()
    data = json.loads(sp.check_output(['node', '-e', js]))
    assert data[120] == 350 and data[240] == 400
    print('Node', version, 't=0.5', data[120], 'px', flush=True)
    return js.splitlines()[:3], data


def curve(i):
    code, data = positions()
    bg, paper, orange, dull = '#161526', '#faf6e9', '#ff986d', '#b9b6d8'
    im, d = draw(bg)
    txt(d, 102, 117, '등속에서 감속으로', 88, paper, 860)
    txt(d, 1814, 122, '이동 거리    400 px', 49, dull, anchor='rm')
    box(d, 98, 256, 1080, 716, '#24243b', 31)
    for j in range(3):
        disk(d, 170+j*39, 320, 11, [orange, '#ffdb90', '#94dfaf'][j])
    txt(d, 1010, 320, 'Node.js 24', 35, dull, anchor='rm', family='m')
    q = step(i, 12, 34)
    box(d, 132, 482, 1047, 562, mix('#24243b', '#59342f', q), 11)
    for j, line in enumerate(code):
        if j==1 and i<34:
            line = 'const progress = t => t;'
        txt(d, 154, 424+j*99, line, 40, orange if j==1 else paper, family='m')
    x0, y0, size, ht = 1184, 701, 611, 413
    for j in range(5):
        d.line((x0, y0-j*ht/4, x0+size, y0-j*ht/4), '#494660', 2)
        d.line((x0+j*size/4, y0-ht, x0+j*size/4, y0), '#494660', 2)
    d.line((x0, y0, x0+size, y0-ht), dull, 5)
    idx = round(240*step(i, 43, 106))
    pts = [(x0+size*j/240, y0-ht*v/400) for j, v in enumerate(data[:idx+1])]
    if len(pts)>1:
        d.line(pts, orange, 10, joint='curve')
    x, y = pts[-1]
    d.line((x, y, x, y0), orange, 2)
    disk(d, x, y, 15, orange, paper, 3)
    left = 337
    for j, (c, label, amt) in enumerate([(dull, '등속', idx/240), (orange, '감속', data[idx]/400)]):
        y = 815+121*j
        txt(d, 108, y, label, 52, c)
        d.line((left, y, 1040, y), '#4c4b62', 12)
        box(d, left-5, y-7, left+703*amt, y+7, c, 7)
        disk(d, left+703*amt, y, 24, c, paper, 4)
    if idx>=120:
        x = x0+size/2
        y = y0-ht*data[120]/400
        disk(d, x, y, 15, paper, orange, 5)
        d.line((x, y+15, x, y0), orange, 4)
        txt(d, x0, 820, '시간 50%에 이동 거리', 49, paper)
        txt(d, x0, 936, f'{data[120]/4:g}%   ·   {data[120]} px', 62, orange, 860)
    else:
        txt(d, x0, 855, '진행률 함수 한 줄 수정' if i<43 else '실행 중', 49, orange)
    return im


def cue(i):
    bg, ink, sea, orange = '#faf7ef', '#122735', '#007668', '#c14424'
    im, d = draw(bg)
    txt(d, 104, 104, '대기 시간이 얼마나 줄었을까?', 82, ink, 840)
    txt(d, 1814, 111, '가상 자료   /   무음', 41, '#536375', anchor='rm')
    a, b = 355, 1561
    for j in (0, 5, 10, 15):
        y = 714-32*j
        d.line((249, y, 1700, y), '#cad3cd', 3)
        txt(d, 200, y, f'{j}분', 37, '#617679', anchor='rm')
    for j, (x, day) in enumerate([(a, '월요일'), (b, '금요일')]):
        txt(d, x, 775, day, 50, ink, anchor='mm')
    q = step(i, 33, 88)
    x, y = lerp(a, b, q), lerp(330, 490, q)
    if q:
        d.polygon([(a, 330), (x, y), (x, 713), (a, 713)], '#d7eae1')
        d.line((a, 330, x, y), sea, 14)
    for j, (xx, yy, n, col) in enumerate([(a, 330, 12, sea), (b, 490, 7, orange)]):
        t = step(i, 0 if j==0 else 88, 10 if j==0 else 97)
        if i>=88*j:
            disk(d, xx, yy, 38-14*t, col, bg, 6)
            txt(d, xx, yy-90, f'{n}분', 85, col, 900, 'mm')
    if i>=93:
        txt(d, 944, 574, '5분 감소', 81, sea, 900, 'mm')
    if 0<q<1:
        disk(d, x, y, 20, sea, bg, 4)
    d.rectangle((0, 868, W, H), ink)
    text = '월요일에는 12분 걸렸습니다.' if i<88 else '금요일에는 7분으로 줄었습니다.'
    txt(d, 103, 964, '문장 큐', 48, '#8ad9c6' if i<88 else '#ffaf90')
    txt(d, 408, 956, text, 67, bg)
    d.rectangle((0, 1065, W*(i+1)/150, H), '#8ad9c6' if i<88 else '#ffaf90')
    return im


@lru_cache(None)
def watershed():
    """Analytic shaded relief, contour lines, tidal flats and tributaries."""
    y, x = np.mgrid[:H, :W].astype(np.float32)
    wave = 90*np.sin(x/153+.5)+53*np.sin(x/73+.4)
    river = 312+.256*x-wave
    coast = 1528+117*np.sin(y/155)+44*np.cos(y/53)+17*np.sin(y/20)
    h = np.abs(y-river)/500
    h *= (1+.38*np.sin(x/111+y/92)+.18*np.sin(x/53-y/147)+.13*np.sin(x/31+y/44))
    h += .018*np.sin(x/13)*np.sin(y/23)+.004*np.sin(x/7+y/4)
    h = np.minimum(h, (coast-x)/300)
    rng = np.random.default_rng(842)
    c = lambda v: np.array(ImageColor.getrgb(v), dtype=np.float32)
    field = c('#f3dbab') + np.minimum(1, h.clip(0)*1.4)[:, :, None]*(c('#658e66')-c('#f3dbab'))
    relief = np.clip(np.gradient(h, axis=0)*3100, -33, 38)
    field += relief[:, :, None]
    field -= (np.mod(h, .095)<.005)[:, :, None]*21
    sea = np.clip((x-coast)/342, 0, 1)
    water = c('#79b6b8')+sea[:, :, None]*(c('#257589')-c('#79b6b8'))
    water += (np.mod(x-coast, 58)<3)[:, :, None]*24
    field = np.where((x>coast)[:, :, None], water, field)
    field += rng.normal(0, 3.3, (H, W, 1))
    im = Image.fromarray(field.clip(0, 255).astype('uint8'))
    d = ImageDraw.Draw(im)
    pts = np.column_stack((np.arange(W), river[0])).astype('int32')
    for j in (338, 592, 988, 1250, 1420):
        for s in (-1, 1):
            d.line([(j-1.2*v+30*math.sin(v/42), pts[j, 1]+s*v) for v in range(600)], '#6ca9a7', 5)
    for j in range(0, 1780, 15):
        r = 14+int(j/53)
        d.line([tuple(p) for p in pts[j:j+20]], '#468994', 2*r)
        disk(d, *pts[j], r, '#468994')
    for j in range(1570, 1870, 80):
        for m in (157, 333, 879):
            if j>coast[m, 0]+42:
                d.line([(j+s, m+4*math.sin(s/5)) for s in range(43)], '#afd1c3', 3)
    txt(d, 85, 72, '가상 유역도', 46, '#203c38', 850, family='s')
    txt(d, 1835, 81, 'N', 43, 'white', anchor='mm', family='a')
    d.polygon([(1835, 112), (1810, 203), (1835, 178), (1860, 203)], 'white')
    return im, [tuple(p) for p in pts]


def route(i):
    base, pts = watershed()
    im = base.copy()
    d = ImageDraw.Draw(im)
    start, mid, end = 223, 869, 1535
    x = round(start+(mid-start)*step(i, 4, 55)+(end-mid)*step(i, 66, 122))
    if x>start:
        d.line(pts[start:x+1], '#fff6d8', 21)
        d.line(pts[start:x+1], '#c43c26', 12)
    for j, (name, pos, t) in enumerate([('솔샘', start, 0), ('갈대문', mid, 55), ('별개펄', end, 122)]):
        if i<t:
            continue
        cx, cy = pts[pos]
        y = cy+155 if j==0 else cy-155
        d.line((cx, cy, cx, y), '#143e3f', 5)
        half = 114 if j==0 else 151
        box(d, cx-half+4, y-51, cx+half+4, y+73, '#615f49', 17)
        box(d, cx-half, y-62, cx+half, y+62, '#153f40', 17)
        txt(d, cx, y-6, name, 68, '#fff9dd', 830, 'mm')
        disk(d, cx, cy, 27, '#fff7d6', '#153f40', 5)
        disk(d, cx, cy, 11, '#c43c26')
    if i<122:
        disk(d, *pts[x], 23, '#d23826', '#fff8e4', 5)
    q = step(i, 122, 143)
    if 0<q<1:
        disk(d, *pts[end], 28+45*q, None, '#fff8e4', 5)
    box(d, 82, 898, 757, 1008, '#fff5de', 13)
    txt(d, 117, 945, '발원지에서 갯벌까지', 55, '#183e3b', 780, family='s')
    return im


if __name__ == '__main__':
    run(sys.argv[1:], {'ui': ui, 'curve': curve, 'bars': bars, 'cue': cue, 'route': route,
                       'zoom': zoom, 'chapter': chapter})
