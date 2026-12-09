"""
Trains the handwritten-letter reader used for spelling (public/letters.json).

A small network (784 -> 256 -> 128 -> 26) on EMNIST letters: 145,600 handwritten letters, capitals and small letters
merged into 26 classes. Each epoch sees the letters shifted, scaled, turned, slanted and made thicker or thinner, as
a child's finger writing varies more than the scanned forms did. Weights are stored as 8-bit integers with one scale
per layer, the same format as public/digits.json.

    npx tsx scripts/letter_samples.ts path/to/samples
    python3 scripts/train_letters.py path/to/emnist-letters.mat path/to/samples

The samples are school-style letters drawn by scripts/letter_samples.ts, exactly as the app draws handwriting:
EMNIST is mostly adult writing, and without them a school-style a often reads as o.

emnist-letters.mat is in the EMNIST "Matlab format" download (https://www.nist.gov/itl/products-and-services/emnist-dataset).
Needs numpy and scipy. Takes about 10 minutes on 4 cores.
"""
import base64, json, sys, time
import numpy as np
from scipy import io, ndimage

LETTERS = 'abcdefghijklmnopqrstuvwxyz'
SIZES = [784, 256, 128, 26]
EPOCHS = 14
rng = np.random.default_rng(7)


def load(path):
    d = io.loadmat(path)['dataset'][0, 0]
    out = []
    for part in ('train', 'test'):
        p = d[part][0, 0]
        # stored column by column: turn each into an upright 28 x 28 image, ink 0..1
        x = p['images'].reshape(-1, 28, 28).transpose(0, 2, 1).astype(np.float32) / 255
        out += [x, p['labels'].ravel().astype(np.int64) - 1]
    return out


def jitter(x):
    """Random small changes to each letter, so the reader copes with how differently children write."""
    out = np.empty_like(x)
    for k, im in enumerate(x):
        a = np.deg2rad(rng.uniform(-12, 12))
        s = rng.uniform(0.82, 1.08)
        sx, sy = s * rng.uniform(0.85, 1.15), s
        sh = rng.uniform(-0.25, 0.25)
        m = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ np.array([[sy, 0], [sh, sx]])
        inv = np.linalg.inv(m)
        c = np.array([13.5, 13.5])
        off = c - inv @ (c + rng.uniform(-1.5, 1.5, 2))
        im = ndimage.affine_transform(im, inv, offset=off, order=1, mode='constant')
        r = rng.random()
        if r < 0.25: im = ndimage.grey_dilation(im, size=(2, 2))
        elif r < 0.35 and im.sum() > 110: im = ndimage.grey_erosion(im, size=(2, 2))
        if rng.random() < 0.3: im = ndimage.gaussian_filter(im, rng.uniform(0.3, 0.8))
        out[k] = np.clip(im, 0, 1)
    return out


def init():
    return [(rng.normal(0, np.sqrt(2 / a), (a, b)).astype(np.float32), np.zeros(b, np.float32)) for a, b in zip(SIZES, SIZES[1:])]


def forward(P, x, drop=0.0):
    hs, masks = [x], []
    for i, (w, b) in enumerate(P):
        x = x @ w + b
        if i < len(P) - 1:
            x = np.maximum(x, 0)
            if drop:
                m = (rng.random(x.shape) > drop).astype(np.float32) / (1 - drop)
                x = x * m; masks.append(m)
            else: masks.append(None)
        hs.append(x)
    return hs, masks


def accuracy(P, x, y):
    return float((np.concatenate([forward(P, x[i:i + 4096].reshape(-1, 784))[0][-1].argmax(1) for i in range(0, len(x), 4096)]) == y).mean())


def train(xtr, ytr, xte, yte):
    P = init()
    M = [(np.zeros_like(w), np.zeros_like(b)) for w, b in P]
    V = [(np.zeros_like(w), np.zeros_like(b)) for w, b in P]
    t, bs = 0, 128
    for ep in range(EPOCHS):
        t0 = time.time()
        lr = 1e-3 * (0.5 ** (ep / 4))
        xa = jitter(xtr) if ep else xtr  # first epoch on the letters as they are
        order = rng.permutation(len(xa))
        for i in range(0, len(order), bs):
            idx = order[i:i + bs]
            x, y = xa[idx].reshape(-1, 784), ytr[idx]
            hs, masks = forward(P, x, drop=0.2)
            z = hs[-1] - hs[-1].max(1, keepdims=True)
            p = np.exp(z); p /= p.sum(1, keepdims=True)
            g = p; g[np.arange(len(y)), y] -= 1; g /= len(y)
            t += 1
            for li in range(len(P) - 1, -1, -1):
                w, b = P[li]
                gw, gb = hs[li].T @ g, g.sum(0)
                if li:
                    g = g @ w.T
                    g *= (hs[li] > 0)
                    if masks[li - 1] is not None: g *= masks[li - 1]  # kept units were scaled up in the forward pass
                for k, (pv, gv) in enumerate(((w, gw), (b, gb))):
                    m, v = M[li][k], V[li][k]
                    m *= 0.9; m += 0.1 * gv
                    v *= 0.999; v += 0.001 * gv * gv
                    pv -= lr * (m / (1 - 0.9 ** t)) / (np.sqrt(v / (1 - 0.999 ** t)) + 1e-8)
        print(f'epoch {ep + 1}: test {accuracy(P, xte, yte):.4f}  ({time.time() - t0:.0f}s)', flush=True)
    return P


def quantise(P):
    out = []
    for w, b in P:
        s = float(np.abs(w).max() / 127)
        q = np.clip(np.round(w / s), -127, 127).astype(np.int8)
        out.append((q, s, b))
    return out


if __name__ == '__main__':
    xtr, ytr, xte, yte = load(sys.argv[1])
    if len(sys.argv) > 2:
        xs = np.fromfile(f'{sys.argv[2]}/samples.u8', np.uint8).reshape(-1, 28, 28).astype(np.float32) / 255
        ys = np.fromfile(f'{sys.argv[2]}/labels.u8', np.uint8).astype(np.int64)
        xtr, ytr = np.concatenate([xtr, xs]), np.concatenate([ytr, ys])
        print(f'{len(xs)} school-style letters added', flush=True)
    P = train(xtr, ytr, xte, yte)
    Q = quantise(P)
    PQ = [(q.astype(np.float32) * s, b) for q, s, b in Q]
    print(f'8-bit weights: test {accuracy(PQ, xte, yte):.4f}')
    model = {
        'letters': LETTERS, 'sizes': SIZES,
        'layers': [{'scale': s, 'w': base64.b64encode(q.tobytes()).decode(), 'b': [round(float(v), 5) for v in b]} for q, s, b in Q],
    }
    with open('public/letters.json', 'w') as f: json.dump(model, f, separators=(',', ':'))
    print('wrote public/letters.json')
