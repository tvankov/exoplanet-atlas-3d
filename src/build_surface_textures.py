"""The painted surfaces of the invented exoplanet looks, made from the pictures the owner of the project puts into folders.

The owner makes the pictures with an AI image tool, starting from real maps (see THIRD_PARTY_NOTICES.md), and drops them into
web/textures/<folder>/ . This script makes small web copies of them and writes the list that the page reads (web/textures/surfaces.json).
Nothing is sent anywhere. The originals are never changed.

  folder             page reads from    kind of planet
  gestein_planeten   rock/rock-N.jpg    rocky planets (radius up to 1.6 Earth radii)
  mini_neptun        mini/mini-N.jpg    mini-Neptunes (1.6 to 4)
  neptun_artig       neptune/neptune-N.jpg   Neptune-like planets (4 to 10)
  gasriesen          gas/gas-N.jpg      gas giants (over 10)

The number N is the first number in the file name ("gestein 12 kalt.jpg" -> 12). A word in the name sets a rule:
  kalt   only for planets colder than 230 K (rocky planets only)
  warm   not for planets colder than 230 K (rocky planets only)
  nicht  not used (the file is left out)
The first eight pictures of the rocky planets got their rules before this script existed, see LEGACY.

Run: python src/build_surface_textures.py
"""

import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TEX = ROOT / "web" / "textures"
KINDS = {"gestein_planeten": ("rock", "rock"), "mini_neptun": ("mini", "mini"), "neptun_artig": ("neptune", "neptune"), "gasriesen": ("gas", "gas")}
LEGACY = {("rock", 1): ["warm"], ("rock", 4): ["warm"], ("rock", 6): ["kalt"], ("rock", 8): ["nicht"]}
WIDTH, HEIGHT = 1408, 704  # the size of the pictures so far; bigger ones are shrunk to it
LIMIT_KB = 300  # the quality goes down until a copy is smaller than this


def small_copy(source, target):
    image = Image.open(source).convert("RGB")
    if image.size != (WIDTH, HEIGHT):
        image = image.resize((WIDTH, HEIGHT), Image.LANCZOS)
    for quality in (80, 76, 72, 68, 64, 60):
        image.save(target, "JPEG", quality=quality, optimize=True, progressive=True)
        if target.stat().st_size <= LIMIT_KB * 1024:
            break


def main():
    manifest = {}
    for folder, (out, prefix) in KINDS.items():
        entries = []
        files = sorted(p for p in (TEX / folder).glob("*") if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))
        (TEX / out).mkdir(exist_ok=True)
        for path in files:
            number = re.search(r"\d+", path.stem)
            if not number:
                print("no number in the name, skipped:", path.name)
                continue
            n = int(number.group())
            tags = [w for w in ("kalt", "warm", "nicht") if w in path.stem.lower()] or LEGACY.get((out, n), [])
            if "nicht" in tags:
                print("not used:", path.name)
                continue
            target = TEX / out / f"{prefix}-{n}.jpg"
            small_copy(path, target)
            entries.append({"f": f"{out}/{target.name}", "t": tags})
            print(f"{path.name} -> {target.relative_to(ROOT)} ({target.stat().st_size // 1024} KB) {tags}")
        manifest[out] = sorted(entries, key=lambda e: int(re.search(r"(\d+)\.jpg", e["f"]).group(1)))
    (TEX / "surfaces.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    print("written: web/textures/surfaces.json", {k: len(v) for k, v in manifest.items()})


if __name__ == "__main__":
    main()
