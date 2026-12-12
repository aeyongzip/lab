"""Render an eight-second fictional harbor notice and rerouting experiment."""

import argparse
from bisect import bisect_right
from itertools import accumulate
from math import atan2, cos, dist, pi, sin
import os
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont


SIZE = (1920, 1080)
FPS = 30
DURATION = 8
MAP_SIZE = (1168, 718)
MAP_X, MAP_Y = 74, 166
NOTICE_X, NOTICE_Y = 1294, 220
NOTICE_SIZE = (548, 570)
PAPER = "#eee3cc"
INK = "#243f3d"
SOFT_INK = "#405a54"
WATER = "#c1d5d0"
LAND = "#e8d7ae"
RED = "#8d3020"
TEAL = "#0e6259"
MULGYEOL = (921, 338)
SOLGOT = (723, 605)
COAST = [
    (553, -12), (560, 62), (626, 111), (700, 137), (724, 173), (830, 193),
    (908, 228), (936, 281), (932, 316), MULGYEOL, (904, 373), (850, 411),
    (798, 427), (779, 453), (807, 489), (826, 517), (800, 562), (750, 591),
    SOLGOT, (697, 641), (710, 678), (690, 731),
]
APPROACH = [(186, 482), (340, 441), (499, 396), (648, 369), (780, 361)]
PLANNED = [*APPROACH, (854, 352), (904, 339), MULGYEOL]
DETOUR = [APPROACH[-1], (780, 406), (735, 443), (682, 476), (648, 523),
          (658, 563), (692, 587), SOLGOT]


def smooth_path(points):
    padded = [points[0], *points, points[-1]]
    result = []
    for index in range(len(points) - 1):
        values = padded[index:index + 4]
        for step in range(12):
            t = step / 12
            result.append(tuple(
                (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t
                 + (-a + 3 * b - 3 * c + d) * t * t * t) / 2
                for a, b, c, d in zip(*values)
            ))
    return [*result, points[-1]]


class Route:
    def __init__(self, points):
        self.points = smooth_path(points)
        self.distances = [0, *accumulate(dist(a, b) for a, b in zip(self.points, self.points[1:]))]

    def at(self, progress):
        target = self.distances[-1] * progress
        index = min(bisect_right(self.distances, target) - 1, len(self.points) - 2)
        start, end = self.points[index:index + 2]
        fraction = (target - self.distances[index]) / (self.distances[index + 1] - self.distances[index])
        point = tuple(a + (b - a) * fraction for a, b in zip(start, end))
        return [*self.points[:index + 1], point], atan2(end[1] - start[1], end[0] - start[0])


def progress(seconds, start, end):
    return min(1.0, max(0.0, (seconds - start) / (end - start)))


def ease(value):
    return value * value * (3 - 2 * value)


def label(draw, text, position, typeface, fill, *, anchor="ls"):
    draw.text(position, text, font=typeface, fill=fill, anchor=anchor)


def dot(draw, point, radius, fill, outline=None, width=1):
    x, y = point
    draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=fill,
                 outline=outline, width=width)


def grain(image, strength, seed):
    rng = np.random.default_rng(seed)
    brightness = rng.normal(0, strength, (*image.size[::-1], 1))
    values = np.clip(np.asarray(image).astype(np.int16) + brightness, 0, 255)
    return Image.fromarray(values.astype(np.uint8))


def dotted_route(draw, route, color):
    for point in route.points[::3]:
        dot(draw, point, 3, color)


def ship(draw, point, angle, color):
    x, y = point
    length = 38
    silhouette = [(-length, -14), (5, -17), (length, 0), (5, 17), (-length, 14)]
    hull = [(x + dx * cos(angle) - dy * sin(angle), y + dx * sin(angle) + dy * cos(angle))
            for dx, dy in silhouette]
    draw.polygon(hull, fill=color, outline=PAPER, width=4)
    dot(draw, (x - 4 * cos(angle), y - 4 * sin(angle)), 6, PAPER)


