"""Render five original, six-second studies of visual editing techniques."""

import json
import math
import subprocess
from functools import partial

import numpy as np
from PIL import Image, ImageColor

from render_support import Canvas, HEIGHT, SCALE, WIDTH, arguments, encode, font


NIGHT = "#111419"
WHITE = "#f9f6f0"


def ramp(t, start, end):
    return max(0.0, min(1.0, (t - start) / (end - start)))


def smooth(t, start, end):
    progress = ramp(t, start, end)
    return progress * progress * (3 - 2 * progress)


def mix(start, end, progress):
    return start + (end - start) * progress


def tint(first, second, progress):
    return tuple(round(mix(a, b, progress)) for a, b in zip(ImageColor.getrgb(first), ImageColor.getrgb(second)))


class Type:
    def __init__(self, directory):
        self.directory = directory

    def korean(self, size, bold=False):
        return font(self.directory / ('malgunbd.ttf' if bold else 'malgun.ttf'), size)

    def mono(self, size, bold=False):
        return font(self.directory / ('consolab.ttf' if bold else 'consola.ttf'), size)


def text(canvas, position, label, face, fill=WHITE, anchor='lt'):
    canvas.text(position, label, face, fill, anchor=anchor)


def rule(canvas, color='#39414a'):
    canvas.line([(65, 646), (1215, 646)], color)


def footer(canvas, typeface, label, accent, t, track='#353a41'):
    rule(canvas, track)
    text(canvas, (65, 669), label, typeface.korean(23), accent)
    canvas.line([(1012, 682), (1215, 682)], track, 3)
    canvas.line([(1012, 682), (1012 + 203 * (t / 6), 682)], accent, 3)


def typography(t, typeface):
    ink = '#161412'
    orange = '#ff8038'
    beige = '#f1e7d9'
    quiet = '#aa9281'
    canvas = Canvas((WIDTH, HEIGHT), ink)
    text(canvas, (66, 63), '가상 기능 · 작업 노트', typeface.korean(23, True), quiet)
    if t < 2.25:
        for index in range(4):
            radius = 183 + index * 33 + t * 11
            canvas.circle((659, 348), radius, None, outline='#2e241d', width=1)
        headline = '압' if t < 0.33 else '압축'
        zoom = 226 + round(46 * smooth(t, 0.37, 1.16))
        text(canvas, (622, 344), headline, typeface.korean(zoom, True), orange, 'mm')
        if t < 0.9 or 1.3 <= t < 1.64:
            caret = 633 + zoom * (0.50 if len(headline) == 1 else 0.95)
            canvas.box((caret, 274, caret + 7, 440), orange)
        caption = '강조어 한 개'
    else:
        canvas.line([(65, 208), (65, 551)], orange, 7)
        text(canvas, (106, 229), '압축', typeface.korean(32, True), orange)
        text(canvas, (100, 302), '긴 작업 기록을', typeface.korean(92, True), beige)
        text(canvas, (100, 410), '세 줄로 줄입니다.', typeface.korean(92, True), beige)
        for index, length in enumerate([134, 117, 92]):
            offset = smooth(t, 2.27 + 0.12 * index, 2.85 + 0.12 * index)
            canvas.line([(1034, 326 + index * 45), (1034 + length * offset, 326 + index * 45)], orange, 5)
        caption = '기능 설명 한 문장'
    footer(canvas, typeface, caption, orange, t, '#493529')
    return canvas


SHADER_W, SHADER_H = 568, 328
SHADER_ASPECT = 809 / 466
UV_X, UV_Y = np.meshgrid(np.linspace(-SHADER_ASPECT, SHADER_ASPECT, SHADER_W), np.linspace(-1, 1, SHADER_H))
RADIUS = np.hypot(UV_X, UV_Y)
ANGLE = np.arctan2(UV_Y, UV_X)


