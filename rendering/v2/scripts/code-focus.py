import json
import subprocess

from PIL import ImageColor

from render_support import Canvas, HEIGHT, WIDTH, arguments, encode, font


PAPER = "#f3f1e9"
INK = "#25252d"
MUTED = "#555967"
CARD = "#22252c"
INNER = "#191c22"
DIVIDER = "#3c424e"
TEXT = "#e9edec"
SUBTLE = "#a4adb9"
GREEN = "#a4e6cc"
GREEN_PANEL = "#263e37"
RED = "#f2bcb2"
RED_PANEL = "#3c3033"

FIXTURE = "  SEO  "
SETUP = "const clean = query.trim();"
BEFORE = "const key = clean;"
AFTER = "const key = clean.toLowerCase();"


def compute_results(node):
    source = f"""
const query = {json.dumps(FIXTURE)};
{SETUP}
function before() {{ {BEFORE} return key; }}
function after() {{ {AFTER} return key; }}
console.log(JSON.stringify([query, before(), after()]));
"""
    result = subprocess.run([node, "-e", source], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


def interpolate(first, second, progress):
    start = ImageColor.getrgb(first)
    end = ImageColor.getrgb(second)
    return tuple(round(a + (b - a) * progress) for a, b in zip(start, end))


def render_code(canvas, left, types, focused=False):
    code, code_bold, small = types
    panel_x = left + 20
    canvas.box((panel_x, 235, left + 561, 417), INNER, radius=10, outline=DIVIDER)
    canvas.text((panel_x + 17, 251), "캐시 키 계산", small, SUBTLE)
    canvas.text((left + 538, 251), "JavaScript", code, SUBTLE, anchor="rt")
    canvas.line([(panel_x + 1, 283), (left + 560, 283)], DIVIDER)
    canvas.box((panel_x + 8, 325, left + 552, 365), RED_PANEL, radius=5)
    canvas.box((panel_x + 8, 369, left + 552, 409), GREEN_PANEL, radius=5,
               outline=GREEN if focused else None, width=2)

    for marker, line, y, color in [("", SETUP, 296, TEXT), ("−", BEFORE, 335, RED), ("+", AFTER, 379, GREEN)]:
        canvas.text((panel_x + 23, y), marker, code_bold, color)
        canvas.text((panel_x + 55, y), line, code, color)


def render_result(canvas, left, values, types, progress, focus=False):
    code, code_bold, small = types
    panel_x = left + 20
    canvas.box((panel_x, 435, left + 561, 614), INNER, radius=10, outline=DIVIDER)
    canvas.text((panel_x + 17, 450), "실행 결과", small, SUBTLE)
    canvas.line([(panel_x + 1, 482), (left + 560, 482)], DIVIDER)
    if progress == 0:
        return
    result_types = [("입력", TEXT), ("변경 전", RED), ("변경 후", GREEN)]
    for index, (value, (label, color)) in enumerate(zip(values, result_types)):
        line_y = 493 + 36 * index
        canvas.text((panel_x + 19, line_y), label, small, interpolate(INNER, SUBTLE, progress))
        if focus and index == 2:
            canvas.box((panel_x + 137, line_y - 5, left + 378, line_y + 26),
                       interpolate(INNER, GREEN_PANEL, progress), radius=5)
        canvas.text((panel_x + 151, line_y + 3), json.dumps(value),
                    code_bold if index == 2 else code, interpolate(INNER, color, progress))


def main():
    parser = arguments("Render an A/B comparison of code and its actual output for the same input.")
    parser.add_argument("--node", default="node")
    args = parser.parse_args()
    values = compute_results(args.node)
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    title_font = font(bold, 49)
    panel_font = font(bold, 29)
    subtitle_font = font(regular, 23)
    fonts = (font(args.font_dir / "consola.ttf", 24), font(args.font_dir / "consolab.ttf", 25),
             font(regular, 22))

    still = Canvas((WIDTH, HEIGHT), PAPER)
    still.text((46, 48), "수정한 코드와 실행 결과를 보여주는 순서", title_font, INK)
    still.text((46, 113), "같은 입력으로 비교한 캐시 키 변경", subtitle_font, MUTED)
    for left, tag, heading in [(46, "A", "수정과 결과 동시 표시"), (651, "B", "수정 다음에 결과 표시")]:
        still.box((left, 165, left + 582, 660), CARD, radius=12)
        still.text((left + 23, 187), tag, panel_font, SUBTLE)
        still.text((left + 60, 187), heading, panel_font, TEXT)
    render_code(still, 46, fonts)
    render_result(still, 46, values, fonts, 1)
    still.text((69, 624), "수정 내용과 결과", subtitle_font, SUBTLE)

    def frame(seconds):
        canvas = Canvas((WIDTH, HEIGHT), PAPER)
        canvas.paste(still, (0, 0))
        fade = max(0, min(1, (seconds - 2.125) / 0.375))
        render_code(canvas, 651, fonts, focused=True)
        render_result(canvas, 651, values, fonts, fade, focus=True)
        if fade:
            canvas.line([(1178, 408), (1178, 408 + 27 * fade)], GREEN, 3)
            canvas.circle((1178, 408), 4, GREEN)
        label = "추가한 메서드" if fade < 1 else "공백 제거 후 소문자로 변환"
        canvas.text((674, 624), label, subtitle_font, GREEN)
        return canvas

    encode("code-focus", frame, 4.0, args)


if __name__ == "__main__":
    main()
