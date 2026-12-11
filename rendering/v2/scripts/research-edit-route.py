from bisect import bisect_right
from itertools import accumulate
from math import dist, sin

from render_support import Canvas, HEIGHT, WIDTH, arguments, encode, font


PAPER = "#e6efe6"
INK = "#142f36"
MUTED = "#375762"
ACCENT = "#006f70"
ROUTE = [(150, 310), (212, 334), (254, 375), (298, 367), (376, 335), (445, 339), (493, 370),
         (527, 416), (594, 432), (655, 408), (702, 445), (750, 493), (829, 476), (909, 469),
         (981, 503), (1032, 516), (1114, 502)]
STOPS = [(0, 0, "솔샘", (127, 234), (148, 282)), (50, 7, "갈대문", (476, 476), (514, 467)),
         (104, 16, "별개펄", (1015, 409), (1106, 453))]


def smooth(points):
    padded = [points[0], *points, points[-1]]
    samples = []
    for index in range(len(points) - 1):
        segment = padded[index:index + 4]
        for sample in range(8):
            t = sample / 8
            samples.append(tuple(0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t**2
                                        + (-a + 3 * b - 3 * c + d) * t**3)
                                 for a, b, c, d in zip(*segment)))
    return [*samples, points[-1]]


PATH = smooth(ROUTE)
DISTANCE = [0, *accumulate(dist(a, b) for a, b in zip(PATH, PATH[1:]))]


def map_base():
    canvas = Canvas((WIDTH, HEIGHT), PAPER)
    for y in range(185, 625, 39):
        for x in range(46, 1250, 39):
            canvas.circle((x, y), 1.3, "#bccfc2")
    coast = smooth([(1112, 135), (1175, 211), (1158, 287), (1177, 356), (1135, 444), (1114, 502),
                    (1124, 560), (1088, 632), (1089, 665)])
    canvas.polygon([*coast, (1284, 664), (1284, 135)], "#bddee0")
    for offset in (0, 26, 53, 87):
        canvas.line([(x + offset, y) for x, y in coast], "#9bbfc2", 2)
    for center_x, center_y, span_x, span_y in [(216, 384, 245, 55), (352, 257, 250, 46),
                                             (667, 301, 210, 61), (797, 536, 198, 40)]:
        for index in range(7):
            points = []
            for angle_index in range(121):
                angle = angle_index * 6.283185 / 120
                scale = 1 - 0.09 * index
                points.append((center_x + span_x * scale * sin(angle) * (1 + 0.13 * sin(5 * angle)),
                               center_y + span_y * scale * sin(angle + 1.5708) * (1 + 0.14 * sin(3 * angle))))
            canvas.line(points, "#bdcdbd")
    for tributary in [[(65, 209), (132, 268), ROUTE[0]], [(334, 187), (365, 260), ROUTE[4]],
                      [(625, 190), (591, 291), (538, 357), ROUTE[7]], [(847, 310), (871, 397), ROUTE[13]],
                      [(638, 636), (680, 554), (687, 503), ROUTE[10]]]:
        canvas.line(smooth(tributary), "#abcac1", 4)
    canvas.line(PATH, "#789e97", 7)
    return canvas


def path_at(frame):
    if frame < 8:
        return PATH[:1]
    first_stop = DISTANCE[STOPS[1][1] * 8]
    if frame < 50:
        target = first_stop * (frame - 8) / 42
    elif frame < 61:
        target = first_stop
    elif frame < 104:
        target = first_stop + (DISTANCE[-1] - first_stop) * (frame - 61) / 43
    else:
        return PATH
    index = bisect_right(DISTANCE, target) - 1
    progress = (target - DISTANCE[index]) / (DISTANCE[index + 1] - DISTANCE[index])
    point = tuple(a + (b - a) * progress for a, b in zip(PATH[index], PATH[index + 1]))
    return [*PATH[:index + 1], point]


def main():
    args = arguments("Render an ordered river itinerary on a fictional watershed.").parse_args()
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    base = map_base()

    def frame_at(seconds):
        frame = round(seconds * 24)
        canvas = Canvas((WIDTH, HEIGHT), PAPER)
        canvas.paste(base, (0, 0))
        canvas.box((0, 0, WIDTH, 149), "#142f36")
        canvas.text((47, 31), "가상 물길", font(regular, 24), "#a4ded0")
        canvas.text((47, 67), "발원지에서 갯벌까지", font(bold, 49), "#f3f9ee")
        path = path_at(frame)
        if len(path) > 1:
            canvas.line(path, "#f4fbec", 15)
            canvas.line(path, ACCENT, 8)
        canvas.circle(path[-1], 8, ACCENT, outline="#f4fbec", width=2)
        for cue, index, label, (x, y), end in STOPS:
            if cue > frame:
                continue
            point = ROUTE[index]
            canvas.line([point, end], INK, 2)
            canvas.circle(point, 10, "#f3f9ee", outline=ACCENT, width=4)
            width = 116 if len(label) == 2 else 155
            canvas.box((x - 12, y - 8, x + width, y + 46), "#f4fbec", radius=8, outline="#8ea9a1")
            canvas.text((x, y), label, font(bold, 34), INK)
        canvas.box((0, 633, WIDTH, 720), PAPER)
        canvas.line([(47, 648), (1233, 648)], "#a6bdb5")
        canvas.text((47, 672), "발원지", font(bold, 27), MUTED)
        canvas.text((1233, 672), "하구", font(bold, 27), MUTED, anchor="rt")
        canvas.line([(153, 685), (1149, 685)], "#aec7bd", 2)
        progress = min(1, (len(path) - 1) / (len(PATH) - 1))
        canvas.line([(153, 685), (153 + 996 * progress, 685)], ACCENT, 4)
        canvas.circle((153 + 996 * progress, 685), 5, ACCENT)
        return canvas

    encode("test-buried-river-route", frame_at, 4.75, args)


if __name__ == "__main__":
    main()
