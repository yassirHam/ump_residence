"""Pencil sketch of the architect's render, for the before/after slider at the end of the story.

The sketch is derived from public/plans/hero-render.webp itself, so every line sits exactly
on the real building: graphite lines (colour-dodge + edges), cross-hatching in the shadows,
on squared engineering paper. Hand-written annotations are drawn on top in the browser
(src/story/BeforeAfter.tsx), not baked in here.

Usage: .venv\\Scripts\\python.exe scripts\\sketch_from_render.py
Output: public/story/hero-sketch.webp (same 2200x926 frame as the render)
"""
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public/plans/hero-render.webp"
OUT = ROOT / "public/story/hero-sketch.webp"


def main() -> None:
    img = cv2.imread(str(SRC), cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    rng = np.random.default_rng(7)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)

    # Graphite tone: classic colour-dodge pencil sketch
    inv = 255 - gray
    blur = cv2.GaussianBlur(inv, (0, 0), 5)
    dodge = np.clip(gray * 255 / np.maximum(1, 255 - blur), 0, 255)
    tone = 255 * (dodge / 255) ** 2.2

    # Construction lines: edges of a smoothed copy, slightly thickened
    smooth = cv2.bilateralFilter(img, 9, 60, 9)
    edges = cv2.Canny(cv2.cvtColor(smooth, cv2.COLOR_BGR2GRAY), 50, 130).astype(np.float32) / 255
    edges = cv2.GaussianBlur(cv2.dilate(edges, np.ones((2, 2), np.uint8)), (0, 0), 0.7)

    # Cross-hatching in the shadows (two directions, darker areas get both)
    yy, xx = np.mgrid[0:h, 0:w]
    hatch1 = ((xx + yy) % 9 < 1.2).astype(np.float32)
    hatch2 = ((xx - yy) % 11 < 1.2).astype(np.float32)
    shade = cv2.GaussianBlur(gray, (0, 0), 3)
    hatch = hatch1 * (shade < 90) * 0.28 + hatch2 * (shade < 55) * 0.25
    hatch = cv2.GaussianBlur(hatch, (0, 0), 0.6)

    ink = np.clip((255 - tone) / 255 * 0.55 + edges * 0.7 + hatch, 0, 1)
    # The drawing trails off away from the building, like a sketch left unfinished at the edges
    cx, cy = 0.55 * w, 0.42 * h
    d = np.sqrt(((xx - cx) / (0.62 * w)) ** 2 + ((yy - cy) / (0.75 * h)) ** 2)
    ink *= np.clip(1.25 - d, 0.18, 1.0)
    # Pencil pressure varies: low-frequency noise modulates the line darkness
    pressure = cv2.resize(rng.uniform(0.75, 1.0, (h // 40 + 1, w // 40 + 1)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    ink *= pressure

    # Squared engineering paper: warm sheet, faint blue 5 mm grid, darker every 5 squares
    paper = np.empty((h, w, 3), np.float32)
    paper[:] = (226, 238, 244)  # BGR, warm off-white
    grain = rng.normal(0, 4, (h, w)).astype(np.float32)
    paper += grain[..., None]
    grid_c = np.array((205, 190, 160), np.float32)  # BGR, pale blue
    minor = ((xx % 22) == 0) | ((yy % 22) == 0)
    major = ((xx % 110) == 0) | ((yy % 110) == 0)
    for mask, a in ((minor, 0.35), (major, 0.6)):
        paper[mask] = paper[mask] * (1 - a) + grid_c * a

    graphite = np.array((58, 52, 48), np.float32)  # BGR, cool dark grey
    out = paper * (1 - ink[..., None]) + graphite * ink[..., None]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(OUT), np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(OUT, w, h, OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