def render_waves(t, step):
    radial = RADIUS
    if step >= 1:
        radial = radial + 0.086 * np.sin(6 * ANGLE + t * 1.6) + 0.047 * np.sin(UV_X * 9 - UV_Y * 6 - t)
    wave = np.abs(np.sin(15 * radial - 2.25 * t))
    core = np.exp(-10 * wave ** 2)
    if step == 2:
        phase = ANGLE + 1.7 * RADIUS - t * 0.6
        color_lerp = (0.5 + 0.5 * np.cos(phase))[..., None]
        cool = np.array([108, 129, 250])
        warm = np.array([247, 94, 63])
        light = color_lerp * warm + (1 - color_lerp) * cool
        intensity = 0.7 * core + 0.24 * np.exp(-1.35 * wave)
        data = intensity[..., None] * light + np.array([9, 13, 34])
        data += (core ** 7)[..., None] * np.array([20, 33, 28])
    else:
        base = [94, 136, 225] if step else [99, 155, 197]
        data = (0.77 * core)[..., None] * np.array(base) + np.array([10, 16, 31])
    return Image.fromarray(np.uint8(np.clip(data, 0, 255)))


def shader(t, typeface):
    preview = t < 0.95833333
    step = 2 if preview or t >= 3.625 else 1 if t >= 2.33333 else 0
    stages = [
        ('동심원', '반지름에 따라', '파형을 반복합니다.', 'r = length(uv)'),
        ('왜곡', '각도에 따라', '원을 휘게 합니다.', 'r += sin(6θ + t)'),
        ('색과 빛', '각도에 색을 입히고', '파형 주변에 빛을 더합니다.', 'rgb = palette × light'),
    ]
    background = '#101827'
    accent = '#bad3ff'
    canvas = Canvas((WIDTH, HEIGHT), background)
    text(canvas, (65, 55), '파형에 효과를 쌓는 순서', typeface.korean(37, True))
    picture = render_waves(t, step).resize((809 * SCALE, 466 * SCALE), Image.Resampling.BICUBIC)
    canvas.image.paste(picture, (65 * SCALE, 140 * SCALE))
    canvas.box((65, 140, 874, 606), None, outline='#64789a')
    canvas.box((67, 142, 218, 188), '#131a2b')
    text(canvas, (82, 154), '완성 미리보기' if preview else stages[step][0], typeface.korean(19, True), accent)
    for index, (name, *_detail) in enumerate(stages):
        y = 159 + index * 60
        active = step == index and not preview
        canvas.circle((929, y + 13), 5, accent if active else '#5e7193')
        text(canvas, (950, y), name, typeface.korean(27, active), WHITE if active else '#92a6c7')
    canvas.line([(924, 345), (1215, 345)], '#43526d')
    _, line_one, line_two, clue = stages[step]
    for y, label in [(395, line_one), (434, line_two)]:
        text(canvas, (924, y), label, typeface.korean(25), accent)
    text(canvas, (924, 536), clue, typeface.mono(21, True), '#d2dcff')
    footer(canvas, typeface, 'NumPy 픽셀 계산', accent, t, '#3b4d6a')
    return canvas


def cuboid(center, dimensions, color, bevel=0.10):
    """Make a beveled 3D box as top, base, bevel, and side polygons."""
    x, y, z = center
    w, h, length = (dimension / 2 for dimension in dimensions)

    def octagon(width, depth, height):
        vertices = [(-width + bevel, -depth), (width - bevel, -depth), (width, -depth + bevel),
                    (width, depth - bevel), (width - bevel, depth), (-width + bevel, depth),
                    (-width, depth - bevel), (-width, -depth + bevel)]
        return [np.array([x + u, y + height, z + v]) for u, v in vertices]

    delta = min(bevel * 0.76, h * 0.6)
    rings = [octagon(w - delta, length - delta, -h), octagon(w, length, -h + delta),
             octagon(w, length, h - delta), octagon(w - delta, length - delta, h)]
    faces = [(rings[0], color), (rings[-1][::-1], color)]
    for bottom, top in zip(rings, rings[1:]):
        for index in range(len(bottom)):
            following = (index + 1) % len(bottom)
            faces.append(([bottom[index], top[index], top[following], bottom[following]], color))
    return faces


def cylinder(center, radius, depth, color, segments=24):
    x, y, z = center
    angles = np.linspace(0, math.tau, segments, endpoint=False)
    rings = [[np.array([x + side * depth / 2, y + radius * math.cos(angle), z + radius * math.sin(angle)])
              for angle in angles] for side in [-1, 1]]
    faces = [(rings[0][::-1], color), (rings[1], color)]
    for index in range(segments):
        following = (index + 1) % segments
        faces.append(([rings[0][index], rings[0][following], rings[1][following], rings[1][index]], color))
    return faces


