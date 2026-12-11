import hashlib
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from render_support import Canvas, FPS, HEIGHT, WIDTH, arguments, font


FRAMES = 2 * FPS
BACKGROUND = "#1e2434"
PANEL = "#2c3447"
TEXT = "#faf7ed"
MUTED = "#bec7d7"
LINE = "#535d74"
KEEP = "#81dec5"
REPLACE = "#ffba83"
CHAPTERS = ("접수", "정리", "검수")
X_POSITIONS = (54, 457, 860)


def generate_frame(args, chapter, frame, revised):
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    canvas = Canvas((WIDTH, HEIGHT), BACKGROUND)
    canvas.text((53, 45), "가운데 장만 다시 만들기", font(bold, 51), TEXT)
    mode = REPLACE if chapter == 1 and revised else KEEP
    canvas.box((54, 138, 1226, 459), PANEL, radius=19)
    canvas.box((54, 167, 62, 429), mode, radius=3)
    canvas.text((87, 175), f"0{chapter + 1}장  {CHAPTERS[chapter]}", font(bold, 30), mode)
    headlines = ("접수 장면", "기록 4건" if revised else "기록 3건", "검수 장면")
    canvas.text((83, 238), headlines[chapter], font(bold, 73), TEXT)
    notes = ("기존 파일 그대로 연결", "3건에서 4건으로 수정" if revised else "최초 렌더", "기존 파일 그대로 연결")
    canvas.text((88, 354), notes[chapter], font(regular, 31), MUTED)
    for index in range(3):
        x = X_POSITIONS[index]
        accent = REPLACE if index == 1 else KEEP
        active = index == chapter
        canvas.box((x, 507, x + 366, 644), PANEL if active else BACKGROUND,
                   radius=12, outline=accent if active else LINE, width=2)
        canvas.text((x + 17, 525), f"0{index + 1}  {CHAPTERS[index]}", font(bold, 31), TEXT)
        canvas.text((x + 17, 576), "교체" if index == 1 else "재사용", font(bold, 26), accent)
        canvas.text((x + 347, 582), f"{index * 2}–{index * 2 + 2}초", font(regular, 25), MUTED, anchor="rt")
        canvas.line([(x + 17, 625), (x + 349, 625)], LINE, 2)
        progress = 1 if index < chapter else ((frame + 1) / FRAMES if active else 0)
        if progress:
            canvas.line([(x + 17, 625), (x + 17 + 332 * progress, 625)], accent, 4)
    return canvas.image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def base_command(ffmpeg):
    return [ffmpeg, "-hide_banner", "-loglevel", "error", "-y"]


def render_chunk(args, path, chapter, revised=False):
    command = base_command(args.ffmpeg) + [
        "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{WIDTH}x{HEIGHT}",
        "-framerate", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", "medium",
        "-crf", "17", "-pix_fmt", "yuv420p", "-g", str(FRAMES), "-keyint_min", str(FRAMES),
        "-sc_threshold", "0", "-video_track_timescale", "24000", str(path),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for frame in range(FRAMES):
            encoder.stdin.write(generate_frame(args, chapter, frame, revised).tobytes())
        encoder.stdin.close()
        if encoder.wait() != 0:
            raise subprocess.CalledProcessError(encoder.returncode, command)


def concatenate(ffmpeg, temporary, names, target):
    manifest = temporary / "concat.txt"
    manifest.write_text("".join(f"file '{name}'\n" for name in names), encoding="utf-8")
    subprocess.run(base_command(ffmpeg) + ["-f", "concat", "-safe", "1", "-i", str(manifest),
                   "-c", "copy", "-movflags", "+faststart", str(target)], check=True)


def frame_hashes(ffmpeg, path):
    output = subprocess.check_output(base_command(ffmpeg) + ["-i", str(path), "-f", "framemd5", "-"], text=True)
    return [line.rsplit(",", 1)[-1].strip() for line in output.splitlines() if not line.startswith("#")]


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    args = arguments("Re-render only the revised chapter and verify the stream-copy result.").parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    video = args.output / "test-chapter-render.mp4"
    poster = args.output / "test-chapter-render.webp"
    names = ("chapter-1.mp4", "chapter-2-first.mp4", "chapter-3.mp4")
    with TemporaryDirectory(prefix="lab-chapter-render-") as directory:
        temporary = Path(directory)
        for index, name in enumerate(names):
            render_chunk(args, temporary / name, index)
        reused = (temporary / names[0], temporary / names[2])
        before_hashes = [file_hash(path) for path in reused]
        baseline = temporary / "baseline.mp4"
        concatenate(args.ffmpeg, temporary, names, baseline)

        render_chunk(args, temporary / "chapter-2-updated.mp4", 1, revised=True)
        concatenate(args.ffmpeg, temporary, (names[0], "chapter-2-updated.mp4", names[2]), video)
        assert before_hashes == [file_hash(path) for path in reused], "A reused chapter file changed"

        original = frame_hashes(args.ffmpeg, baseline)
        updated = frame_hashes(args.ffmpeg, video)
        assert len(original) == len(updated) == 3 * FRAMES, "Unexpected frame count"
        assert original[:FRAMES] == updated[:FRAMES], "Opening chapter frames changed"
        assert original[2 * FRAMES:] == updated[2 * FRAMES:], "Closing chapter frames changed"
        assert all(a != b for a, b in zip(original[FRAMES:2 * FRAMES], updated[FRAMES:2 * FRAMES])), "The revised chapter was not replaced"
        print(f"Original/final decoded frames: {len(original)}/{len(updated)}; only {FRAMES} middle frames changed.")
    subprocess.run(base_command(args.ffmpeg) + ["-ss", "3", "-i", str(video), "-frames:v", "1", "-c:v",
                   "libwebp", "-quality", "91", str(poster)], check=True)


if __name__ == "__main__":
    main()
