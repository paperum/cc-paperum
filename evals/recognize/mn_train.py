#!/usr/bin/env python3
# Predict MEANING agreement (are people likely to recognise this?) on ManyNames.
# Stage 1 (CLIP, all ~25K objects): features from the object crop -> ridge / gradient boosting. Out-of-fold, split by
#   the people's top name, so each object is scored by a model that never saw its kind of object.
# Stage 2 (the 2,900 test photos): CLIP score + the LLM crowd estimate (meaning.js) -> ridge, same split rule.
# Photos of people are left out of the score (their disagreement is about name level, not recognition).
# Usage: ~/research-data/venv-recognize/bin/python -I evals/recognize/mn_train.py [--truth meaning-truth-N.json] [--model haiku]
import json, os, sys, glob
import numpy as np

DATA = os.path.expanduser('~/research-data/manynames')
HERE = os.path.dirname(os.path.abspath(__file__))
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
TRUTH = opt('--truth', None) or sorted(glob.glob(f'{HERE}/results/meaning-truth-*.json'))[-1]
MODEL, CUT, SKIP = opt('--model', 'haiku'), 80.0, 'people'
# Image-text model: --arch ViT-B-32 --pre laion2b_s34b_b79k (2022), or newer: ViT-B-16-SigLIP2 webli, PE-Core-B-16 meta (2025),
#   Qwen/Qwen3-VL-Embedding-2B (Jan 2026, ~0.35 s/photo on MPS)
ARCH, PRE = opt('--arch', 'ViT-B-32'), opt('--pre', 'laion2b_s34b_b79k')
PROMPTS = ['a photo of a {}', 'a {}', 'a picture of a {}, the main object']

rows = [r for r in json.load(open(os.path.join(HERE, 'results', TRUTH) if not os.path.isabs(TRUTH) else TRUTH))['rows']
        if r['domain'] != SKIP and r['people']]
ids = [r['id'] for r in rows]
tops = [r['people']['top'].lower() for r in rows]
agree = np.array([r['people']['meaning'] for r in rows])
vocab = sorted(set(tops)); vix = {n: i for i, n in enumerate(vocab)}
groups = np.array([vix[n] for n in tops])

# CLIP image + text features (cached by id list)
TAG = ARCH.split('/')[-1]
cache = f'{DATA}/features_all_{TAG}_{PRE}.npz'
need = True
if os.path.exists(cache):
    f = np.load(cache, allow_pickle=True); need = list(f['ids']) != ids or list(f['vocab']) != vocab
if need and ARCH.startswith('Qwen/'):  # 2026 multimodal embedder (Qwen3-VL-Embedding), via sentence-transformers
    import torch
    from sentence_transformers import SentenceTransformer
    from PIL import Image
    model = SentenceTransformer(ARCH, device='mps' if torch.backends.mps.is_available() else 'cpu', model_kwargs={'torch_dtype': torch.float16})
    texts = [model.encode([p.format(n) for n in vocab], prompt='Retrieve images that show this object.', normalize_embeddings=True, batch_size=64) for p in PROMPTS]
    embs = []
    for k in range(0, len(ids), 256):
        embs.append(model.encode([Image.open(f'{DATA}/crop/{i}.jpg').convert('RGB').resize((224, 224)) for i in ids[k:k + 256]], batch_size=32, normalize_embeddings=True))
        print(f'\r{k}/{len(ids)}', end='', file=sys.stderr, flush=True)
    # No learned temperature: 50 puts its cosine similarities on a CLIP-like softmax scale (rank and margin features do not depend on it)
    np.savez(cache, ids=np.array(ids), vocab=np.array(vocab), emb=np.concatenate(embs).astype(np.float32), text=np.stack(texts).astype(np.float32), scale=50.0)
    f = np.load(cache, allow_pickle=True)
elif need:
    import torch, open_clip
    from PIL import Image
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model, _, prep = open_clip.create_model_and_transforms(ARCH, pretrained=PRE, device=dev)
    tok = open_clip.get_tokenizer(ARCH); model.eval()
    with torch.no_grad():
        texts = []
        for p in PROMPTS:
            t = model.encode_text(tok([p.format(n) for n in vocab]).to(dev)); texts.append((t / t.norm(dim=-1, keepdim=True)).float().cpu().numpy())
        embs = []
        for k in range(0, len(ids), 128):
            e = model.encode_image(torch.stack([prep(Image.open(f'{DATA}/crop/{i}.jpg')) for i in ids[k:k + 128]]).to(dev))
            embs.append((e / e.norm(dim=-1, keepdim=True)).float().cpu().numpy())
            print(f'\r{k}/{len(ids)}', end='', file=sys.stderr)
    np.savez(cache, ids=np.array(ids), vocab=np.array(vocab), emb=np.concatenate(embs), text=np.stack(texts), scale=float(model.logit_scale.exp().item()))
    f = np.load(cache, allow_pickle=True)