GOLD = '#ffc158'
CAMERA_LIGHT = np.array([0.26, 0.93, 0.25])


def bot_model():
    faces = []
    faces += cuboid((0, 0.57, 0), (2.48, 0.6, 4.52), '#384d63', 0.19)
    faces += cuboid((0, 1.01, 0), (2.62, 0.66, 3.98), '#d9e2e8', 0.21)
    faces += cuboid((0, 1.29, -0.10), (2.32, 0.19, 3.43), '#718596', 0.19)
    faces += cuboid((0, 1.02, 2.02), (1.61, 0.29, 0.20), '#263446', 0.09)
    for axis in [-1, 1]:
        faces += cuboid((axis * 0.96, 1.02, 2.065), (0.25, 0.13, 0.12), '#7ae8db', 0.02)
        faces += cuboid((axis * 0.94, 1.02, -2.046), (0.22, 0.13, 0.12), '#e68969', 0.02)
        for z in [-1.38, 1.38]:
            faces += cylinder((axis * 1.36, 0.41, z), 0.438, 0.36, '#243043')
            faces += cylinder((axis * 1.55, 0.41, z), 0.306, 0.05, '#8099af')
            faces += cylinder((axis * 1.58, 0.41, z), 0.12, 0.035, '#344759')
    plate = cuboid((0, 1.404, -0.26), (1.18, 0.083, 1.67), GOLD, 0.12)
    plate += cuboid((0, 1.454, -0.26), (0.67, 0.027, 1.16), '#ffebbb', 0.055)
    return [prepared_faces(faces), prepared_faces(plate)]


def prepared_faces(faces):
    result = []
    for points, color in faces:
        vertices = np.array(points)
        center = vertices.mean(axis=0)
        normal = np.cross(vertices[1] - vertices[0], vertices[2] - vertices[1])
        normal = normal / np.linalg.norm(normal)
        lighting = 0.51 + 0.49 * max(0.0, float(normal @ CAMERA_LIGHT))
        shade = tuple(round(channel * lighting) for channel in ImageColor.getrgb(color))
        result.append((vertices, center, normal, shade))
    return result


BOT = bot_model()


def camera(azimuth, elevation, center, magnification):
    distance = 10.5
    target = np.array([0, 0.6, 0])
    outward = np.array([math.cos(elevation) * math.sin(azimuth), math.sin(elevation),
                        math.cos(elevation) * math.cos(azimuth)])
    right = np.array([math.cos(azimuth), 0, -math.sin(azimuth)])
    up = np.cross(outward, right)
    origin = target + distance * outward

    def project(points):
        points = np.asarray(points)
        relative = points - target
        perspective = distance / (distance - relative @ outward)
        x = center[0] + (relative @ right) * magnification * perspective
        y = center[1] - (relative @ up) * magnification * perspective
        return list(zip(x, y))

    return project, outward, origin


def clip_segment(points, bounds):
    (ax, ay), (bx, by) = points
    left, top, right, bottom = bounds
    delta_x, delta_y = bx - ax, by - ay
    low, high = 0.0, 1.0
    limits = [(-delta_x, ax - left), (delta_x, right - ax), (-delta_y, ay - top), (delta_y, bottom - ay)]
    for delta, boundary in limits:
        if abs(delta) < 1e-8:
            if boundary < 0:
                return None
            continue
        crossing = boundary / delta
        if delta < 0:
            low = max(low, crossing)
        else:
            high = min(high, crossing)
    if low > high:
        return None
    return [(ax + p * delta_x, ay + p * delta_y) for p in [low, high]]


