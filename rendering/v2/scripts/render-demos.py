import argparse
from functools import lru_cache
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFilter, ImageFont


WIDTH, HEIGHT, FPS, SECONDS = 1280, 720, 24, 5
INK = '#f5f3fd'
SOFT = '#a6a7ba'
MINT = '#95efd0'
LILAC = '#cabaef'
FONT_DIR = Path('C:/Windows/Fonts')


@lru_cache(maxsize=None)
def font(size, face):
    filenames = {'body': 'malgun.ttf', 'bold': 'malgunbd.ttf', 'mono': 'consola.ttf'}
    return ImageFont.truetype(str(FONT_DIR / filenames[face]), size)


def label(draw, xy, value, size=24, color=INK, face='body', anchor='lt', scale=1):
    draw.text(tuple(int(coord * scale) for coord in xy), value, fill=color,
              font=font(size * scale, face), anchor=anchor)


def gradient(top, bottom, size=(WIDTH, HEIGHT)):
    image = Image.new('RGB', (1, size[1]))
    image.putdata([tuple(int(a + (b - a) * y / (size[1] - 1)) for a, b in zip(top, bottom))
                   for y in range(size[1])])
    return image.resize(size)


def smooth(value):
    value = min(1, max(0, value))
    return value * value * (3 - 2 * value)


def evidence_image():
    scale = 2
    plate = gradient((28, 28, 51), (13, 15, 28), (WIDTH * scale, HEIGHT * scale))
    draw = ImageDraw.Draw(plate)

    def box(rect, radius, fill, border=None):
        draw.rounded_rectangle(tuple(value * scale for value in rect), radius * scale,
                               fill=fill, outline=border, width=scale)

    def write(x, y, value, size=24, color=INK, face='body'):
        label(draw, (x, y), value, size, color, face, scale=scale)

    for x in range(24, WIDTH, 32):
        for y in range(20, HEIGHT, 32):
            draw.ellipse((x * scale, y * scale, x * scale + 2, y * scale + 2), fill='#35334d')
    write(75, 68, 'EDIT NOTES / 04', 20, LILAC, 'mono')
    write(75, 106, '결과를 먼저 보여주는 편집', 40, INK, 'bold')
    box((75, 187, 1205, 650), 22, '#2c2b46', '#4b4966')
    box((101, 216, 1178, 617), 14, '#f4f0e9')
    draw.line((622 * scale, 250 * scale, 622 * scale, 580 * scale), fill='#d8d0d0', width=scale)
    write(141, 254, 'PREVIEW LOG', 18, '#615c77', 'mono')
    write(141, 295, '오프닝 검토 기록', 34, '#272239', 'bold')
    for index, (time, note) in enumerate([('00:00', '질문으로 시작'), ('00:06', '기존 흐름 설명'), ('00:12', '첫 화면 교체')]):
        y = 373 + index * 63
        write(141, y, time, 21, '#615c77', 'mono')
        write(236, y, note, 22, '#373048')
        draw.line((141 * scale, (y + 39) * scale, 554 * scale, (y + 39) * scale), fill='#d8d0d0', width=scale)
    write(672, 254, 'REVIEW NOTE', 18, '#615c77', 'mono')
    write(672, 295, '시청자가 먼저 볼 장면', 31, '#272239', 'bold')
    write(672, 368, '첫 12초를 덜어내고', 25, '#423b55')
    box((664, 409, 1113, 477), 8, '#d0eddd', '#8fc7ac')
    write(684, 428, '완성 화면을 앞에 둔다', 30, '#233e3b', 'bold')
    write(672, 530, '화면 연출용 가상 메모', 18, '#615c77')
    return plate


X_POINTS = (188, 377, 566, 755, 944, 1133)
VALUES = (20, 31, 41, 35, 56, 68)


def value_y(value):
    return 569 - value * 4.16


def chart_plate():
    plate = gradient((20, 30, 40), (12, 23, 29))
    draw = ImageDraw.Draw(plate)
    label(draw, (76, 62), 'EDIT NOTES / SAMPLE DATA', 20, MINT, 'mono')
    label(draw, (76, 99), '회차를 따라 보는 변화', 42, INK, 'bold')
    label(draw, (77, 160), '회차별 지표 · 화면 연출용 가상 데이터', 23, SOFT)
    for tick in (0, 20, 40, 60, 80):
        y = int(value_y(tick))
        draw.line((161, y, 1190, y), fill='#2d4148', width=1)
        label(draw, (136, y), str(tick), 20, '#a7b9c0', 'mono', anchor='rm')
    for index, x in enumerate(X_POINTS, start=1):
        label(draw, (x, 599), f'{index:02d}', 20, '#a7b9c0', 'mono', anchor='mt')
    label(draw, (1189, 638), '회차', 18, '#a7b9c0', anchor='rt')
    return plate