def map_plate():
    chart = Image.new("RGB", MAP_SIZE, WATER)
    draw = ImageDraw.Draw(chart)
    land_mask = Image.new("L", MAP_SIZE, 0)
    coast = smooth_path(COAST)
    land = [*coast, (MAP_SIZE[0], MAP_SIZE[1] + 2), (MAP_SIZE[0], -2)]
    ImageDraw.Draw(land_mask).polygon(land, fill=255)

    for x in range(62, MAP_SIZE[0], 92):
        draw.line((x, 0, x, MAP_SIZE[1]), fill="#acc4bf", width=1)
    for y in range(57, MAP_SIZE[1], 92):
        draw.line((0, y, MAP_SIZE[0], y), fill="#acc4bf", width=1)
    for offset in (14, 32, 55, 82, 114):
        draw.line([(x - offset, y + 1.5 * sin(y / 33)) for x, y in coast], fill="#91afa6", width=2)

    ground = Image.new("RGB", MAP_SIZE, LAND)
    terrain = ImageDraw.Draw(ground)
    for center_x, center_y, span_x, span_y in [(902, 78, 261, 140), (1142, 195, 216, 170),
                                               (1080, 458, 310, 125), (1051, 699, 294, 113)]:
        for ring in range(10):
            scale = 1 - ring * 0.067
            contour = []
            for step in range(113):
                angle = step * 2 * pi / 112
                x = center_x + scale * span_x * cos(angle) * (1 + 0.09 * sin(5 * angle))
                y = center_y + scale * span_y * sin(angle) * (1 + 0.13 * cos(4 * angle))
                contour.append((x, y))
            terrain.line(contour, fill="#cbb990", width=2)
    for ridge in [[(774, 79), (841, 102), (889, 91), (934, 117)],
                  [(890, 557), (952, 514), (1014, 546), (1089, 521)],
                  [(764, 636), (820, 661), (909, 633), (969, 669)]]:
        terrain.line(smooth_path(ridge), fill="#bda980", width=3)
    chart.paste(ground, mask=land_mask)
    draw = ImageDraw.Draw(chart)
    draw.line(coast, fill="#557671", width=4, joint="curve")
    for island in [[(376, 242), (406, 230), (432, 244), (423, 261), (385, 268), (371, 253)],
                   [(299, 594), (330, 580), (350, 584), (356, 603), (333, 617), (306, 610)]]:
        border = smooth_path([*island, island[0]])
        draw.polygon(border, fill=LAND, outline="#789488", width=3)
    return grain(chart, 1.7, 362)


def base_plate(title, normal):
    paper = grain(Image.new("RGB", SIZE, PAPER), 1.5, 179)
    draw = ImageDraw.Draw(paper)
    draw.rectangle((34, 30, 1885, 1049), outline="#a09074", width=2)
    label(draw, "상선은 왜 항로를 바꿨을까?", (75, 125), title, INK)
    draw.rounded_rectangle((1626, 65, 1842, 130), radius=32, fill="#ddccaa")
    label(draw, "가상 사건", (1734, 98), normal, INK, anchor="mm")
    draw.line((74, 935, 1843, 935), fill="#b8a689", width=2)
    return paper


def map_text(draw, normal):
    labels = [(MULGYEOL, "물결항", (951, 357)), (SOLGOT, "솔곶항", (765, 640))]
    for (x, y), name, (label_x, label_y) in labels:
        draw.line((x + 12, y, label_x - 7, label_y - 13), fill=INK, width=2)
        label(draw, name, (label_x, label_y), normal, INK)
    cx, cy = 108, 610
    for angle in (0, pi / 2, pi, 3 * pi / 2):
        tip = (cx + cos(angle) * 51, cy + sin(angle) * 51)
        edge_a = (cx + cos(angle + pi / 2) * 10, cy + sin(angle + pi / 2) * 10)
        edge_b = (cx + cos(angle - pi / 2) * 10, cy + sin(angle - pi / 2) * 10)
        draw.polygon((edge_a, tip, edge_b), fill="#385952" if angle == 3 * pi / 2 else "#75918a")
    dot(draw, (cx, cy), 6, "#385952")


def initial_notice(typefaces):
    small, regular, heading, _ = typefaces
    paper = Image.new("RGB", NOTICE_SIZE, "#e0d4bb")
    draw = ImageDraw.Draw(paper)
    draw.rectangle((1, 1, NOTICE_SIZE[0] - 2, NOTICE_SIZE[1] - 2), outline="#a79675", width=2)
    label(draw, "예정 항로", (45, 119), regular, SOFT_INK)
    draw.line((44, 164, 505, 164), fill="#ad9d7f", width=2)
    label(draw, "물결항", (43, 292), heading, INK)
    draw.line((48, 366, 302, 366), fill=TEAL, width=6)
    draw.polygon(((298, 352), (321, 366), (298, 380)), fill=TEAL)
    label(draw, "입항 예정", (45, 467), small, SOFT_INK)
    return paper


def document_notice(typefaces):
    _, regular, _, serif = typefaces
    paper = grain(Image.new("RGB", NOTICE_SIZE, "#f5e8c8"), 1.4, 195)
    draw = ImageDraw.Draw(paper)
    draw.rectangle((0, 0, NOTICE_SIZE[0] - 1, NOTICE_SIZE[1] - 1), outline="#806d4f", width=3)
    draw.rectangle((17, 17, NOTICE_SIZE[0] - 18, NOTICE_SIZE[1] - 18), outline="#b6a47c", width=2)
    label(draw, "가상 입항 공고", (46, 119), regular, RED)
    draw.line((45, 157, 503, 157), fill="#af9b72", width=2)
    label(draw, "물결항 입항을", (43, 280), serif, INK)
    label(draw, "중단한다.", (45, 374), serif, INK)
    draw.line((46, 394, 309, 394), fill=RED, width=5)
    draw.rounded_rectangle((419, 457, 467, 505), radius=2, outline=RED, width=4)
    draw.line((430, 481, 456, 481), fill=RED, width=3)
    draw.line((443, 470, 443, 492), fill=RED, width=3)
    return paper