def draw_bot(canvas, azimuth, elevation, center, magnification, *, grid=4, viewport=(65, 134, 1215, 630)):
    project, outward, origin = camera(azimuth, elevation, center, magnification)
    for coordinate in range(-grid, grid + 1):
        for position in [[(coordinate, 0, -grid), (coordinate, 0, grid)],
                         [(-grid, 0, coordinate), (grid, 0, coordinate)]]:
            section = clip_segment(project(position), viewport)
            if section:
                canvas.line(section, '#273445')
    canvas.polygon(project([(-1.57, 0.015, -2.32), (1.62, 0.015, -2.32),
                            (1.67, 0.015, 2.3), (-1.44, 0.015, 2.31)]), '#111723')
    # For these downward-looking cameras the roof plate is always above the shell.
    for layer in BOT:
        visible = ((vertices, center @ outward, shade) for vertices, center, normal, shade in layer
                   if normal @ (origin - center) > 0)
        for vertices, _, shade in sorted(visible, key=lambda item: item[1]):
            canvas.polygon(project(vertices), shade)
    return project([[0, 1.46, -0.26]])[0]


def pointer(canvas, x, y, color):
    canvas.polygon([(x, y), (x + 8, y + 31), (x + 14, y + 21), (x + 24, y + 19)], color)


def three_dimensional(t, typeface):
    background = '#182232'
    accent = GOLD
    canvas = Canvas((WIDTH, HEIGHT), background)
    ui_start, overhead_start = 1.75, 4.125
    text(canvas, (65, 59), '운반 로봇의 표식 고르기', typeface.korean(35, True))
    if ui_start <= t < overhead_start:
        canvas.box((66, 134, 1214, 610), '#131c2a', radius=11, outline='#465974')
        canvas.box((66, 134, 1214, 191), '#232f43', radius=10)
        text(canvas, (87, 153), '로봇 표식 편집기', typeface.korean(24, True))
        text(canvas, (1188, 154), '가상 UI', typeface.korean(21), '#abbdd7', 'rt')
        mark_x, mark_y = draw_bot(canvas, 0.52, 0.62, (440, 397), 74, grid=3, viewport=(68, 192, 810, 607))
        canvas.line([(811, 192), (811, 610)], '#3f506a')
        text(canvas, (847, 240), '표식 위치', typeface.korean(28, True))
        selected = t >= 2.625
        canvas.box((847, 297, 1171, 360), '#352d2a' if selected else '#202c3e',
                   radius=8, outline=accent if selected else '#435674')
        text(canvas, (878, 315), '상단 중앙', typeface.korean(27, True), accent if selected else '#d1dcf0')
        canvas.box((847, 378, 1171, 441), '#202c3e', radius=8, outline='#435674')
        text(canvas, (878, 396), '전면', typeface.korean(27), '#b5c6df')
        pointer_x = mix(1157, 1033, smooth(t, 1.96, 2.625))
        pointer_y = mix(560, 335, smooth(t, 1.96, 2.625))
        pointer(canvas, pointer_x, pointer_y, WHITE)
        if selected:
            pulse = smooth(t, 2.625, 3.10)
            canvas.circle((mark_x, mark_y), 12 + 15 * pulse, None, outline=accent, width=2)
            canvas.circle((mark_x, mark_y), 4, accent)
            text(canvas, (847, 485), '상단 중앙 선택 완료', typeface.korean(24, True), accent)
        caption = '편집 화면에서 위치 선택'
    else:
        overhead = t >= overhead_start
        if overhead:
            rotation = smooth(t, overhead_start, 5.26)
            azimuth = mix(0.52, 0.02, rotation)
            elevation = mix(0.62, 1.55, rotation)
            mark_x, mark_y = draw_bot(canvas, azimuth, elevation, (620, 371), 96, grid=4)
            canvas.circle((mark_x, mark_y), 21, None, outline=accent, width=3)
            canvas.line([(mark_x + 24, mark_y), (952, mark_y), (983, mark_y - 25)], accent, 2)
            text(canvas, (990, mark_y - 43), '상단 중앙', typeface.korean(27, True), accent)
            caption = '탑뷰에서 선택 위치 확인'
        else:
            wedge = smooth(t, 0, ui_start)
            draw_bot(canvas, mix(0.87, 0.52, wedge), mix(0.40, 0.62, wedge), (620, 359), 105, grid=3)
            caption = '사선에서 로봇 모형 확인'
    footer(canvas, typeface, caption, accent, t, '#465974')
    return canvas


