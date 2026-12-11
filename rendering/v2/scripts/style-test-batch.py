"""Render the same fictional token-to-lamp sequence in seven catalog styles."""

import argparse
import json
import math
import os
from dataclasses import dataclass
from functools import cache
from pathlib import Path
import random
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont


WIDTH, HEIGHT = 1280, 720
FPS, FRAME_COUNT = 24, 144
POSTER_FRAME = 112
START_X, SLOT_X, LAMP_X = 238, 640, 1030
TOKEN_Y, SLOT_Y, TRACK_Y, FLOOR_Y = 354, 349, 516, 555
BUILTIN = ImageFont.load_default()
SCRIPT_ROOT = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class Style:
    id: str
    paper: str
    ink: str
    secondary: str
    case: str
    case_dark: str
    lamp: str
    signal: str
    coin: str


STYLES = [
    Style("ink", "#EDE5D2", "#14171C", "#615D53", "#285C82", "#1C4463", "#F7D27A", "#2CC295", "#E5A93A"),
    Style("clean-info", "#F4F3EE", "#141414", "#665F54", "#FFFFFF", "#E4E2DA", "#FF4D1A", "#FF4D1A", "#FF4D1A"),
    Style("soft-flat", "#FFF8EE", "#2B2550", "#645E80", "#B49CFF", "#8972D2", "#FFD45E", "#FF6F61", "#FFB38A"),
    Style("pixel-quest", "#0B0D1C", "#F3EAD2", "#AAB0DC", "#2C3274", "#1D2150", "#FFD23F", "#53F2DA", "#FFD23F"),
    Style("vintage-engraving", "#EAD8B4", "#2A190C", "#5B3A1C", "#B88A54", "#5B3A1C", "#F6C77B", "#A3241A", "#BB833E"),
    Style("clay-diorama", "#E9B9A4", "#2E2433", "#56434C", "#6FCBAA", "#3F8F78", "#FFE39A", "#6FCBAA", "#F2B63C"),
    Style("noir-cinematic", "#05080A", "#EFE3CC", "#AFC7C4", "#1D4346", "#12282B", "#F3B35A", "#5FE0C8", "#F3B35A"),
]


def rgb(color):
    return tuple(bytes.fromhex(color.removeprefix("#")))


def mix(a, b, amount):
    if isinstance(a, str):
        a = rgb(a)
    if isinstance(b, str):
        b = rgb(b)
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


def ease(x):
    x = min(max(x, 0), 1)
    return x * x * (3 - 2 * x)


@dataclass(frozen=True)
class Motion:
    approach: float
    insertion: float
    signal: float
    glow: float
    time: float

    @classmethod
    def at(cls, frame):
        return cls(
            ease((frame - 36) / 32),
            ease((frame - 68) / 10),
            min(max((frame - 78) / 18, 0), 1),
            ease((frame - 95) / 8),
            frame / FPS,
        )

    @property
    def token(self):
        x, y = route_point(self.approach)
        y += (SLOT_Y + 33 - (TOKEN_Y - 35)) * self.insertion
        y -= (1 - self.approach) * 5 * math.sin(self.time * 5.2)
        return x, y

    @property
    def label(self):
        if self.time < 1.5:
            return "불이 켜질까?"
        if self.time < 4:
            return "토큰을 넣는다"
        return "불이 켜졌다"


@cache
def font(path, size):
    return ImageFont.truetype(path, size)


class Canvas:
    def __init__(self, image, scale=1):
        self.img = image
        self.d = ImageDraw.Draw(image)
        self.scale = scale

    def xy(self, values):
        return tuple(round(v / self.scale) for v in values)

    def rect(self, box, fill, stroke=None, width=1, radius=0):
        if radius:
            self.d.rounded_rectangle(self.xy(box), max(1, round(radius / self.scale)), fill=fill,
                                     outline=stroke, width=max(1, round(width / self.scale)))
        else:
            self.d.rectangle(self.xy(box), fill=fill, outline=stroke, width=max(1, round(width / self.scale)))

    def ellipse(self, box, fill, stroke=None, width=1):
        self.d.ellipse(self.xy(box), fill=fill, outline=stroke, width=max(1, round(width / self.scale)))

    def circle(self, x, y, radius, fill, stroke=None, width=1):
        self.ellipse((x - radius, y - radius, x + radius, y + radius), fill, stroke, width)

    def line(self, points, color, width=1):
        self.d.line([self.xy(p) for p in points], fill=color, width=max(1, round(width / self.scale)), joint="curve")

    def poly(self, points, fill):
        self.d.polygon([self.xy(p) for p in points], fill=fill)

    def text(self, xy, text, face, color, anchor="lt"):
        self.d.text(self.xy(xy), text, font=face, fill=color, anchor=anchor)


