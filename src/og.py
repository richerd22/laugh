"""OG image + touch icon for The Laugh: our own tin of canned laughter. No brand's label is copied."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("LAUGH_OUT", "/home/claude/laugh")
S = 2
CH = "chango-latin-400-normal"
F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", int(s))
INK, BUT, RED, CR = (42, 15, 12), (255, 212, 94), (192, 25, 15), (255, 241, 210)
def face(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=BUT)
    for x in (-.4, .4): d.arc([cx + (x - .22) * r, cy - .52 * r, cx + (x + .22) * r, cy - .02 * r], 200, 340, fill=INK, width=max(2, int(r * .12)))
    d.pieslice([cx - .64 * r, cy - .56 * r, cx + .64 * r, cy + .72 * r], 0, 180, fill=INK); d.rectangle([cx - .54 * r, cy + .08 * r, cx + .54 * r, cy + .22 * r], fill=(255, 255, 255))
im = Image.new("RGB", (1200 * S, 630 * S), CR); d = ImageDraw.Draw(im)
for x in range(0, 1200 * S, 22): d.rectangle([x, 0, x + 10, 14 * S], fill=(201, 207, 210)); d.rectangle([x + 10, 0, x + 21, 14 * S], fill=(243, 246, 247))
x0, x1, y0, y1 = 742, 1112, 78, 566
q = lambda a, b, c, e: [a * S, b * S, c * S, e * S]
d.ellipse(q(x0, y1 - 34, x1, y1 + 34), fill=(150, 157, 161)); d.rectangle(q(x0, y0, x1, y1), fill=(201, 207, 210)); d.ellipse(q(x0, y1 - 56, x1, y1 + 12), fill=RED); d.rectangle(q(x0, y0 + 30, x1, y1 - 22), fill=RED); d.ellipse(q(x0, y0 - 4, x1, y0 + 64), fill=(201, 207, 210)); d.ellipse(q(x0, y0 - 34, x1, y0 + 34), fill=(238, 241, 242)); d.ellipse(q(x0 + 22, y0 - 22, x1 - 22, y0 + 24), fill=(170, 176, 180))
sh = Image.new("L", (x1 - x0, 1)); 
for k in range(x1 - x0):
    u = k / (x1 - x0); sh.putpixel((k, 0), int(120 * max(0, 1 - u / .16) + 130 * max(0, (u - .7) / .3)))
m = Image.new("L", im.size, 0); m.paste(sh.resize(((x1 - x0) * S, (y1 - y0 + 34) * S)), (x0 * S, y0 * S)); mk = Image.new("L", im.size, 0); dm = ImageDraw.Draw(mk); dm.rectangle(q(x0, y0 + 0, x1, y1), fill=255); dm.ellipse(q(x0, y1 - 34, x1, y1 + 34), fill=255); dm.ellipse(q(x0, y0 - 34, x1, y0 + 34), fill=0)
from PIL import ImageChops
face(d, 927 * S, 280 * S, 104 * S)
f = F(CH, 62 * S)
for k, w in enumerate(("HA", )): d.text((927 * S, 452 * S), "HA HA HA", font=F(CH, 42 * S), fill=CR, anchor="mm")
im.paste(INK, (0, 0), ImageChops.multiply(m, mk))
n_src = sys.argv[1] if len(sys.argv) > 1 else ""; mono = F("ibm-plex-mono-latin-600-normal", 22 * S)
d.text((60 * S, 92 * S), "COLD.FYI DEEP DIVE NO. 34", font=mono, fill=INK)
d.text((56 * S, 160 * S), "The", font=F(CH, 138 * S), fill=INK); d.text((56 * S, 312 * S), "Laugh", font=F(CH, 158 * S), fill=RED)
d.text((60 * S, 548 * S), "LAUGH.COLD.FYI" + (f"  -  {n_src} SOURCES" if n_src else ""), font=mono, fill=INK)
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), RED); face(ImageDraw.Draw(ic), 360, 360, 280); ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
