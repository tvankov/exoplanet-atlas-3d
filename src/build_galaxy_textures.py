"""Cuts the galaxies out of ESA/Hubble pictures (CC BY 4.0, see THIRD_PARTY_NOTICES.md) for the flight to the quasar.

In : data/raw/hubble_galaxies/*.jpg (1280 pixel versions) and big/*.jpg from cdn.esahubble.org, downloaded 2026-12-30
Out: web/textures/galaxies.jpg   (4 x 4 cells of 512 pixels, black around each galaxy, so it can simply be added as light)
     web/textures/galaxies-s.jpg (the same at half the size, for phones)
     web/textures/galaxy-m51.jpg, galaxy-ngc1300.jpg (the two we fly past), galaxy-m74.jpg (stands in for the home of the quasar)
Run: python src/build_galaxy_textures.py
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "data" / "raw" / "hubble_galaxies", ROOT / "web" / "textures"
Image.MAX_IMAGE_PIXELS = None

# name, middle (x, y), half length and half width of the soft oval, its tilt in degrees (clockwise), how quickly it
# fades outwards (1 if left out; more for the round glowing ones, whose halo has no end); numbers for 1280 pixels of width.
# None instead of the oval: an odd shape, cut out along its own light. The order is the order of the cells.
CELLS = [
    ("heic0506a", 490, 445, 480, 450, 0), ("heic0719a", 410, 528, 440, 470, 0), ("heic0710a", 668, 412, 600, 330, 10), ("opo0324a", 470, 400, 500, 300, -28),
    ("heic1104a", 640, 455, 640, 370, 36), ("opo0501a", 640, 360, 650, 365, 8), ("heic0706a", 660, 455, 650, 440, -22), ("opo0328a", 625, 365, 620, 300, 4, 2.2),
    ("opo0624a", 580, 685, 680, 300, 64, 2.4), ("heic1107a", None), ("heic0615a", None), ("heic0206a", None), ("heic0804a", 680, 660, 640, 480, 48, 3),
]


def cut(path: Path, shape: list, size: int) -> Image.Image:
    """One galaxy on black, in a square of `size` pixels."""
    picture = Image.open(path).convert("RGB")
    picture.thumbnail((2400, 2400), Image.LANCZOS)
    k = picture.width / 1280
    img = np.asarray(picture, dtype=np.float32) / 255
    h, w = img.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    light = img.mean(axis=2)
    if shape[0] is None:
        soft = gaussian_filter(np.minimum(light, 0.5), 16 * k)
        dark = np.percentile(soft, 12)
        mask = np.clip((soft - dark - 0.018) / 0.05, 0, 1)
        weight = mask > 0.5
        cx, cy = (x[weight].min() + x[weight].max()) / 2, (y[weight].min() + y[weight].max()) / 2
        half = max(np.ptp(x[weight]), np.ptp(y[weight])) / 2 * 1.06
    else:
        cx, cy, a, b = (v * k for v in shape[:4])
        t = np.radians(shape[4])
        u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
        far = np.hypot(u / a, v / b)
        mask = np.clip((1 - far) / (0.38 if len(shape) < 6 else 0.95), 0, 1)
        half = max(a * abs(np.cos(t)), b * abs(np.sin(t)), a * abs(np.sin(t)), b * abs(np.cos(t))) * 1.02
        dark = 0
    mask = (mask * mask * (3 - 2 * mask)) ** (shape[5] / 2 if len(shape) > 5 else 1)
    # never a hard end where the photograph itself ends
    rim = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]) / (70 * k)
    mask *= np.clip(rim, 0, 1) ** 1.5
    # the sky behind it is not quite black in the pictures: take that away for each colour
    base = np.percentile(img.reshape(-1, 3), 4, axis=0)
    img = np.clip((img - base) / (1 - base), 0, 1)
    # single foreground stars of our own galaxy in the outer parts would give the cut-out away
    small = np.asarray(picture.filter(ImageFilter.MedianFilter(15)), dtype=np.float32) / 255 if k < 1.5 else None
    if small is not None:
        star = np.clip((light - small.mean(axis=2) - 0.22) / 0.1, 0, 1) * np.clip((0.75 - mask) / 0.3, 0, 1)
        star = np.clip(gaussian_filter(star, 3) * 4, 0, 1)[..., None]
        img = img * (1 - star) + small * star
    out = Image.fromarray((np.clip(img * mask[..., None], 0, 1) * 255).astype(np.uint8))
    box = (int(cx - half), int(cy - half), int(cx + half), int(cy + half))
    return out.crop(box).resize((size, size), Image.LANCZOS)


def main() -> None:
    big = [("heic0506a", "big/heic0506a", "galaxy-m51", 1536), ("opo0501a", "big/opo0501a", "galaxy-ngc1300", 1536), ("heic0719a", "heic0719a", "galaxy-m74", 1024)]
    shapes = {name: list(shape) for name, *shape in CELLS}
    with ThreadPoolExecutor(4) as pool:
        cells = pool.map(lambda c: cut(RAW / f"{c[0]}.jpg", c[1:], 500), [list(c) for c in CELLS])
        large = pool.map(lambda b: cut(RAW / f"{b[1]}.jpg", shapes[b[0]], b[3]).save(OUT / f"{b[2]}.jpg", quality=86, optimize=True), big)
        sheet = Image.new("RGB", (2048, 2048))
        for i, cell in enumerate(cells):
            sheet.paste(cell, (i % 4 * 512 + 6, i // 4 * 512 + 6))
        list(large)
    sheet.save(OUT / "galaxies.jpg", quality=88, optimize=True)
    sheet.resize((1024, 1024), Image.LANCZOS).save(OUT / "galaxies-s.jpg", quality=86, optimize=True)
    for f in ("galaxies", "galaxies-s", "galaxy-m51", "galaxy-ngc1300", "galaxy-m74"):
        print(f, round((OUT / f"{f}.jpg").stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