def chart_frame(plate, timestamp):
    frame = plate.copy()
    draw = ImageDraw.Draw(frame)
    progress = smooth((timestamp - .25) / 3.48) * (len(VALUES) - 1)
    index = min(int(progress), len(VALUES) - 2)
    fraction = progress - index
    points = [(x, value_y(value)) for x, value in zip(X_POINTS, VALUES)]
    start, end = points[index:index + 2]
    head = tuple(a + (b - a) * fraction for a, b in zip(start, end))
    visible = points[:index + 1] + [head]
    draw.polygon([(visible[0][0], 569), *visible, (head[0], 569)], fill='#1f4347')
    draw.line(visible, fill=MINT, width=6, joint='curve')
    for x, y in visible[:-1]:
        draw.ellipse((x - 6, y - 6, x + 6, y + 6), fill=MINT)
    x, y = head
    draw.ellipse((x - 10, y - 10, x + 10, y + 10), fill=MINT, outline='#163536', width=3)
    opacity = smooth((timestamp - 3.45) / .43)
    if opacity:
        overlay = Image.new('RGBA', frame.size)
        overdraw = ImageDraw.Draw(overlay)
        overdraw.rounded_rectangle((1050, 204, 1179, 264), radius=10, fill=(165, 245, 215, int(255 * opacity)))
        label(overdraw, (1114, 234), '68', 34, (21, 45, 42, int(255 * opacity)), 'mono', anchor='mm')
        frame = Image.alpha_composite(frame.convert('RGBA'), overlay).convert('RGB')
    return frame


def ridge(points, color, extras):
    image = Image.new('RGBA', (WIDTH + 480, HEIGHT))
    draw = ImageDraw.Draw(image)
    draw.polygon([*points, (image.width, HEIGHT), (0, HEIGHT)], fill=color)
    for polygon, shade in extras:
        draw.polygon(polygon, fill=shade)
    return image


def landscape():
    sky = gradient((23, 22, 47), (107, 80, 116))
    stars = ImageDraw.Draw(sky)
    for x, y, px in [(56, 277, 3), (205, 226, 2), (392, 173, 2), (542, 263, 3), (738, 115, 2),
                     (891, 159, 3), (1080, 125, 2), (1230, 207, 3), (1151, 289, 2), (682, 174, 3)]:
        stars.ellipse((x, y, x + px, y + px), fill='#ccadc8')
    moon = Image.new('RGBA', (WIDTH, HEIGHT))
    mark = ImageDraw.Draw(moon)
    mark.ellipse((854, 128, 1026, 300), fill='#eab1ba')
    for y in range(144, 303, 16):
        for x in range(857, 1026, 14):
            if (x - 940) ** 2 + (y - 214) ** 2 < 74 ** 2 and (x + y) % 3:
                mark.ellipse((x, y, x + 1, y + 1), fill='#cb8baa')
    shade = Image.new('RGBA', (WIDTH, HEIGHT))
    ImageDraw.Draw(shade).ellipse((814, 94, 1071, 337), fill='#b379ad70')
    sky = Image.alpha_composite(sky.convert('RGBA'), shade.filter(ImageFilter.GaussianBlur(34)))
    sky.alpha_composite(moon)

    far = ridge([(0, 458), (174, 418), (400, 352), (576, 381), (777, 299), (894, 369), (991, 402),
                 (1133, 351), (1298, 381), (1508, 297), (1760, 404)], '#554663',
                [([(400, 352), (576, 381), (690, 419), (470, 402)], '#695475'),
                 ([(777, 299), (894, 369), (991, 402), (893, 411)], '#735a79')])
    middle = ridge([(0, 555), (155, 455), (326, 479), (506, 375), (631, 431), (777, 476), (906, 448),
                    (1036, 487), (1154, 443), (1306, 373), (1456, 463), (1760, 471)], '#34374e',
                   [([(506, 375), (631, 431), (777, 476), (612, 460)], '#4b4a65'),
                    ([(1306, 373), (1456, 463), (1541, 476), (1430, 497)], '#55536e')])
    near = ridge([(0, 538), (175, 499), (322, 556), (550, 585), (718, 658), (918, 638), (1061, 557),
                  (1213, 528), (1374, 495), (1612, 559), (1760, 537)], '#1c2537',
                 [([(175, 499), (322, 556), (550, 585), (412, 600), (253, 563)], '#29334b'),
                  ([(1061, 557), (1213, 528), (1374, 495), (1288, 575), (1180, 608)], '#29334b')])
    pine = ImageDraw.Draw(near)
    for x, y, height in [(210, 531, 88), (263, 552, 54), (344, 565, 72), (412, 584, 52),
                         (1214, 553, 106), (1271, 540, 88), (1374, 535, 122), (1465, 572, 59)]:
        for fraction in (.45, .72, 1):
            bottom = y - height * (1 - fraction)
            spread = height * fraction * .24
            pine.polygon([(x, bottom - height * .42), (x - spread, bottom), (x + spread, bottom)], fill='#1c2537')
    return sky, far, middle, near