def route_point(t):
    return (
        START_X + (SLOT_X - START_X) * t,
        TOKEN_Y - math.sin(math.pi * t) * 81 - 35 * ease((t - .86) / .14),
    )


POWER_ROUTE = [(SLOT_X, 490), (SLOT_X, TRACK_Y), (LAMP_X, TRACK_Y), (LAMP_X, 447)]


def track_until(progress):
    length = sum(math.dist(a, b) for a, b in zip(POWER_ROUTE, POWER_ROUTE[1:]))
    remaining = progress * length
    points = POWER_ROUTE[:1]
    for a, b in zip(POWER_ROUTE, POWER_ROUTE[1:]):
        segment = math.dist(a, b)
        if remaining < segment:
            unit = remaining / segment
            points.append((a[0] + (b[0] - a[0]) * unit, a[1] + (b[1] - a[1]) * unit))
            break
        points.append(b)
        remaining -= segment
    return points


@cache
def background(style):
    name = style.id
    size = (320, 180) if name == "pixel-quest" else (WIDTH, HEIGHT)
    image = Image.new("RGB", size, style.paper)
    if name in {"ink", "vintage-engraving", "clay-diorama", "noir-cinematic"}:
        y, x = np.mgrid[:HEIGHT, :WIDTH]
        rng = np.random.default_rng(68)
        noise = rng.normal(0, 1.3 if name == "noir-cinematic" else 2.1, (HEIGHT, WIDTH))
        gradient = noise[:, :, None] + np.array(rgb(style.paper))
        if name == "vintage-engraving":
            edge = np.clip(((x - 640) / 740) ** 2 + ((y - 343) / 435) ** 2, 0, 1)
            gradient -= edge[:, :, None] * np.array([27, 33, 37])
        elif name == "clay-diorama":
            light = np.exp(-(((x - 525) / 680) ** 2 + ((y - 265) / 475) ** 2))
            gradient += light[:, :, None] * np.array([17, 30, 27])
        elif name == "noir-cinematic":
            light = np.exp(-(((x - 762) / 536) ** 2 + ((y - 388) / 289) ** 2))
            gradient += light[:, :, None] * np.array([26, 47, 47])
        image = Image.fromarray(np.clip(gradient, 0, 255).astype("uint8"))

    c = Canvas(image, 4 if name == "pixel-quest" else 1)
    if name == "ink":
        c.rect((105, 210, 1195, 560), "#1A1E22", radius=12)
        c.rect((94, 199, 1182, 548), "#FBF7EC", style.ink, 4, radius=10)
        c.line([(105, 513), (1172, 513)], "#CCC4AD", 2)
        for x in range(120, 1160, 52):
            c.line([(x, 523), (x + 14, 513)], "#DAD0B7", 2)
    elif name == "clean-info":
        for x in range(0, WIDTH, 50):
            c.line([(x, 0), (x, HEIGHT)], "#D3D0C6" if x % 250 == 0 else "#E4E2DA", 2 if x % 250 == 0 else 1)
        for y in range(0, HEIGHT, 50):
            c.line([(0, y), (WIDTH, y)], "#D3D0C6" if y % 250 == 0 else "#E4E2DA", 2 if y % 250 == 0 else 1)
        c.rect((83, 200, 1197, 557), "#FFFFFF", "#141414", 2, radius=22)
        for x in range(145, 1180, 44):
            c.line([(x, 538), (x, 545)], "#D3D0C6", 2)
    elif name == "soft-flat":
        c.ellipse((-140, 467, 936, 869), "#D7C9FF")
        c.ellipse((477, 429, 1495, 853), "#BFEEDD")
        c.ellipse((91, 453, 401, 538), "#FFE6CA")
        c.ellipse((490, 434, 810, 548), "#C8BBFF")
        c.ellipse((895, 423, 1205, 533), "#D5F1D8")
        c.circle(1134, 249, 74, "#FFEDD1")
        for x, y, r in [(112, 308, 10), (301, 238, 12), (488, 298, 8), (915, 239, 9), (1189, 321, 8)]:
            c.circle(x, y, r, "#E9DAFF")
    elif name == "pixel-quest":
        c.rect((60, 192, 1219, 566), "#141738", "#F3EAD2", 4)
        c.rect((76, 208, 1203, 550), "#11152F", "#495099", 4)
        rng = random.Random(901)
        for _ in range(55):
            x = rng.randrange(23, 297) * 4
            y = rng.randrange(55, 126) * 4
            width = 4 if x % 3 else 8
            c.rect((x, y, x + width - 1, y + width - 1), rng.choice(["#2B3266", "#343B6D", "#52588A"]))
        for x in range(104, 1193, 40):
            c.rect((x, 528, x + 31, 535), "#282F5C")
            c.rect((x, 536, x + 31, 543), "#1B2149")
        for x in (80, 1188):
            for y in (212, 532):
                c.rect((x, y, x + 11, y + 11), "#FFD23F")
    elif name == "vintage-engraving":
        for inset, width in [(66, 3), (73, 1)]:
            c.rect((inset, 196, WIDTH - inset, 561), None, "#7C5431", width)
        for x in range(82, 1198, 13):
            c.line([(x, 541), (x + 16, 523)], "#B79765", 1)
            c.line([(x + 26, 547), (x + 13, 525)], "#BF9D6C", 1)
        for x in range(109, 1190, 167):
            c.line([(x, 210), (x, 551)], "#CFB17B", 1)
        c.circle(1116, 258, 22, None, "#A3241A", 2)
        c.line([(1101, 258), (1131, 258)], "#A3241A", 1)
        c.line([(1116, 243), (1116, 273)], "#A3241A", 1)
    elif name == "clay-diorama":
        c.ellipse((112, 484, 1170, 602), "#D09A8D")
        c.rect((119, 411, 1161, 555), "#C98C7C", radius=69)
        c.rect((119, 397, 1161, 530), "#FFE5C9", radius=66)
        c.rect((147, 417, 1133, 514), "#F8D4BC", radius=41)
        c.ellipse((101, 186, 203, 250), "#F8C8AC")
        c.ellipse((1111, 239, 1169, 283), "#F6C3A9")
        c.ellipse((94, 451, 166, 493), "#FDE3C8")
    elif name == "noir-cinematic":
        for x in range(132, 1212, 136):
            c.line([(x, 220), (x, 514)], "#153538", 3)
            c.line([(x + 7, 225), (x + 7, 519)], "#11272B", 2)
        c.poly([(58, 511), (1217, 511), (1280, 572), (0, 572)], "#101C1D")
        c.line([(56, 511), (1219, 511)], "#2B4141", 2)
        for x in range(143, 1254, 145):
            c.line([(x, 514), (x - 68, 566)], "#202D2C", 1)
        rng = random.Random(996)
        for _ in range(86):
            x, y = rng.randint(110, 1190), rng.randint(211, 533)
            c.circle(x, y, 1, rng.choice(["#1C3435", "#46554B", "#536052"]))
    return image


