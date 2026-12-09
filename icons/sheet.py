# Preview: python3 icons/sheet.py out.png name1 name2 ...   (names from icons.py ICONS) -- 8 per row, 14x scale
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
import icons
def xterm(i):
    if i >= 232: v = 8 + 10 * (i - 232); return (v, v, v)
    lv = [0, 95, 135, 175, 215, 255]; i -= 16; return (lv[i // 36], lv[(i // 6) % 6], lv[i % 6])
out, names = sys.argv[1], [n for n in (sys.argv[2:] or list(icons.ICONS)) if n in icons.ICONS]
S, cols, pad = 14, 8, 22
rows = (len(names) + cols - 1) // cols
im = Image.new('RGB', (cols * (12 * S + 16), rows * (12 * S + pad + 10)), (40, 40, 44))
d = ImageDraw.Draw(im)
for n, name in enumerate(names):
    ox, oy = (n % cols) * (12 * S + 16) + 8, (n // cols) * (12 * S + pad + 10) + 4
    d.text((ox, oy), name, fill=(255, 255, 255))
    for y, row in enumerate(icons.ICONS[name]):
        for x, ch in enumerate(row):
            if ch != '.': d.rectangle([ox + x * S, oy + pad + y * S, ox + x * S + S - 1, oy + pad + y * S + S - 1], fill=xterm(icons.PAL[ch]))
im.save(out)
