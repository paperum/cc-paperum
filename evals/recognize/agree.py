#!/usr/bin/env python3
# Recognisable = people agree on one name. Predict "% agreement" (share of people who gave the most common name)
# from a picture and its intended name.
# Data: MultiPic (Dunabeitia et al. 2018): 750 coloured drawings, each named by ~99 English speakers.
#   Target = PERCENTAGE_MODAL_NAME. "Recognisable" = agreement >= CUT (default 80%).
# Features (CLIP, no human data):
#   zs   CLIP naming test against all 750 names: p(intended name), rank, margin to best other name, entropy, top p
#   emb  CLIP image embedding
# Test: 5-fold cross-validation (each drawing is a different object, so test objects are unseen).
# Reports Spearman (predicted vs real % agreement), AUC and kappa for "recognisable".
# Usage: ~/research-data/venv-recognize/bin/python -I evals/recognize/agree.py [ViT-B-32 laion2b_s34b_b79k] [--cut 80]
import csv, json, os, sys
import numpy as np

DATA = os.path.expanduser(os.environ.get('MULTIPIC_DIR', '~/research-data/multipic'))
HERE = os.path.dirname(os.path.abspath(__file__))
pos = [a for a in sys.argv[1:] if not a.startswith('--')]
ARCH = pos[0] if pos else 'ViT-B-32'
PRE = pos[1] if len(pos) > 1 else 'laion2b_s34b_b79k'
CUT = float(sys.argv[sys.argv.index('--cut') + 1]) if '--cut' in sys.argv else 80.0

num = lambda s: float(s.replace(',', '.'))
rows = [r for r in csv.DictReader(open(f'{DATA}/english/English_MultiPic_CSV.csv', encoding='utf-8-sig'), delimiter=';')]
rows = [r for r in rows if os.path.exists(f"{DATA}/png/colored PNG/{r['PICTURE']}.png")]
names = [r['NAME1'].strip() for r in rows]
agree = np.array([num(r['PERCENTAGE_MODAL_NAME']) for r in rows])
y = (agree >= CUT).astype(int)

# 1. CLIP features (cached)
cache = f'{DATA}/features_{ARCH}_{PRE}.npz'
if not os.path.exists(cache):
    import torch, open_clip
    from PIL import Image
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model, _, prep = open_clip.create_model_and_transforms(ARCH, pretrained=PRE, device=dev)
    tok = open_clip.get_tokenizer(ARCH)
    model.eval()
    vocab = sorted(set(names))
    with torch.no_grad():
        t = model.encode_text(tok([f'a drawing of a {n}' for n in vocab]).to(dev))
        t = (t / t.norm(dim=-1, keepdim=True)).float().cpu().numpy()
        embs = []
        for k in range(0, len(rows), 32):
            # PNGs have transparent backgrounds: paste on white
            ims = []
            for r in rows[k:k + 32]:
                im = Image.open(f"{DATA}/png/colored PNG/{r['PICTURE']}.png").convert('RGBA')
                bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); ims.append(prep(bg.convert('RGB')))
            e = model.encode_image(torch.stack(ims).to(dev))
            embs.append((e / e.norm(dim=-1, keepdim=True)).float().cpu().numpy())
    np.savez(cache, emb=np.concatenate(embs), text=t, vocab=np.array(vocab), scale=float(model.logit_scale.exp().item()))
f = np.load(cache)
emb, text, vocab, scale = f['emb'], f['text'], list(f['vocab']), float(f['scale'])

logits = scale * emb @ text.T
p = np.exp(logits - logits.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
ix = np.arange(len(rows)); true = np.array([vocab.index(n) for n in names])
lt = logits[ix, true]
rank = (logits > lt[:, None]).sum(1)
other = logits.copy(); other[ix, true] = -np.inf
zs = np.stack([np.log(p[ix, true] + 1e-9), np.log1p(rank), lt - other.max(1),
               -(p * np.log(p + 1e-12)).sum(1), np.log(p.max(1))], 1)

# 2. Cross-validation
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import KFold
from sklearn.metrics import roc_auc_score, cohen_kappa_score
from scipy.stats import spearmanr

def oof(X, alpha):
    out = np.zeros(len(y))
    for tr, te in KFold(5, shuffle=True, random_state=20261206).split(X):
        m = make_pipeline(StandardScaler(), Ridge(alpha=alpha)).fit(X[tr], agree[tr])
        out[te] = m.predict(X[te])
    return out

def score(pred):
    # Threshold the predicted % so the share called "recognisable" matches the base rate (no tuning on test labels)
    thr = np.quantile(pred, 1 - y.mean())
    return {'spearman': round(float(spearmanr(pred, agree).correlation), 2),
            'auc': round(float(roc_auc_score(y, pred)), 3),
            'kappa': round(float(cohen_kappa_score(y, (pred >= thr).astype(int))), 2),
            'accuracy': round(float(((pred >= thr) == y).mean()), 3)}

results = {'clip_top1_names_it': round(float((rank == 0).mean()), 3),
           'clip p(name) alone (no training)': score(np.log(p[ix, true] + 1e-9))}
for name, X, a in [('zero-shot', zs, 1.0), ('embedding', emb, 300.0), ('embedding + zero-shot', np.hstack([emb, zs]), 300.0)]:
    results[name] = score(oof(X, a))
pred = oof(np.hstack([emb, zs]), 300.0)

# LLM "crowd" estimates from crowd.js, if present: alone (no training) and added to the zero-shot features
import glob
for path in sorted(glob.glob(f'{HERE}/results/crowd-*.json')):
    cr = {r['picture']: r for r in json.load(open(path))['rows']}
    c = np.array([cr.get(r['PICTURE'], {}).get('predicted') or np.nan for r in rows], dtype=float)
    ok = ~np.isnan(c)
    tag = os.path.basename(path)[6:-5]
    c = np.where(ok, c, np.nanmedian(c))
    results[f'{tag} crowd alone (no training)'] = {**score(c), 'parsed': int(ok.sum())}
    results[f'{tag} crowd + zero-shot'] = score(oof(np.hstack([zs, c[:, None]]), 1.0))

print(f'MultiPic: {len(rows)} drawings, {y.mean():.0%} have >= {CUT:.0f}% agreement')
for k, v in results.items(): print(f'  {k}: {v}')
out = f'{HERE}/results/agree-multipic-{ARCH}.json'
order = np.argsort(agree)
json.dump({'model': f'{ARCH}/{PRE}', 'cut': CUT, 'n': len(rows), 'results': results,
           'items': [{'picture': rows[i]['PICTURE'], 'name': names[i], 'people': round(float(agree[i]), 1),
                      'predicted': round(float(pred[i]), 1)} for i in order]}, open(out, 'w'), indent=1)
print('->', out)