@cache
def glow_texture(size, color):
    coords = np.linspace(-1, 1, size)
    yy, xx = np.meshgrid(coords, coords)
    mask = np.clip(1 - np.hypot(xx, yy), 0, 1) ** 2
    layer = np.empty((size, size, 4), dtype=np.uint8)
    layer[:, :, :3] = rgb(color)
    layer[:, :, 3] = (mask * 255).astype(np.uint8)
    return Image.fromarray(layer)


@cache
def glow_mask(size, color, alpha):
    source = glow_texture(size, color)
    return source.getchannel("A").point(lambda value: round(value * alpha))


def glow(c, x, y, radius, color, power):
    size = radius * 2
    amount = round(power * 40) / 40
    source = glow_texture(size, color)
    c.img.paste(source, (round(x - radius), round(y - radius)), glow_mask(size, color, amount))


def hatch(c, x, y, rx, ry, tone):
    step = 8
    for family in (-1, 1):
        for dx in range(-rx - ry, rx + ry + 1, step):
            points = []
            for dy in range(-ry, ry + 1, 2):
                xx = dx + family * dy
                if (xx / rx) ** 2 + (dy / ry) ** 2 < 0.92:
                    points.append((x + xx, y + dy))
            if len(points) > 1:
                c.line([points[0], points[-1]], tone, 1)