def landscape_frame(layers, timestamp):
    sky, far, middle, near = layers
    frame = sky.copy()
    motion = smooth((timestamp - .20) / 4.6)
    for layer, travel in zip((far, middle, near), (44, 112, 275)):
        frame.alpha_composite(layer, (-round(90 + travel * motion), 0))
    draw = ImageDraw.Draw(frame)
    label(draw, (76, 62), 'FIELD NOTES / DEPTH TEST', 20, '#f0cbd7', 'mono')
    label(draw, (76, 103), '한 장면에 거리감을 더하는 법', 42, INK, 'bold')
    label(draw, (78, 167), '앞쪽 능선이 멀리 있는 산보다 빠르게 지나간다', 23, '#f0e1ee')
    draw.line((77, 631, 299, 631), fill='#4c506a', width=2)
    draw.line((77, 631, 77 + 222 * motion, 631), fill='#ebadb9', width=3)
    label(draw, (77, 653), 'CAMERA TRACK', 18, '#dfc1d8', 'mono')
    return frame.convert('RGB')


def encoder(ffmpeg, source, target, filters=()):
    return [ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', *source, *filters, '-an',
            '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart', str(target)]


def render_frames(ffmpeg, target, draw_frame):
    source = ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{WIDTH}x{HEIGHT}', '-r', str(FPS), '-i', 'pipe:0']
    with subprocess.Popen(encoder(ffmpeg, source, target), stdin=subprocess.PIPE) as process:
        for frame in range(FPS * SECONDS):
            process.stdin.write(draw_frame(frame / FPS).tobytes())
        process.stdin.close()
        if process.wait():
            raise RuntimeError(f'Encoder failed for {target.name}')


def render_evidence(ffmpeg, output):
    with TemporaryDirectory(prefix='rendering-lab-') as temporary:
        plate = Path(temporary) / 'evidence.png'
        evidence_image().save(plate)
        position = 'clip((on-16)/76,0,1)'
        ease = f'({position}*{position}*(3-2*{position}))'
        zoom = f"zoompan=z='1+0.69*{ease}':x='(iw-iw/zoom)*0.84':y='(ih-ih/zoom)*0.73':d={FPS * SECONDS}:s={WIDTH}x{HEIGHT}:fps={FPS}"
        subprocess.run(encoder(ffmpeg, ['-i', str(plate)], output, ['-vf', zoom]), check=True)


def default_ffmpeg():
    bundled = Path(__file__).resolve().parents[3] / '.tools/ffmpeg/bin/ffmpeg.exe'
    return str(bundled) if bundled.is_file() else shutil.which('ffmpeg')


def main():
    global FONT_DIR
    parser = argparse.ArgumentParser(description='Render three original samples for the rendering lab.')
    parser.add_argument('--ffmpeg', default=default_ffmpeg())
    parser.add_argument('--font-dir', type=Path, default=FONT_DIR)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'media')
    args = parser.parse_args()
    FONT_DIR = args.font_dir
    if not args.ffmpeg:
        parser.error('FFmpeg was not found. Pass --ffmpeg with the executable path.')
    args.output.mkdir(parents=True, exist_ok=True)
    render_evidence(args.ffmpeg, args.output / 'evidence-crop.mp4')
    chart = chart_plate()
    render_frames(args.ffmpeg, args.output / 'chart-reveal.mp4', lambda timestamp: chart_frame(chart, timestamp))
    layers = landscape()
    render_frames(args.ffmpeg, args.output / 'parallax.mp4', lambda timestamp: landscape_frame(layers, timestamp))
    for name, time in [('evidence-crop', 4.2), ('chart-reveal', 4.2), ('parallax', 3.4)]:
        subprocess.run([args.ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(time),
                        '-i', str(args.output / f'{name}.mp4'), '-frames:v', '1', '-c:v', 'libwebp',
                        '-quality', '88', str(args.output / f'{name}.webp')], check=True)


if __name__ == '__main__':
    main()
