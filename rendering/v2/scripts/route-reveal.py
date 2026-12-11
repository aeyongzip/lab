from bisect import bisect_right
from itertools import accumulate
from math import dist

from render_support import Canvas, HEIGHT, WIDTH, arguments, encode, font


PAPER = "#f3f1e9"
INK = "#212e2b"
MUTED = "#4b625a"
LINE = "#c5cfc2"
ACCENT = "#a5442d"
WHITE = "#fffcf2"
WATER = "#c4d9dc"
LAND = "#dce3c8"

MAP_SIZE = (582, 356)
ROUTE = [(250, 264), (278, 251), (296, 232), (302, 212), (319, 193), (343, 182),
         (372, 174), (388, 145), (413, 122), (445, 115), (478, 98)]
COAST = [(321, -12), (310, 20), (295, 46), (297, 69), (317, 90), (310, 117),
         (292, 135), (257, 151), (241, 172), (245, 194), (241, 219), (222, 237),
         (194, 251), (180, 276), (181, 312), (176, 336), (164, 369)]
STOPS = [
    (0, "등대", (143, 275, 220, 316), (220, 287)),
    (5, "시장", (339, 227, 417, 268), (361, 227)),
    (10, "전망대", (434, 29, 542, 70), (481, 70)),
]
DISTANCES = list(accumulate(dist(a, b) for a, b in zip(ROUTE, ROUTE[1:])))
DISTANCES.insert(0, 0)


def smooth(points):
    extended = [points[0], *points, points[-1]]
    curve = []
    for start in range(len(points) - 1):
        segment = extended[start:start + 4]
        for sample in range(8):
            t = sample / 8
            curve.append(tuple(
                0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t**2
                       + (-a + 3 * b - 3 * c + d) * t**3)
                for a, b, c, d in zip(*segment)
            ))
    return curve + [points[-1]]


def terrain():
    canvas = Canvas(MAP_SIZE, WATER)
    coast = smooth(COAST)
    for offset in (17, 43, 76):
        canvas.line([(x - offset, y) for x, y in coast], "#aac5cd")
    canvas.polygon([*coast, (603, 369), (603, -14)], LAND)
    canvas.line(coast, "#91a999", 2)

    hills = [
        [(461, -11), (431, 19), (420, 56), (435, 78), (485, 86), (538, 66), (590, 68)],
        [(480, -13), (470, 19), (450, 52), (459, 69), (497, 69), (542, 53), (596, 54)],
        [(497, -14), (493, 20), (471, 47), (484, 56), (523, 46), (565, 43), (592, 42)],
        [(576, 214), (511, 245), (456, 257), (411, 282), (386, 320), (381, 363)],
        [(588, 239), (522, 263), (472, 275), (429, 298), (402, 333), (398, 362)],
        [(587, 262), (526, 283), (477, 295), (448, 316), (424, 340), (421, 370)],
        [(593, 281), (534, 302), (490, 317), (459, 340), (449, 369)],
    ]
    for line in hills:
        canvas.line(smooth(line), "#bac7ac")

    roads = [
        [(286, 369), (281, 312), (277, 251), (299, 199), (345, 151), (377, 96), (410, -12)],
        [(215, 339), (269, 321), (324, 309), (370, 283), (414, 236), (449, 206), (513, 201), (593, 173)],
        [(243, 264), (278, 251), (323, 241), (354, 210), (372, 174), (388, 145), (418, 128), (454, 134), (512, 141), (594, 123)],
        [(345, 15), (358, 61), (397, 87), (450, 92), (478, 98), (533, 105), (598, 92)],
        [(318, 195), (361, 186), (426, 183), (445, 207), (461, 243), (484, 260)],
    ]
    for index, line in enumerate(roads):
        canvas.line(smooth(line), "#f5efdb", 6 if index < 2 else 4)

    buildings = [
        (266, 277, 276, 285), (281, 282, 291, 289), (291, 267, 302, 277),
        (317, 218, 331, 225), (331, 202, 340, 213), (350, 199, 360, 207),
        (368, 193, 380, 199), (386, 177, 397, 185), (386, 161, 394, 170),
        (419, 133, 432, 140), (444, 122, 454, 130), (489, 103, 499, 113),
    ]
    for bounds in buildings:
        canvas.box(bounds, "#acb49c", radius=1)

    canvas.line([(230, 227), (212, 216), (186, 223)], "#788f89", 3)
    canvas.line([(255, 155), (249, 137), (216, 133), (210, 120)], "#788f89", 3)
    canvas.line([(241, 172), (214, 164), (173, 176)], "#788f89", 3)
    return canvas


