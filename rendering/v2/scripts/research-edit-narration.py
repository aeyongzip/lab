from render_support import Canvas, HEIGHT, WIDTH, arguments, encode, font


BACKGROUND = "#172338"
PANEL = "#202f45"
TEXT = "#f5f4ed"
MUTED = "#bbc9d8"
LINE = "#4c627c"
TEAL = "#72e5c4"
GOLD = "#ffd889"
FIRST_CUE = 24
SECOND_CUE = 78
FIRST = (349, 313)
SECOND = (925, 419)


def ease(value):
    value = max(0, min(1, value))
    return value * value * (3 - 2 * value)


def main():
    args = arguments("Synchronize a fictional timeline graph with two written speech cues.").parse_args()
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"

    def frame_at(seconds):
        frame = round(seconds * 24)
        canvas = Canvas((WIDTH, HEIGHT), BACKGROUND)
        canvas.text((46, 29), "가상 관측 · 무음", font(regular, 25), TEAL)
        canvas.text((46, 66), "대기 시간이 얼마나 줄었을까?", font(bold, 48), TEXT)
        canvas.box((46, 156, 1234, 523), PANEL, radius=15)
        for minutes in (0, 5, 10, 15):
            y = 567.4 - 21.2 * minutes
            if minutes == 0:
                continue
            canvas.line([(146, y), (1160, y)], LINE)
            canvas.text((121, y), str(minutes), font(regular, 24), MUTED, anchor="rm")
        canvas.text((121, 201), "분", font(bold, 24), MUTED, anchor="rm")
        for x, label in ((FIRST[0], "월요일"), (SECOND[0], "금요일")):
            canvas.line([(x, 231), (x, 460)], LINE)
            canvas.text((x, 489), label, font(bold, 26), MUTED, anchor="mm")
        if frame >= FIRST_CUE:
            spread = ease((frame - FIRST_CUE) / 14)
            canvas.circle(FIRST, 8 + 15 * spread, "#304f59", outline=TEAL, width=2)
            canvas.circle(FIRST, 8, TEAL)
            canvas.text((FIRST[0], FIRST[1] - 39), "12분", font(bold, 43), TEAL, anchor="mb")
        if frame >= SECOND_CUE:
            progress = ease((frame - SECOND_CUE) / 18)
            moving = tuple(a + (b - a) * progress for a, b in zip(FIRST, SECOND))
            canvas.line([FIRST, moving], TEAL, 5)
            if frame < SECOND_CUE + 18:
                canvas.circle(moving, 8, TEAL)
                canvas.circle(SECOND, 9, PANEL, outline=GOLD, width=2)
            else:
                canvas.circle(SECOND, 18, "#554c3d", outline=GOLD, width=2)
                canvas.circle(SECOND, 8, GOLD)
                canvas.text((SECOND[0], SECOND[1] - 37), "7분", font(bold, 43), GOLD, anchor="mb")
        canvas.box((46, 545, 1234, 650), "#263c52", radius=15)
        if frame < FIRST_CUE:
            stamp, cue, accent = "대사", "수치를 부를 때 그래프가 움직입니다.", MUTED
        elif frame < SECOND_CUE:
            stamp, cue, accent = "01.00초", "월요일엔 12분 걸렸습니다.", TEAL
        else:
            stamp, cue, accent = "03.25초", "금요일엔 7분으로 줄었습니다.", GOLD
        canvas.text((73, 596), stamp, font(bold, 24), accent, anchor="lm")
        canvas.text((253, 595), cue, font(bold, 35), TEXT, anchor="lm")
        x = 46 + 1188 * frame / 143
        canvas.line([(46, 676), (1234, 676)], LINE, 2)
        canvas.line([(46, 676), (x, 676)], TEAL, 3)
        for position in (FIRST_CUE, SECOND_CUE):
            canvas.circle((46 + 1188 * position / 143, 676), 5, GOLD if frame >= position else LINE)
        return canvas

    encode("test-narration-cue", frame_at, 4.75, args)


if __name__ == "__main__":
    main()
