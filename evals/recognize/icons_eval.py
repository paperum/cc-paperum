#!/usr/bin/env python3
# Is each cc-motion icon recognisable? Applies the ManyNames model (trained on photos) to the 12x12 flat icons.
#   render: icons/icons.json "flat" -> ~/research-data/icons/png/<name>.png (pixels on a dark terminal background)
#   score:  CLIP features (vocab = photo top names + the crowd's top names for icons) -> stage 1 ridge trained on all
#           ManyNames photos -> stage 2 ridge (CLIP + LLM crowd + sameTop) trained on the 2,900 test photos -> icons
#           Needs results/icons-crowd-haiku.json from icons_crowd.js. Writes results/icons-score.json and a gallery page.
# Usage: python -I evals/recognize/icons_eval.py render [--theme dark|light] | score [--model haiku]
import json, os, sys, glob, io, base64, html
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.expanduser('~/research-data/icons/png')
MN = os.path.expanduser('~/research-data/manynames')
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
MODEL, CUT = opt('--model', 'haiku'), 80.0

def xterm(n):  # 256-colour index -> RGB
    if n < 16:
        base = [(0,0,0),(205,0,0),(0,205,0),(205,205,0),(0,0,238),(205,0,205),(0,205,205),(229,229,229),(127,127,127),
                (255,0,0),(0,255,0),(255,255,0),(92,92,255),(255,0,255),(0,255,255),(255,255,255)]
        return base[n]
    if n < 232:
        n -= 16; v = [0, 95, 135, 175, 215, 255]; return (v[n // 36], v[n // 6 % 6], v[n % 6])
    g = 8 + 10 * (n - 232); return (g, g, g)

THEMES = {'dark': (30, 30, 30), 'light': (245, 245, 245)}  # terminal backgrounds
def edge(v):  # same rule as pic() in mod/hooks/pic.js: a near-grey, very dark or light pixel gets a mid-grey backing
    r, g, b = xterm(v); l = 0.3 * r + 0.59 * g + 0.11 * b
    return (l < 70 or l > 200) and max(r, g, b) - min(r, g, b) < 60
def render():
    theme = opt('--theme', 'dark'); bg = THEMES[theme]; out = OUT if theme == 'dark' else f'{OUT}-{theme}'
    icons = json.load(open(f'{ROOT}/icons/icons.json'))['flat']
    os.makedirs(out, exist_ok=True)
    for name, rows in icons.items():  # 6 rows of 12 cells; each cell = top byte + bottom byte (00 = empty)
        im = Image.new('RGB', (12, 12), bg)
        for r, row in enumerate(rows):
            for c in range(12):
                t, b = (int(row[4 * c + 2 * h: 4 * c + 2 * h + 2], 16) for h in range(2))
                if t: im.putpixel((c, 2 * r), xterm(t))
                if b: im.putpixel((c, 2 * r + 1), xterm(b))
                if t and not b and edge(t): im.putpixel((c, 2 * r + 1), xterm(244))
                if b and not t and edge(b): im.putpixel((c, 2 * r), xterm(244))
        big = Image.new('RGB', (224, 224), bg); big.paste(im.resize((192, 192), Image.NEAREST), (16, 16))
        big.save(f'{out}/{name}.png')
    print(len(icons), 'icons ->', out)

def score():
    from sklearn.linear_model import Ridge
    from sklearn.decomposition import PCA
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import make_pipeline
    import torch, open_clip
    crowd = json.load(open(f'{HERE}/results/icons-crowd-{MODEL}.json'))['rows']
    crowd = [r for r in crowd if r.get('model')]
    # Training data: ManyNames truth (no people) + cached CLIP features from mn_train.py
    truth = [r for r in json.load(open(sorted(glob.glob(f'{HERE}/results/meaning-truth-*.json'))[-1]))['rows'] if r['domain'] != 'people' and r['people']]
    f = np.load(f'{MN}/features_all_ViT-B-32_laion2b_s34b_b79k.npz', allow_pickle=True)
    assert list(f['ids']) == [r['id'] for r in truth], 'run mn_train.py --arch ViT-B-32 first'
    emb, scale, vocab = f['emb'], float(f['scale']), list(f['vocab'])
    agree = np.array([r['people']['meaning'] for r in truth])
    # Icon features with the same CLIP; vocab grows by the icon names (their top name = the crowd's most common name)
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model, _, prep = open_clip.create_model_and_transforms('ViT-B-32', pretrained='laion2b_s34b_b79k', device=dev); model.eval()
    tok = open_clip.get_tokenizer('ViT-B-32')
    tops = [r['model']['top'].lower() for r in crowd]
    v2 = vocab + sorted(set(tops) - set(vocab)); vix = {n: i for i, n in enumerate(v2)}
    PROMPTS = ['a photo of a {}', 'a {}', 'a picture of a {}, the main object']
    with torch.no_grad():
        texts = [model.encode_text(tok([p.format(n) for n in v2]).to(dev)) for p in PROMPTS]
        texts = [(t / t.norm(dim=-1, keepdim=True)).float().cpu().numpy() for t in texts]
        ie = model.encode_image(torch.stack([prep(Image.open(f'{OUT}/{r["name"]}.png')) for r in crowd]).to(dev))
        ie = (ie / ie.norm(dim=-1, keepdim=True)).float().cpu().numpy()
    def naming(E, g, nv):
        ix = np.arange(len(E)); out = []
        for t in texts:
            lg = scale * E @ t[:nv].T
            p = np.exp(lg - lg.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
            lt = lg[ix, g]; oth = lg.copy(); oth[ix, g] = -np.inf
            out += [np.log(p[ix, g] + 1e-9), np.log1p((lg > lt[:, None]).sum(1)), lt - oth.max(1), -(p * np.log(p + 1e-12)).sum(1), np.log(p.max(1))]
        return np.stack(out, 1)
    # Photos use the same 3 prompts against their own vocab (the cached text features match mn_train.py)
    zs_tr = naming(emb, np.array([vix[r['people']['top'].lower()] for r in truth]), len(vocab))
    zs_ic = naming(ie, np.array([vix[n] for n in tops]), len(v2))
    pca = PCA(64, random_state=0).fit(emb)
    s1 = make_pipeline(StandardScaler(), Ridge(10.0)).fit(np.hstack([zs_tr, pca.transform(emb)]), agree)
    s1n = make_pipeline(StandardScaler(), Ridge(1.0)).fit(zs_tr, agree)
    clip_ic = s1.predict(np.hstack([zs_ic, pca.transform(ie)]))
    clip_ic_n = s1n.predict(zs_ic)
    # Stage 2 trained on the test photos, using their out-of-fold CLIP score from mn_train.py
    items = json.load(open(f'{HERE}/results/mn-train-{MODEL}-ViT-B-32.json'))['items']
    mrows = {r['id']: r for r in json.load(open(f'{HERE}/results/meaning-{MODEL}.json'))['rows']}
    X2 = np.array([[it['clip'], it['crowd'], 1.0 if mrows[it['id']]['sameTop'] else 0.0] for it in items])
    s2 = make_pipeline(StandardScaler(), Ridge(1.0)).fit(X2, np.array([it['people'] for it in items]))
    cr = np.array([r['model']['meaning'] for r in crowd]); st = np.array([1.0 if r['sameIntended'] else 0.0 for r in crowd])
    pred = s2.predict(np.stack([clip_ic, cr, st], 1))
    # Same share of "recognisable" threshold as the photos' trained model: predicted >= 80
    rows = []
    for i, r in enumerate(crowd):
        rows.append({'name': r['name'], 'crowd_top': r['model']['top'], 'means_intended': r['sameIntended'], 'names': r['names'],
                     'crowd': round(float(cr[i]), 1), 'clip': round(float(clip_ic[i]), 1), 'clip_naming_only': round(float(clip_ic_n[i]), 1),
                     'predicted': round(float(pred[i]), 1)})
    rows.sort(key=lambda r: -r['predicted'])
    json.dump({'model': MODEL, 'cut': CUT, 'rows': rows}, open(f'{HERE}/results/icons-score.json', 'w'), indent=1)
    print(f'{len(rows)} icons; predicted recognisable (>= {CUT:.0f}%): {sum(r["predicted"] >= CUT for r in rows)}; '
          f'crowd top name means the intended thing: {sum(r["means_intended"] for r in rows)}')
    print('CLIP stage-1 score on icons: mean', round(float(clip_ic.mean()), 1), 'photos mean', round(float(agree.mean()), 1))
    gallery(rows)

def gallery(rows):
    def img(n):
        b = io.BytesIO(); Image.open(f'{OUT}/{n}.png').resize((112, 112), Image.NEAREST).save(b, 'PNG')
        return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    def card(r):
        names = ', '.join(f'{html.escape(n)} {c}' for n, c in sorted(r['names'].items(), key=lambda x: -x[1])[:4])
        v = 'yes' if r['predicted'] >= CUT else ('mid' if r['predicted'] >= 65 else 'no')
        tag = '' if r['means_intended'] else '<span class="warn">not what we meant</span>'
        return (f'<figure><img src="{img(r["name"])}" alt="{html.escape(r["name"])}"><figcaption><b>{html.escape(r["name"])}</b>'
                f'<div class="score {v}">{r["predicted"]:.0f}%</div><small>people would say: {names}</small>{tag}</figcaption></figure>')
    yes = [r for r in rows if r['predicted'] >= CUT]; mid = [r for r in rows if 65 <= r['predicted'] < CUT]; no = [r for r in rows if r['predicted'] < 65]
    sec = lambda t, d, rs: f'<h2>{t} <span class="n">{len(rs)}</span></h2><p>{d}</p><div class="grid">' + ''.join(card(r) for r in rs) + '</div>'
    page = f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Icon recognisability</title><style>
:root{{--bg:#fafaf7;--fg:#1d1d1b;--muted:#6b6b66;--card:#fff;--line:#e4e4de;--yes:#1f7a4d;--mid:#a86b00;--no:#b3402e}}
@media (prefers-color-scheme:dark){{:root{{--bg:#161615;--fg:#ececea;--muted:#9a9a94;--card:#21211f;--line:#33332f;--yes:#5cc28d;--mid:#e0a43c;--no:#ef7f6b}}}}
body{{background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;padding:24px 16px;max-width:1200px;margin:auto}}
h1{{font-size:24px;margin:0 0 6px}} h2{{margin:32px 0 4px;font-size:19px}} .n{{color:var(--muted);font-weight:400}} p{{color:var(--muted);margin:0 0 14px;max-width:760px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}}
figure{{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px;text-align:center}}
img{{width:112px;height:112px;image-rendering:pixelated;border-radius:6px}} figcaption{{margin-top:6px}}
.score{{font-size:20px;font-weight:700}} .yes{{color:var(--yes)}} .mid{{color:var(--mid)}} .no{{color:var(--no)}}
small{{color:var(--muted);font-size:12px;display:block}} .warn{{display:inline-block;margin-top:4px;font-size:11px;color:var(--no);border:1px solid var(--no);border-radius:4px;padding:0 4px}}
</style></head><body>
<h1>Will people recognise these icons?</h1>
<p>Each score predicts the share of about 30 people who would name the icon with the same meaning. The model learned this from 20,000 photos that people named (ManyNames).
Icons look very different from photos, so treat the scores as a first guess until a small human test checks them.
"not what we meant" = the most likely name does not mean the icon's own name.</p>
{sec("Likely recognisable (80% or more)", "Most people would give the same answer.", yes)}
{sec("Unsure (65–80%)", "People would split between a few answers.", mid)}
{sec("Likely not recognisable (below 65%)", "People would give many different answers.", no)}
</body></html>'''
    path = f'{HERE}/results/icons-gallery.html'
    open(path, 'w').write(page); print('->', path)

{'render': render, 'score': score}[sys.argv[1]]()