emb, text, scale = f['emb'], f['text'], float(f['scale'])

ix = np.arange(len(rows))
feats = []
for t in text:  # naming features per prompt, against all top names in the data
    lg = scale * emb @ t.T
    p = np.exp(lg - lg.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
    lt = lg[ix, groups]; oth = lg.copy(); oth[ix, groups] = -np.inf
    feats += [np.log(p[ix, groups] + 1e-9), np.log1p((lg > lt[:, None]).sum(1)), lt - oth.max(1), -(p * np.log(p + 1e-12)).sum(1), np.log(p.max(1))]
zs = np.stack(feats, 1)

from sklearn.linear_model import Ridge
from sklearn.decomposition import PCA
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GroupKFold
from sklearn.metrics import roc_auc_score, cohen_kappa_score
from scipy.stats import spearmanr

def oof(make, X, y, g, k=5):
    out = np.zeros(len(y))
    for tr, te in GroupKFold(k).split(X, y, g):
        out[te] = make().fit(X[tr], y[tr]).predict(X[te])
    return out

def score(pred, truth):
    yb = (truth >= CUT).astype(int); thr = np.quantile(pred, 1 - yb.mean())
    return {'spearman': round(float(spearmanr(pred, truth).correlation), 3), 'auc': round(float(roc_auc_score(yb, pred)), 3),
            'kappa': round(float(cohen_kappa_score(yb, (pred >= thr).astype(int))), 3)}

X_all = np.hstack([zs, PCA(64, random_state=0).fit_transform(emb)])
stage1 = {
    'CLIP p(name), no training': zs[:, 0],
    'ridge, naming features': oof(lambda: make_pipeline(StandardScaler(), Ridge(1.0)), zs, agree, groups),
    'ridge, naming + image': oof(lambda: make_pipeline(StandardScaler(), Ridge(10.0)), X_all, agree, groups),
    'boosting, naming + image': oof(lambda: HistGradientBoostingRegressor(max_iter=300, learning_rate=0.05, random_state=0), X_all, agree, groups),
}
print(f'Stage 1, all objects without people: n={len(rows)}, {np.mean(agree >= CUT):.0%} recognisable (>= {CUT:.0f}%)')
for k, v in stage1.items(): print(f'  {k}: {score(v, agree)}')
best1 = max(stage1, key=lambda k: score(stage1[k], agree)['spearman'])
clip_score = dict(zip(ids, stage1[best1]))

# Stage 2: the test photos that have an LLM crowd estimate
res = {'stage1': {k: score(v, agree) for k, v in stage1.items()}, 'stage1_best': best1}
mpath = f'{HERE}/results/meaning-{MODEL}.json'
if os.path.exists(mpath):
    m = [r for r in json.load(open(mpath))['rows'] if r['domain'] != SKIP and r.get('model') and r['id'] in clip_score]
    t = {r['id']: r['people']['meaning'] for r in rows}
    y2 = np.array([t[r['id']] for r in m])
    c1 = np.array([clip_score[r['id']] for r in m])
    cr = np.array([r['model']['meaning'] for r in m]); st = np.array([1.0 if r['sameTop'] else 0.0 for r in m])
    g2 = np.array([vix[r['people']['top'].lower()] for r in m])
    stage2 = {'CLIP (stage 1 best)': c1, f'{MODEL} crowd': cr,
              f'{MODEL} crowd + CLIP': oof(lambda: make_pipeline(StandardScaler(), Ridge(1.0)), np.stack([c1, cr, st], 1), y2, g2)}
    print(f'Stage 2, test photos without people: n={len(m)}')
    for k, v in stage2.items(): print(f'  {k}: {score(v, y2)}')
    res['stage2'] = {k: score(v, y2) for k, v in stage2.items()}
    comb = stage2[f'{MODEL} crowd + CLIP']
    res['items'] = [{'id': r['id'], 'top': r['people']['top'], 'people': float(y2[i]), 'predicted': round(float(comb[i]), 1),
                     'clip': round(float(c1[i]), 1), 'crowd': float(cr[i]), 'responses': r['responses']} for i, r in enumerate(m)]
json.dump(res, open(f'{HERE}/results/mn-train-{MODEL}-{TAG}.json', 'w'), indent=1)
