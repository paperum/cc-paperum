#!/usr/bin/env python3
# Letter grids <-> PNG for the icon improve loop. Same look as icons_eval.py render (dark terminal background).
#   dump:   prints {"palette": {letter: "#rrggbb"}, "icons": {name: [12 rows]}} from icons/icons.py
#   render <grids.json> <out_dir>: grids.json = {key: [12 rows]} -> <out_dir>/<key>.png
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'icons'))
import icons  # safe: only builds ICONS / PAL (writing happens under __main__)
from PIL import Image

def xterm(n):
    if n < 16: return [(0,0,0),(205,0,0),(0,205,0),(205,205,0),(0,0,238),(205,0,205),(0,205,205),(229,229,229),(127,127,127),
                       (255,0,0),(0,255,0),(255,255,0),(92,92,255),(255,0,255),(0,255,255),(255,255,255)][n]
    if n < 232: n -= 16; v = [0, 95, 135, 175, 215, 255]; return (v[n // 36], v[n // 6 % 6], v[n % 6])
    g = 8 + 10 * (n - 232); return (g, g, g)

if sys.argv[1] == 'dump':
    print(json.dumps({'palette': {k: '#%02x%02x%02x' % xterm(v) for k, v in icons.PAL.items()}, 'icons': icons.ICONS}))
elif sys.argv[1] == 'render':
    grids, out = json.load(open(sys.argv[2])), sys.argv[3]
    os.makedirs(out, exist_ok=True)
    for k, rows in grids.items():
        im = Image.new('RGB', (12, 12), (30, 30, 30))
        for y, row in enumerate(rows[:12]):
            for x, ch in enumerate(row[:12]):
                if ch in icons.PAL: im.putpixel((x, y), xterm(icons.PAL[ch]))
        big = Image.new('RGB', (224, 224), (30, 30, 30)); big.paste(im.resize((192, 192), Image.NEAREST), (16, 16))
        big.save(f'{out}/{k}.png')
