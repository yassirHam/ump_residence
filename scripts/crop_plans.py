"""
Extrait et recadre les plans architecturaux réels (P001, P003, P004, P005, P006, P007)
avec alignement exact des contours du bâtiment pour l'effet X-Ray Cursor & la narration.
"""
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

Image.MAX_IMAGE_PIXELS = None

RAW = Path("public/plans/raw")
OUT = Path("public/plans")
OUT.mkdir(parents=True, exist_ok=True)


def tight_bbox(im: Image.Image, thresh: int = 246, pad: int = 18):
    arr = np.asarray(im.convert("L"))
    mask = arr < thresh
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return (0, 0, im.width, im.height)
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(im.width, int(xs.max()) + pad)
    y1 = min(im.height, int(ys.max()) + pad)
    return (x0, y0, x1, y1)


def save_webp(im: Image.Image, name: str, max_w: int = 2000, quality: int = 88):
    if im.width > max_w:
        ratio = max_w / im.width
        im = im.resize((max_w, int(im.height * ratio)), Image.Resampling.LANCZOS)
    im.save(OUT / name, format="WEBP", quality=quality, method=6)
    print(f"Saved {name}: {im.size}")


def crop_pct(im: Image.Image, x0, y0, x1, y1):
    w, h = im.size
    return im.crop((int(w * x0), int(h * y0), int(w * x1), int(h * y1)))


def main():
    # 1. P001 haute résolution (360 DPI) -> Rendu 3D perspective & Plan de masse (Location)
    p1_hi = Image.open(RAW / "p001_hi.png")
    print("p001_hi:", p1_hi.size)

    # Le cartouche de rendu 3D est dans la colonne droite, autour de x=[0.865..0.992], y=[0.688..0.790]
    render_region = crop_pct(p1_hi, 0.868, 0.694, 0.992, 0.788)
    # Détecter la zone photo (pixels non-blancs sans les bords blancs)
    arr = np.asarray(render_region.convert("RGB"))
    # Photo a des pixels colorés/sombres denses sur toute sa largeur
    row_nonwhite = (arr < 245).any(axis=2).mean(axis=1)
    col_nonwhite = (arr < 245).any(axis=2).mean(axis=0)
    ys = np.where(row_nonwhite > 0.35)[0]
    xs = np.where(col_nonwhite > 0.35)[0]
    if len(xs) > 10 and len(ys) > 10:
        # Couper 4px à l'intérieur pour supprimer tout liseré de cadre
        render_crop = render_region.crop((int(xs[0]) + 4, int(ys[0]) + 4, int(xs[-1]) - 4, int(ys[-1]) - 4))
    else:
        render_crop = render_region
    save_webp(render_crop, "hero-render.webp", max_w=2200, quality=92)

    # Plan de situation (Location) en bas à gauche : x=[0.005..0.130], y=[0.865..0.996]
    site_region = crop_pct(p1_hi, 0.004, 0.875, 0.132, 0.997)
    sb = tight_bbox(site_region, thresh=240, pad=16)
    save_webp(site_region.crop(sb), "site-map.webp", max_w=1400, quality=90)

    # 2. Plans RDC alignés (P001 Revêtement/Menuiserie/Faux plafonds & P004 Électricité/Plomberie)
    # Sur P001 (3 plans empilés dans x=[0.165..0.830]) et P004 (2 plans empilés dans x=[0.165..0.830]),
    # on recadre chaque plan individuellement au tight_bbox du contour exact du bâtiment et on les
    # normalise à la même résolution (1800 x 620) pour un alignement X-Ray parfait !
    p1 = Image.open(RAW / "p001_rdc_arch.png")
    p3 = Image.open(RAW / "p003_etg2_arch.png")
    p4 = Image.open(RAW / "p004_rdc_mep.png")
    p5 = Image.open(RAW / "p005_etg1_mep.png")
    p6 = Image.open(RAW / "p006_etg2_mep.png")
    p7 = Image.open(RAW / "p007_facades.png")

    def extract_floor_plan(img: Image.Image, y0, y1, out_name: str, target_size=None):
        region = crop_pct(img, 0.178, y0, 0.818, y1)
        bb = tight_bbox(region, thresh=244, pad=10)
        cropped = region.crop(bb)
        if target_size is not None:
            cropped = cropped.resize(target_size, Image.Resampling.LANCZOS)
        save_webp(cropped, out_name, max_w=1900, quality=88)
        return cropped.size

    # RDC : 3 bandes sur P001, 2 bandes sur P004
    rdc_size = extract_floor_plan(p1, 0.04, 0.325, "rdc-revetement.webp")
    extract_floor_plan(p1, 0.35, 0.635, "rdc-menuiserie.webp", target_size=rdc_size)
    extract_floor_plan(p1, 0.66, 0.945, "rdc-faux-plafonds.webp", target_size=rdc_size)
    extract_floor_plan(p4, 0.08, 0.39, "rdc-electricite.webp", target_size=rdc_size)
    extract_floor_plan(p4, 0.51, 0.82, "rdc-plomberie.webp", target_size=rdc_size)

    # ETG 1 & ETG 2 (même gabarit supérieur)
    etg_size = extract_floor_plan(p3, 0.04, 0.325, "etg2-revetement.webp")
    extract_floor_plan(p3, 0.35, 0.635, "etg2-menuiserie.webp", target_size=etg_size)
    extract_floor_plan(p3, 0.66, 0.945, "etg2-faux-plafonds.webp", target_size=etg_size)
    extract_floor_plan(p5, 0.08, 0.39, "etg1-electricite.webp", target_size=etg_size)
    extract_floor_plan(p6, 0.08, 0.39, "etg2-electricite.webp", target_size=etg_size)
    extract_floor_plan(p6, 0.51, 0.82, "etg2-plomberie.webp", target_size=etg_size)

    # P007 Façades (Arrière, Principale, Gauche & Droite)
    fac_arr = crop_pct(p7, 0.178, 0.125, 0.838, 0.315)
    save_webp(fac_arr.crop(tight_bbox(fac_arr, 244, 14)), "facade-arriere.webp", max_w=2000)

    fac_pri = crop_pct(p7, 0.178, 0.365, 0.838, 0.545)
    save_webp(fac_pri.crop(tight_bbox(fac_pri, 244, 14)), "facade-principale.webp", max_w=2000)

    fac_lat = crop_pct(p7, 0.31, 0.58, 0.75, 0.765)
    save_webp(fac_lat.crop(tight_bbox(fac_lat, 244, 14)), "facade-laterales.webp", max_w=1800)

    print("All architectural crops completed.")


if __name__ == "__main__":
    main()
