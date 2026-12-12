"""Render a fictional harbour diversion as a hinged paper book."""

import argparse
from functools import lru_cache
import math
import os
from pathlib import Path
import random
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont


WIDTH, HEIGHT, FPS = 1920, 1080, 30
DURATION = 8
PAPER = "#ecdfc5"
INK = "#162b32"
RUST = "#923d30"
TEAL = "#17655b"
WHITE = "#fff7e5"
ROOT = Path(__file__).resolve().parents[1]


def project(point):
    """Project book coordinates with a fixed low-angle view."""
    x, y, z = point
    return 960 + .98 * x + .14 * y, 594 + .62 * y - .89 * z


def lay(points):
    return [project((x, y, 0)) for x, y in points]


def eased(t, start, end):
    value = max(0, min(1, (t - start) / (end - start)))
    return value * value * (3 - 2 * value)


def lerp(a, b, fraction):
    return a + (b - a) * fraction


def route_points(points, progress):
    """Return the revealed length of a route and its leading point."""
    lengths = [math.dist(a, b) for a, b in zip(points, points[1:])]
    left = progress * sum(lengths)
    visible = [points[0]]
    for begin, end, length in zip(points, points[1:], lengths):
        if left < length:
            fraction = left / length
            visible.append(tuple(lerp(a, b, fraction) for a, b in zip(begin, end)))
            break
        visible.append(end)
        left -= length
    return visible


def point_label(draw, xy, value, font, ink, fill):
    x, y = xy
    width = draw.textlength(value, font=font) + 51
    draw.rounded_rectangle((x - width / 2, y - 29, x + width / 2, y + 29), 15, fill=fill)
    draw.text((x, y - 2), value, font=font, anchor="mm", fill=ink)


def base_scene():
    rng = np.random.default_rng(14)
    grain = rng.integers(-4, 5, (HEIGHT, WIDTH, 1), dtype=np.int16)
    y, x = np.ogrid[-1:1:HEIGHT * 1j, -1:1:WIDTH * 1j]
    light = np.maximum(0, 1 - .27 * (x * x + y * y))[..., None]
    desk = np.clip(np.array([29, 46, 52]) * light + grain, 0, 255).astype("uint8")
    scene = Image.fromarray(desk)
    draw = ImageDraw.Draw(scene)
    corners = [(-773, -321), (773, -321), (773, 321), (-773, 321)]
    shadow = [(x + 16, y + 52) for x, y in lay(corners)]
    draw.polygon(shadow, fill="#102026")
    for height, fill in [(31, "#693b37"), (22, "#b18161"), (15, "#dec6a4"), (8, "#d2b99a"), (0, PAPER)]:
        layer = [(x, y + height) for x, y in lay(corners)]
        draw.polygon(layer, fill=fill)
        draw.line(layer[2:4], fill="#b69877", width=2)

    shore = [
        (-772, -103), (-702, -105), (-675, -49), (-631, -24), (-646, 28),
        (-601, 62), (-572, 50), (-544, 103), (-562, 152), (-601, 177),
        (-616, 249), (-650, 260), (-675, 321), (-772, 321)
    ]
    right_shore = [
        (773, -126), (690, -131), (670, -86), (611, -56), (625, -6),
        (559, 48), (572, 110), (604, 158), (566, 203), (573, 252),
        (610, 270), (629, 321), (773, 321)
    ]
    basin = [(-717, -119), (-441, -226), (-211, -185), (-98, -118), (170, -131),
             (371, -218), (650, -174), (710, -102), (726, 304), (-715, 304)]
    draw.polygon(lay(basin), fill="#afc6ba")
    for coast in [shore, right_shore]:
        draw.polygon(lay(coast), fill="#d1bd95")
        draw.line(lay(coast), fill="#a29672", width=3, joint="curve")
    random_lines = random.Random(9)
    for _ in range(1250):
        x = random_lines.randrange(-733, 733)
        y = random_lines.randrange(-306, 306)
        sx, sy = project((x, y, 0))
        draw.line((sx, sy, sx + random_lines.randrange(1, 7), sy), fill="#8e9c7c", width=1)
    for offset, line in [(-12, "#dac9ab"), (0, "#a39070"), (8, "#e9dcca")]:
        draw.line(lay([(offset, -321), (offset, 321)]), fill=line, width=3)
    return scene


