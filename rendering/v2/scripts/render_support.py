import argparse
import os
from functools import lru_cache
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont


WIDTH = 1280
HEIGHT = 720
FPS = 24
SECONDS = 6
SCALE = 2


class Canvas:
    def __init__(self, size, background):
        self.image = Image.new("RGB", tuple(round(value * SCALE) for value in size), background)
        self.draw = ImageDraw.Draw(self.image)

    def box(self, bounds, fill, *, radius=0, outline=None, width=1):
        bounds = scale_values(bounds)
        if radius:
            self.draw.rounded_rectangle(bounds, radius * SCALE, fill, outline, width * SCALE)
        else:
            self.draw.rectangle(bounds, fill, outline, width * SCALE)

    def line(self, points, fill, width=1):
        self.draw.line([scale_values(point) for point in points], fill, width * SCALE, joint="curve")

    def circle(self, center, radius, fill, *, outline=None, width=1):
        x, y = center
        bounds = scale_values((x - radius, y - radius, x + radius, y + radius))
        self.draw.ellipse(bounds, fill, outline, width * SCALE)

    def polygon(self, points, fill):
        self.draw.polygon([scale_values(point) for point in points], fill=fill)

    def text(self, position, label, typeface, fill, *, anchor="lt"):
        self.draw.text(scale_values(position), label, font=typeface, fill=fill, anchor=anchor)

    def paste(self, source, position):
        self.image.paste(source.image, scale_values(position))


def scale_values(values):
    return tuple(round(value * SCALE) for value in values)


@lru_cache
def font(path, size):
    return ImageFont.truetype(path, size * SCALE)


def arguments(description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--font-dir", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "media")
    return parser


def encode(name, frame_at, poster_time, args):
    args.output.mkdir(parents=True, exist_ok=True)
    video = args.output / f"{name}.mp4"
    poster = args.output / f"{name}.webp"
    command = [
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo",
        "-pixel_format", "rgb24", "-video_size", f"{WIDTH}x{HEIGHT}", "-framerate", str(FPS),
        "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(video),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame_number in range(FPS * SECONDS):
            frame = frame_at(frame_number / FPS).image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
            encoder.stdin.write(frame.tobytes())
        encoder.stdin.close()
        if encoder.wait() != 0:
            raise subprocess.CalledProcessError(encoder.returncode, command)
    subprocess.run([
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", str(poster_time),
        "-i", str(video), "-frames:v", "1", "-c:v", "libwebp", "-quality", "91", str(poster),
    ], check=True)
