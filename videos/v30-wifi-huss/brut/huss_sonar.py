# The sonar: every "huss" of the episode, cut from the trending clip (brut/huss44.wav).
# Never sped up or pitched: every huss keeps the clip's own speed; the characters differ by their sound only.
#   s*  the hero shouting "huss huss huss" (a little street echo outside)
#   r*  the Wi-Fi answering from far away: a robotic ring, duller and quieter the farther it is
#   c1  the whole street shouting at once
#   p1  the pigeon (thin), f1 the fridge (muffled), w*  the Wi-Fi talking (robotic), as long as the subtitle needs
import json, sys, numpy as np, soundfile as sf
V = sys.argv[1]
a, sr = sf.read(f"{V}/brut/huss44.wav"); a = a if a.ndim == 1 else a.mean(1)
seg = lambda s, e: a[int(s * sr):int(e * sr)]
UN = [seg(0.30, 0.62), seg(1.28, 1.62)]; DEUX = [seg(0.30, 0.82), seg(1.28, 1.82)]; TROIS = [seg(0.30, 1.02), seg(1.28, 2.0)]
rng = np.random.default_rng(7)


def fade(x, d=0.015):
    n = int(d * sr); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


def pitch(x, r):   # resample: higher r = higher and faster
    idx = np.arange(0, len(x) - 1, r); return np.interp(idx, np.arange(len(x)), x)


def echo(x, d=0.16, g=0.42, n=3):
    k = int(d * sr); y = np.concatenate([x, np.zeros(k * n)])
    for i in range(1, n + 1): y[k * i:k * i + len(x)] += x * g ** i
    return y


def robot(x, f=95, m=0.45):   # a ring modulation: the voice of a box
    t = np.arange(len(x)) / sr; return x * (1 - m + m * np.sin(2 * np.pi * f * t))


def passe_haut(x, k): return x - passe_bas(x, k)


def passe_bas(x, k):   # far away = duller (moving average)
    return np.convolve(x, np.ones(k) / k, mode="same") if k > 1 else x


def norm(x, pic): return x / (np.abs(x).max() + 1e-9) * pic


def ecrire(nom, y):
    y = np.concatenate([np.zeros(int(0.03 * sr)), y, np.zeros(int(0.05 * sr))])
    sf.write(f"{V}/huss/{nom}.wav", y.astype(np.float32), sr); print(nom, round(len(y) / sr, 2), round(float(np.abs(y).max()), 2))


def suite(motifs, r0, cible, var=0.04):
    out, dur, k = [], 0.0, 0
    while dur < cible * 0.92:
        b = fade(pitch(motifs[k % len(motifs)], r0 * (1 + rng.uniform(-var, var))))
        out += [b, np.zeros(int(rng.uniform(0.07, 0.15) * sr))]; dur += (len(out[-2]) + len(out[-1])) / sr; k += 1
    return np.concatenate(out[:-1])


# the hero's call: "huss huss huss", loud; outside, the street gives an echo back
for i, (nom, ech) in enumerate([("s1", False), ("s2", True), ("s3", True), ("s3b", True), ("s4", True)]):
    y = fade(TROIS[i % 2])
    if nom == "s4": y = np.concatenate([y, np.zeros(int(0.1 * sr)), fade(TROIS[(i + 1) % 2])])   # the last one: twice, desperate
    ecrire(nom, norm(echo(y, 0.22, 0.3, 2) if ech else y, 0.85))
# the Wi-Fi answering: far (r1), nearer (r2), right there (r4)
for nom, pic, flou, ech in [("r1", 0.10, 9, (0.26, 0.55, 4)), ("r2", 0.32, 4, (0.2, 0.45, 3)), ("r4", 0.8, 1, (0.12, 0.25, 1))]:
    y = fade(TROIS[1])
    ecrire(nom, norm(echo(passe_bas(robot(y), flou), *ech), pic))
# the whole street shouting huss at once (a dozen voices, scattered in time and colour)
L = int(2.6 * sr); y = np.zeros(L)
for v in range(12):
    t0 = rng.uniform(0, 0.9); b = suite(TROIS, 1.0, 1.6, 0.0)
    i0 = int(t0 * sr); n = min(len(b), L - i0); c = [b, passe_bas(b, 5), passe_haut(b, 10)][v % 3]; y[i0:i0 + n] += c[:n] * rng.uniform(0.5, 1.0)
ecrire("c1", norm(echo(fade(y, 0.2), 0.18, 0.3, 2), 0.75))
# the lines that are translated on screen
for nom, qui, txt in json.load(open(f"{V}/brut/repliques.json")):
    cible = max(1.6, min(3.6, 0.065 * len(txt) + 0.6))
    b = suite(TROIS, 1.0, cible, 0.0)
    if qui == "pigeon": y = norm(passe_haut(b, 12), 0.8)
    elif qui == "frigo": y = norm(echo(passe_bas(b, 7), 0.07, 0.3, 2), 0.8)
    else: y = norm(robot(b), 0.8)
    ecrire(nom, y)