def passive_markers(c, style, motion):
    name = style.id
    route = [route_point(i / 28) for i in range(29)]
    muted = mix(style.paper, style.ink, 0.34)
    if name == "noir-cinematic":
        muted = "#435453"
    if name == "pixel-quest":
        muted = "#5F6696"
    for i, point in enumerate(route[2:-3:2], 1):
        reached = motion.approach >= i / 14
        color = style.signal if reached else muted
        if name in {"pixel-quest", "clean-info", "ink"}:
            x, y = point
            c.rect((x - 3, y - 3, x + 3, y + 3), color)
        else:
            c.circle(*point, 3 if name != "soft-flat" else 5, color)
    track = "#434951" if name == "ink" else muted
    if name == "clay-diorama":
        track = "#CFAC91"
        c.line([(x, y + 4) for x, y in POWER_ROUTE], "#EFC4AC", 17)
    if name == "vintage-engraving":
        c.line([(x, y + 5) for x, y in POWER_ROUTE], "#93704B", 2)
    c.line(POWER_ROUTE, track, 11 if name in {"ink", "clay-diorama", "soft-flat"} else 4)
    if motion.signal > 0:
        lit = track_until(motion.signal)
        c.line(lit, style.signal, 8 if name != "pixel-quest" else 8)
        if motion.signal < 1:
            if name == "noir-cinematic":
                glow(c, *lit[-1], 52, style.signal, 0.84)
            if name == "pixel-quest":
                x, y = lit[-1]
                c.rect((x - 8, y - 8, x + 8, y + 8), "#FFF8E7")
            else:
                c.circle(*lit[-1], 10, style.signal)
                c.circle(*lit[-1], 4, "#FFF8E7")


