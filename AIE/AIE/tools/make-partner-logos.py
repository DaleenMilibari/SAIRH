"""Partner logos for the Sponsors pages: the same white canvas for every mark, white margins trimmed,
each mark sized to a similar visual weight.  Run from anywhere:  python tools/make-partner-logos.py
Sources: Content/images/sponser.  Output: Content/images/partners/<name>.webp"""
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent / "Content" / "images"
SRC, OUT = ROOT / "sponser", ROOT / "partners"
W, H = 400, 200                 # the canvas
MAX_W, MAX_H = 372, 164         # no mark is larger than this
AREA = 36000                    # the area a mark aims for, so wide and square marks weigh about the same
SOLID = {"rdia": 0.78, "alsharqi": 0.9, "moh-seha": 0.94}  # solid blocks look heavier than line marks

LOGOS = {
    "ruaa": "ruaa-logo.png", "rdia": "partners77.png", "dga": "partners1.jpeg", "aramco-digital": "partners6.jpeg",
    "moh-seha": "partner20.jpeg", "nca": "partners9.png", "saso": "partners8.png", "sfda": "partners12.jpeg",
    "nrrc": "partners14.jpeg", "dtv": "partners11.png", "kacst": "partners13.png", "alsharqi": "partners.jpeg",
    "kfupm": "partners5.png", "sdaia": "partners10.png", "quality-of-life": "partners4.png",
    "ge": "partner18.png", "philips": "5.-Philips-Healthcare.png", "siemens": "partner17.png",
}


def clean(path):
    im = Image.open(path).convert("RGBA")
    flat = Image.new("RGB", im.size, "white")
    flat.paste(im, (0, 0), im)
    # off-white backgrounds (old JPEG exports) become white
    r, g, b = flat.split()
    near = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v > 236 else 0)
    flat.paste((255, 255, 255), (0, 0), near)
    box = ImageChops.difference(flat, Image.new("RGB", flat.size, "white")).convert("L").point(lambda v: 255 if v > 24 else 0).getbbox()
    return flat.crop(box) if box else flat


OUT.mkdir(exist_ok=True)
for name, file in LOGOS.items():
    mark = clean(SRC / file)
    w, h = mark.size
    k = min((AREA / (w * h)) ** 0.5, MAX_W / w, MAX_H / h) * SOLID.get(name, 1)
    mark = mark.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), "white")
    canvas.paste(mark, ((W - mark.width) // 2, (H - mark.height) // 2))
    canvas.save(OUT / f"{name}.webp", "WEBP", quality=92, method=6)
    print(f"{name:16} {w}x{h} -> {mark.width}x{mark.height}")
