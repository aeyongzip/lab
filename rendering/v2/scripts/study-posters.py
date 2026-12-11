"""Draw three original research-card diagrams. Requires Pillow and Windows fonts."""

from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SIZE = (640, 360)
FONT_DIR = Path("C:/Windows/Fonts")
OUT = Path(__file__).resolve().parents[1] / "media"


@lru_cache(maxsize=None)
def font(size, family="malgunbd.ttf"):
    return ImageFont.truetype(str(FONT_DIR / family), size)


def label(draw, at, text, size, color, family="malgunbd.ttf", anchor="lt"):
    draw.text(at, text, font=font(size, family), fill=color, anchor=anchor)


def arrow(draw, start, end, color):
    x, y = end
    draw.line((start, end), fill=color, width=2)
    draw.line((x - 7, y - 5, x, y, x - 7, y + 5), fill=color, width=2)


def narration():
    image = Image.new("RGB", SIZE, "#ebeade")
    draw = ImageDraw.Draw(image)
    ink = "#192a23"
    note = "#576359"
    green = "#285e4b"
    line = "#b9bfb2"
    label(draw, (36, 31), "TWO TRACKS / TIMING", 17, note, "consola.ttf")
    label(draw, (36, 63), "말하는 순간에 그래프가 움직인다", 28, ink)

    track_left, track_right = 158, 600
    cue = 373
    label(draw, (36, 144), "내레이션", 20, ink)
    label(draw, (36, 235), "그래프", 20, ink)
    for row in (169, 261):
        draw.line((track_left, row, track_right, row), fill=line, width=2)
    draw.rounded_rectangle((track_left, 129, 600, 168), radius=7, fill="#f9f8ef")
    draw.rounded_rectangle((cue, 129, 600, 168), radius=7, fill="#cadebb")
    label(draw, (175, 139), "초반에는 일정해요", 16, note)
    label(draw, (388, 139), "여기서 공급량이 줄어요", 17, green)
    draw.line((cue, 175, cue, 270), fill="#bd5939", width=2)
    draw.line((173, 218, cue, 218, 474, 250, 594, 250), fill=green, width=5, joint="curve")
    draw.ellipse((cue - 6, 212, cue + 6, 224), fill="#bd5939")
    for x, text, color in ((158, "0초", note), (cue, "2초 · 단서", "#853c2f"), (600, "4초", note)):
        label(draw, (x, 290), text, 17, color, anchor="mt")
    return image


def code():
    image = Image.new("RGB", SIZE, "#17262a")
    draw = ImageDraw.Draw(image)
    pale = "#e9ece5"
    soft = "#a5bab1"
    accent = "#c2e77c"
    label(draw, (36, 32), "CODE / SELECTIVE FOCUS", 17, soft, "consola.ttf")
    label(draw, (36, 63), "바뀐 한 줄만 보여준다", 31, pale)
    draw.rounded_rectangle((36, 121, 603, 300), radius=10, fill="#222f34", outline="#4b605f")
    draw.rounded_rectangle((36, 198, 603, 247), radius=5, fill="#344c43")
    draw.rectangle((36, 198, 42, 247), fill=accent)
    rows = (
        ("12", "const title = 'Intro';", 152, soft),
        ("13", "const fade = ", 211, pale),
        ("14", "show(title, fade);", 265, soft),
    )
    for number, expression, y, color in rows:
        label(draw, (61, y), number, 19, color, "consola.ttf")
        label(draw, (106, y), expression, 21, color, "consola.ttf")
    label(draw, (255, 210), "12", 20, "#b9aeb0", "consola.ttf")
    draw.line((254, 220, 277, 220), fill="#b9aeb0", width=2)
    arrow(draw, (285, 219), (315, 219), accent)
    label(draw, (330, 209), "24;", 24, accent, "consolab.ttf")
    label(draw, (38, 322), "가상 코드 예시", 16, soft)
    return image


def chapters():
    image = Image.new("RGB", SIZE, "#e5e9ec")
    draw = ImageDraw.Draw(image)
    ink = "#162d38"
    muted = "#425a6a"
    teal = "#254d4c"
    label(draw, (36, 32), "LONGFORM / SEGMENT RENDER", 17, muted, "consola.ttf")
    label(draw, (36, 63), "수정된 챕터만 다시 렌더", 31, ink)
    label(draw, (36, 132), "챕터", 18, muted)
    clips = ((143, 273, "01", "#d0dadd", ink), (281, 443, "02 수정", "#2d6361", "#f1f5ed"), (451, 600, "03", "#d0dadd", ink))
    for left, right, text, fill, color in clips:
        draw.rounded_rectangle((left, 124, right, 175), radius=6, fill=fill)
        label(draw, ((left + right) / 2, 142), text, 19, color, anchor="mt")

    draw.line((362, 177, 362, 232), fill=teal, width=2)
    draw.line((356, 226, 362, 232, 368, 226), fill=teal, width=2)
    label(draw, (378, 194), "다시 렌더", 17, teal)
    label(draw, (36, 255), "합본", 18, muted)
    draw.rounded_rectangle((143, 244, 600, 297), radius=8, fill="#aebdc5")
    draw.rectangle((277, 244, 446, 297), fill="#9dbcb4")
    for x in (277, 446):
        draw.line((x, 252, x, 289), fill="#eef2ef", width=2)
    for x, text in ((207, "01"), (362, "02"), (520, "03")):
        label(draw, (x, 262), text, 18, ink, "consola.ttf", anchor="mt")
    return image


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    posters = {
        "study-narration.webp": narration,
        "study-code.webp": code,
        "study-chapters.webp": chapters,
    }
    for name, render in posters.items():
        render().save(OUT / name, "WEBP", quality=91, method=6)