def receiver(c, style, motion):
    name = style.id
    x, y = SLOT_X, 411
    bounds = (x - 108, y - 61, x + 108, y + 81)
    if name == "ink":
        c.rect((x - 97, y - 51, x + 121, y + 88), style.ink, radius=9)
        c.poly([(x - 108, y - 61), (x - 78, y - 92), (x + 78, y - 92), (x + 108, y - 61)], "#76A1B8")
        c.line([(x - 108, y - 61), (x - 78, y - 92), (x + 78, y - 92), (x + 108, y - 61)], style.ink, 5)
        c.rect(bounds, style.case, style.ink, 5, radius=10)
        for dx in (-82, 82):
            c.circle(x + dx, y + 56, 5, style.ink)
            c.line([(x + dx - 4, y + 56), (x + dx + 4, y + 56)], "#B9C9CD", 2)
    elif name == "clean-info":
        c.rect((x - 74, y - 91, x + 74, y + 74), "#F4F3EE", style.ink, 2, radius=23)
        c.rect(bounds, "#FFFFFF", style.ink, 3, radius=20)
        for dx in (-83, 83):
            c.line([(x + dx, y - 16), (x + dx, y + 42)], "#D3D0C6", 2)
    elif name == "soft-flat":
        c.ellipse((x - 111, y + 58, x + 114, y + 100), "#A98CE1")
        c.rect((x - 112, y - 42, x + 112, y + 79), style.case_dark, radius=51)
        c.rect((x - 112, y - 70, x + 112, y + 62), style.case, radius=52)
        c.circle(x - 70, y + 25, 14, "#E8D9FF")
        c.circle(x + 70, y + 25, 14, "#E8D9FF")
    elif name == "pixel-quest":
        c.poly([(x - 110, y - 38), (x - 78, y - 82), (x + 78, y - 82), (x + 110, y - 38)], "#495099")
        c.rect((x - 108, y - 60, x + 108, y + 80), style.case_dark, "#DAD6E9", 8)
        c.rect((x - 96, y - 43, x + 96, y + 68), style.case, "#495099", 4)
        for dx in (-93, 85):
            c.rect((x + dx, y + 51, x + dx + 7, y + 62), "#AAB0DC")
    elif name == "vintage-engraving":
        c.poly([(x - 108, y - 61), (x - 73, y - 91), (x + 73, y - 91), (x + 108, y - 61)], "#C6A16C")
        c.line([(x - 108, y - 61), (x - 73, y - 91), (x + 73, y - 91), (x + 108, y - 61)], style.ink, 3)
        c.rect(bounds, "#C6A36E", style.ink, 5, radius=22)
        hatch(c, x, y + 17, 100, 58, "#987448")
        c.rect((x - 97, y - 50, x + 97, y + 69), None, "#76532D", 2, radius=14)
    elif name == "clay-diorama":
        c.ellipse((x - 121, y + 42, x + 124, y + 93), "#C1947E")
        c.rect((x - 109, y - 53, x + 110, y + 82), style.case_dark, radius=46)
        for pass_index in range(20):
            tone = mix(style.case, "#B9F0DA", pass_index / 22)
            c.rect((x - 108 + pass_index, y - 72 + pass_index, x + 108 - pass_index,
                    y + 70 - 2.5 * pass_index), tone, radius=46 - pass_index)
        c.line([(x - 74, y - 50), (x - 45, y - 60), (x + 33, y - 61)], "#C6F7E4", 5)
    else:
        glow(c, x, y + 50, 153, "#328D89", 0.28)
        c.rect((x - 116, y - 47, x + 122, y + 91), "#090C0C", radius=13)
        c.poly([(x - 108, y - 61), (x - 73, y - 92), (x + 73, y - 92), (x + 108, y - 61)], "#263F3C")
        c.line([(x - 108, y - 61), (x - 73, y - 92), (x + 73, y - 92), (x + 108, y - 61)], "#607E6F", 3)
        c.rect(bounds, style.case_dark, "#56716A", 3, radius=10)
        c.line([(x - 95, y + 63), (x + 95, y + 63)], "#233E3D", 3)

    slot_y = SLOT_Y - 1
    slot = (x - 64, slot_y - 7, x + 64, slot_y + 14)
    lip = c.xy((x - 70, slot_y + 10, x + 70, y + 28))
    front = c.img.crop(lip) if motion.approach > .84 else None
    draw_token(c, style, motion)
    if front is not None:
        c.img.paste(front, lip[:2])
    slot_color = "#28163E" if name == "soft-flat" else "#102225" if name == "clay-diorama" else "#29251E" if name == "vintage-engraving" else "#0A1015"
    slot_border = "#977CDB" if name == "soft-flat" else style.ink
    c.rect(slot, slot_color, slot_border, 2, radius=5 if name == "pixel-quest" else 12)
    active = motion.insertion >= .86
    light_color = style.signal if active else mix(style.case_dark, style.ink, .24)
    if name == "noir-cinematic" and active:
        glow(c, x, y + 31, 64, style.signal, .55)
    c.circle(x, y + 31, 13 if name != "pixel-quest" else 12, light_color, style.ink, 2)
    if active:
        c.circle(x - 3, y + 28, 3, "#FFF8E7")


