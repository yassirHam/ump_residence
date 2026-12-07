"""Derive the site palette from the architect's render and snap it to Radix Colors.

1. k-means (k=10) on public/plans/hero-render.webp gives the render's dominant colours.
2. Each colour is matched to the nearest step of the Radix Colors scales
   (github.com/radix-ui/colors, installed as the npm package @radix-ui/colors),
   which gives accessible, tested light/dark steps around each sampled hue.

The chosen tokens live in src/index.css (@theme) and docs/design-system.md.
Usage: .venv\\Scripts\\python.exe scripts\\palette_from_render.py
"""
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RADIX = ROOT / "node_modules" / "@radix-ui" / "colors"


def radix_steps() -> list[tuple[str, str]]:
    steps = []
    for css in RADIX.glob("*.css"):
        if "alpha" in css.name or "p3" in css.name:
            continue
        for name, hexv in re.findall(r"--([a-z]+-\d+):\s*(#[0-9a-f]{6})", css.read_text()):
            steps.append((f"{css.stem}/{name}", hexv))
    return steps


def to_rgb(h: str) -> np.ndarray:
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], dtype=float)


def main() -> None:
    im = np.array(Image.open(ROOT / "public/plans/hero-render.webp").convert("RGB").resize((440, 185)))
    px = im.reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 50, 0.5)
    _, labels, centres = cv2.kmeans(px, 10, None, crit, 5, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(labels.flatten())
    steps = radix_steps()
    for i in np.argsort(-counts):
        c = centres[i]
        hexc = "#%02x%02x%02x" % tuple(int(v) for v in c)
        best = sorted(steps, key=lambda s: np.linalg.norm(to_rgb(s[1]) - c))[:2]
        share = counts[i] / len(px) * 100
        print(f"{hexc}  {share:5.1f}%  ->  " + "  |  ".join(f"{n} {h}" for n, h in best))


if __name__ == "__main__":
    main()
