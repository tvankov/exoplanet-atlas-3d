"""Maps of Enceladus (PIA18435) and Titan (PIA19658) from the NASA pictures as downloaded: python build_icy_moon_textures.py <folder>."""

import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "web" / "textures"


def main(source: Path) -> None:
    enceladus = Image.open(source / "PIA18435.jpg").convert("RGB")
    enceladus.save(OUT / "enceladus.jpg", quality=88)
    # the Titan picture is a sheet with a title and a grid: cut out the map, and turn it by half so that longitude 0 is in the middle
    titan = Image.open(source / "PIA19658.jpg").convert("RGB").crop((88, 98, 1860, 974))
    half = titan.width // 2
    turned = Image.new("RGB", titan.size)
    turned.paste(titan.crop((half, 0, titan.width, titan.height)), (0, 0))
    turned.paste(titan.crop((0, 0, half, titan.height)), (titan.width - half, 0))
    turned.resize((1024, 512), Image.LANCZOS).save(OUT / "titan.jpg", quality=86)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