def draw_token(c, style, motion):
    name = style.id
    x, y = motion.token
    if motion.insertion >= .97:
        return
    flatten = 1 - .58 * motion.insertion
    rx = 47 if name != "pixel-quest" else 44
    ry = 48 * flatten
    if name == "soft-flat":
        rx *= 1 + .10 * math.sin(motion.approach * math.pi * 2)
    dark = mix(style.coin, style.ink, .46)
    edge = style.ink if name in {"ink", "vintage-engraving"} else dark
    if name == "noir-cinematic":
        glow(c, x, y, 100, style.coin, 0.36)
        dark = "#73542C"
    if name == "pixel-quest":
        points = [(-28, -44), (28, -44), (28, -36), (36, -36), (36, -28), (44, -28),
                  (44, 28), (36, 28), (36, 36), (28, 36), (28, 44), (-28, 44), (-28, 36),
                  (-36, 36), (-36, 28), (-44, 28), (-44, -28), (-36, -28), (-36, -36), (-28, -36)]
        transformed = [(x + dx, y + dy * flatten) for dx, dy in points]
        c.poly([(xx + 7, yy + 8) for xx, yy in transformed], "#FF9A3C")
        c.poly(transformed, style.coin)
        c.rect((x - 18, y - 27 * flatten, x + 18, y - 18 * flatten), "#FFF8E7")
        c.rect((x - 10, y - 11 * flatten, x + 10, y + 15 * flatten), "#754823")
        c.rect((x - 18, y + 15 * flatten, x + 18, y + 22 * flatten), "#754823")
        return
    c.ellipse((x - rx + 5, y - ry + 7, x + rx + 5, y + ry + 7), dark)
    outline = 4 if name in {"ink", "vintage-engraving"} else 2
    c.ellipse((x - rx, y - ry, x + rx, y + ry), style.coin, edge, outline)
    inner = mix(style.coin, "#FFFFFF", .25)
    c.ellipse((x - rx + 9, y - ry + 7, x + rx - 9, y + ry - 7), inner, edge, 2)
    if name == "clay-diorama":
        for i in range(10):
            c.ellipse((x - 35 + i, y - ry + 8 + i, x + 30 - i, y + ry - 11 - i),
                      mix("#F8BD57", "#FFD787", i / 10))
    if name == "vintage-engraving":
        hatch(c, x, y, 33, max(12, round(ry - 10)), "#AA7B4A")
    if name == "soft-flat":
        c.circle(x - 11, y - 4, 4, dark)
        c.circle(x + 11, y - 4, 4, dark)
        c.d.arc(c.xy((x - 14, y - 4, x + 14, y + 17)), 12, 168, fill=dark, width=3)
    else:
        c.poly([(x, y - 23 * flatten), (x + 16, y), (x, y + 23 * flatten),
                (x - 16, y)], edge)


