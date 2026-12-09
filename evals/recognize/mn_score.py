#!/usr/bin/env python3
# Scores predictors of MEANING agreement on ManyNames (truth and model predictions from meaning.js).
# Predictors: CLIP naming features on the object crop, the LLM crowd estimate, and both (ridge regression).
# Cross-validation split by the people's top name, so test objects are of kinds never seen in training.
# "Recognisable" = meaning agreement >= CUT (default 80).
# Usage: ~/research-data/venv-recognize/bin/python -I evals/recognize/mn_score.py [--model haiku] [--cut 80]
import json, os, sys
import numpy as np

DATA = os.path.expanduser('~/research-data/manynames')
HERE = os.path.dirname(os.path.abspath(__file__))
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
MODEL, CUT = opt('--model', 'haiku'), float(opt('--cut', 80))
ARCH, PRE = 'ViT-B-32', 'laion2b_s34b_b79k'
rows = json.load(open(f'{HERE}/results/meaning-{MODEL}.json'))['rows']
# --skip people: drop a domain (people photos mostly disagree on name level, man/surfer/person, not on what it is)
SKIP = opt('--skip', '')
rows = [r for r in rows if r['domain'] != SKIP]
tops = [r['people']['top'] for r in rows]
agree = np.array([r['people']['meaning'] for r in rows])
y = (agree >= CUT).astype(int)

cache = f'{DATA}/features_{ARCH}_{PRE}.npz'
ids = [r['id'] for r in rows]
if SKIP: cache = cache.replace('.npz', f'_no-{SKIP}.npz')
if not os.path.exists(cache) or list(np.load(cache)['ids']) != ids:
    import torch, open_clip
    from PIL import Image
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model, _, prep = open_clip.create_model_and_transforms(ARCH, pretrained=PRE, device=dev)
    tok = open_clip.get_tokenizer(ARCH); model.eval()
    vocab = sorted(set(tops))
    with torch.no_grad():
        t = model.encode_text(tok([f'a photo of a {n}' for n in vocab]).to(dev))
        t = (t / t.norm(dim=-1, keepdim=True)).float().cpu().numpy()
        embs = []
        for k in range(0, len(ids), 64):
            e = model.encode_image(torch.stack([prep(Image.open(f'{DATA}/crop/{i}.jpg')) for i in ids[k:k + 64]]).to(dev))
            embs.append((e / e.norm(dim=-1, keepdim=True)).float().cpu().numpy())
    np.savez(cache, ids=np.array(ids), emb=np.concatenate(embs), text=t, vocab=np.array(vocab), scale=float(model.logit_scale.exp().item()))
f = np.load(cache)
emb, text, vocab, scale = f['emb'], f['text'], list(f['vocab']), float(f['scale'])
logits = scale * emb @ text.T
p = np.exp(logits - logits.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
ix = np.arange(len(rows)); true = np.array([vocab.index(n) for n in tops])
lt = logits[ix, true]; other = logits.copy(); other[ix, true] = -np.inf
zs = np.stack([np.log(p[ix, true] + 1e-9), np.log1p((logits > lt[:, None]).sum(1)), lt - other.max(1),
               -(p * np.log(p + 1e-12)).sum(1), np.log(p.max(1))], 1)
crowd = np.array([r['model']['meaning'] if r.get('model') else np.nan for r in rows], dtype=float)
crowd = np.where(np.isnan(crowd), np.nanmedian(crowd), crowd)
same_top = np.array([1.0 if r.get('sameTop') else 0.0 for r in rows])

from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GroupKFold
from sklearn.metrics import roc_auc_score, cohen_kappa_score
from scipy.stats import spearmanr
groups = np.array([vocab.index(n) for n in tops])

def oof(X, a=1.0):
    out = np.zeros(len(y))
    for tr, te in GroupKFold(5).split(X, y, groups):
        out[te] = make_pipeline(StandardScaler(), Ridge(alpha=a)).fit(X[tr], agree[tr]).predict(X[te])
    return out

def score(pred):
    thr = np.quantile(pred, 1 - y.mean())
    return {'spearman': round(float(spearmanr(pred, agree).correlation), 2), 'auc': round(float(roc_auc_score(y, pred)), 3),
            'kappa': round(float(cohen_kappa_score(y, (pred >= thr).astype(int))), 2)}

res = {
    'CLIP p(name), no training': score(zs[:, 0]),
    'CLIP features, trained': score(oof(zs)),
    f'{MODEL} crowd, no training': score(crowd),
    f'{MODEL} crowd + CLIP, trained': score(oof(np.hstack([zs, crowd[:, None], same_top[:, None]]))),
}
print(f'ManyNames: {len(rows)} objects, {y.mean():.0%} have meaning agreement >= {CUT:.0f}% '
      f'(mean meaning {agree.mean():.0f}%, mean same-word {np.mean([r["people"]["word"] for r in rows]):.0f}%)')
for k, v in res.items(): print(f'  {k}: {v}')
json.dump({'cut': CUT, 'n': len(rows), 'results': res}, open(f'{HERE}/results/mn-score-{MODEL}{"-no-" + SKIP if SKIP else ""}.json', 'w'), indent=1)
