#!/usr/bin/env python3
"""Turns ANSI frames into PNG sheets and GIFs for the ZOOM eval, with the drawing code of tools/make-media.py.
Reads JSON on stdin: [{"out": "<path>.png", "frames": [[line, ...], ...], "cols": 3}
                      | {"out": "<path>.gif", "frames": [...], "ms": [50, ...]}]
A sheet puts the frames in a grid, each with its number above it, in play order.
"""
import importlib.util, json, os, sys
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location('mm', os.path.join(os.path.dirname(__file__), '../../tools/make-media.py'))
mm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mm)

def sheet(frames, cols):
    imgs = [mm.render(f) for f in frames]
    w = max(i.width for i in imgs); h = max(i.height for i in imgs) + 22
    cols = min(cols, len(imgs)); rows = (len(imgs) + cols - 1) // cols
    out = Image.new('RGB', (cols * w, rows * h), (12, 12, 16))
    d = ImageDraw.Draw(out)
    for k, im in enumerate(imgs):
        x, y = (k % cols) * w, (k // cols) * h
        d.text((x + 10, y + 3), f'{k + 1}' if len(imgs) > 1 else '', fill=(170, 170, 180), font=mm.font)
        out.paste(im, (x, y + 22))
    return out

for job in json.load(sys.stdin):
    os.makedirs(os.path.dirname(job['out']), exist_ok=True)
    if job['out'].endswith('.gif'):
        imgs = [mm.render(f) for f in job['frames']]
        imgs[0].save(job['out'], save_all=True, append_images=imgs[1:], duration=job['ms'], loop=0, optimize=True)
    else:
        sheet(job['frames'], job.get('cols', 3)).save(job['out'])