def lamp(c, style, motion):
    name = style.id
    x, y = LAMP_X, 358
    width = 61
    border = style.ink
    off = "#E3D5AD"
    if name == "soft-flat":
        off, border = "#E9D8FF", None
    elif name == "clean-info":
        off = "#FFFFFF"
    elif name == "clay-diorama":
        off, border = "#EBC6A5", "#C99C7E"
    elif name == "noir-cinematic":
        off, border = "#1A2C2A", "#7E977D"
        if motion.glow > 0:
            glow(c, x, y, 180, style.lamp, .85 * motion.glow)
    elif name == "pixel-quest":
        off, border = "#495099", "#AAB0DC"
    elif name == "vintage-engraving":
        off = "#D8B884"
    glow_color = mix(off, style.lamp, motion.glow)
    if motion.glow > 0 and name not in {"noir-cinematic", "pixel-quest", "clean-info"}:
        glow(c, x, y, 140, style.lamp, .53 * motion.glow)
    if name == "pixel-quest":
        points = [(x - 36, y - 60), (x + 36, y - 60), (x + 36, y - 52), (x + 52, y - 52),
                  (x + 52, y - 36), (x + 60, y - 36), (x + 60, y + 25), (x + 46, y + 25),
                  (x + 46, y + 49), (x + 30, y + 49), (x + 30, y + 61), (x - 30, y + 61),
                  (x - 30, y + 49), (x - 46, y + 49), (x - 46, y + 25), (x - 60, y + 25),
                  (x - 60, y - 36), (x - 52, y - 36), (x - 52, y - 52), (x - 36, y - 52)]
        c.poly(points, border)
        c.poly([(x + (xx - x) * .86, y + (yy - y) * .86) for xx, yy in points], glow_color)
    else:
        c.circle(x, y, width, glow_color, border, 4)
        c.rect((x - 30, y + 29, x + 30, y + 63), glow_color, radius=13)
        if name == "vintage-engraving" and motion.glow < .8:
            hatch(c, x, y, 51, 53, "#C5A16D")
    highlight = mix(off, "#FFF8E7", .70) if name != "noir-cinematic" else "#728E81"
    if name != "pixel-quest":
        c.d.arc(c.xy((x - 43, y - 44, x + 43, y + 43)), 199, 262, fill=highlight, width=4)
    base = style.case_dark if name == "noir-cinematic" else style.case
    c.rect((x - 33, y + 53, x + 33, y + 92), base, border, 3, radius=4 if name == "pixel-quest" else 9)
    if name == "soft-flat":
        for dy in (64, 77):
            c.line([(x - 22, y + dy), (x + 22, y + dy)], "#8C76D3", 3)
    else:
        for dy in (64, 77):
            c.line([(x - 20, y + dy), (x + 20, y + dy)], border, 2)
    filament = style.ink if name not in {"noir-cinematic", "pixel-quest"} else "#AAB0DC"
    if name in {"noir-cinematic", "pixel-quest"} and motion.glow > .15:
        filament = "#FFF3C1"
    c.line([(x - 13, y + 26), (x - 19, y - 9), (x - 8, y - 15), (x + 3, y - 6),
            (x + 15, y - 15), (x + 18, y - 9), (x + 12, y + 25)], filament, 4)
    if motion.glow > .12:
        for angle in (195, 230, 270, 310, 345):
            angle = math.radians(angle)
            ray = style.signal if name == "vintage-engraving" else style.lamp
            if name == "ink":
                ray = "#B9781B"
            if name == "soft-flat":
                ray = "#B9783C"
            points = [(x + math.cos(angle) * distance, y + math.sin(angle) * distance)
                      for distance in (77, 78 + 23 * motion.glow)]
            c.line(points, ray, 8 if name == "pixel-quest" else 4)


