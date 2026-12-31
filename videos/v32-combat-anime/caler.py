"""Moves each line of voice.wav to the start time its shot needs (run after lib/tts.py, from the videos folder)."""
import json, sys, numpy as np, soundfile as sf
D = "v32-combat-anime/"
OU = {"m1": 0.45, "h1": 3.15, "h2": 4.95, "m2": 7.35}
T = json.load(open(D + "timings.json")); x, sr = sf.read(D + "voice.wav"); y = np.zeros(10 * sr)
if T.get("cale"): sys.exit("already placed")
env = np.abs(x)
for s in T["segments"]:
    a, b = int(s["start"] * sr), min(len(x), int(s["end"] * sr)); c = x[a:b]; k = np.flatnonzero(np.abs(c) > 0.01)
    c = c[max(0, k[0] - 400):k[-1] + 1200]; c[-600:] *= np.linspace(1, 0, 600); i = int(OU[s["id"]] * sr); y[i:i + len(c)] += c
    s["start"], s["end"] = OU[s["id"]], round(OU[s["id"]] + len(c) / sr, 3); print(s["id"], s["start"], s["end"])
    for w in ("sentences", "words"): s.pop(w, None)
T["duration"], T["cale"] = 10.0, True
sf.write(D + "voice.wav", y, sr); json.dump(T, open(D + "timings.json", "w"), ensure_ascii=False, indent=1)
