# Every "huss" of the episode, cut from the trending clip (brut/huss44.wav).
# Never sped up or pitched: every huss keeps the clip's own speed; the characters differ by their sound only.
#   c0  the village shouting huss at midnight, last year (a memory: a little duller)
#   s9  Tom's huss at midnight: twice, with the square's echo
#   c1  the whole village, back out of the holes, shouting at once
#   p1  the pigeon (thin), f1 the fridge (muffled), w1 the dragon on the treadmill (deep, tired)
import json, sys, numpy as np, soundfile as sf
V = sys.argv[1]
a, sr = sf.read(f"{V}/brut/huss44.wav"); a = a if a.ndim == 1 else a.mean(1)
seg = lambda s, e: a[int(s * sr):int(e * sr)]
TROIS = [seg(0.30, 1.02), seg(1.28, 2.0)]
rng = np.random.default_rng(31)


def fade(x, d=0.015):
    n = int(d * sr); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


def echo(x, d=0.16, g=0.42, n=3):
    k = int(d * sr); y = np.concatenate([x, np.zeros(k * n)])
    for i in range(1, n + 1): y[k * i:k * i + len(x)] += x * g ** i
    return y


def passe_bas(x, k): return np.convolve(x, np.ones(k) / k, mode="same") if k > 1 else x
def passe_haut(x, k): return x - passe_bas(x, k)
def norm(x, pic): return x / (np.abs(x).max() + 1e-9) * pic


def ecrire(nom, y):
    y = np.concatenate([np.zeros(int(0.03 * sr)), y, np.zeros(int(0.05 * sr))])
    sf.write(f"{V}/huss/{nom}.wav", y.astype(np.float32), sr); print(nom, round(len(y) / sr, 2), round(float(np.abs(y).max()), 2))


def suite(cible):
    out, dur, k = [], 0.0, 0
    while dur < cible * 0.92:
        b = fade(TROIS[k % 2]); out += [b, np.zeros(int(rng.uniform(0.07, 0.15) * sr))]; dur += (len(out[-2]) + len(out[-1])) / sr; k += 1
    return np.concatenate(out[:-1])


def foule(dur, voix=12):
    L = int(dur * sr); y = np.zeros(L)
    for v in range(voix):
        t0 = rng.uniform(0, 0.6); b = suite(dur - 0.8)
        i0 = int(t0 * sr); n = min(len(b), L - i0); c = [b, passe_bas(b, 5), passe_haut(b, 10)][v % 3]; y[i0:i0 + n] += c[:n] * rng.uniform(0.5, 1.0)
    return fade(y, 0.2)


ecrire("c0", norm(passe_bas(echo(foule(2.4), 0.2, 0.35, 2), 3), 0.6))
ecrire("s9", norm(echo(np.concatenate([fade(TROIS[0]), np.zeros(int(0.1 * sr)), fade(TROIS[1])]), 0.24, 0.32, 3), 0.9))
ecrire("c1", norm(echo(foule(3.2, 16), 0.18, 0.3, 2), 0.8))
for nom, qui, txt in json.load(open(f"{V}/brut/repliques.json")):
    b = suite(max(1.6, min(3.4, 0.065 * len(txt) + 0.6)))
    if qui == "pigeon": y = norm(passe_haut(b, 12), 0.75)
    elif qui == "frigo": y = norm(echo(passe_bas(b, 7), 0.07, 0.3, 2), 0.8)
    else: y = norm(passe_bas(b, 4) * np.linspace(1, 0.55, len(b)), 0.7)   # the dragon, out of breath: duller and fading
    ecrire(nom, y)
