#!/usr/bin/env python3
# Option A: predict whether a person recognises a sketch, from CLIP features + logistic regression.
# Data: WordGuess-160 (one person per sketch; label = their final guess named the category, see wordguess.js).
# Features per sketch:
#   emb   CLIP image embedding (what the drawing looks like)
#   zs    CLIP naming test against all 160 names: p(true name), rank, margin to best other name, entropy
# Test: 5 folds split BY CATEGORY, so every score is on object types the model never saw in training.
# Reports AUC (all sketches), kappa on the same 100 sketches Haiku/Sonnet saw, and per-category correlation.
# Usage: ~/research-data/venv-recognize/bin/python -I evals/recognize/train.py [model=ViT-B-32] [pretrained=laion2b_s34b_b79k]
import json, os, re, sys
import numpy as np

DATA = os.path.expanduser(os.environ.get('WORDGUESS_DIR', '~/research-data/wordguess'))
HERE = os.path.dirname(os.path.abspath(__file__))
ARCH = sys.argv[1] if len(sys.argv) > 1 else 'ViT-B-32'
PRE = sys.argv[2] if len(sys.argv) > 2 else 'laion2b_s34b_b79k'
rows = json.load(open(f'{DATA}/labels/person_right.json'))
clean = lambda c: re.sub(r'\s*\(.*?\)', '', c).replace('-', ' ').strip()
cats = sorted({r['category'] for r in rows})
ci = {c: i for i, c in enumerate(cats)}
y = np.array([r['personRight'] for r in rows], dtype=int)
groups = np.array([ci[r['category']] for r in rows])

# 1. CLIP features (cached on disk)
cache = f'{DATA}/features_{ARCH}_{PRE}.npz'
if not os.path.exists(cache):
    import torch, open_clip
    from PIL import Image
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model, _, prep = open_clip.create_model_and_transforms(ARCH, pretrained=PRE, device=dev)
    tok = open_clip.get_tokenizer(ARCH)
    model.eval()
    with torch.no_grad():
        t = model.encode_text(tok([f'a hand-drawn sketch of a {clean(c)}' for c in cats]).to(dev))
        t = (t / t.norm(dim=-1, keepdim=True)).float().cpu().numpy()
        embs = []
        for k in range(0, len(rows), 64):
            batch = [prep(Image.open(f"{DATA}/final/{r['id']}.png").convert('RGB')) for r in rows[k:k + 64]]
            e = model.encode_image(torch.stack(batch).to(dev))
            embs.append((e / e.norm(dim=-1, keepdim=True)).float().cpu().numpy())
            print(f'\r{k + len(batch)}/{len(rows)}', end='', file=sys.stderr)
        print(file=sys.stderr)
    np.savez(cache, emb=np.concatenate(embs), text=t, scale=float(model.logit_scale.exp().item()))
f = np.load(cache)
emb, text, scale = f['emb'], f['text'], float(f['scale'])

logits = scale * emb @ text.T
p = np.exp(logits - logits.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
true = groups
p_true = p[np.arange(len(rows)), true]
rank = (logits > logits[np.arange(len(rows)), true][:, None]).sum(1)
other = logits.copy(); other[np.arange(len(rows)), true] = -np.inf
margin = logits[np.arange(len(rows)), true] - other.max(1)
entropy = -(p * np.log(p + 1e-12)).sum(1)
zs = np.stack([np.log(p_true + 1e-9), np.log1p(rank), margin, entropy], 1)
print(f'CLIP top-1 naming accuracy: {(rank == 0).mean():.1%} (people: {y.mean():.1%})')

# 2. Cross-validation by category
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GroupKFold
from sklearn.metrics import roc_auc_score, cohen_kappa_score
from scipy.stats import spearmanr

def oof(X, C=1.0):
    out = np.zeros(len(y))
    for tr, te in GroupKFold(5).split(X, y, groups):
        m = make_pipeline(StandardScaler(), LogisticRegression(C=C, class_weight='balanced', max_iter=3000))
        m.fit(X[tr], y[tr]); out[te] = m.predict_proba(X[te])[:, 1]
    return out

# The same 100 sketches Haiku and Sonnet were scored on
wg = json.load(open(f'{HERE}/results/wg-haiku-sketch.json'))['rows']
idx = {r['id']: i for i, r in enumerate(rows)}
s100 = np.array([idx[r['id']] for r in wg])
per_cat = lambda v: np.array([v[groups == g].mean() for g in range(len(cats))])

results = {}
for name, X, C in [('zero-shot only', zs, 1.0), ('embedding only', emb, 0.05), ('embedding + zero-shot', np.hstack([emb, zs]), 0.05)]:
    pr = oof(X, C)
    results[name] = {
        'auc_all': round(roc_auc_score(y, pr), 3),
        'kappa_100': round(cohen_kappa_score(y[s100], (pr[s100] > 0.5).astype(int)), 2),
        'agree_100': f'{int(((pr[s100] > 0.5) == y[s100]).sum())}/100',
        'category_spearman': round(spearmanr(per_cat(pr), per_cat(y)).correlation, 2),
    }
    print(name, results[name])
    if name == 'embedding + zero-shot':
        best = pr
results['_ref'] = {'haiku_kappa_100': 0.26, 'sonnet_kappa_100': 0.20, 'clip_top1': round(float((rank == 0).mean()), 3)}

os.makedirs(f'{HERE}/results', exist_ok=True)
out = f'{HERE}/results/train-{ARCH}.json'
pc, yc = per_cat(best), per_cat(y)
json.dump({'model': f'{ARCH}/{PRE}', 'results': results,
           'categories': sorted([{'category': c, 'people': round(float(yc[i]), 2), 'predicted': round(float(pc[i]), 2),
                                  'n': int((groups == i).sum())} for i, c in enumerate(cats)], key=lambda r: r['people'])},
          open(out, 'w'), indent=1)
print('->', out)
