#!/usr/bin/env python3
"""Generate icons, splash and social image for Lull in the Pond (web and iOS).

The artwork is drawn here as SVG, in the game's own colours, so there is one
source for every size. Needs cairosvg and Pillow.
Run from anywhere: python3 scripts/generate-lull-assets.py
"""
import io
import math
import os

import cairosvg
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "apps", "lullinthepond-web", "public")
MOBILE = os.path.join(ROOT, "apps", "lullinthepond-mobile", "assets")


def drop(cx, cy, r):
    """The player: the yellow drop, glancing up at its next meal."""
    eye = lambda s: (
        f'<circle cx="{cx + s * r * .3}" cy="{cy - r * .02}" r="{r * .19}" fill="#fffdf2"/>'
        f'<circle cx="{cx + s * r * .3 + r * .06}" cy="{cy - r * .07}" r="{r * .11}" fill="#4a2f00"/>')
    return (f'<circle cx="{cx}" cy="{cy}" r="{r * 1.3}" fill="#fff3b0" opacity=".18"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffd23f" stroke="#fff6cf" stroke-width="{r * .08}"/>'
            f'<path d="M{cx + r * .62} {cy - r * .62}A{r * .9} {r * .9} 0 0 1 {cx - r * .5} {cy + r * .74}'
            f'A{r * 1.15} {r * 1.15} 0 0 0 {cx + r * .62} {cy - r * .62}Z" fill="#c26a00" opacity=".25"/>'
            f'<ellipse cx="{cx - r * .42}" cy="{cy - r * .55}" rx="{r * .2}" ry="{r * .1}" fill="#fff" opacity=".9" transform="rotate(-40 {cx - r * .42} {cy - r * .55})"/>'
            + eye(-1) + eye(1))


def food(cx, cy, r):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#a5e8d6" stroke="#effffa" stroke-width="{r * .1}"/>'
            f'<ellipse cx="{cx - r * .38}" cy="{cy - r * .42}" rx="{r * .2}" ry="{r * .11}" fill="#fff" transform="rotate(-40 {cx - r * .38} {cy - r * .42})"/>')


def pad(cx, cy, r, turn):
    a = .3
    x, y = math.cos(a) * r, math.sin(a) * r
    veins = "".join(f'<path d="M0 0L{math.cos(i * math.pi / 4) * r * .7} {math.sin(i * math.pi / 4) * r * .7}"/>' for i in range(1, 8))
    return (f'<g transform="translate({cx} {cy}) rotate({turn})">'
            f'<path d="M{r * .1} 0L{x} {y}A{r} {r} 0 1 1 {x} {-y}Z" fill="#2c7a43" stroke="#14492b" stroke-width="{r * .05}" stroke-linejoin="round"/>'
            f'<g stroke="#4fa35a" stroke-width="{r * .045}" stroke-linecap="round">{veins}</g></g>')


def ripples(cx, cy, *rs):
    return "".join(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#fff" stroke-width="7" opacity="{o}"/>' for r, o in rs)


WATER = ('<defs><radialGradient id="w" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#2fb3c1"/>'
         '<stop offset="1" stop-color="#0c6379"/></radialGradient></defs>')


def icon(size=1024, rounded=False):
    """All that matters lies inside the middle 80%, so round and maskable crops are safe."""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="{size}" height="{size}">{WATER}'
            f'<rect width="1024" height="1024" rx="{220 if rounded else 0}" fill="url(#w)"/>'
            + ripples(470, 560, (370, .16), (450, .09)) + pad(812, 830, 150, 200)
            + food(770, 285, 82) + food(255, 215, 48) + drop(470, 560, 245) + '</svg>')


def mark():
    """The drop alone, on nothing: for the splash screen."""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">{drop(300, 300, 215)}</svg>'


def og():
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">' + WATER +
            '<rect width="1200" height="630" fill="url(#w)"/>' + ripples(880, 320, (230, .16), (300, .1), (380, .06))
            + pad(1120, 540, 95, 200) + food(1070, 130, 48) + food(660, 110, 28) + food(700, 545, 38) + drop(880, 320, 145)
            + '<g fill="#f3fbf6" font-family="DejaVu Sans" font-weight="bold"><text x="70" y="255" font-size="76">Lull in</text>'
              '<text x="70" y="345" font-size="76">the Pond</text></g>'
              '<text x="72" y="410" font-size="28" fill="#d5ecea" font-family="DejaVu Sans">A calm, free game by Famerlo</text></svg>')


def png(svg, path, w, h=None, alpha=False):
    im = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=w, output_height=h or w)))
    # The App Store rejects an icon that has an alpha channel.
    im = im.convert("RGBA" if alpha else "RGB")
    im.save(path, optimize=True)
    print(f"  {os.path.relpath(path, ROOT)} {im.size[0]}x{im.size[1]} {im.mode}")


if __name__ == "__main__":
    os.makedirs(WEB, exist_ok=True)
    os.makedirs(MOBILE, exist_ok=True)
    with open(os.path.join(WEB, "favicon.svg"), "w") as f:
        f.write(icon(rounded=True))
    png(icon(), os.path.join(WEB, "apple-touch-icon.png"), 180)
    png(icon(), os.path.join(WEB, "pwa-192x192.png"), 192)
    png(icon(), os.path.join(WEB, "pwa-512x512.png"), 512)
    png(og(), os.path.join(WEB, "og-image.png"), 1200, 630)
    png(icon(), os.path.join(MOBILE, "icon.png"), 1024)
    png(mark(), os.path.join(MOBILE, "splash.png"), 600, alpha=True)
