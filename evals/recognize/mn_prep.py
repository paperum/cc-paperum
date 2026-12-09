#!/usr/bin/env python3
# ManyNames sample for the meaning-agreement eval. ~31 people named the object in a red box on a Visual Genome photo.
# Picks a seeded sample of objects, downloads each photo once, and saves:
#   box/<vg_object_id>.jpg   photo with the red box, max side 512 (what people saw; shown to LLMs)
#   crop/<vg_object_id>.jpg  object crop with 10% margin, 256 px (for CLIP)
#   sample.json              topname, responses, incorrect names, domain
# Usage: ~/research-data/venv-recognize/bin/python -I evals/recognize/mn_prep.py [n=3000]
import ast, csv, json, os, random, sys, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw

DATA = os.path.expanduser('~/research-data/manynames')
N = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
rows = list(csv.DictReader(open(f'{DATA}/manynames-en.tsv'), delimiter='\t'))
random.Random(20261206).shuffle(rows)
os.makedirs(f'{DATA}/box', exist_ok=True); os.makedirs(f'{DATA}/crop', exist_ok=True)

def fetch(r):
    oid = r['vg_object_id']
    if os.path.exists(f'{DATA}/box/{oid}.jpg') and os.path.exists(f'{DATA}/crop/{oid}.jpg'):
        return True
    for folder in ('VG_100K_2', 'VG_100K'):
        try:
            raw = urllib.request.urlopen(f"https://cs.stanford.edu/people/rak248/{folder}/{r['vg_image_id']}.jpg", timeout=30).read()
            break
        except Exception:
            raw = None
    if not raw:
        return False
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    x, y, w, h = ast.literal_eval(r['vg_bbox_xywh'])
    m = 0.1 * max(w, h)
    im.crop((max(0, x - m), max(0, y - m), min(im.width, x + w + m), min(im.height, y + h + m))).resize((256, 256)).save(f'{DATA}/crop/{oid}.jpg', quality=90)
    d = ImageDraw.Draw(im)
    d.rectangle((x, y, x + w, y + h), outline='red', width=max(3, im.width // 150))
    im.thumbnail((512, 512)); im.save(f'{DATA}/box/{oid}.jpg', quality=90)
    return True

with ThreadPoolExecutor(16) as ex:
    ok = list(ex.map(fetch, rows[:N]))
sample = [{'id': r['vg_object_id'], 'topname': r['topname'], 'domain': r['domain'],
           'responses': ast.literal_eval(r['responses']), 'incorrect': ast.literal_eval(r['incorrect'])}
          for r, good in zip(rows[:N], ok) if good]
out = f'{DATA}/sample.json' if N == 3000 else f'{DATA}/sample-{N}.json'  # the 3000 set is what meaning.js uses
json.dump(sample, open(out, 'w'))
print(f'{len(sample)}/{N} objects with images -> {out}')