def bars(canvas, bounds, heights, color):
    x, y, width, height = bounds
    count = len(heights)
    for index, fraction in enumerate(heights):
        middle = x + (index + 0.5) * width / count
        half = width / count * 0.29
        bottom = y + height
        top = bottom - height * fraction
        canvas.box((middle - half, top, middle + half, bottom), color, radius=round(min(half, (bottom - top) / 2)))


def skill_board(t, typeface):
    background = '#151321'
    line = '#49415e'
    accent = '#e4fc80'
    colors = ['#ab9beb', accent, '#efa6cc']
    end_heights = [.49, .67, .83, 1, .87, .69, .56]
    canvas = Canvas((WIDTH, HEIGHT), background)
    text(canvas, (65, 57), '같은 막대, 세 가지 등장 순서', typeface.korean(38, True))
    expand = smooth(t, 1.75, 2.67)
    card_width = 354
    for index, label in [(0, '동시에'), (2, '가운데부터')]:
        if expand >= 1:
            continue
        shift = (-1 if index == 0 else 1) * 168 * expand
        x = 65 + index * 398 + shift
        border = tint(line, background, expand)
        canvas.box((x, 160, x + card_width, 537), tint('#211c32', background, expand), radius=14, outline=border)
        text(canvas, (x + 25, 192), label, typeface.korean(28, True), tint(WHITE, background, expand))
        bars(canvas, (x + 41, 292, 273, 146), end_heights, tint(colors[index], background, expand))
        order = ['↑', '↑', '↑', '↑', '↑', '↑', '↑'] if index == 0 else ['4', '3', '2', '1', '2', '3', '4']
        for position, marker in enumerate(order):
            text(canvas, (x + 60 + 39 * position, 472), marker, typeface.mono(22),
                 tint(colors[index], background, expand), 'mt')

    x = mix(463, 143, expand)
    width = mix(card_width, 993, expand)
    canvas.box((x, 160, x + width, mix(537, 594, expand)), '#211c32', radius=14,
               outline=accent if t >= 1.08333333 else line, width=2)
    text(canvas, (x + 25, 192), '왼쪽부터 순차', typeface.korean(28, True), accent)
    if t < 3.0:
        heights = end_heights if t < 2.67 else [height * mix(1, 0.05, smooth(t, 2.67, 2.96)) for height in end_heights]
    else:
        heights = [height * max(0.05, smooth(t, 3.0 + index * 0.23, 3.46 + index * 0.23))
                   for index, height in enumerate(end_heights)]
    bar_width = mix(273, 746, expand)
    bar_left = x + (width - bar_width) / 2
    bar_top = mix(292, 267, expand)
    bar_height = mix(146, 219, expand)
    bars(canvas, (bar_left, bar_top, bar_width, bar_height), heights, accent)
    for index in range(len(heights)):
        marker_x = bar_left + (index + 0.5) * bar_width / len(heights)
        color = accent if t < 3.0 or heights[index] > end_heights[index] * 0.05 else '#86807e'
        text(canvas, (marker_x, mix(472, 522, expand)), str(index + 1), typeface.mono(22), color, 'mt')
    caption = '후보 세 개 비교' if t < 1.75 else '선택안 확대' if t < 3.0 else '왼쪽부터 0.23초 간격으로 재생'
    footer(canvas, typeface, caption, accent, t, line)
    return canvas


BEFORE = 'const progress = t => t;'
AFTER = 'const progress = t => 1 - (1 - t) ** 3;'
DISTANCE = 'const distance = 400;'
POSITION = 'const x = t => distance * progress(t);'
SAMPLE_INTERVALS = 48


def executed_curve(node):
    program = f"""{DISTANCE}
{AFTER}
{POSITION}
const positions = Array.from({{ length: {SAMPLE_INTERVALS + 1} }}, (_, i) => x(i / {SAMPLE_INTERVALS}));
console.log(JSON.stringify({{ distance, positions }}));
"""
    curve = json.loads(subprocess.run([node, '-e', program], check=True, capture_output=True, text=True).stdout)
    return [position / curve['distance'] for position in curve['positions']]