def route_at(seconds):
    market = DISTANCES[5]
    final = DISTANCES[-1]
    if seconds < 0.75:
        return 0
    if seconds < 2.30:
        return market * (seconds - 0.75) / 1.55
    if seconds < 2.80:
        return market
    if seconds < 4.55:
        return market + (final - market) * (seconds - 2.80) / 1.75
    return final


def path_at(distance):
    index = bisect_right(DISTANCES, distance) - 1
    reached = ROUTE[:index + 1]
    if index >= len(ROUTE) - 1:
        return reached
    progress = (distance - DISTANCES[index]) / (DISTANCES[index + 1] - DISTANCES[index])
    point = tuple(a + (b - a) * progress for a, b in zip(ROUTE[index], ROUTE[index + 1]))
    return [*reached, point]


def render_map(base, route_distance, label_font):
    canvas = Canvas(MAP_SIZE, WATER)
    canvas.paste(base, (0, 0))
    path = path_at(route_distance)
    if route_distance:
        canvas.line(path, WHITE, 13)
        canvas.line(path, ACCENT, 7)
    canvas.circle(path[-1], 7, ACCENT, outline=WHITE, width=2)
    for index, label, bounds, pointer in STOPS:
        if route_distance < DISTANCES[index]:
            break
        point = ROUTE[index]
        canvas.line([point, pointer], INK, 1)
        canvas.circle(point, 9, WHITE, outline=ACCENT, width=3)
        canvas.circle(point, 3, ACCENT)
        canvas.box(bounds, WHITE, radius=6, outline="#839488")
        x0, y0, x1, y1 = bounds
        canvas.text(((x0 + x1) / 2, (y0 + y1) / 2), label, label_font, INK, anchor="mm")
    return canvas


def main():
    args = arguments("Render an A/B comparison of two ways to show a fictional route.").parse_args()
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    title_font = font(bold, 49)
    panel_font = font(bold, 29)
    label_font = font(bold, 25)
    small_font = font(regular, 23)

    base = terrain()
    overview = render_map(base, DISTANCES[-1], label_font)
    still = Canvas((WIDTH, HEIGHT), PAPER)
    still.text((46, 48), "이동 경로를 보여주는 두 가지 방법", title_font, INK)
    still.text((46, 113), "가상의 해안 산책로", small_font, MUTED)
    for left, tag, heading in [(46, "A", "전체 경로 먼저"), (651, "B", "이동 순서대로 공개")]:
        still.box((left - 1, 165, left + 582, 660), WHITE, radius=12, outline=LINE)
        still.text((left + 23, 187), tag, panel_font, MUTED)
        still.text((left + 60, 187), heading, panel_font, INK)
    still.paste(overview, (46, 244))
    still.text((69, 618), "출발·경유·도착 지점", small_font, MUTED)

    def frame(seconds):
        canvas = Canvas((WIDTH, HEIGHT), PAPER)
        canvas.paste(still, (0, 0))
        distance = route_at(seconds)
        canvas.paste(render_map(base, distance, label_font), (651, 244))
        stage = "등대에서 출발"
        if distance >= DISTANCES[5]:
            stage = "시장을 지나"
        if distance >= DISTANCES[-1]:
            stage = "전망대에 도착"
        canvas.text((674, 618), stage, small_font, ACCENT)
        for index, x in zip((0, 5, 10), (1132, 1163, 1194)):
            completed = distance >= DISTANCES[index]
            canvas.circle((x, 635), 6, ACCENT if completed else WHITE, outline=ACCENT, width=2)
        return canvas

    encode("route-reveal", frame, 2.5, args)


if __name__ == "__main__":
    main()