def draw_frame(style, frame, faces):
    motion = Motion.at(frame)
    name = style.id
    c = Canvas(background(style).copy(), 4 if name == "pixel-quest" else 1)
    passive_markers(c, style, motion)
    receiver(c, style, motion)
    lamp(c, style, motion)
    if name == "noir-cinematic":
        c.rect((0, 0, WIDTH, 48), "#05080A")
        c.rect((0, 671, WIDTH, HEIGHT), "#05080A")
    family = faces[1] if name == "vintage-engraving" else faces[0]
    title = font(family, 53 // c.scale)
    subtitle = font(family, 30 // c.scale)
    detail = font(family, 25 // c.scale)
    top = 105 if name == "noir-cinematic" else 85
    c.text((85, top), motion.label, title, style.ink)
    hint = "토큰" if frame < 78 else "신호" if frame < 96 else "점등"
    hint_right = "꺼짐" if frame < 96 else "켜짐"
    c.text((89, 615), hint, subtitle, style.ink)
    c.text((1190, 615), hint_right, subtitle, style.ink, anchor="rt")
    track_color = mix(style.paper, style.ink, .25)
    if name == "noir-cinematic":
        track_color = "#3E5151"
    if name == "soft-flat":
        track_color = "#998CC2"
    c.line([(194, 631), (1082, 631)], track_color, 2 if name != "pixel-quest" else 4)
    c.line([(194, 631), (194 + 888 * min(frame / 96, 1), 631)], style.signal, 4)
    if name == "pixel-quest":
        c.text((1189, top + 17), "1 / 1" if frame >= 96 else "0 / 1", detail, style.ink, anchor="rt")
        return c.img.resize((WIDTH, HEIGHT), Image.Resampling.NEAREST)
    return c.img


def default_font_dir():
    return Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"


def encode(style, args):
    args.output.mkdir(parents=True, exist_ok=True)
    name = f"style-{style.id}"
    video = args.output / f"{name}.mp4"
    poster = args.output / f"{name}.webp"
    command = [
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{WIDTH}x{HEIGHT}", "-framerate", str(FPS),
        "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "17",
        "-pix_fmt", "yuv420p", "-threads", "4", "-movflags", "+faststart", str(video),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(FRAME_COUNT):
            encoder.stdin.write(draw_frame(style, frame, args.faces).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise subprocess.CalledProcessError(encoder.returncode, command)
    subprocess.run([
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", str(POSTER_FRAME / FPS),
        "-i", str(video), "-frames:v", "1", "-c:v", "libwebp", "-quality", "91", str(poster),
    ], check=True)
    return video, poster


def verify(video, poster, args):
    probe = subprocess.run([
        args.ffprobe, "-v", "error", "-show_entries",
        "stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_frames:format=duration",
        "-of", "json", str(video),
    ], check=True, capture_output=True, text=True)
    info = json.loads(probe.stdout)
    expected = {
        "codec_name": "h264", "width": WIDTH, "height": HEIGHT, "pix_fmt": "yuv420p",
        "avg_frame_rate": f"{FPS}/1", "nb_frames": str(FRAME_COUNT),
    }
    if info["streams"] != [expected] or float(info["format"]["duration"]) != FRAME_COUNT / FPS:
        raise ValueError(f"{video.name}: unexpected stream metadata: {info}")
    data = video.read_bytes()
    if not 0 < data.find(b"moov") < data.find(b"mdat"):
        raise ValueError(f"{video.name}: the MP4 index must precede the media data")
    with Image.open(poster) as image:
        if image.format != "WEBP" or image.size != (WIDTH, HEIGHT):
            raise ValueError(f"{poster.name}: unexpected poster format or dimensions")
        image.load()
    subprocess.run([
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-xerror", "-i", str(video),
        "-f", "null", "-",
    ], check=True)
    print(f"{video.name}: 144 frames, 6.000 s, 1280x720 @ 24 fps, silent, decoded", flush=True)


def contact_sheet(paths, args):
    args.contact_sheet.parent.mkdir(parents=True, exist_ok=True)
    sample_frames = [0, 57, 73, 87, POSTER_FRAME]
    thumb = (320, 180)
    row_height = 219
    sheet = Image.new("RGB", (len(sample_frames) * 325 + 4, row_height * len(paths)), "#161819")
    draw = ImageDraw.Draw(sheet)
    for row, video in enumerate(paths):
        top = row * row_height
        draw.text((4, top + 4), video.stem, font=BUILTIN, fill="white")
        for col, frame in enumerate(sample_frames):
            raw = subprocess.run([
                args.ffmpeg, "-hide_banner", "-loglevel", "error", "-ss", str(frame / FPS),
                "-i", str(video), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1",
            ], check=True, capture_output=True).stdout
            decoded = Image.frombytes("RGB", (WIDTH, HEIGHT), raw)
            x = 4 + col * 325
            sheet.paste(decoded.resize(thumb, Image.Resampling.LANCZOS), (x, top + 20))
            draw.text((x, top + 202), f"{frame / FPS:.2f}s", font=BUILTIN, fill="white")
    sheet.save(args.contact_sheet)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--ffprobe", default="ffprobe")
    parser.add_argument("--font-dir", type=Path, default=default_font_dir())
    parser.add_argument("--output", type=Path, default=SCRIPT_ROOT / "media")
    parser.add_argument("--style", action="append", choices=[style.id for style in STYLES])
    parser.add_argument("--contact-sheet", type=Path)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    args.faces = tuple(str(args.font_dir / face) for face in ("malgunbd.ttf", "batang.ttc"))
    paths = []
    for style in STYLES:
        if args.style and style.id not in args.style:
            continue
        if args.verify_only:
            name = f"style-{style.id}"
            video, poster = args.output / f"{name}.mp4", args.output / f"{name}.webp"
        else:
            video, poster = encode(style, args)
        verify(video, poster, args)
        paths.append(video)
    if args.contact_sheet:
        contact_sheet(paths, args)


if __name__ == "__main__":
    main()