def ease_code(t, typeface, values):
    canvas = Canvas((WIDTH, HEIGHT), '#101920')
    mint = '#9bf7d9'
    light = '#d5e5eb'
    dim = '#8ca6b4'
    edge = '#425b69'
    text(canvas, (65, 58), '한 줄로 공의 이동 속도 바꾸기', typeface.korean(37, True))
    canvas.box((66, 143, 732, 605), '#17232d', outline=edge, radius=12)
    text(canvas, (91, 171), 'progress.js', typeface.mono(24, True), light)
    canvas.line([(67, 219), (731, 219)], edge)
    edited = t >= 1.625
    selected = 0.875 <= t < 1.625
    lines = [DISTANCE, AFTER if edited else BEFORE, POSITION]
    for index, line in enumerate(lines):
        y = 250 + index * 60
        color = light
        if index == 1 and (edited or selected):
            color = mint if edited else '#f6c48f'
            canvas.box((81, y - 11, 717, y + 37), '#233c40' if edited else '#483830', radius=6)
        text(canvas, (95, y), str(index + 1), typeface.mono(23), dim)
        text(canvas, (137, y), line, typeface.mono(23), color)
    run = 2.875
    playing = t >= run
    canvas.box((91, 478, 224, 533), mint if playing else '#182f33', radius=7, outline=mint)
    text(canvas, (158, 496), '실행', typeface.korean(23, True), '#102326' if playing else mint, 'mt')
    if t >= 2.43 and not playing:
        pointer(canvas, 155 + (run - t) * 111, 510 + (run - t) * 94, WHITE)
    canvas.box((754, 143, 1214, 605), '#14232b', outline=edge, radius=12)
    text(canvas, (778, 171), '실행 결과', typeface.korean(25, True))
    if playing:
        elapsed = ramp(t, run, 5.8)
        index = round(elapsed * SAMPLE_INTERVALS)
        actual = values[index]
        x, y = 811, 433
        span_x, span_y = 348, 170
        canvas.line([(x, y - span_y), (x, y), (x + span_x, y)], edge, 2)
        canvas.line([(x, y), (x + span_x, y - span_y)], '#698999', 2)
        if index > 0:
            graph_points = [(x + span_x * time / SAMPLE_INTERVALS, y - span_y * value)
                            for time, value in enumerate(values[:index + 1])]
            canvas.line(graph_points, mint, 4)
        canvas.circle((x + span_x * index / SAMPLE_INTERVALS, y - span_y * actual), 9, mint)
        canvas.line([(x, 491), (x + span_x, 491)], '#567464', 3)
        canvas.circle((x + span_x * actual, 491), 12, mint)
        half = values[SAMPLE_INTERVALS // 2]
        if index >= SAMPLE_INTERVALS // 2:
            half_x, half_y = x + span_x / 2, y - span_y * half
            canvas.line([(half_x, y), (half_x, half_y)], '#789b99', 2)
            canvas.circle((half_x, half_y), 6, mint)
            text(canvas, (791, 539), f'시간 50% → 거리 {half:.1%}', typeface.korean(28, True), mint)
        else:
            text(canvas, (791, 539), '시간에 따른 이동 거리', typeface.korean(26), light)
    else:
        text(canvas, (778, 244), '실행하면 이동 곡선이 그려집니다.', typeface.korean(23), dim)
    caption = '코드 전체' if t < 0.875 else '진행률 함수 한 줄만 수정' if not playing else 'Node.js 실행값으로 이동 곡선 표시'
    footer(canvas, typeface, caption, mint, t, edge)
    return canvas


def main():
    parser = arguments(__doc__)
    parser.add_argument('--node', default='node')
    names = ('shadcn-ui', 'kishimisu-shader', 'dan-3d-open', 'snail-skill-comparison', 'motion-canvas-code')
    parser.add_argument('--clip', choices=names, action='append', help='Render the selected clip. Repeat to select more.')
    args = parser.parse_args()
    typeface = Type(args.font_dir)
    variants = [(typography, 1.25), (shader, 4.6), (three_dimensional, 0.9), (skill_board, 1.3), (ease_code, 4.7)]
    for name, (renderer, poster) in zip(names, variants):
        if args.clip and name not in args.clip:
            continue
        print(f'Rendering {name}', flush=True)
        if renderer is ease_code:
            renderer = partial(renderer, values=executed_curve(args.node))
        encode('research-motion-' + name, partial(renderer, typeface=typeface), poster, args)


if __name__ == '__main__':
    main()
