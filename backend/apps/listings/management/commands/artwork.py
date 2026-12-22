"""Draws illustrated property 'photos' for the demo data (no stock images to license)."""

from __future__ import annotations

import io
import random

from PIL import Image, ImageDraw, ImageFilter

W, H = 1200, 800
HORIZON = 560

SKIES = [  # (top, bottom) — dusk, midday, golden hour, blue hour
    ((247, 182, 120), (252, 226, 190)),
    ((120, 176, 224), (214, 232, 246)),
    ((236, 150, 96), (250, 210, 160)),
    ((52, 70, 120), (196, 150, 160)),
]
STONE = [(232, 220, 196), (214, 196, 168), (240, 234, 222), (200, 184, 160)]
GLASS = [(62, 96, 128), (82, 120, 150), (46, 70, 96)]


def _gradient(draw: ImageDraw.ImageDraw, top, bottom, y0: int, y1: int):
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0)
        draw.line(
            [(0, y), (W, y)],
            fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom, strict=True)),
        )


def _windows(d, x0, y0, x1, y1, cols, rows, color, lit, rng):
    cw, ch = (x1 - x0) / cols, (y1 - y0) / rows
    for r in range(rows):
        for c in range(cols):
            fill = lit if rng.random() < 0.25 else color
            d.rectangle(
                [
                    x0 + c * cw + cw * 0.18,
                    y0 + r * ch + ch * 0.2,
                    x0 + (c + 1) * cw - cw * 0.18,
                    y0 + (r + 1) * ch - ch * 0.15,
                ],
                fill=fill,
            )


def _palm(d, x, base, h, rng):
    d.line([(x, base), (x + rng.randint(-14, 14), base - h)], fill=(92, 70, 48), width=10)
    top = (x, base - h)
    for ang in range(0, 360, 45):
        import math

        dx, dy = math.cos(math.radians(ang)) * 70, math.sin(math.radians(ang)) * 26 + 18
        d.line([top, (top[0] + dx, top[1] + dy)], fill=(56, 110, 70), width=9)


def villa(d, rng):
    stone = rng.choice(STONE)
    x0, x1 = 260, 940
    d.rectangle([x0, 330, x1, HORIZON], fill=stone)
    d.rectangle([x0 + 80, 220, x1 - 160, 340], fill=tuple(c - 12 for c in stone))
    d.rectangle([x0 - 10, 318, x1 + 10, 334], fill=tuple(c - 30 for c in stone))
    d.rectangle([x0 + 70, 208, x1 - 150, 222], fill=tuple(c - 30 for c in stone))
    _windows(d, x0 + 30, 360, x1 - 30, 470, 6, 1, (70, 90, 104), (250, 214, 150), rng)
    _windows(d, x0 + 100, 240, x1 - 180, 320, 4, 1, (70, 90, 104), (250, 214, 150), rng)
    d.rectangle([570, 470, 650, HORIZON], fill=(120, 84, 56))
    d.rectangle([x0 - 120, 500, x0 - 10, HORIZON], fill=tuple(c - 20 for c in stone))
    _palm(d, 170, HORIZON, 230, rng)
    _palm(d, 1040, HORIZON, 200, rng)


def apartment(d, rng):
    for i, (x0, w, h) in enumerate(
        [(120, 220, 330), (380, 300, 470), (720, 260, 400), (1010, 170, 260)]
    ):
        stone = STONE[(i + rng.randint(0, 3)) % len(STONE)]
        d.rectangle([x0, HORIZON - h, x0 + w, HORIZON], fill=stone)
        _windows(
            d,
            x0 + 14,
            HORIZON - h + 20,
            x0 + w - 14,
            HORIZON - 20,
            max(3, w // 60),
            max(4, h // 60),
            (84, 104, 120),
            (250, 214, 150),
            rng,
        )


def townhouse(d, rng):
    for i in range(5):
        x0 = 80 + i * 210
        stone = STONE[i % len(STONE)]
        d.rectangle([x0, 330, x0 + 200, HORIZON], fill=stone)
        d.polygon(
            [(x0 - 6, 334), (x0 + 100, 280), (x0 + 206, 334)], fill=tuple(c - 40 for c in stone)
        )
        _windows(d, x0 + 20, 360, x0 + 180, 460, 2, 1, (70, 90, 104), (250, 214, 150), rng)
        d.rectangle([x0 + 80, 480, x0 + 120, HORIZON], fill=(120, 84, 56))


def office(d, rng):
    glass = rng.choice(GLASS)
    d.polygon([(470, 90), (730, 130), (730, HORIZON), (470, HORIZON)], fill=glass)
    for y in range(140, HORIZON, 26):
        d.line([(470, y - 20), (730, y)], fill=tuple(min(255, c + 40) for c in glass), width=2)
    d.rectangle([220, 300, 420, HORIZON], fill=rng.choice(GLASS))
    d.rectangle([790, 250, 1000, HORIZON], fill=rng.choice(GLASS))
    _windows(d, 230, 310, 410, HORIZON - 10, 4, 7, (110, 150, 180), (250, 230, 180), rng)
    _windows(d, 800, 260, 990, HORIZON - 10, 4, 8, (110, 150, 180), (250, 230, 180), rng)


def shop(d, rng):
    stone = rng.choice(STONE)
    d.rectangle([150, 340, 1050, HORIZON], fill=stone)
    for i in range(4):
        x0 = 180 + i * 220
        color = [(176, 64, 48), (40, 96, 88), (196, 140, 40), (60, 70, 120)][i]
        d.polygon([(x0, 400), (x0 + 200, 400), (x0 + 220, 440), (x0 - 20, 440)], fill=color)
        d.rectangle([x0 + 10, 450, x0 + 190, HORIZON], fill=(70, 90, 104))
        d.rectangle([x0 + 20, 360, x0 + 180, 390], fill=(250, 244, 232))


def land(d, rng):
    for i in range(4):
        y = HORIZON - 30 + i * 50
        d.ellipse(
            [-200 + i * 260, y - 60, 700 + i * 260, y + 120],
            fill=(222 - i * 8, 186 - i * 8, 140 - i * 6),
        )
    for x in (300, 520, 740, 960):
        d.line([(x, 640), (x, 590)], fill=(150, 110, 70), width=6)
    d.line([(300, 600), (960, 600)], fill=(200, 60, 40), width=3)


DRAWERS = {
    "villa": villa,
    "apartment": apartment,
    "townhouse": townhouse,
    "office": office,
    "shop": shop,
    "land": land,
}


def render(kind: str, seed: int, variant: int = 0) -> bytes:
    rng = random.Random(seed * 31 + variant)  # noqa: S311 - artwork, not security
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    top, bottom = SKIES[(seed + variant) % len(SKIES)]
    _gradient(d, top, bottom, 0, HORIZON)
    sun_x = rng.randint(150, 1050)
    d.ellipse([sun_x - 50, 120, sun_x + 50, 220], fill=(255, 236, 200))
    _gradient(d, (226, 200, 160), (196, 164, 120), HORIZON, H)
    DRAWERS[kind](d, rng)
    if variant:  # interior-ish close-up for the 2nd/3rd photos: crop and zoom
        box = (variant * 120, 120, variant * 120 + 840, 680)
        img = img.crop(box).resize((W, H))
    img = img.filter(ImageFilter.SMOOTH)
    out = io.BytesIO()
    img.save(out, "WEBP", quality=80)
    return out.getvalue()
