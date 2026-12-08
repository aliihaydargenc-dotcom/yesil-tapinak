"""Bake animation and environmental layers from the checked-in art (Pillow 13)."""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "public/assets"
OUT = ASSETS / "v10"
OUT.mkdir(exist_ok=True)
SIZE = 240
STRIDE = SIZE + 4
COLUMNS = 12
ACTORS = [
    ("monk_1", 1), ("archer_1", 2), ("mage_1", 3), ("shaman_1", 4),
    ("sage_1", 5), ("dragon_1", 6), ("monk_3", 13), ("archer_3", 14),
    ("mage_3", 15), ("shaman_3", 16), ("sage_3", 17), ("dragon_3", 18),
    ("wolf", 19), ("terracotta", 20), ("imp", 21), ("healer", 22),
    ("assassin", 23), ("boss", 24), ("boss_frost", 25), ("boss_emperor", 26),
]
CLIPS = {"idle": 6, "walk": 8, "attack": 6, "skill": 6, "defeat": 6}


def pose(source, name, clip, frame, count):
    """Articulate the painted silhouette around head, hands and separate feet."""
    cycle = math.tau * frame / count
    beat = math.sin(cycle)
    progress = frame / (count - 1)
    strike = math.sin(math.pi * progress)
    caster = name.split("_")[0] in ("mage", "shaman", "sage", "healer", "imp")
    ranged = name.startswith("archer") or name == "assassin"
    if clip == "idle":
        offsets = [(beat * 2, -beat * 2), (-beat * 3, beat), (beat * 3, beat),
                   (0, 0), (0, 0), (0, -abs(beat) * 2)]
    elif clip == "walk":
        offsets = [(beat * 2, -abs(beat) * 5), (-beat * 11, -max(0, beat) * 4),
                   (beat * 11, -max(0, -beat) * 4), (beat * 19, -max(0, beat) * 14),
                   (-beat * 19, -max(0, -beat) * 14), (0, -abs(beat) * 5)]
    elif clip == "attack":
        reach = [-10, -18, 6, 25, 16, 0][frame]
        if caster:
            offsets = [(reach * .12, -strike * 8), (-17 * strike, -36 * strike),
                       (19 * strike, -31 * strike), (-4 * strike, 0),
                       (5 * strike, 0), (reach * .18, -18 * strike)]
        elif ranged:
            offsets = [(reach * .1, -strike * 3), (-reach * .88, -8 * strike),
                       (reach * 1.18, -13 * strike), (-6 * strike, 0),
                       (8 * strike, 0), (reach * .08, -8 * strike)]
        else:
            charge = 1.35 if name.startswith("dragon") or name.startswith("boss") else 1
            offsets = [(reach * .17, -strike * 5), (-reach * .7, -13 * strike),
                       (reach * charge, -18 * strike), (-reach * .19, 0),
                       (reach * .26, -4 * strike), (reach * .25, -11 * strike)]
    elif clip == "skill":
        lift = -25 if caster else -17
        offsets = [(0, -8 * strike), (-15 * strike, lift * strike),
                   (16 * strike, lift * strike), (-6 * strike, 0),
                   (6 * strike, 0), (0, -7 * strike)]
    else:
        offsets = [(30 * progress, 53 * progress), (13 * progress, 42 * progress),
                   (28 * progress, 38 * progress), (-11 * progress, 14 * progress),
                   (9 * progress, 13 * progress), (18 * progress, 28 * progress)]

    controls = [(120, 48), (56, 107), (185, 107), (81, 187), (156, 187), (120, 115)]

    def inverse(x, y):
        dx = dy = 0
        for (cx, cy), (mx, my) in zip(controls, offsets):
            weight = math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 1350)
            dx += mx * weight
            dy += my * weight
        return x - dx, y - dy

    mesh = []
    for y in range(0, SIZE, 20):
        for x in range(0, SIZE, 20):
            corners = [(x, y), (x, y + 20), (x + 20, y + 20), (x + 20, y)]
            quad = tuple(value for point in corners for value in inverse(*point))
            mesh.append(((x, y, x + 20, y + 20), quad))
    return source.transform(source.size, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


def save_atlas(filename, packed):
    atlas = Image.new("RGBA", (COLUMNS * STRIDE, math.ceil(len(packed) / COLUMNS) * STRIDE))
    frames = {}
    for index, (key, art) in enumerate(packed):
        x = index % COLUMNS * STRIDE + 2
        y = index // COLUMNS * STRIDE + 2
        atlas.paste(art, (x, y))
        frames[key] = {"frame": {"x": x, "y": y, "w": art.width, "h": art.height}}
    atlas.save(OUT / f"{filename}.webp", quality=94, alpha_quality=100, method=1)
    (OUT / f"{filename}.json").write_text(json.dumps({"frames": frames}, separators=(",", ":")) + "\n")


for group in range(4):
    packed = []
    for name, index in ACTORS[group * 5:(group + 1) * 5]:
        original = Image.open(ASSETS / f"{index:02}.webp").convert("RGBA")
        original.thumbnail((218, 218), Image.Resampling.LANCZOS)
        source = Image.new("RGBA", (SIZE, SIZE))
        source.paste(original, ((SIZE - original.width) // 2, (SIZE - original.height) // 2))
        packed.append((name, source))
        for clip, length in CLIPS.items():
            for frame in range(length):
                packed.append((f"{name}/{clip}/{frame}", pose(source, name, clip, frame, length)))
    save_atlas(f"actors-{group}", packed)

# Small shared atlas for fog, light, shadows and pooled effects.
SIZE = 96
STRIDE = SIZE + 4
COLUMNS = 6
packed = []
for name, rx, ry, power in (("glow", 40, 40, 2), ("fog", 46, 28, 2),
                            ("shadow", 45, 27, 1.4), ("spark", 41, 41, 4)):
    stamp = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255))
    stamp.putalpha(Image.frombytes("L", stamp.size, bytes(
        int(255 * max(0, 1 - math.hypot((x - 48) / rx, (y - 48) / ry)) ** power)
        for y in range(SIZE) for x in range(SIZE))))
    packed.append((name, stamp))
leaf = Image.new("RGBA", (SIZE, SIZE))
draw = ImageDraw.Draw(leaf)
draw.polygon([(5, 70), (20, 32), (53, 19), (91, 22), (70, 59), (35, 76)], fill="#efe6c6")
draw.line((7, 72, 81, 28), fill="#7c8052", width=4)
packed.append(("leaf", leaf))
packed.append(("pixel", Image.new("RGBA", (4, 4), "white")))
save_atlas("battle", packed)

# Extract only the bright water/lava colors on selected non-road portions of each painting.
bounds = [(0, .18, 1, .84), (0, .01, 1, .99), (0, .04, 1, .96),
          (0, .01, 1, .99), (0, .06, 1, .94), (0, .01, 1, .99)]
for region, (left, top, right, bottom) in enumerate(bounds, 1):
    art = Image.open(ASSETS / f"{region + 6:02}.webp").convert("RGB")
    detailed = art.resize((art.width * 2, art.height * 2), Image.Resampling.LANCZOS)
    detailed = detailed.filter(ImageFilter.UnsharpMask(radius=1.25, percent=65, threshold=3))
    detailed.save(OUT / f"map-detail-{region}.webp", quality=94, method=1)
    w, h = art.size
    mask = Image.new("L", art.size)
    values = []
    for index, (r, g, b) in enumerate(art.get_flattened_data()):
        x, y = (index % w) / w, (index // w) / h
        if not (left <= x <= right and top <= y <= bottom):
            strength = 0
        elif region == 4:
            strength = min(r - 115, g - 12, r - b - 62)
        elif region == 2:
            strength = min(r - 110, r - g - 37, g - b + 4) if x < .10 or x > .90 else 0
        elif region == 6:
            strength = min(b - 140, b - r + 4, g - r + 13)
        else:
            strength = min(g - 55, g - r - 17, b - r - 16)
        values.append(int(min(220, max(0, strength * 3.1))))
    mask.putdata(values)
    art.putalpha(mask.filter(ImageFilter.GaussianBlur(.7)))
    art.save(OUT / f"surface-{region}.webp", quality=90, alpha_quality=100, method=1)
