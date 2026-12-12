"""Build the 25-shot split-screen reel using the two five-second batches.

Requires Python 3.11+, Pillow, Node.js and FFmpeg (libx264).
Set FFMPEG and REEL_FONT to override the executable and Korean typeface.
"""
import json
import os
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SITE = Path(__file__).resolve().parents[2]
MEDIA = SITE / "media"
OUTPUT = MEDIA / "codex63"
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
FONT = os.environ.get("REEL_FONT", "NotoSansKR-VF.ttf")


def catalog():
    # Follow the user-visible experiment order, including the popup trilogy.
    code = """
        global.window = {};
        require('./render-tests.js');
        require('./studies.js');
        const items = [...window.renderingTestBatch.items, ...window.renderingStudies.experiments];
        process.stdout.write(JSON.stringify(items.map(({id, title}) => [id, title])));
    """
    return json.loads(subprocess.check_output(["node", "-e", code], cwd=SITE))


def font(size, weight):
    face = ImageFont.truetype(FONT, size)
    if "VF" in FONT:
        face.set_variation_by_axes([weight])
    return face


def backdrop(target, title, number, total):
    page = Image.new("RGB", (1920, 1080), "#181a1f")
    draw = ImageDraw.Draw(page)
    white, secondary = "#f7f4ec", "#babfc8"
    salmon, mint = "#ffb190", "#8ae1cd"
    draw.text((42, 50), title, fill=white, font=font(54, 730), anchor="lt")
    draw.text((1878, 54), f"{number:02} / {total}", fill=secondary, font=font(39, 540), anchor="rt")
    draw.line((42, 153, 1878, 153), fill="#41454c", width=2)
    for left, label, model, accent in [
        (42, "닷", "GPT-6.2 Astra Max", salmon),
        (982, "코덱스", "GPT-6.3 Astra Max", mint),
    ]:
        draw.ellipse((left, 216, left + 18, 234), fill=accent)
        draw.text((left + 38, 223), label, fill=white, font=font(39, 710), anchor="lm")
        draw.text((left + 896, 223), model, fill=accent, font=font(34, 570), anchor="rm")
    draw.text((42, 887), "같은 주제  /  각 5초", fill=white, font=font(32, 600), anchor="lm")
    draw.text((1878, 887), "1920 × 1080     30 fps", fill=secondary, font=font(31, 460), anchor="rm")
    for index in range(total):
        start = round(42 + index * 1836 / total)
        end = round(42 + (index + 1) * 1836 / total) - 7
        color = mint if index == number - 1 else "#737983" if index < number else "#3b4047"
        draw.rectangle((start, 973, end, 980), fill=color)
    page.save(target)


def encode_pair(source_id, label, number, total, directory):
    card = directory / "backdrop.png"
    backdrop(card, label, number, total)
    # Use the full source frames at their native timestamps, with no cropping.
    graph = (
        "[0:v]scale=896:504:flags=lanczos[l];"
        "[1:v]scale=896:504:flags=lanczos[r];"
        "[2:v][l]overlay=42:288:shortest=1[tmp];"
        "[tmp][r]overlay=982:288:shortest=1,format=yuv420p[out]"
    )
    path = directory / f"{number:02}.mp4"
    subprocess.run([
        FFMPEG, "-nostdin", "-v", "error", "-y",
        "-threads", "2", "-i", MEDIA / "astra" / (source_id + ".mp4"),
        "-threads", "2", "-i", OUTPUT / (source_id + ".mp4"),
        "-loop", "1", "-framerate", "30", "-i", card,
        "-filter_complex_threads", "2", "-filter_complex", graph, "-map", "[out]",
        "-frames:v", "150", "-an", "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "18", "-threads", "4", "-g", "150", path,
    ], check=True)
    print(number, source_id, path.stat().st_size, flush=True)
    return path


def main():
    shots = catalog()
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        clips = [
            encode_pair(key, label, number, len(shots), directory)
            for number, (key, label) in enumerate(shots, 1)
        ]
        playlist = directory / "clips.txt"
        playlist.write_text("".join(f"file '{clip.name}'\n" for clip in clips), encoding="utf-8")
        movie = OUTPUT / "comparison.mp4"
        subprocess.run([
            FFMPEG, "-nostdin", "-v", "error", "-y", "-f", "concat", "-i", playlist.name,
            "-c", "copy", "-movflags", "+faststart", movie,
        ], cwd=directory, check=True)
        subprocess.run([
            FFMPEG, "-nostdin", "-v", "error", "-y", "-ss", "3.9", "-i", movie,
            "-frames:v", "1", "-vf", "scale=960:-2:flags=lanczos", "-quality", "91",
            movie.with_suffix(".webp"),
        ], check=True)


if __name__ == "__main__":
    main()
