"""Acting: reshapes the intonation of a finished line (Praat PSOLA, duration kept unless "debit" is set).

jouer(x, sr, jeu) where jeu may hold (semitones unless noted):
  "etendue": 1.6      widens the melody around its median (1 = as spoken, 0.4 = flat, robotic)
  "hauteur": 3        whole line up or down
  "fin": 5            the last "fin_s" seconds (0.45) glide by that much: + = question, - = verdict
  "monte": 4          the line climbs steadily by that much from start to end (excitement, countdown)
  "tremble": 0.8      quiver depth (fear, old age), at "tremble_hz" (5.5)
  "formants": 0.86    size of the mouth (<1 = bigger creature, >1 = smaller)
  "debit": 0.9        speed (<1 = slower)
  "force": 1.2        level, kept after the lines are levelled (tts.py applies it)
"""
import numpy as np


def jouer(x, sr, jeu):
    import parselmouth
    from parselmouth.praat import call
    x = np.asarray(x, dtype=np.float64)
    pad = int(0.06 * sr)   # Praat needs a little air at the ends
    son = parselmouth.Sound(np.concatenate([np.zeros(pad), x, np.zeros(pad)]), sr)
    f0 = son.to_pitch(time_step=0.01, pitch_floor=60, pitch_ceiling=500).selected_array["frequency"]
    voise = f0[f0 > 0]
    if len(voise) < 5:
        return np.asarray(x, dtype=np.float32)
    med = float(np.median(voise))
    bas, haut = max(50, med * 0.5), min(600, med * 2.4)
    if jeu.get("formants", 1) != 1:
        son = call(son, "Change gender", bas, haut, jeu["formants"], 0, 1, 1)
    man = call(son, "To Manipulation", 0.01, bas, haut)
    tier = call(man, "Extract pitch tier")
    n = call(tier, "Get number of points")
    pts = [(call(tier, "Get time from index", i), call(tier, "Get value at index", i)) for i in range(1, n + 1)]
    if pts:
        t0, t1 = pts[0][0], pts[-1][0]
        lim = 14 if jeu.get("etendue", 1) > 1 else 9
        neuf = call("Create PitchTier", "neuf", 0, son.duration)
        for t, f in pts:
            st = float(np.clip(12 * np.log2(f / med), -9, 9)) * jeu.get("etendue", 1)
            st = float(np.clip(st, -lim, lim)) + jeu.get("hauteur", 0)
            st += jeu.get("monte", 0) * ((t - t0) / max(t1 - t0, 0.1) - 0.5)
            d = jeu.get("fin_s", 0.45)
            k = np.clip((t - (t1 - d)) / d, 0, 1)
            st += jeu.get("fin", 0) * k * k * (3 - 2 * k)
            if jeu.get("tremble"):
                st += jeu["tremble"] * np.sin(2 * np.pi * jeu.get("tremble_hz", 5.5) * t)
            call(neuf, "Add point", t, med * 2 ** (st / 12))
        call([neuf, man], "Replace pitch tier")
    if jeu.get("debit", 1) != 1:
        dur = call("Create DurationTier", "debit", 0, son.duration)
        call(dur, "Add point", 0, 1 / jeu["debit"])
        call([dur, man], "Replace duration tier")
    y = call(man, "Get resynthesis (overlap-add)").values[0]
    return y.astype(np.float32)