def raised_port(draw, x, y, angle, palette, alternate=False):
    """Rotate each cut-out vertex around its paper hinge."""
    if angle < .006:
        return
    walls, side, accent = palette
    outline = [(-155, 0), (-155, 94), (-111, 132), (-67, 94),
               (-67, 150), (-36, 182), (-5, 151), (-5, 91),
               (25, 91), (25, 124), (54, 151), (83, 125), (83, 88),
               (108, 88), (108, 116), (150, 116), (150, 0)]
    if alternate:
        outline = [(-161, 0), (-161, 101), (-102, 147), (-42, 101),
                   (-42, 71), (-16, 71), (-16, 130), (31, 170), (78, 130),
                   (78, 80), (113, 80), (113, 111), (151, 111), (151, 0)]

    def vertex(u, v, depth=0):
        return x + u, y - v * math.cos(angle) + depth, v * math.sin(angle)

    def face(points, fill, depth=0):
        draw.polygon([project(vertex(u, v, depth)) for u, v in points], fill=fill)

    peak = vertex(126, 111)
    brace = [project(peak), project((x + 151, y, 0)),
             project((x + 178, y - 122 * math.sin(angle), 0))]
    shadow = []
    for u, v in outline:
        px, py, pz = vertex(u, v)
        shadow.append(project((px + 13 + .35 * pz, py + 13 + .33 * pz, 0)))
    draw.polygon(shadow, fill="#9eaa90")
    draw.polygon(brace, fill=side)
    face(outline, side, 8)
    face(outline, walls)
    face([(-155, 0), (150, 0), (150, 24), (-155, 24)], accent)
    roof = [(-161, 96), (-102, 146), (-42, 96)] if alternate else [
        (-155, 93), (-111, 132), (-67, 93)]
    face(roof, accent)
    for offset in [-125, -87, 17, 55, 113]:
        face([(offset, 48), (offset + 16, 48), (offset + 16, 68), (offset, 68)], WHITE)
    for height in [35, 80]:
        draw.line([project(vertex(-150, height)), project(vertex(147, height))],
                  fill=side, width=3)


def port_ink(draw, x, y, ink):
    draw.line(lay([(x - 155, y + 5), (x + 155, y + 5)]), fill=ink, width=3)
    for offset in (-142, -118, -94, 96, 120, 144):
        draw.line(lay([(x + offset, y + 5), (x + offset - 10, y + 25)]), fill=ink, width=2)


def notice_layer(image, fonts, angle):
    if angle < .01:
        return
    # A paper sign held on the book crease, with a fixed ground hinge.
    source = Image.new("RGB", (702, 208), WHITE)
    draw = ImageDraw.Draw(source)
    draw.rounded_rectangle((2, 2, 699, 205), 9, outline="#be8c73", width=4)
    draw.text((38, 29), "가상 항만 공고", font=fonts(35, True), fill=RUST)
    draw.line((40, 94, 662, 94), fill="#c98871", width=3)
    draw.text((38, 111), "물결항 입항을 중단한다", font=fonts(57, True), fill=INK)
    # The panel shrinks vertically only because the paper tilts around its hinge.
    u, v = project((-350, 88, 0))
    yaw = -208 * math.cos(angle)
    height = max(1, round(208 * (.62 * math.cos(angle) + .89 * math.sin(angle))))
    top = round(v - height)
    left = round(u + .14 * yaw)
    width = 688
    sheared = source.resize((width, height), Image.Resampling.BICUBIC)
    shadow = ImageDraw.Draw(image)
    ground = project((350, 88, 0))
    tip_depth = 208 * math.sin(angle)
    shadow.polygon([(u, v), ground, (ground[0] + tip_depth * .32, ground[1] + tip_depth * .20),
                    (u + tip_depth * .32, v + tip_depth * .20)], fill="#9eaa90")
    image.paste(sheared, (left, top))