def popup(scene, planned, document, amount):
    scene.paste(planned, (NOTICE_X, NOTICE_Y))
    if amount == 0:
        return
    scale = 0.94 + amount * 0.06
    width, height = (round(value * scale) for value in NOTICE_SIZE)
    left = NOTICE_X + (NOTICE_SIZE[0] - width) // 2
    top = NOTICE_Y + round((1 - amount) * 20)
    shadow = Image.new("L", (width, height), round(amount * 92))
    scene.paste("#665237", (left + 9, top + 12, left + width + 9, top + height + 12), shadow)
    foreground = document if amount == 1 else document.resize((width, height), Image.Resampling.LANCZOS)
    mask = Image.new("L", (width, height), round(amount * 255))
    scene.paste(foreground, (left, top), mask)


def render_factory(font_dir):
    bold = font_dir / "malgunbd.ttf"
    regular = font_dir / "malgun.ttf"
    serif_path = font_dir / "HANBatangB.ttf"
    if not serif_path.is_file():
        serif_path = bold
    typefaces = tuple(ImageFont.truetype(str(file), size) for file, size in
                      [(regular, 43), (bold, 50), (bold, 82), (serif_path, 63)])
    small, standard, _, _ = typefaces
    base = base_plate(ImageFont.truetype(str(serif_path), 79), small)
    chart = map_plate()
    planned_route = Route(PLANNED)
    approach_route = Route(APPROACH)
    detour_route = Route(DETOUR)
    planned_card = initial_notice(typefaces)
    document_card = document_notice(typefaces)

    def frame_at(seconds):
        scene = base.copy()
        current_map = chart.copy()
        draw = ImageDraw.Draw(current_map)
        closure = ease(progress(seconds, 1.98, 2.37))
        diverted = ease(progress(seconds, 4.97, 6.83))
        approach, direction = approach_route.at(ease(progress(seconds, 0, 1.86)))
        dotted_route(draw, planned_route, SOFT_INK if not closure else "#7f958b")
        if len(approach) > 1:
            draw.line(approach, fill="#53736b", width=7, joint="curve")
        dot(draw, MULGYEOL, 12, PAPER, INK, 3)
        dot(draw, SOLGOT, 12, PAPER, TEAL, 3)
        map_text(draw, standard)
        if closure:
            x, y = MULGYEOL
            radius = 24 + round(10 * (1 - closure))
            dot(draw, (x, y), radius, RED, PAPER, 3)
            for sign in (-1, 1):
                draw.line((x - 11, y - 11 * sign, x + 11, y + 11 * sign), fill=PAPER, width=5)
        point = approach[-1]
        if diverted:
            changed_route, direction = detour_route.at(diverted)
            draw.line(changed_route, fill=PAPER, width=18, joint="curve")
            draw.line(changed_route, fill=TEAL, width=11, joint="curve")
            point = changed_route[-1]
        ship(draw, point, direction, TEAL if diverted else INK)
        scene.paste(current_map, (MAP_X, MAP_Y))
        draw = ImageDraw.Draw(scene)
        draw.rectangle((MAP_X, MAP_Y, MAP_X + MAP_SIZE[0], MAP_Y + MAP_SIZE[1]), outline=INK, width=2)
        if closure:
            x, y = MAP_X + MULGYEOL[0], MAP_Y + MULGYEOL[1]
            draw.line(((x + 28, y - 14), (x + 112, y - 91), (NOTICE_X, y - 91)),
                      fill=RED, width=4, joint="curve")
        popup(scene, planned_card, document_card, closure)
        draw = ImageDraw.Draw(scene)
        if seconds < 1.98:
            caption = "상선은 물결항으로 향했다."
        elif seconds < 4.97:
            caption = "항구 앞에서 공고를 받았다."
        else:
            caption = "상선은 솔곶항으로 우회했다."
        label(draw, caption, (76, 1004), standard, TEAL if diverted else INK)
        return scene

    return frame_at


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--font-dir", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "media" / "popup")
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    video = options.output / "map-document-pop-in.mp4"
    poster = options.output / "map-document-pop-in.webp"
    render = render_factory(options.font_dir)
    command = [
        options.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo",
        "-pixel_format", "rgb24", "-video_size", "1920x1080", "-framerate", str(FPS),
        "-i", "pipe:0", "-an", "-map_metadata", "-1", "-c:v", "libx264", "-preset", "fast",
        "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(video),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(FPS * DURATION):
            encoder.stdin.write(render(frame / FPS).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise subprocess.CalledProcessError(encoder.returncode, command)
    subprocess.run([
        options.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", "7.1",
        "-i", str(video), "-frames:v", "1", "-vf", "scale=960:-2", "-c:v", "libwebp",
        "-quality", "91", str(poster),
    ], check=True)


if __name__ == "__main__":
    main()
