"""Bake animation and environmental layers from the checked-in art (Pillow 13)."""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "public/assets"
OUT = ASSETS / "v10"
OUT.mkdir(exist_ok=True)
SIZE = 96
STRIDE = SIZE + 4
COLUMNS = 20
ACTORS = [
    ("monk_1", 1), ("archer_1", 2), ("mage_1", 3), ("shaman_1", 4),
    ("sage_1", 5), ("dragon_1", 6), ("monk_3", 13), ("archer_3", 14),
    ("mage_3", 15), ("shaman_3", 16), ("sage_3", 17), ("dragon_3", 18),
    ("wolf", 19), ("terracotta", 20), ("imp", 21), ("healer", 22),
    ("assassin", 23), ("boss", 24), ("boss_frost", 25), ("boss_emperor", 26),
]
CLIPS = {"idle": 4, "walk": 6, "attack": 4, "skill": 4, "defeat": 4}


def pose(source, name, clip, frame, count):
    """Warp a subdivided image mesh with separate head, hands and feet controls."""
    cycle = math.tau * frame / count
    beat = math.sin(cycle)
    strike = math.sin(math.pi * frame / (count - 1))
    progress = frame / (count - 1)
    caster = name.split("_")[0] in ("mage", "shaman", "sage", "healer", "imp")
    if clip == "idle":
        offsets = [(beat * 1.6, -beat), (-beat * 1.5, beat), (beat, beat), (0, 0), (0, 0)]
    elif clip == "walk":
        offsets = [(beat, -abs(beat) * 2), (-beat * 4, 0), (beat * 4, 0),
                   (beat * 9, -max(0, beat) * 8), (-beat * 9, -max(0, -beat) * 8)]
    elif clip == "attack":
        reach = -4 if frame == 1 else 14 if frame == 2 else 0
        offsets = [(reach * .35, 1), (-reach * .65, 0), (reach, -6 * strike),
                   (-reach * .25, 0), (reach * .3, 0)]
    elif clip == "skill":
        lift = -14 if caster else -8
        offsets = [(0, -4 * strike), (-8 * strike, lift * strike), (8 * strike, lift * strike),
                   (-3 * strike, 1), (3 * strike, 1)]
    else:
        offsets = [(18 * progress, 31 * progress), (8 * progress, 20 * progress),
                   (16 * progress, 19 * progress), (-7 * progress, 5 * progress),
                   (5 * progress, 6 * progress)]

    controls = [(48, 25), (22, 45), (73, 45), (34, 75), (62, 75)]

    def inverse(x, y):
        dx = dy = 0
        for (cx, cy), (mx, my) in zip(controls, offsets):
            weight = math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 300)
            dx += mx * weight
            dy += my * weight
        return x - dx, y - dy

    mesh = []
    for y in range(0, SIZE, 12):
        for x in range(0, SIZE, 12):
            corners = [(x, y), (x, y + 12), (x + 12, y + 12), (x + 12, y)]
            quad = tuple(value for point in corners for value in inverse(*point))
            mesh.append(((x, y, x + 12, y + 12), quad))
    return source.transform(source.size, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


count = 1 + len(ACTORS) * (1 + sum(CLIPS.values())) + 5
atlas = Image.new("RGBA", (COLUMNS * STRIDE, math.ceil(count / COLUMNS) * STRIDE))
frames = {}


def pack(key, image):
    index = len(frames)
    x, y = index % COLUMNS * STRIDE + 2, index // COLUMNS * STRIDE + 2
    atlas.paste(image, (x, y))
    frames[key] = {"frame": {"x": x, "y": y, "w": image.width, "h": image.height}}


for name, index in ACTORS:
    art = Image.open(ASSETS / f"{index:02}.webp").resize((80, 80), Image.Resampling.LANCZOS)
    source = Image.new("RGBA", (SIZE, SIZE))
    source.paste(art, (8, 8))
    pack(name, source)
    for clip, length in CLIPS.items():
        for frame in range(length):
            pack(f"{name}/{clip}/{frame}", pose(source, name, clip, frame, length))

# Neutral, tintable textures for lighting, fog, ground shadows and pooled effects.
for name, rx, ry, power in (("glow", 40, 40, 2), ("fog", 46, 28, 2),
                            ("shadow", 45, 27, 1.4), ("spark", 41, 41, 4)):
    stamp = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255))
    stamp.putalpha(Image.frombytes("L", stamp.size, bytes(
        int(255 * max(0, 1 - math.hypot((x - 48) / rx, (y - 48) / ry)) ** power)
        for y in range(SIZE) for x in range(SIZE))))
    pack(name, stamp)
leaf = Image.new("RGBA", (SIZE, SIZE))
draw = ImageDraw.Draw(leaf)
draw.polygon([(5, 70), (20, 32), (53, 19), (91, 22), (70, 59), (35, 76)], fill="#efe6c6")
draw.line((7, 72, 81, 28), fill="#7c8052", width=4)
pack("leaf", leaf)
pack("pixel", Image.new("RGBA", (4, 4), "white"))
atlas.save(OUT / "battle.webp", quality=90, alpha_quality=100, method=6)
(OUT / "battle.json").write_text(json.dumps({"frames": frames}, separators=(",", ":")) + "\n")

# Extract only the bright water/lava colors on selected non-road portions of each painting.
bounds = [(0, .18, 1, .84), (0, .01, 1, .99), (0, .04, 1, .96),
          (0, .01, 1, .99), (0, .06, 1, .94), (0, .01, 1, .99)]
for region, (left, top, right, bottom) in enumerate(bounds, 1):
    art = Image.open(ASSETS / f"{region + 6:02}.webp").convert("RGB")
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
    art.save(OUT / f"surface-{region}.webp", quality=90, alpha_quality=100, method=6)