def frame(scene, t, fonts):
    image = scene.copy()
    draw = ImageDraw.Draw(image)
    closure = t >= 1.9
    diversion = t >= 4.9
    left_angle = 1.45 * (1 - eased(t, 4.55, 5.59))
    right_angle = 1.46 * eased(t, 4.92, 6.36)
    left_route = [(-170, 242), (-243, 162), (-331, 111), (-476, 94)]
    right_route = [route_points(left_route, .42)[-1], (-165, 213), (-62, 224),
                   (99, 167), (253, 100), (418, 74)]
    heading = "솔곶항으로 우회" if diversion else "배는 어느 항구로?"
    draw.text((121, 59), "가상 재현  /  항로 기록", font=fonts(35, True), fill="#dcc5a1")
    draw.text((116, 105), heading, font=fonts(82, True), fill=WHITE)

    draw.line(lay(left_route), fill="#8a6350" if closure else "#956c46", width=7, joint="curve")
    port_ink(draw, -461, 19, "#8e6d53")
    port_ink(draw, 454, 4, "#526b5b")
    if diversion:
        route = route_points(right_route, eased(t, 4.96, 6.68))
        draw.line(lay(route), fill=TEAL, width=11, joint="curve")
        boat = route[-1]
    else:
        boat = route_points(left_route, .08 + .34 * eased(t, 0, 1.91))[-1]
    raised_port(draw, -461, 19, left_angle, ("#a45a46", "#664339", "#71372b"))
    raised_port(draw, 454, 4, right_angle, ("#488179", "#31564f", "#1e5750"), True)

    x, y = project((*boat, 0))
    draw.ellipse((x - 27, y - 10, x + 34, y + 12), fill="#90ac9c")
    direction = 1 if diversion else -1
    hull = [(x + direction * dx, y + dy) for dx, dy in
            [(-30, -9), (11, -12), (34, 0), (11, 11), (-30, 9)]]
    draw.polygon(hull, fill=WHITE, outline=INK, width=3)
    draw.line((x - 10, y, x + 12, y), fill=INK, width=3)

    px, py = project((-460, 146, 0))
    sx, sy = project((457, 146, 0))
    point_label(draw, (px, py), "물결항", fonts(42, True), WHITE if closure else INK,
                RUST if closure else WHITE)
    point_label(draw, (sx, sy), "솔곶항", fonts(42, True), WHITE if diversion else INK,
                TEAL if diversion else WHITE)
    if closure:
        cx, cy = project((-456, 92, 0))
        draw.ellipse((cx - 19, cy - 19, cx + 19, cy + 19), fill=RUST)
        draw.line((cx - 10, cy, cx + 10, cy), fill=WHITE, width=4)

    note_angle = 1.51 * eased(t, 1.87, 2.27) * (1 - eased(t, 4.38, 4.96))
    notice_layer(image, fonts, note_angle)
    draw = ImageDraw.Draw(image)
    footer = "우회 항로가 열렸다" if diversion else "물결항 입항 중단" if closure else "상선이 물결항으로 향한다"
    draw.line((121, 919, 1800, 919), width=2, fill="#597177")
    draw.text((121, 944), footer, font=fonts(47, True), fill=WHITE)
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG", "ffmpeg"))
    parser.add_argument("--output-dir", type=Path, default=ROOT / "media" / "popup")
    parser.add_argument("--font-dir", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    args = parser.parse_args()

    @lru_cache(maxsize=None)
    def fonts(size, bold=False):
        return ImageFont.truetype(str(args.font_dir / ("malgunbd.ttf" if bold else "malgun.ttf")), size)

    args.output_dir.mkdir(parents=True, exist_ok=True)
    clip = args.output_dir / "paper-popup-book.mp4"
    poster = args.output_dir / "paper-popup-book.webp"
    scene = base_scene()
    poster_image = frame(scene, 6.95, fonts)
    poster_image.resize((960, 540), Image.Resampling.LANCZOS).save(poster, "WEBP", quality=91)
    cmd = [
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "pipe:0",
        "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "19",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(clip),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as process:
        for index in range(FPS * DURATION):
            process.stdin.write(frame(scene, index / FPS, fonts).tobytes())
        process.stdin.close()
        if process.wait() != 0:
            raise SystemExit("FFmpeg could not encode the pop-up book")


if __name__ == "__main__":
    main()
