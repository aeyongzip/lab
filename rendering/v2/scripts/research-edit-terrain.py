from math import cos, pi

import numpy as np
from PIL import Image, ImageDraw

from render_support import Canvas, HEIGHT, SCALE, WIDTH, arguments, encode, font


def river(x):
    return 0.77 * np.sin(x * 0.88) + 0.28 * np.sin(x * 1.63 + 1.0)


def height(x, y):
    distance = np.abs(y - river(x))
    shelves = 2.38 * (1 - np.exp(-np.maximum(0, distance - 0.24) ** 1.7 * 1.42))
    relief = (0.28 * np.sin(x * 1.7 + y * 1.5) + 0.15 * np.sin(x * 4.3 - y * 2.0)
              + 0.12 * np.sin(x * 7.6 + y * 8.0) + 0.22 * np.cos(y * 2.6 - x * 0.3))
    return 0.08 + shelves + relief * (1 - np.exp(-np.maximum(0, distance - 0.20) * 2.6))


def normalized(vector):
    return vector / np.linalg.norm(vector, axis=-1, keepdims=True)


def mesh():
    cross_section = np.concatenate((np.linspace(-7.5, -0.23, 65, endpoint=False),
                                    np.linspace(-0.23, 0.23, 9, endpoint=False),
                                    np.linspace(0.23, 7.5, 66)))
    x, offset = np.meshgrid(np.linspace(-3, 15, 162), cross_section, indexing="ij")
    y = offset + river(x)
    z = height(x, y)
    points = np.stack((x, y, z), axis=-1)
    grid = np.arange(x.size).reshape(x.shape)
    a, b, c, d = (index.ravel() for index in (grid[:-1, :-1], grid[1:, :-1], grid[1:, 1:], grid[:-1, 1:]))
    facets = np.concatenate((np.stack((a, b, c), axis=-1), np.stack((a, c, d), axis=-1)))
    vertices = points.reshape(-1, 3)
    surface = vertices[facets]
    normal = normalized(np.cross(surface[:, 1] - surface[:, 0], surface[:, 2] - surface[:, 0]))
    light = np.clip(normal @ normalized(np.array([-0.8, -0.54, 1.15])), 0.05, 1)
    center = surface.mean(axis=1)
    elevation = center[:, 2]
    strata = np.floor(elevation * 9) % 3
    sandstone = np.stack((114 + 43 * elevation, 79 + 34 * elevation, 59 + 23 * elevation), axis=-1)
    sandstone *= (0.54 + 0.46 * light + 0.024 * strata)[:, None]
    water = np.abs(offset.ravel()[facets].mean(axis=1)) < 0.23
    sandstone[water] = np.array([52, 175, 174]) * (0.91 + 0.09 * np.sin(center[water, 0] * 13))[:, None]
    return vertices, facets, sandstone


def background():
    sky = np.empty((HEIGHT, WIDTH, 3), dtype=np.uint8)
    for row in range(HEIGHT):
        mix = row / HEIGHT
        sky[row] = (23 + 82 * mix, 43 + 75 * mix, 51 + 58 * mix)
    return Image.fromarray(sky)


def render_scene(seconds, terrain, sky):
    progress = (1 - cos(pi * min(seconds, 5.4) / 5.4)) / 2
    along = 0.2 + 4.55 * progress
    eye = np.array([along, river(along) - 2.03 * (1 - progress), 5.5 - 3.59 * progress])
    target = np.array([along + 3.25, river(along + 3.25) + 0.03, 0.76 + 0.12 * progress])
    forward = normalized(target - eye)
    right = normalized(np.cross(forward, [0, 0, 1]))
    up = np.cross(right, forward)
    vertices, facets, colors = terrain
    relative = vertices - eye
    depth = relative @ forward
    focal = 795 / np.maximum(depth, 0.08)
    projected = np.column_stack((WIDTH / 2 + (relative @ right) * focal,
                                 HEIGHT * 0.49 - (relative @ up) * focal))
    triangles = projected[facets]
    distance = depth[facets]
    visible = (distance.min(axis=1) > 0.12) & (triangles[:, :, 0].max(axis=1) >= 0)
    visible &= (triangles[:, :, 0].min(axis=1) < WIDTH) & (triangles[:, :, 1].max(axis=1) >= 0)
    visible &= triangles[:, :, 1].min(axis=1) < HEIGHT
    depth_order = distance[visible].mean(axis=1)
    fog = np.clip((depth_order - 3.2) / 14, 0, 0.85)[:, None]
    # Paint far geometry first and use distance fog to separate ridges.
    palette = np.clip(colors[visible] * (1 - fog) + np.array([96, 116, 114]) * fog, 0, 255).astype(np.uint8)
    projected_faces = np.rint(triangles[visible]).astype(int)
    order = np.argsort(-depth_order)
    image = sky.copy()
    pen = ImageDraw.Draw(image)
    for points, color in zip(projected_faces[order].reshape(-1, 6).tolist(), palette[order].tolist()):
        pen.polygon(points, fill=tuple(color))
    return image, progress


def main():
    args = arguments("Render a 3D flight over procedural, fictional canyon terrain.").parse_args()
    bold = args.font_dir / "malgunbd.ttf"
    regular = args.font_dir / "malgun.ttf"
    terrain = mesh()
    sky = background()

    def frame_at(seconds):
        scene, progress = render_scene(seconds, terrain, sky)
        canvas = Canvas((WIDTH, HEIGHT), "#192728")
        canvas.image.paste(scene.resize((WIDTH * SCALE, HEIGHT * SCALE), Image.Resampling.BICUBIC))
        canvas.box((42, 36, 628, 166), "#142527", radius=16)
        canvas.text((64, 57), "가상 지형 · 3D 카메라", font(regular, 24), "#9be8dc")
        canvas.text((63, 95), "강을 따라 협곡 안으로", font(bold, 43), "#f3f7e9")
        canvas.box((42, 593, 645, 675), "#142527", radius=14)
        canvas.text((65, 618), "위에서 보기", font(bold, 25), "#f3f7e9")
        canvas.text((622, 618), "강 높이에 접근", font(bold, 25), "#f3f7e9", anchor="rt")
        canvas.line([(225, 634), (418, 634)], "#547170", 2)
        canvas.circle((225 + 193 * progress, 634), 6, "#72e4d6")
        return canvas

    encode("test-buried-terrain", frame_at, 4.70, args)


if __name__ == "__main__":
    main()
