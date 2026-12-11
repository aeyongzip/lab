import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path

from render_support import Canvas, HEIGHT, WIDTH, arguments, font


PAPER = "#f4ecdc"
INK = "#273e3e"
MUTED = "#48605c"
RULE = "#c9c6b4"


def evidence(args):
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    canvas = Canvas((WIDTH, HEIGHT), "#203231")
    canvas.box((49, 46, 1230, 673), PAPER, radius=16)
    canvas.text((89, 75), "가상 문서  /  시설 관리", font(regular, 26), MUTED)
    canvas.text((89, 112), "야간 열람실 점검표", font(bold, 55), INK)
    canvas.line([(88, 196), (1190, 196)], RULE, 2)
    canvas.text((91, 234), "조명 점검", font(bold, 33), INK)
    canvas.text((91, 292), "측정 지점   창가·통로·출입구", font(regular, 27), MUTED)
    canvas.text((91, 349), "측정 조건   소등 직전", font(regular, 27), MUTED)
    canvas.line([(91, 410), (530, 410)], RULE)
    canvas.text((91, 452), "기록 항목", font(bold, 29), INK)
    canvas.text((91, 511), "센서 위치와 조도", font(regular, 27), MUTED)
    canvas.line([(568, 230), (568, 601)], RULE)
    canvas.text((611, 242), "측정 결과", font(bold, 32), INK)
    canvas.box((607, 342, 1118, 573), "#e2e9d5", radius=11, outline="#9dac9a", width=2)
    canvas.text((640, 375), "2번 센서  /  통로", font(bold, 29), INK)
    canvas.text((640, 425), "18 lx", font(bold, 61), "#165d55")
    canvas.line([(640, 506), (1085, 506)], "#a4b39a")
    canvas.text((640, 527), "점검용 가상 수치", font(regular, 23), MUTED)
    return canvas.image


def main():
    args = arguments("Animate a single original fictional document with the FFmpeg zoompan filter.").parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    video = args.output / "test-ffmpeg-zoompan.mp4"
    poster = args.output / "test-ffmpeg-zoompan.webp"
    # Hold for one second, glide for 60 frames, then hold on the selected reading line.
    fraction = "clip((on-24)/60,0,1)"
    ease = f"({fraction}*{fraction}*(3-2*{fraction}))"
    zoom = f"1+1.15*{ease}"
    # The oversampled input reduces rounding jitter in zoompan's integer pixel crop.
    x = f"iw/2+1350*{ease}-iw/(2*zoom)"
    y = f"ih/2+594*{ease}-ih/(2*zoom)"
    filtergraph = f"scale=7680:4320,zoompan=z='{zoom}':x='{x}':y='{y}':d=144:s=1280x720:fps=24,setsar=1"
    with TemporaryDirectory(prefix="lab-zoompan-") as temporary:
        source = Path(temporary) / "synthetic-facility-log.png"
        evidence(args).save(source)
        subprocess.run([
            args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source), "-vf", filtergraph,
            "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(video),
        ], check=True)
    subprocess.run([
        args.ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", "4.75", "-i", str(video),
        "-frames:v", "1", "-c:v", "libwebp", "-quality", "91", str(poster),
    ], check=True)


if __name__ == "__main__":
    main()
