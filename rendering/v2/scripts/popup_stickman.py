"""Render an original, silent stick-figure scene about a fictional port closure."""

from math import cos, pi, sin
from pathlib import Path
import subprocess

from PIL import Image

from render_support import Canvas, arguments, font


NAME = "stickman-pop-in"
SIZE = (1280, 720)
OUTPUT = (1920, 1080)
FPS = 30
SECONDS = 8

INK = "#172c33"
PAPER = "#f5eddb"
OFFWHITE = "#fffaf0"
SEA = "#a5c9c2"
WAVE = "#c0dcd0"
TEAL = "#176459"
CORAL = "#b94433"
MUSTARD = "#e2a951"
SHORE = "#d7ccaa"


def ease(t, start, end):
    amount = min(1, max(0, (t - start) / (end - start)))
    return amount * amount * (3 - 2 * amount)


class Scene:
    def __init__(self, font_dir):
        self.regular = font_dir / "malgun.ttf"
        self.bold = font_dir / "malgunbd.ttf"
        self.canvas = Canvas(SIZE, PAPER)
        c = self.canvas
        c.circle((922, 208), 87, "#ead7ad")
        c.polygon([(0, 394), (0, 345), (135, 334), (210, 363), (390, 386),
                   (615, 371), (794, 350), (930, 381), (1100, 364), (1280, 339),
                   (1280, 394)], "#dbdfca")
        c.box((0, 394, 1280, 720), SEA)
        c.line([(0, 394), (1280, 394)], "#90afa6", 2)
        c.polygon([(0, 413), (122, 420), (184, 463), (227, 474), (210, 513),
                   (0, 540)], SHORE)
        c.polygon([(1280, 412), (1132, 421), (1101, 445), (1062, 461), (1050, 500),
                   (1201, 527), (1280, 514)], SHORE)
        for x in (83, 185, 1085, 1170):
            c.line([(x, 522), (x, 570)], INK, 6)
        c.box((33, 505, 203, 523), "#ac8762", radius=4, outline=INK, width=3)
        c.box((1031, 508, 1211, 526), "#ac8762", radius=4, outline=INK, width=3)
        c.box((1112, 439, 1214, 509), "#faf0d8", outline=INK, width=3)
        c.polygon([(1099, 446), (1163, 401), (1228, 446)], TEAL)
        c.line([(1099, 446), (1163, 401), (1228, 446)], INK, 3)
        c.box((1150, 469, 1176, 507), "#c48f5a", outline=INK, width=3)
        self.background = c.image.copy()

    def text(self, where, value, size, color, *, bold=False, anchor="lt"):
        self.canvas.text(where, value, font(str(self.bold if bold else self.regular), size),
                         color, anchor=anchor)

    def waves(self, t):
        c = self.canvas
        for i, (x, y, length) in enumerate([
            (268, 438, 54), (679, 448, 70), (872, 428, 66), (954, 469, 39),
            (30, 601, 93), (194, 559, 66), (697, 600, 102), (869, 636, 80), (1130, 600, 95),
        ]):
            x += 6 * sin(t * 2 + i)
            c.line([(x, y), (x + length, y)], WAVE, 3)
            c.line([(x + 5, y + 9), (x + length * .50, y + 9)], WAVE, 2)

    def port_labels(self, t):
        c = self.canvas
        c.box((1050, 341, 1237, 392), OFFWHITE, radius=11, outline=INK, width=2)
        self.text((1143, 367), "물결항", 31, INK, bold=True, anchor="mm")
        if t >= 2.0:
            pulse = 1 + .20 * (1 - ease(t, 2.0, 2.29))
            c.circle((1052, 369), 22 * pulse, CORAL, outline=OFFWHITE, width=3)
            c.line([(1044, 362), (1060, 377)], OFFWHITE, 4)
            c.line([(1060, 362), (1044, 377)], OFFWHITE, 4)
        if t >= 5.0:
            c.box((50, 367, 226, 419), TEAL, radius=11)
            self.text((138, 393), "솔곶항", 31, OFFWHITE, bold=True, anchor="mm")
            c.line([(138, 419), (138, 471)], TEAL, 3)
            c.circle((138, 471), 7, TEAL, outline=OFFWHITE, width=2)

    def sailor(self, x, y, lead, react, turn, bob):
        c = self.canvas
        c.circle((x, y - 100 + bob), 23, OFFWHITE, outline=INK, width=6)
        c.circle((x + lead * 8, y - 103 + bob), 3.5, INK)
        if react:
            c.circle((x + lead * 9, y - 92 + bob), 4.5, INK)
        else:
            c.line([(x + lead * 5, y - 93 + bob), (x + lead * 12, y - 92 + bob)], INK, 3)
        c.line([(x, y - 78 + bob), (x, y - 31)], INK, 8)
        c.line([(x, y - 31), (x - 20, y), (x - 29, y)], INK, 8)
        c.line([(x, y - 31), (x + 20, y), (x + 29, y)], INK, 8)
        c.line([(x, y - 65), (x - lead * 20, y - 47), (x - lead * 35, y - 47)], INK, 7)
        if react or turn:
            dx, dy = (lead * 54, -79) if turn else (lead * 35, -105)
            c.line([(x, y - 65), (x + lead * 20, y - 76), (x + dx, y + dy)], INK, 7)
            c.circle((x + dx, y + dy), 4, INK)
        else:
            c.line([(x, y - 65), (x + lead * 21, y - 43), (x + lead * 34, y - 55)], INK, 7)

    def ship(self, t):
        c = self.canvas
        arrival = ease(t, -.53, 2.24)
        departure = ease(t, 4.96, 7.55)
        swing = cos(pi * ease(t, 4.88, 5.47))
        center_x = 229 + 375 * arrival - 244 * departure
        deck_y = 507 + 3 * sin(t * 3.8)
        lead = 1 if swing >= 0 else -1
        stretch = .48 + .52 * abs(swing)

        def position(x, y):
            return center_x + x * stretch * lead, deck_y + y

        c.line([position(x, 67 + 3 * sin(t * 4 + x)) for x in (-215, -173, -124, -90)], OFFWHITE, 4)
        c.line([position(-200, 82), position(-160, 82), position(-113, 81)], WAVE, 5)
        hull = [position(x, y) for x, y in [(-161, -13), (172, -13), (117, 53), (-109, 53), (-152, 29)]]
        c.polygon(hull, TEAL)
        c.line(hull + [hull[0]], INK, 5)
        c.line([position(-130, 24), position(140, 24)], MUSTARD, 4)
        c.line([position(-151, -14), position(160, -14)], OFFWHITE, 4)
        for local_x in (-63, 2, 66):
            c.circle(position(local_x, 5), 7, PAPER, outline=INK, width=2)
        for local_x in (-144, -110):
            x, y = position(local_x, -49)
            c.box((x - 14 * stretch, y, x + 14 * stretch, y + 28), MUSTARD,
                  radius=3, outline=INK, width=2)

        x, y = position(49, -15)
        if abs(swing) > .26:
            second_x, second_y = position(-51, -16)
            self.sailor(second_x, second_y, lead, False, False, sin(t * 5) * 2)
        react = 1.97 <= t < 4.88
        self.sailor(x, y, lead, react, t >= 4.88, sin(t * 5 + 1) * 2)
        if 1.98 <= t < 2.50:
            for dx, dy in [(8, -158), (37, -150), (51, -132)]:
                c.line([(x + dx * lead, y + dy), (x + (dx + 7) * lead, y + dy - 12)], CORAL, 4)
        return x, y - 136

    def notice(self, t, captain):
        if not 1.97 <= t < 4.95:
            return
        c = self.canvas
        progress = ease(t, 1.97, 2.21)
        x0, x1 = 227 - 18 * progress, 1053 + 18 * progress
        y0 = 198 - 20 * progress
        y1 = y0 + 153
        point_x, point_y = captain
        c.box((x0 + 8, y0 + 10, x1 + 8, y1 + 10), "#d6c9b0", radius=16)
        c.polygon([(point_x - 17, y1 - 5), (point_x + 24, y1 - 5), (point_x + 4, point_y)], INK)
        c.polygon([(point_x - 12, y1 - 8), (point_x + 18, y1 - 8), (point_x + 4, point_y - 6)], OFFWHITE)
        c.box((x0, y0, x1, y1), OFFWHITE, radius=16, outline=INK, width=3)
        c.line([(x0 + 34, y0 + 29), (x0 + 34, y1 - 27)], CORAL, 6)
        self.text((x0 + 57, y0 + 19), "가상 공고", 29, CORAL, bold=True)
        self.text((x0 + 57, y0 + 68), "물결항 입항을 중단한다", 53, INK, bold=True)

    def direction(self, t):
        c = self.canvas
        if t >= 4.95:
            end = 850 - 582 * ease(t, 4.95, 5.88)
            c.line([(855, 645), (end, 645)], TEAL, 7)
            c.polygon([(end - 23, 645), (end + 3, 631), (end + 3, 659)], TEAL)
        elif t < 1.98:
            for x in range(720, 942, 27):
                c.circle((x, 646), 3, TEAL)
            c.polygon([(954, 646), (933, 633), (933, 659)], TEAL)

    def frame(self, t):
        self.canvas.image.paste(self.background)
        self.waves(t)
        self.port_labels(t)
        self.direction(t)
        captain = self.ship(t)
        self.notice(t, captain)
        self.text((76, 57), "가상 항만 사례", 28, TEAL, bold=True)
        resolution = t >= 4.95
        self.text((76, 98), "솔곶항으로 우회" if resolution else "항구가 닫히면?", 64, INK, bold=True)
        return self.canvas.image.resize(OUTPUT, Image.Resampling.LANCZOS)


def main():
    parser = arguments(__doc__)
    parser.set_defaults(output=Path(__file__).resolve().parents[1] / "media" / "popup")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    movie = args.output / f"{NAME}.mp4"
    poster = args.output / f"{NAME}.webp"
    scene = Scene(args.font_dir)
    command = [
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", "1920x1080",
        "-framerate", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
        "-preset", "veryfast", "-crf", "17", "-threads", "4", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(movie),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(SECONDS * FPS):
            encoder.stdin.write(scene.frame(frame / FPS).tobytes())
        encoder.stdin.close()
        if encoder.wait() != 0:
            raise subprocess.CalledProcessError(encoder.returncode, command)
    subprocess.run([
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", "2.50",
        "-i", str(movie), "-frames:v", "1", "-c:v", "libwebp", "-quality", "90", str(poster),
    ], check=True)


if __name__ == "__main__":
    main()
