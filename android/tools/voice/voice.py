#!/usr/bin/env python3
"""
Voix réaliste de Jarvis : chaque phrase qu'il peut dire est enregistrée une fois (ElevenLabs),
puis rangée dans app/src/main/assets/voice/<nom>.mp3, que l'appli joue l'une après l'autre.

Voix choisie : « Pierre - French Documentary Narrator » (bibliothèque ElevenLabs,
voice_id tNzBzSLJ9eF9PpvcnIms), modèle eleven_v4, une prise par phrase. ≈ 2 960 caractères.

1. Liste des phrases, « nom<TAB>texte » (depuis android/) :
       ./gradlew :app:testDebugUnitTest --tests '*CatalogExport' -Pcatalog=/chemin/catalog.tsv
2. Faire lire chaque texte séparément par la voix choisie, et enregistrer <nom>.mp3 dans un dossier.
       python3 voice.py todo catalog.tsv <dossier>      # ce qui manque encore
3. Préparer les fichiers pour l'appli : silence retiré, volume égalisé, mono 64 kb/s,
   puis chaque phrase est réécoutée par la reconnaissance vocale et comparée au texte attendu :
       python3 voice.py import catalog.tsv <dossier> <modèle vosk fr> ../../app/src/main/assets/voice

Dépendances : numpy, ffmpeg ; vosk pour la vérification (facultative : mettre « - » comme modèle).
"""
import difflib
import json
import os
import re
import subprocess
import sys
import unicodedata

import numpy as np

RATE = 24000
NUM = {5: "cinq", 10: "dix", 15: "quinze", 20: "vingt", 25: "vingt cinq", 30: "trente", 35: "trente cinq",
       40: "quarante", 45: "quarante cinq", 50: "cinquante", 55: "cinquante cinq", 60: "soixante",
       65: "soixante cinq", 70: "soixante dix", 75: "soixante quinze", 80: "quatre vingt",
       85: "quatre vingt cinq", 90: "quatre vingt dix", 95: "quatre vingt quinze", 100: "cent"}


def tokens(text):
    """Mots sans accents ni ponctuation, nombres en lettres, sans « s » final."""
    t = text.replace("%", " pour cent ")
    t = re.sub(r"\d+", lambda m: " " + NUM.get(int(m.group()), m.group()) + " ", t)
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w.rstrip("s") or w for w in re.sub(r"[^a-z]+", " ", t).split()]


def catalog(path):
    return [l.split("\t") for l in open(path, encoding="utf-8").read().splitlines() if l.strip()]


def decode(path, rate):
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ar", str(rate), "-ac", "1", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).astype(np.float32)


def encode(samples, path):
    pcm = np.clip(samples, -32768, 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                    "-codec:a", "libmp3lame", "-b:a", "64k", path], input=pcm, check=True)


def frames(x, ms=10):
    n = RATE * ms // 1000
    k = len(x) // n
    return np.sqrt(np.mean(x[:k * n].reshape(k, n) ** 2, axis=1)) if k else np.zeros(0)


def prepare(x):
    """Silence retiré au début et à la fin (avec un léger fondu), voix ramenée à -20 dBFS, crêtes sous -1 dBFS."""
    e = frames(x)
    if len(e) == 0 or e.max() == 0:
        return x
    loud = np.where(e > e.max() * 0.03)[0]
    a = max(0, (loud[0] - 4) * RATE // 100)
    b = min(len(x), (loud[-1] + 12) * RATE // 100)
    y = x[a:b].copy()
    fi, fo = RATE // 100, RATE * 3 // 100
    y[:fi] *= np.linspace(0, 1, fi)
    y[-fo:] *= np.linspace(1, 0, fo)
    speech = frames(y)
    speech = speech[speech > speech.max() * 0.1]
    gain = (32768 * 10 ** (-20 / 20)) / max(np.sqrt(np.mean(speech ** 2)), 1)
    gain = min(gain, (32768 * 10 ** (-1 / 20)) / max(np.abs(y).max(), 1))
    return y * gain


def recognize(model, samples16k):
    import vosk
    rec = vosk.KaldiRecognizer(model, 16000)
    rec.AcceptWaveform(samples16k.astype(np.int16).tobytes())
    return tokens(json.loads(rec.FinalResult()).get("text", ""))


def todo(cat, folder):
    missing = [(n, t) for n, t in catalog(cat) if not os.path.exists(f"{folder}/{n}.mp3")]
    for n, t in missing:
        print(f"{n}\t{t}")
    print(f"{len(missing)} phrases à enregistrer, {sum(len(t) for _, t in missing)} caractères", file=sys.stderr)


def import_(cat, folder, model_dir, out_dir):
    model = None
    if model_dir != "-":
        import vosk
        vosk.SetLogLevel(-1)
        model = vosk.Model(model_dir)
    os.makedirs(out_dir, exist_ok=True)
    rows, bad, total = catalog(cat), 0, 0.0
    for name, text in rows:
        src = f"{folder}/{name}.mp3"
        if not os.path.exists(src):
            print(f"MANQUE      {text}")
            bad += 1
            continue
        y = prepare(decode(src, RATE))
        encode(y, f"{out_dir}/{name}.mp3")
        total += len(y) / RATE
        if model is None:
            continue
        got = recognize(model, np.interp(np.arange(0, len(y), RATE / 16000), np.arange(len(y)), y))
        score = difflib.SequenceMatcher(None, tokens(text), got).ratio()
        bad += score < 0.6
        print(f"{'OK ' if score >= 0.6 else '?? '} {score:.2f}  {len(y) / RATE:4.1f} s  {text}  →  {' '.join(got)}")
    print(f"{len(rows)} phrases, {total:.0f} s de voix, {bad} à vérifier")


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "todo":
        todo(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 6 and sys.argv[1] == "import":
        import_(*sys.argv[2:])
    else:
        sys.exit(__doc__)
