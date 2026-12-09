#!/usr/bin/env python3
# Builds the recognition eval set. Each item is one picture and a human-made answer:
#   yes = a person recognised it, no = a person did not.
# Sources (data kept outside the repo, in research-data/recognize/):
#   columbia  reCAPTCHA images labelled by humans. "unclear" = no; any other label = yes.
#   quickdraw Quick, Draw! drawings. The `recognized` flag: true = yes, false = no.
# Usage: python3 evals/recognize/prep.py [per_class=30] [seed=20261206]
# Writes PNGs to research-data/recognize/items/ and the list to research-data/recognize/items.json.
import json, os, random, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.expanduser('~/research-data/recognize')
OUT = os.path.join(DATA, 'items')
PER = int(sys.argv[1]) if len(sys.argv) > 1 else 30
rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 20261206)
os.makedirs(OUT, exist_ok=True)
items = []

# Columbia: file name is <md5>_<label>.png
src = os.path.join(DATA, 'columbia', 'img_labeled_3000')
cols = {'yes': [], 'no': []}
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'):
        continue
    label = f[:-4].split('_', 1)[1]
    cols['no' if label == 'unclear' else 'yes'].append((os.path.join(src, f), label))
for cls, pool in cols.items():
    for path, label in rng.sample(pool, PER):
        items.append({'source': 'columbia', 'truth': cls, 'label': label, 'src': path})

# Quick, Draw!: render the strokes to a 256 px PNG, black on white
def render(strokes, out):
    xs = [x for s in strokes for x in s[0]]
    ys = [y for s in strokes for y in s[1]]
    w, h = max(xs) - min(xs) or 1, max(ys) - min(ys) or 1
    k = 200 / max(w, h)
    img = Image.new('RGB', (256, 256), 'white')
    d = ImageDraw.Draw(img)
    for s in strokes:
        pts = [(28 + (x - min(xs)) * k, 28 + (y - min(ys)) * k) for x, y in zip(s[0], s[1])]
        if len(pts) > 1:
            d.line(pts, fill='black', width=5, joint='curve')
    img.save(out)

qd = {'yes': [], 'no': []}
for f in sorted(os.listdir(os.path.join(DATA, 'quickdraw'))):
    if not f.endswith('.ndjson'):
        continue
    with open(os.path.join(DATA, 'quickdraw', f)) as fh:
        for i, line in enumerate(fh):
            try:
                r = json.loads(line)  # the last line of a partial download can be cut off
            except json.JSONDecodeError:
                continue
            if not r.get('drawing'):
                continue
            qd['yes' if r['recognized'] else 'no'].append((f, i, r['word'], r['drawing']))
for cls, pool in qd.items():
    for f, i, word, drawing in rng.sample(pool, PER):
        name = f"qd_{cls}_{f[:-7]}_{i}.png"
        render(drawing, os.path.join(OUT, name))
        items.append({'source': 'quickdraw', 'truth': cls, 'label': word, 'src': os.path.join(OUT, name), 'drawing': drawing})

# Columbia images are copied as PNG, so every item is a file in OUT or the source folder
for it in items:
    if it['source'] == 'columbia':
        name = 'col_' + os.path.basename(it['src'])
        Image.open(it['src']).convert('RGB').save(os.path.join(OUT, name))
        it['src'] = os.path.join(OUT, name)

rng.shuffle(items)
with open(os.path.join(DATA, 'items.json'), 'w') as fh:
    json.dump(items, fh, indent=1)
print(f"{len(items)} items -> {os.path.join(DATA, 'items.json')}")
for s in ('columbia', 'quickdraw'):
    print(s, {c: sum(1 for x in items if x['source'] == s and x['truth'] == c) for c in ('yes', 'no')})
