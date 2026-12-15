# builds each "huss" line: bursts cut from the trending clip, pitched per character, as long as its subtitle needs
import json, sys, numpy as np, soundfile as sf
V = sys.argv[1]
a, sr = sf.read(f"{V}/brut/huss44.wav"); a = a if a.ndim == 1 else a.mean(1)
seg = lambda s, e: a[int(s * sr):int(e * sr)]
UN = [seg(0.30, 0.62), seg(1.28, 1.62)]; TROIS = [seg(0.30, 1.02), seg(1.28, 2.0)]
def fade(x, d=0.015):
    n = int(d * sr); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x
def pitch(x, r):   # resample: higher r = higher and faster
    idx = np.arange(0, len(x) - 1, r); return np.interp(idx, np.arange(len(x)), x)
def echo(x, d=0.12, g=0.45):
    n = int(d * sr); y = np.concatenate([x, np.zeros(n * 3)]); 
    for k in (1, 2): y[n * k:n * k + len(x)] += x * g ** k
    return y
VOIX = {"sock": 1.35, "sock2": 0.85, "pigeon": 1.65, "baleine": 0.55, "pizza1": 1.5, "pizza2": 1.6, "pizza3": 1.72, "lune": 0.75, "frigo": 0.72, "pizzas": 1.6}
rng = np.random.default_rng(3)
for i, (id_, qui, txt) in enumerate(json.load(open(f"{V}/brut/repliques.json"))):
    cible = max(1.7, min(3.6, 0.07 * len(txt) + 0.6))   # long enough to read the subtitle
    r0 = VOIX[qui]; out = []; dur = 0.0; k = 0
    while dur < cible * 0.92:
        p = TROIS[k % 2] if (k + i) % 3 else UN[k % 2]
        r = r0 * (1 + rng.uniform(-0.05, 0.05)); b = fade(pitch(p, r))
        if qui == "pizzas":   # the three pizzas together
            b = sum(np.pad(fade(pitch(p, r0 * f)), (int(0.04 * j * sr), 0))[:len(b)] for j, f in enumerate((0.92, 1.0, 1.1))) / 2.2
        out.append(b); out.append(np.zeros(int(rng.uniform(0.06, 0.16) * sr))); dur += (len(b) + len(out[-1])) / sr; k += 1
    y = np.concatenate(out)
    if qui in ("sock2", "lune"): y = echo(y)
    y = y / (np.abs(y).max() + 1e-9) * 0.8
    sf.write(f"{V}/voix_el/{id_}.wav", y.astype(np.float32), sr)
    print(id_, qui, round(len(y) / sr, 2))
