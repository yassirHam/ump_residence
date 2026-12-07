"""Build the textures used by the scroll construction story (src/story).

Inputs are the real plan crops already extracted from the architect's PDFs
(public/plans/*.webp, see scripts/crop_plans.py). Outputs go to public/story/:

- plan-lines.png   : P003 2nd-floor joinery plan as light lines on transparency
                     (drawn on the ground at night, "blueprint" phase)
- plan-rdc.webp    : P001 ground-floor finishes plan, colours kept
                     (shown on the slab before walls rise)
- site-focus.webp  : P001 site plan, used for the opening zoom

Usage: .venv\\Scripts\\python.exe scripts\\build_story_textures.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PLANS = ROOT / "public" / "plans"
OUT = ROOT / "public" / "story"
OUT.mkdir(parents=True, exist_ok=True)

# Same pixel frame as rdc-revetement (1900 x 416) so geometry can share coordinates.
W, H = 1900, 416


def line_texture() -> None:
    src = Image.open(PLANS / "etg2-menuiserie.webp").convert("L")
    canvas = Image.new("L", (W, H), 255)
    canvas.paste(src, (0, (H - src.height) // 2))
    g = np.asarray(canvas).astype(np.float32) / 255.0
    g[:40, :160] = 1.0  # drop the cropped "2ème Etage" caption fragment
    alpha = np.clip((1.0 - g) * 1.6, 0, 1)
    rgba = np.zeros((H, W, 4), dtype=np.uint8)
    rgba[..., 0] = 236
    rgba[..., 1] = 238
    rgba[..., 2] = 230
    rgba[..., 3] = (alpha * 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(OUT / "plan-lines.png", optimize=True)


def rdc_texture() -> None:
    Image.open(PLANS / "rdc-revetement.webp").convert("RGB").save(OUT / "plan-rdc.webp", quality=86)


def site_texture() -> None:
    Image.open(PLANS / "site-map.webp").convert("RGB").save(OUT / "site-focus.webp", quality=88)


if __name__ == "__main__":
    line_texture()
    rdc_texture()
    site_texture()
    for f in sorted(OUT.iterdir()):
        print(f.name, f.stat().st_size)
