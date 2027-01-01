"""Soundtrack synthesiser shared by every video.

Reads the cue file written by render.mjs:
  {"duration": 30, "music": {"style": "lofi", "bpm": 88, ...}, "events": [{"t": 1.2, "type": "pop"}, ...]}
and writes a 44.1 kHz stereo WAV. Everything is generated with numpy (no samples, no licences).
Usage: python3 audio.py cues.json out.wav
"""
import json
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- helpers
def t_axis(sec):
    return np.arange(max(1, int(SR * sec))) / SR


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def saw(f, t):
    return 2 * ((f * t) % 1) - 1


def square(f, t):
    return np.sign(np.sin(2 * np.pi * f * t))


def tri(f, t):
    return 2 * np.abs(saw(f, t)) - 1


def sweep_phase(f):
    return 2 * np.pi * np.cumsum(f) / SR


def noise(sec):
    return rng.uniform(-1, 1, int(SR * sec))


def _fft_gain(n, fc, order, high):
    f = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / np.sqrt(1 + (f / max(fc, 1)) ** (2 * order))
    return np.sqrt(1 - g**2) if high else g


def lp(x, fc, order=2):
    """Zero-phase Butterworth-shaped lowpass done in the frequency domain."""
    return np.fft.irfft(np.fft.rfft(x) * _fft_gain(len(x), fc, order, False), len(x))


def hp(x, fc, order=2):
    return np.fft.irfft(np.fft.rfft(x) * _fft_gain(len(x), fc, order, True), len(x))


def bp(x, lo, hi):
    return hp(lp(x, hi), lo)


def lp_sweep(x, f0, f1, res=0.0):
    """State-variable lowpass with an exponential cutoff sweep (short sounds only)."""
    f = f0 * (f1 / f0) ** np.linspace(0, 1, len(x))
    y = np.empty_like(x)
    low = band = 0.0
    q = 1 / (0.7 + res * 4)
    for i in range(len(x)):
        g = 2 * np.sin(np.pi * min(f[i], SR / 6) / SR)
        band += g * (x[i] - low - q * band)
        low += g * band
        y[i] = low
    return y


def bp_sweep(x, f0, f1, q=2.0):
    f = f0 * (f1 / f0) ** np.linspace(0, 1, len(x))
    y = np.empty_like(x)
    low = band = 0.0
    for i in range(len(x)):
        g = 2 * np.sin(np.pi * min(f[i], SR / 6) / SR)
        band += g * (x[i] - low - band / q)
        low += g * band
        y[i] = band
    return y


def env_adsr(n, a=0.005, d=0.1, s=0.7, r=0.1):
    t = np.arange(n) / SR
    dur = n / SR
    e = np.where(t < a, t / a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    rel = np.clip((dur - t) / r, 0, 1) if r > 0 else 1
    return e * rel


def add(buf, sig, at, gain=1.0):
    i = int(round(at * SR))
    if i < 0:
        sig, i = sig[-i:], 0
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def reverb(x, seconds=1.8, mix=0.25, seed=1, damp=4000):
    """Convolution reverb with a synthetic exponentially decaying noise tail."""
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.uniform(-1, 1, n) * np.exp(-np.arange(n) / SR * 6.9 / seconds)
    ir = lp(ir, damp)
    ir[: int(0.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir**2))
    m = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
    return x * (1 - mix) + wet * mix * 3


def ks_pluck(freq, dur, decay=0.995, bright=0.6):
    """Karplus-Strong plucked string, vectorised one period at a time."""
    p = max(2, int(SR / freq))
    n = int(dur * SR) + p
    y = np.zeros(n)
    exc = rng.uniform(-1, 1, p)
    y[:p] = exc * bright + np.convolve(exc, np.ones(4) / 4, "same") * (1 - bright)
    for s in range(p, n, p):
        seg = y[s - p:s]
        prev = np.concatenate(([y[s - p - 1] if s - p - 1 >= 0 else 0.0], seg[:-1]))
        k = min(p, n - s)
        y[s:s + k] = (decay * 0.5 * (seg + prev))[:k]
    return y[p:]


# ---------------------------------------------------------------- drums
def kick(f_hi=160, f_lo=48, decay=7.5, click=0.25, dur=0.45):
    t = t_axis(dur)
    f = f_lo + (f_hi - f_lo) * np.exp(-t * 28)
    return np.sin(sweep_phase(f)) * np.exp(-t * decay) + rng.normal(0, 1, len(t)) * np.exp(-t * 300) * click


def snare(tone=190, decay=16, bright=1500, dur=0.3):
    t = t_axis(dur)
    n = hp(rng.normal(0, 1, len(t)), bright) * np.exp(-t * decay)
    return (n * 0.7 + np.sin(2 * np.pi * tone * t) * np.exp(-t * 30) * 0.5) * 0.6


def clap():
    t = t_axis(0.3)
    n = bp(rng.normal(0, 1, len(t)), 900, 5000)
    e = np.exp(-t * 18)
    for d in (0.0, 0.011, 0.022):
        e = e + np.where(t >= d, np.exp(-(t - d) * 120), 0) * 0.8
    return n * e * 0.5


def hat(open_=False, cut=7000):
    t = t_axis(0.25 if open_ else 0.06)
    return hp(rng.normal(0, 1, len(t)), cut) * np.exp(-t * (14 if open_ else 70)) * 0.35


def shaker():
    t = t_axis(0.09)
    return bp(rng.normal(0, 1, len(t)), 4000, 11000) * np.sin(np.pi * t / 0.09) ** 2 * 0.25


def gated_snare():
    """80s gated-reverb snare."""
    s = np.concatenate([snare(tone=200, decay=9, bright=900, dur=0.4), np.zeros(int(0.6 * SR))])
    wet = reverb(s, 1.4, 0.7, seed=3)[: int(0.32 * SR)]
    wet[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    return wet


# ---------------------------------------------------------------- tones
def epiano(f, dur):
    t = t_axis(dur)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.1 * np.sin(6 * np.pi * f * t) * np.exp(-t * 9)
    return s * np.exp(-t * 1.6) * (1 + 0.12 * np.sin(2 * np.pi * 4.5 * t)) * env_adsr(len(t), 0.004, 10, 1, 0.08)


def piano(f, dur):
    t = t_axis(dur)
    s = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.2 + h * 0.9)) for h, a in ((1, 1), (2, 0.45), (3, 0.2), (4, 0.1)))
    return s * env_adsr(len(t), 0.003, 10, 1, 0.2)


def bell(f, dur=1.2):
    t = t_axis(dur)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 4), (2.76, 0.4, 7), (5.4, 0.2, 11)))


def supersaw(notes, dur, detune=(0.994, 1.0, 1.006)):
    t = t_axis(dur)
    return sum(saw(midi(n) * d, t + rng.uniform(0, 1)) for n in notes for d in detune) / (len(notes) * len(detune))


def sub808(f, dur, glide_from=None):
    t = t_axis(dur)
    fr = np.full(len(t), f) if glide_from is None else f + (glide_from - f) * np.exp(-t * 18)
    s = np.sin(sweep_phase(fr))
    return np.tanh(s * 1.8) * np.exp(-t * 1.6) * env_adsr(len(t), 0.002, 10, 1, 0.05)


# ---------------------------------------------------------------- music styles
def _sidechain(n, hits, depth=0.7, speed=12, beat=0.5):
    g = np.ones(n)
    d = 1 - depth * np.exp(-t_axis(beat) * speed)
    for h in hits:
        i = int(h * SR)
        if i >= n:
            continue
        k = min(len(d), n - i)
        g[i:i + k] = np.minimum(g[i:i + k], d[:k])
    return g


def style_lofi(n, cfg):
    beat = 60 / cfg.get("bpm", 88)
    bar = 4 * beat
    chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
    keys, bass, drums = np.zeros(n), np.zeros(n), np.zeros(n)
    k, s, h = kick(120, 45, 9, 0.05), snare(170, 22, 2500), hat(cut=6000)
    swing = beat * 0.58
    for b in range(int(n / SR / bar) + 1):
        t0 = b * bar
        ch = chords[b % 4]
        for off, dur, g in ((0, bar * 0.95, 0.5), (2 * beat + swing, beat * 1.2, 0.3)):
            for i, note in enumerate(ch):
                add(keys, epiano(midi(note), dur), t0 + off + i * 0.012, g)
        add(bass, np.sin(2 * np.pi * midi(ch[0] - 24) * t_axis(beat * 1.8)) * env_adsr(int(beat * 1.8 * SR), 0.01, 0.5, 0.6, 0.1), t0, 0.8)
        add(bass, np.sin(2 * np.pi * midi(ch[0] - 24) * t_axis(beat * 1.2)) * env_adsr(int(beat * 1.2 * SR), 0.01, 0.4, 0.5, 0.1), t0 + 2 * beat + swing, 0.6)
        if t0 >= cfg.get("drop", 0):
            add(drums, k, t0, 0.8); add(drums, k, t0 + 2 * beat + swing, 0.6)
            add(drums, s, t0 + beat, 0.45); add(drums, s, t0 + 3 * beat, 0.45)
            for e in range(4):
                add(drums, h, t0 + e * beat, 0.25); add(drums, h, t0 + e * beat + swing, 0.15)
    keys = lp(reverb(keys, 2.2, 0.3), 4500)
    crackle = np.zeros(n)
    pos = rng.integers(0, n, int(n / SR * 9))
    crackle[pos] = rng.uniform(-1, 1, len(pos))
    crackle = hp(crackle, 1500) * 0.4 + lp(rng.normal(0, 1, n), 5000) * 0.005
    mix = keys * 0.42 + bass * 0.5 + lp(drums, 7000) * 0.9 + crackle
    return mix, mix.copy()


def style_trap(n, cfg):
    beat = 60 / cfg.get("bpm", 110)
    bar = 4 * beat
    drop = cfg.get("drop", 0)
    roots = [36, 32, 39, 31]  # C Ab Eb G
    pads = [[60, 63, 67], [56, 60, 63], [55, 58, 63], [55, 59, 62]]
    melody = [72, 75, 79, 77, 75, 72, 70, 72]
    drums, sub, pad, mel = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    k, c, h = kick(150, 50, 10, 0.3, 0.3), clap(), hat(cut=8000)
    hits = []
    for b in range(int(n / SR / bar) + 1):
        t0 = b * bar
        r = roots[b % 4]
        add(pad, supersaw(pads[b % 4], bar), t0, 1)
        for i in range(4):
            add(mel, bell(midi(melody[(b * 4 + i) % 8]), 1.0), t0 + i * beat, 0.25 if i % 2 == 0 else 0.15)
        if t0 < drop:
            continue
        for off, ln, glide in ((0, 1.5, None), (2.5 * beat, 1.2, midi(r + 5))):
            add(sub, sub808(midi(r), ln * beat * 1.4, glide), t0 + off, 0.9)
            add(drums, k, t0 + off, 0.9)
            hits.append(t0 + off)
        add(drums, c, t0 + 2 * beat, 0.8)
        roll = b % 2 == 1
        for e in range(8):
            add(drums, h, t0 + e * beat / 2, 0.35)
        if roll:
            for e in range(6):
                add(drums, h, t0 + 3 * beat + e * beat / 6, 0.25 + e * 0.03)
    side = _sidechain(n, hits, 0.6, 8, beat)
    pad = lp(pad, 900) * side
    t = np.arange(n) / SR
    open_ = np.clip((t - drop + 2) / 2, 0, 1)
    mel = reverb(mel, 2.5, 0.4)
    mixL = drums * 0.9 + sub * 0.7 + pad * (0.18 + 0.08 * open_) + mel
    mixR = drums * 0.9 + sub * 0.7 + pad * (0.18 + 0.08 * open_) + np.roll(mel, int(0.015 * SR))
    return mixL, mixR


def style_synthwave(n, cfg):
    beat = 60 / cfg.get("bpm", 105)
    bar = 4 * beat
    drop = cfg.get("drop", 0)
    prog = [(50, [62, 65, 69]), (46, [62, 65, 70]), (53, [60, 65, 69]), (48, [60, 64, 67])]  # Dm Bb F C
    drums, bass, pad, arp = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    k, s, h = kick(140, 50, 8, 0.2), gated_snare(), hat(cut=9000)
    hits = []
    for b in range(int(n / SR / (2 * bar)) + 1):
        t0 = b * 2 * bar
        root, ch = prog[b % 4]
        add(pad, supersaw(ch + [ch[0] + 12], 2 * bar) * env_adsr(int(2 * bar * SR), 0.4, 10, 1, 0.3), t0, 1)
        for e in range(16):
            tt = t0 + e * beat / 2
            note = root - 12 if e % 2 == 0 else root
            add(bass, saw(midi(note), t_axis(beat / 2)) * np.exp(-t_axis(beat / 2) * 5), tt, 1)
        for e in range(32):
            note = (ch + [ch[0] + 12])[[0, 1, 2, 3, 2, 1, 0, 1][e % 8]] + 12
            add(arp, square(midi(note), t_axis(0.18)) * np.exp(-t_axis(0.18) * 16), t0 + e * beat / 4, 1)
        if t0 + 2 * bar <= drop:
            continue
        for q in range(8):
            tq = t0 + q * beat
            if tq < drop:
                continue
            add(drums, k, tq, 0.9); hits.append(tq)
            if q % 2 == 1:
                add(drums, s, tq, 0.7)
            for e in range(4):
                add(drums, h, tq + e * beat / 4, 0.12 if e % 2 else 0.2)
    side = _sidechain(n, hits, 0.5, 10, beat)
    t = np.arange(n) / SR
    pre = t < drop
    bass = lp(bass, 700) * side
    pad = lp(pad, 2400) * side
    arp_d = lp(arp, 2600)
    arp_d = arp_d + np.roll(arp_d, int(beat * 0.75 * SR)) * 0.45
    intro_filter = lp(pad + bass, 450)
    music = np.where(pre, intro_filter * 1.3, pad * 0.35 + bass * 0.45)
    mixL = drums * 0.85 + music + arp_d * 0.08
    mixR = drums * 0.85 + music + np.roll(arp_d, int(0.02 * SR)) * 0.08
    # cassette wobble
    wob = (1 + 0.004 * np.sin(2 * np.pi * 0.6 * t))
    idx = np.clip(np.cumsum(wob) - 1, 0, n - 1).astype(int)
    return mixL[idx], mixR[idx]


def style_cinematic(n, cfg):
    t = np.arange(n) / SR
    dur = n / SR
    chords = [[38, 50, 53, 57], [34, 46, 53, 58], [31, 43, 50, 55], [33, 45, 52, 57]]  # Dm Bb Gm A
    seg = dur / len(chords)
    pad = np.zeros(n)
    for i, ch in enumerate(chords):
        d = seg + 2
        s = supersaw(ch, d, (0.997, 1.003)) * env_adsr(int(d * SR), 1.5, 10, 1, 1.5)
        add(pad, s, i * seg - 0.5 if i else 0, 1)
    pad = lp(pad, 900)
    drone = lp(saw(midi(26), t) + saw(midi(26) * 1.005, t), 220) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t))
    pn = np.zeros(n)
    scale = [62, 65, 69, 67, 65, 64, 62, 57]
    r = np.random.default_rng(11)
    tt = 1.2
    while tt < dur - 2:
        add(pn, piano(midi(scale[r.integers(0, len(scale))] + 12), 3.0), tt, 0.5)
        tt += r.choice([1.2, 1.8, 2.4])
    pn = reverb(pn, 3.5, 0.5, seed=4)
    swell = np.clip(t / 3, 0, 1)
    mix = (pad * 0.35 + drone * 0.12) * swell + pn * 0.35
    mix = reverb(mix, 3.0, 0.25, seed=5)
    return mix, np.roll(mix, int(0.01 * SR))


UKE = {"C": [67, 60, 64, 72], "G": [67, 62, 71, 74], "Am": [69, 60, 64, 69], "F": [69, 60, 65, 69]}


def style_ukulele(n, cfg):
    beat = 60 / cfg.get("bpm", 112)
    bar = 4 * beat
    drop = cfg.get("drop", 0)
    prog = ["C", "G", "Am", "F"]
    roots = {"C": 48, "G": 43, "Am": 45, "F": 41}
    uke, bass, drums, glock = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    k, c, sh = kick(130, 55, 10, 0.1), clap(), shaker()
    melody = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 81, 79, 76, 74, 72]
    for b in range(int(n / SR / bar) + 1):
        t0 = b * bar
        ch = prog[b % 4]
        for off, down in ((0, 1), (1, 1), (1.5, 0), (2.5, 0), (3, 1), (3.5, 0)):
            notes = UKE[ch] if down else UKE[ch][::-1]
            for i, nt in enumerate(notes):
                add(uke, ks_pluck(midi(nt), 0.9, 0.993, 0.5), t0 + off * beat + i * 0.011, 0.5 if down else 0.32)
        for off in (0, 2):
            add(bass, tri(midi(roots[ch]), t_axis(beat * 1.5)) * env_adsr(int(beat * 1.5 * SR), 0.01, 0.4, 0.6, 0.08), t0 + off * beat, 0.6)
        for i in range(4):
            add(glock, bell(midi(melody[(b * 4 + i) % 16]), 0.8), t0 + i * beat, 0.2)
        if t0 < drop:
            continue
        add(drums, k, t0, 0.8); add(drums, k, t0 + 2 * beat, 0.8)
        add(drums, c, t0 + beat, 0.5); add(drums, c, t0 + 3 * beat, 0.5)
        for e in range(8):
            add(drums, sh, t0 + e * beat / 2, 0.6 if e % 2 else 0.35)
    uke = reverb(lp(uke, 6000), 1.2, 0.18)
    glock = reverb(glock, 2.0, 0.35)
    mixL = uke * 0.55 + bass * 0.45 + drums * 0.8 + glock * 0.6
    mixR = np.roll(uke, int(0.008 * SR)) * 0.55 + bass * 0.45 + drums * 0.8 + glock * 0.45
    return mixL, mixR


def style_suspense(n, cfg):
    """Documentary tension bed: ticking clock, soft pulse bass, minor pad, sparse piano."""
    beat = 60 / cfg.get("bpm", 96)
    t = np.arange(n) / SR
    chords = [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 56, 59, 64]]  # Am F G E
    bar = 4 * beat
    pad, bass, tick, pn = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    tk = np.sin(2 * np.pi * 2400 * t_axis(0.025)) * np.exp(-t_axis(0.025) * 260) + hp(rng.normal(0, 1, int(0.025 * SR)), 3000) * np.exp(-t_axis(0.025) * 400) * 0.4
    tock = np.sin(2 * np.pi * 1700 * t_axis(0.03)) * np.exp(-t_axis(0.03) * 220)
    motif = [69, 72, 76, 74, 72, 71, 69, 68]
    for b in range(int(n / SR / bar) + 1):
        t0 = b * bar
        ch = chords[b % 4]
        add(pad, supersaw(ch[1:], bar + 0.5, (0.996, 1.004)) * env_adsr(int((bar + 0.5) * SR), 0.6, 10, 1, 0.6), t0, 1)
        for e in range(8):
            add(bass, np.sin(2 * np.pi * midi(ch[0] - 12) * t_axis(beat / 2)) * np.exp(-t_axis(beat / 2) * 7), t0 + e * beat / 2, 1 if e % 2 == 0 else 0.55)
        for q in range(4):
            add(tick, tk if q % 2 == 0 else tock, t0 + q * beat, 1)
        if b % 2 == 0:
            for i in range(2):
                add(pn, piano(midi(motif[(b + i * 3) % 8]), 2.5), t0 + i * 2 * beat, 0.6)
    pad = lp(pad, 1100)
    pn = reverb(pn, 3.0, 0.45, seed=6)
    swell = np.clip(t / 2, 0, 1)
    mixL = (pad * 0.3 + bass * 0.35) * swell + tick * 0.18 + pn * 0.3
    mixR = (pad * 0.3 + bass * 0.35) * swell + np.roll(tick, int(0.004 * SR)) * 0.18 + np.roll(pn, int(0.012 * SR)) * 0.3
    return mixL, mixR


def style_drive(n, cfg):
    """Upbeat explainer bed: four-on-the-floor kick, claps, plucky sidechained bass, offbeat stabs, 16th arp."""
    beat = 60 / cfg.get("bpm", 120)
    bar = 4 * beat
    drop = cfg.get("drop", 0)
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]  # Am F C G
    drums, bass, stab, arp = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    k, c, h, ho = kick(170, 52, 11, 0.35, 0.32), clap(), hat(cut=8000), hat(True, 7000)
    hits = []
    for b in range(int(n / SR / bar) + 1):
        t0 = b * bar
        root, ch = prog[b % 4]
        for e in range(8):
            note = root - 12 if e % 2 == 0 else root
            add(bass, saw(midi(note), t_axis(beat / 2)) * np.exp(-t_axis(beat / 2) * 9), t0 + e * beat / 2, 1)
        for off in (0.5, 1.5, 2.75, 3.5):
            add(stab, supersaw(ch + [ch[0] + 12], beat * 0.4) * np.exp(-t_axis(beat * 0.4) * 9), t0 + off * beat, 1)
        for e in range(16):
            nt = (ch + [ch[0] + 12])[[0, 1, 2, 3, 2, 1, 3, 2][e % 8]] + 12
            add(arp, square(midi(nt), t_axis(0.12)) * np.exp(-t_axis(0.12) * 22), t0 + e * beat / 4, 0.8 if e % 4 == 0 else 0.5)
        for q in range(4):
            tq = t0 + q * beat
            if tq < drop:
                if q % 2 == 0:
                    add(drums, k, tq, 0.5)
                continue
            add(drums, k, tq, 1.0); hits.append(tq)
            if q % 2 == 1:
                add(drums, c, tq, 0.75)
            add(drums, ho, tq + beat / 2, 0.22)
            for e in range(4):
                add(drums, h, tq + e * beat / 4, 0.16 if e % 2 else 0.1)
        if b % 4 == 3 and t0 + bar > drop:  # snare-roll fill into the next phrase
            for e in range(8):
                add(drums, c, t0 + 3 * beat + e * beat / 8, 0.15 + e * 0.06)
    side = _sidechain(n, hits, 0.75, 9, beat)
    t = np.arange(n) / SR
    pre = np.clip((t - drop + 0.05) / 0.05, 0, 1)  # 0 before the drop, 1 after
    bass = lp(bass, 900) * side
    stab = lp(stab, 3500) * side
    arp = lp(arp, 3200)
    arp = arp + np.roll(arp, int(beat * 0.75 * SR)) * 0.35
    intro = lp(bass + stab, 600)
    music = (bass * 0.5 + stab * 0.22) * pre + intro * 0.5 * (1 - pre)
    mixL = drums * 0.9 + music + arp * 0.07 * (0.4 + 0.6 * pre)
    mixR = drums * 0.9 + music + np.roll(arp, int(0.015 * SR)) * 0.07 * (0.4 + 0.6 * pre)
    return mixL, mixR


def _niveau(n, pts):
    """Intensity curve 0..1 from [[t, level], ...] keyframes (linear between them)."""
    t = np.arange(n) / SR
    ts, vs = zip(*pts)
    return np.interp(t, ts, vs)


def style_combat(n, cfg):
    """Anime fight score: taiko and snare drive, a sidechained bass ostinato, power chords and a heroic brass-like lead.
    cfg["niveau"] = [[t, 0..1], ...] sets how much of the band plays; cfg["majeur"] = t switches to a D major resolution."""
    beat = 60 / cfg.get("bpm", 140)
    bar = 4 * beat
    dur = n / SR
    lv = _niveau(n, cfg.get("niveau", [[0, 1], [dur, 1]]))
    maj = cfg.get("majeur", dur + 1)
    prog = [(38, [62, 65, 69]), (34, [58, 62, 65]), (36, [60, 64, 67]), (33, [57, 61, 64])]   # Dm Bb C A
    motif = [74, 72, 74, 77, 76, 74, 72, 69]
    taiko, snare_, hats, bass, chords, lead = (np.zeros(n) for _ in range(6))
    tk, sn, hh = kick(120, 42, 6, 0.2, 0.6), snare(200, 14, 1800, 0.3), hat(cut=8500)
    hits = []
    b = 0
    while b * bar < min(dur, maj):
        t0 = b * bar
        root, ch = prog[b % 4]
        for off in (0, 1.5, 2, 3, 3.5):
            add(taiko, tk, t0 + off * beat, 1.0 if off in (0, 2) else 0.7)
            hits.append(t0 + off * beat)
        for q in (1, 3):
            add(snare_, sn, t0 + q * beat, 0.8)
        for e in range(16):
            add(hats, hh, t0 + e * beat / 4, 0.16 if e % 2 else 0.1)
        for e in range(8):
            nt = root - 12 + (12 if e in (3, 6) else 0)
            add(bass, saw(midi(nt), t_axis(beat / 2)) * np.exp(-t_axis(beat / 2) * 6), t0 + e * beat / 2, 1)
        add(chords, supersaw(ch + [ch[0] - 12], bar + 0.2) * env_adsr(int((bar + 0.2) * SR), 0.02, 10, 1, 0.2), t0, 1)
        for i, nt in enumerate(motif if b % 2 == 0 else motif[::-1]):
            d = beat / 2
            tl = t_axis(d * 1.1)
            tone = saw(midi(nt - (0 if b % 4 < 2 else 2)), tl) * env_adsr(len(tl), 0.01, 10, 1, 0.05)
            add(lead, tone, t0 + i * d, 1)
        b += 1
    if maj < dur:  # D major resolution: one long warm chord and a soft rising line
        d = dur - maj + 1
        add(chords, supersaw([50, 57, 62, 66, 69], d, (0.996, 1.0, 1.004)) * env_adsr(int(d * SR), 0.6, 10, 1, 2.5), maj, 1.2)
        for i, nt in enumerate((69, 74, 78, 81)):
            add(lead, bell(midi(nt), 2.5) * 3, maj + 0.6 + i * 0.7, 1)
    side = _sidechain(n, hits, 0.6, 10, beat)
    bass = lp(bass, 700) * side
    chords = lp(chords, 2400) * (0.55 + 0.45 * side)
    lead = lp(lead, 2600)
    lead = reverb(lead, 1.6, 0.3, seed=21)[:n]
    drums = taiko * 1.0 + snare_ * np.clip((lv - 0.45) * 3, 0, 1) + hats * np.clip((lv - 0.6) * 3, 0, 1)
    tonal = bass * 0.55 * np.clip(lv * 1.6, 0, 1) + chords * 0.32 * (0.35 + 0.65 * lv) + lead * 0.16 * np.clip((lv - 0.7) * 4, 0, 1)
    tt = np.arange(n) / SR
    after = np.clip((tt - maj) / 0.4, 0, 1)
    drums = drums * lv * (1 - after)
    mix = reverb(drums * 0.9 + tonal, 1.8, 0.18, seed=22)[:n]
    return mix, np.roll(mix, int(0.012 * SR))


def style_dark(n, cfg):
    """Dark documentary bed: breathing low drone, slow minor pad, eerie high tone and sparse low piano.
    Options: "heart": [[t0, t1, bpm0, bpm1], ...] heartbeat windows, "musicbox": true (detuned lullaby),
    "crackle": true (electrical hum and sparks), "tick": true (clock), "root": midi note of the key."""
    t = np.arange(n) / SR
    root = cfg.get("root", 38)
    breath = 0.5 + 0.5 * np.sin(2 * np.pi * t / 11)
    saws = sum(saw(midi(root - 12 + iv) * d, t + k * 0.13) for k, (iv, d) in enumerate((i, d) for i in (0, 7) for d in (0.997, 1.003))) / 4
    drone = lp(saws, 170) * (1 - breath) + lp(saws, 520) * breath + np.sin(2 * np.pi * midi(root - 24) * t) * 0.55
    pad, pn = np.zeros(n), np.zeros(n)
    chords = [(0, 3, 7), (-4, 0, 3), (-5, -2, 2), (0, 3, 7)]
    bar = 8.0
    for b in range(int(n / SR / bar) + 1):
        ch = chords[b % 4]
        add(pad, supersaw([root + 12 + c for c in ch], bar + 3, (0.996, 1.004)) * env_adsr(int((bar + 3) * SR), 2.5, 10, 1, 2.5), b * bar, 1)
        for i, iv in enumerate((0, 3, -2, 7)[: 2 if b % 2 else 1]):
            add(pn, piano(midi(root + 12 + ch[0] + iv), 4.0), b * bar + 1.5 + i * 3.0, 0.7)
    pad = lp(pad, 750)
    pn = reverb(pn, 4.0, 0.55, seed=11)
    eerie = np.sin(2 * np.pi * midi(root + 43) * t + 0.004 * np.sin(2 * np.pi * 5 * t) * 200) * (0.5 - 0.5 * np.cos(2 * np.pi * t / 13)) ** 2
    L = drone * 0.5 + pad * 0.3 + pn * 0.32 + eerie * 0.045
    R = np.roll(drone, int(0.007 * SR)) * 0.5 + np.roll(pad, int(0.013 * SR)) * 0.3 + np.roll(pn, int(0.011 * SR)) * 0.32 + eerie * 0.045
    extra = np.zeros(n)
    for t0, t1, b0, b1 in cfg.get("heart", []):
        beat = t0
        while beat < t1:
            add(extra, fx("heartbeat"), beat, 0.75)
            bpm = b0 + (b1 - b0) * (beat - t0) / max(t1 - t0, 1e-3)
            beat += 60 / bpm
    if cfg.get("musicbox"):
        mel = [12, 15, 19, 24, 22, 19, 15, 17, 19, 15, 12, 10, 12]
        mb, step, start = np.zeros(n), 0.42, 0.8
        r = np.random.default_rng(5)
        while start < n / SR:
            for i, m in enumerate(mel):
                tt = t_axis(1.6)
                f = midi(root + 36 + m) * 2 ** (r.uniform(-25, 25) / 1200) * (1 + 0.012 * np.sin(2 * np.pi * 0.7 * (start + i * step)))
                note = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 3.9 * tt) * np.exp(-tt * 9)) * np.exp(-tt * 3.2)
                add(mb, note, start + i * step, 0.6 + 0.4 * r.uniform())
            start += len(mel) * step + 2.5
        mb = reverb(mb, 2.5, 0.45, seed=12)
        L, R = L + mb * 0.16, R + np.roll(mb, int(0.009 * SR)) * 0.16
    if cfg.get("crackle"):
        hum = sum(np.sin(2 * np.pi * 50 * h * t) / h for h in (1, 2, 3, 5)) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 7))
        sparks = np.zeros(n)
        r = np.random.default_rng(9)
        for at in np.cumsum(r.exponential(0.32, int(n / SR / 0.32) + 10)):
            if at >= n / SR:
                break
            k = t_axis(r.uniform(0.004, 0.03))
            add(sparks, hp(r.normal(0, 1, len(k)), 2500) * np.exp(-k * 120), at, r.uniform(0.1, 1) ** 2)
        extra += hum * 0.05 + sparks * 0.16
    if cfg.get("room"):  # room tone: air and a faint fluorescent hum, so silence still sounds like a place
        air = lp(np.random.default_rng(21).normal(0, 1, n), 380)
        extra += air / (np.max(np.abs(air)) + 1e-9) * 0.05 + np.sin(2 * np.pi * 120 * t) * 0.006
    if cfg.get("tick"):
        for k in range(int(n / SR)):
            add(extra, fx("tick" if k % 2 == 0 else "click"), k + 0.5, 0.55)
    swell = np.clip(t / 1.5, 0, 1)
    return (L + extra) * swell, (R + extra) * swell


def _bars(n, beat, per_bar=4):
    bar = per_bar * beat
    return ((b, b * bar) for b in range(int(n / SR / bar) + 1))


def style_noel(n, cfg):
    """Cosy winter village: sleigh bells, music-box melody, soft waltz chords."""
    beat = 60 / cfg.get("bpm", 132)
    prog = [(48, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (43, [59, 62, 67])]
    mel = [76, 79, 84, 83, 79, 76, 77, 81, 84, 83, 79, 74]
    glock, keys, bass, gre = (np.zeros(n) for _ in range(4))
    g = hp(rng.normal(0, 1, int(0.09 * SR)), 6500) * np.exp(-t_axis(0.09) * 45)
    for b, t0 in _bars(n, beat, 3):
        r, ch = prog[(b // 2) % 4]
        add(bass, tri(midi(r), t_axis(beat * 1.4)) * env_adsr(int(beat * 1.4 * SR), 0.01, 0.4, 0.5, 0.1), t0, 0.6)
        for q in (1, 2):
            for nt in ch:
                add(keys, epiano(midi(nt), beat * 0.9), t0 + q * beat, 0.3)
        for q in range(3):
            add(glock, bell(midi(mel[(b * 3 + q) % 12]), 1.4), t0 + q * beat, 0.4 if q == 0 else 0.26)
            for e in (0, 0.5):
                add(gre, g, t0 + (q + e) * beat, 0.5 if e == 0 else 0.25)
    glock = reverb(glock, 2.4, 0.4)[:n]
    return glock * 0.8 + keys * 0.5 + bass * 0.45 + gre * 0.3, np.roll(glock, 400) * 0.8 + keys * 0.5 + bass * 0.45 + gre * 0.3


def style_pizzi(n, cfg):
    """Sneaking on tiptoe: plucked strings, bassoon-like bass, finger snaps."""
    beat = 60 / cfg.get("bpm", 116)
    tr = cfg.get("ton", 0)
    mel = [69, None, 72, None, 71, 69, None, 68, 69, None, 76, None, 75, 74, None, None]
    low = [45, 52, 45, 52, 41, 48, 40, 47]
    pz, bs, dr = (np.zeros(n) for _ in range(3))
    sn = hp(clap(), 1800)
    for b, t0 in _bars(n, beat):
        for e in range(8):
            nt = mel[(b * 8 + e) % 16]
            if nt:
                add(pz, ks_pluck(midi(nt + tr), 0.35, 0.985, 0.45), t0 + e * beat / 2, 0.9)
        for q in range(4):
            d = t_axis(beat * 0.45)
            add(bs, lp(square(midi(low[(b * 4 + q) % 8] + tr), d), 700) * env_adsr(len(d), 0.01, 0.12, 0.35, 0.08), t0 + q * beat, 0.5)
            if q % 2:
                add(dr, sn, t0 + q * beat, 0.35)
    pz = reverb(pz, 1.2, 0.25)[:n]
    return pz * 0.75 + bs * 0.4 + dr * 0.5, np.roll(pz, 350) * 0.75 + bs * 0.4 + dr * 0.5


def style_musette(n, cfg):
    """Bakery waltz: accordion with a slight musette beating, oom-pah-pah."""
    beat = 60 / cfg.get("bpm", 176)
    prog = [(45, [57, 60, 64]), (40, [56, 59, 62]), (40, [56, 59, 64]), (45, [57, 60, 64])]
    mel = [76, 75, 76, 81, 80, 81, 83, 80, 76, 72, 74, 76]
    ac, bs = np.zeros(n), np.zeros(n)

    def anche(f, d):
        t = t_axis(d)
        return sum(square(f * k, t) + 0.6 * saw(f * k, t) for k in (0.994, 1.0, 1.007)) / 5 * env_adsr(len(t), 0.03, 0.2, 0.8, 0.06)
    for b, t0 in _bars(n, beat, 3):
        r, ch = prog[(b // 2) % 4]
        add(bs, tri(midi(r), t_axis(beat)) * env_adsr(int(beat * SR), 0.01, 0.2, 0.5, 0.1), t0, 0.8)
        for q in (1, 2):
            for nt in ch:
                add(ac, anche(midi(nt), beat * 0.4), t0 + q * beat, 0.16)
        for q in range(3):
            add(ac, anche(midi(mel[(b * 3 + q) % 12]), beat * 0.95), t0 + q * beat, 0.42)
    ac = reverb(lp(ac, 3600), 1.0, 0.18)[:n]
    return ac * 0.7 + bs * 0.55, np.roll(ac, 380) * 0.7 + bs * 0.55


def style_duel(n, cfg):
    """Stare-down at high noon: twangy low guitar, whistled line, a lone bell, galloping rim."""
    beat = 60 / cfg.get("bpm", 92)
    gt, wh, dr, be = (np.zeros(n) for _ in range(4))
    mel = [(0, 74, 1.4), (1.5, 77, 0.45), (2, 76, 0.9), (3, 74, 0.9), (4, 69, 3.2)]
    rim = bp(noise(0.03), 900, 4000) * np.exp(-t_axis(0.03) * 160)
    for b, t0 in _bars(n, beat, 8):
        for e, nt in enumerate((38, 45, 50, 45, 41, 48, 53, 48, 38, 45, 50, 45, 45, 49, 52, 49)):
            tt = t_axis(0.9)
            add(gt, ks_pluck(midi(nt), 0.9, 0.996, 0.8) * (1 + 0.25 * np.sin(2 * np.pi * 6 * tt[: int(0.9 * SR)])), t0 + e * beat / 2, 0.55)
        for at, nt, d in mel:
            tt = t_axis(d * beat)
            ph = 2 * np.pi * midi(nt + 12) * tt + 0.18 * np.sin(2 * np.pi * 5.5 * tt) * np.clip(tt * 3, 0, 1) * 6
            add(wh, np.sin(ph) * env_adsr(len(tt), 0.06, 0.2, 0.8, 0.12), t0 + at * beat, 0.4)
        add(be, bell(midi(62), 3.0), t0, 0.5)
        for q in range(8):
            for o, g in ((0, 0.5), (0.5, 0.25), (0.75, 0.35)):
                add(dr, rim, t0 + (q + o) * beat, g)
    gt, wh, be = reverb(gt, 1.8, 0.3)[:n], reverb(wh, 2.6, 0.5)[:n], reverb(be, 3, 0.5)[:n]
    return gt * 0.8 + wh * 0.5 + dr * 0.7 + be * 0.5, np.roll(gt, 500) * 0.8 + wh * 0.5 + dr * 0.7 + be * 0.5


def style_bossa(n, cfg):
    """Lift music: electric piano, brushed bossa rhythm, polite bass."""
    beat = 60 / cfg.get("bpm", 126)
    prog = [(48, [64, 67, 71, 74]), (45, [64, 67, 72, 76]), (50, [65, 69, 72, 76]), (43, [65, 69, 71, 77])]
    mel = [79, None, 76, 74, None, 76, None, 71]
    ep, bs, dr, fl = (np.zeros(n) for _ in range(4))
    rim, sh = bp(noise(0.03), 1500, 5000) * np.exp(-t_axis(0.03) * 170), shaker()
    for b, t0 in _bars(n, beat):
        r, ch = prog[b % 4]
        for off in (0, 1.5, 2.5):
            for nt in ch:
                add(ep, epiano(midi(nt), beat * 0.9), t0 + off * beat, 0.32)
        for off, nt in ((0, r), (1.5, r + 7), (2, r + 7), (3.5, r)):
            add(bs, np.sin(2 * np.pi * midi(nt - 12) * t_axis(beat)) * env_adsr(int(beat * SR), 0.01, 0.3, 0.4, 0.1), t0 + off * beat, 0.8)
        for off in ((0, 1.5, 3) if b % 2 == 0 else (1, 2.5)):
            add(dr, rim, t0 + off * beat, 0.8)
        for e in range(8):
            add(dr, sh, t0 + e * beat / 2, 0.35)
            if mel[e]:
                tt = t_axis(beat * 0.6)
                add(fl, np.sin(2 * np.pi * midi(mel[e] - (b % 2) * 2) * tt) * env_adsr(len(tt), 0.04, 0.2, 0.7, 0.08), t0 + e * beat / 2, 0.3)
    fl = reverb(fl, 1.6, 0.35)[:n]
    return ep * 0.6 + bs * 0.5 + dr * 0.5 + fl * 0.5, np.roll(ep, 300) * 0.6 + bs * 0.5 + dr * 0.5 + fl * 0.5


def style_fete(n, cfg):
    """Midnight party: four-on-the-floor, claps, bright major chords, bells on top."""
    beat = 60 / cfg.get("bpm", 128)
    prog = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 74]), (45, [60, 64, 69, 76]), (41, [60, 65, 69, 77])]
    mel = [84, 84, 86, 88, 88, 86, 84, 79]
    dr, bs, ch_, gl = (np.zeros(n) for _ in range(4))
    k, c, h = kick(160, 50, 10, 0.25, 0.32), clap(), hat(True, 7000)
    hits = []
    for b, t0 in _bars(n, beat):
        r, ch = prog[b % 4]
        for q in range(4):
            add(dr, k, t0 + q * beat, 0.95); hits.append(t0 + q * beat)
            add(dr, h, t0 + (q + 0.5) * beat, 0.25)
            if q % 2:
                add(dr, c, t0 + q * beat, 0.6)
        for e in range(8):
            add(bs, saw(midi(r - 12 + 12 * (e % 2)), t_axis(beat / 2)) * np.exp(-t_axis(beat / 2) * 7), t0 + e * beat / 2, 1)
            add(gl, bell(midi(mel[(e + b * 3) % 8]), 0.9), t0 + e * beat / 2, 0.3)
        for off in (0, 0.75, 1.5, 2.5, 3.25):
            add(ch_, supersaw(ch, beat * 0.6) * np.exp(-t_axis(beat * 0.6) * 5), t0 + off * beat, 1)
    side = _sidechain(n, hits, 0.6, 9, beat)
    bs, ch_, gl = lp(bs, 900) * side, lp(ch_, 4000) * side, reverb(gl, 1.8, 0.35)[:n]
    m = dr * 0.85 + bs * 0.45 + ch_ * 0.24
    return m + gl * 0.55, m + np.roll(gl, 500) * 0.55


def style_triste(n, cfg):
    """Comically sad: a slow solo violin over a few piano notes."""
    beat = 60 / cfg.get("bpm", 66)
    vl, pn = np.zeros(n), np.zeros(n)
    mel = [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 1), (3, 71, 1), (4, 69, 2), (6, 68, 2)]
    for b, t0 in _bars(n, beat, 8):
        for at, nt, d in mel:
            tt = t_axis(d * beat * 1.05)
            f = midi(nt) * 2 ** (np.sin(2 * np.pi * 5.2 * tt) * np.clip(tt * 2, 0, 1) * 0.35 / 12)
            add(vl, lp(saw(1, np.cumsum(f) / SR), 3000) * env_adsr(len(tt), 0.12, 0.3, 0.85, 0.15), t0 + at * beat, 0.4)
        for q, ch in enumerate(((45, 57, 60, 64), (41, 57, 60, 65), (45, 57, 60, 64), (40, 56, 59, 64))):
            for i, nt in enumerate(ch):
                add(pn, piano(midi(nt), 2.2), t0 + q * 2 * beat + i * 0.03, 0.35)
    vl, pn = reverb(vl, 2.6, 0.4)[:n], reverb(pn, 2.2, 0.35)[:n]
    return vl * 0.6 + pn * 0.6, np.roll(vl, 400) * 0.6 + pn * 0.6


def style_scenes(n, cfg):
    """A different music for each moment: cfg["scenes"] = [{"t0", "t1", "style", "gain", "fondu", ...style options}, ...].
    Every piece starts on its own first beat, is brought to the same loudness, and fades over "fondu" seconds (0.35)."""
    L, R = np.zeros(n), np.zeros(n)
    for s in cfg["scenes"]:
        d = s.get("fondu", 0.35)
        a, b = int(s["t0"] * SR), min(n, int((s["t1"] + d) * SR))
        if b - a < SR // 10:
            continue
        m = b - a
        l, r = STYLES[s["style"]](m, s)
        l, r = l[:m], r[:m]
        rms = np.sqrt(np.mean((l ** 2 + r ** 2) / 2)) + 1e-9
        k = s.get("gain", 1.0) * 0.12 / rms
        env = np.ones(m)
        up, dn = min(m, int(0.03 * SR)), min(m, int(d * SR))
        env[:up] = np.linspace(0, 1, up)
        env[m - dn:] *= np.linspace(1, 0, dn) ** 1.5
        L[a:b] += np.tanh(l * k * 1.6) / 1.6 * env
        R[a:b] += np.tanh(r * k * 1.6) / 1.6 * env
    return L, R


STYLES = {"scenes": style_scenes, "noel": style_noel, "pizzi": style_pizzi, "musette": style_musette, "duel": style_duel, "bossa": style_bossa,
          "fete": style_fete, "triste": style_triste, "combat": style_combat, "dark": style_dark, "drive": style_drive, "suspense": style_suspense, "lofi": style_lofi, "trap": style_trap, "synthwave": style_synthwave, "cinematic": style_cinematic, "ukulele": style_ukulele}


# ---------------------------------------------------------------- sound effects
def fx(kind, dur=None):
    if kind in ("impact", "impact_small"):
        t = t_axis(1.0)
        boom = np.sin(sweep_phase(30 + 70 * np.exp(-t * 10))) * np.exp(-t * 4)
        crack = hp(rng.normal(0, 1, len(t)), 2500) * np.exp(-t * 35)
        return (boom * 0.9 + crack * 0.45) * (0.55 if kind == "impact_small" else 1.0)
    if kind == "hit":
        t = t_axis(0.35)
        return np.sin(sweep_phase(45 + 110 * np.exp(-t * 30))) * np.exp(-t * 12) * 0.8 + hp(rng.normal(0, 1, len(t)), 3000) * np.exp(-t * 60) * 0.25
    if kind == "whoosh":
        t = t_axis(dur or 0.5)
        return bp_sweep(rng.normal(0, 1, len(t)), 300, 6000, 2.5) * np.sin(np.pi * t / t[-1]) ** 2 * 0.9
    if kind == "swish":
        t = t_axis(0.35)
        return bp_sweep(rng.normal(0, 1, len(t)), 600, 2500, 1.2) * np.sin(np.pi * t / t[-1]) ** 2 * 0.35
    if kind in ("pop", "pop_hi"):
        t = t_axis(0.08)
        f0 = 1300 if kind == "pop_hi" else 850
        return np.sin(sweep_phase(f0 * (1 - 0.4 * t / 0.08))) * np.exp(-t * 55) * (0.32 if kind == "pop_hi" else 0.2)
    if kind in ("tick", "click"):
        t = t_axis(0.03)
        f = 3200 if kind == "tick" else 1800
        return np.sin(2 * np.pi * f * t) * np.exp(-t * 250) * 0.3 + hp(rng.normal(0, 1, len(t)), 4000) * np.exp(-t * 400) * 0.15
    if kind == "rise":
        t = t_axis(dur or 0.9)
        return np.sin(sweep_phase(300 * 4 ** (t / t[-1]))) * (t / t[-1]) ** 2 * 0.12
    if kind == "riser":
        t = t_axis(dur or 2.0)
        x = t / t[-1]
        return (bp_sweep(rng.normal(0, 1, len(t)), 400, 9000, 3) * 0.6 + saw(1, t) * 0) * x**2 * 0.8
    if kind == "montee":  # gentle reveal: a low note rising a fifth (98 -> 147 Hz), slow swell and fade, never a hit
        t = t_axis(dur or 2.2)
        x = t / t[-1]
        f = 98 * 2 ** (7 / 12 * np.clip(x / 0.6, 0, 1))
        ph = sweep_phase(f)
        tone = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
        env = np.where(x < 0.6, (x / 0.6) ** 2, np.cos((x - 0.6) / 0.4 * np.pi / 2) ** 2)
        return lp(tone, 900) * env * 0.22
    if kind == "ding":
        return bell(1568, 1.2) * 0.16
    if kind == "chime":
        return (bell(1047, 1.6) + bell(1568, 1.6) * 0.6) * 0.1
    if kind == "braam":
        t = t_axis(3.0)
        s = sum(saw(midi(n) * d, t) for n in (26, 38, 45) for d in (0.995, 1.005))
        s = lp_sweep(s / 6, 120, 900, 0.3)
        return np.tanh(s * 3) * env_adsr(len(t), 0.05, 1.2, 0.5, 1.2) * 0.6
    if kind == "boom":
        t = t_axis(2.5)
        return np.sin(sweep_phase(25 + 45 * np.exp(-t * 4))) * np.exp(-t * 2) * 0.9 + lp(rng.normal(0, 1, len(t)), 200) * np.exp(-t * 3) * 0.6
    if kind == "typewriter":
        t = t_axis(0.06)
        return bp(rng.normal(0, 1, len(t)), 1500, 5000) * np.exp(-t * 120) * 0.35 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 90) * 0.25
    if kind == "heartbeat":
        t = t_axis(0.7)
        thump = lambda d: np.where(t >= d, np.sin(2 * np.pi * 55 * (t - d)) * np.exp(-(t - d) * 18), 0)
        return lp(thump(0) + thump(0.22) * 0.75, 200) * 1.2
    if kind == "coeur":  # a heartbeat that still reads on a phone speaker: lub-dub with body up to ~350 Hz, soft attack (no click)
        t = t_axis(0.75)

        def coup(d, f, a):
            x = np.clip(t - d, 0, None)
            env = (1 - np.exp(-x * 220)) * np.exp(-x * 15) * (t >= d)
            return a * env * (0.8 * np.sin(2 * np.pi * f * x) + 0.9 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-x * 7) + 0.7 * np.sin(2 * np.pi * 3.1 * f * x) * np.exp(-x * 13) + 0.3 * np.sin(2 * np.pi * 4.3 * f * x) * np.exp(-x * 22))
        return lp(coup(0, 68, 1.0) + coup(0.24, 82, 0.72), 520) * 0.9
    # ---- foley for the immersive cuts
    if kind == "switch":  # heavy bakelite toggle: click + small body thump
        t = t_axis(0.18)
        return (bp(rng.normal(0, 1, len(t)), 1500, 6000) * np.exp(-t * 180) * 0.6 + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 40) * 0.35) * 0.8
    if kind == "buzz":  # electrical buzz of a shock
        t = t_axis(dur or 0.5)
        b = sum(saw(f, t) / k for k, f in enumerate((100, 200, 300, 450), 1)) * 0.4 + hp(rng.normal(0, 1, len(t)), 3000) * 0.25
        return np.tanh(b * 2) * env_adsr(len(t), 0.005, 10, 1, 0.06) * 0.35
    if kind == "spark":
        t = t_axis(0.35)
        return (hp(rng.normal(0, 1, len(t)), 2500) * (np.abs(np.sin(2 * np.pi * 37 * t)) ** 4) + saw(120, t) * 0.3) * np.exp(-t * 9) * 0.25
    if kind == "knock":  # fist on a wooden wall
        t = t_axis(0.4)
        return (np.sin(sweep_phase(95 + 60 * np.exp(-t * 40))) * np.exp(-t * 18) + lp(rng.normal(0, 1, len(t)), 900) * np.exp(-t * 45) * 0.8) * 0.9
    if kind == "step":
        t = t_axis(0.25)
        return (np.sin(2 * np.pi * 70 * t) * np.exp(-t * 30) * 0.6 + bp(rng.normal(0, 1, len(t)), 300, 2500) * np.exp(-t * 25) * 0.25) * 0.7
    if kind == "door":
        t = t_axis(1.1)
        creak = np.sin(sweep_phase(220 + 90 * np.sin(2 * np.pi * 1.3 * t) + 30 * rng.normal(0, 1, len(t)).cumsum() / SR)) * env_adsr(len(t), 0.1, 10, 1, 0.3) * 0.12
        latch = np.where(t > 0.85, bp(rng.normal(0, 1, len(t)), 800, 5000) * np.exp(-(t - 0.85) * 60), 0) * 0.5
        return creak + latch
    if kind == "ring":  # old bell telephone, one ring
        t = t_axis(dur or 1.2)
        bells = (bell(1250, dur or 1.2) + bell(1610, dur or 1.2) * 0.7) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 20 * t)))
        return bells * env_adsr(len(t), 0.005, 10, 1, 0.1) * 0.12
    if kind == "impact_deep":
        t = t_axis(3.0)
        thud = np.sin(sweep_phase(28 + 62 * np.exp(-t * 7))) * np.exp(-t * 1.6)
        body = lp(rng.normal(0, 1, len(t)), 180) * np.exp(-t * 5) * 0.9
        return reverb(np.tanh((thud + body) * 1.4), 3.0, 0.35, seed=13) * 0.9
    if kind == "dark_whoosh":
        t = t_axis(dur or 0.7)
        return lp(bp_sweep(rng.normal(0, 1, len(t)), 150, 1400, 1.5), 1600) * np.sin(np.pi * t / t[-1]) ** 2 * 0.7
    if kind == "rumble":
        t = t_axis(dur or 4.0)
        return lp(rng.normal(0, 1, len(t)), 140) * env_adsr(len(t), 1.0, 10, 1, 1.0) * 1.4
    if kind == "rewind":
        t = t_axis(dur or 0.9)
        f = 900 + 700 * np.sin(2 * np.pi * 7 * t) * np.exp(-t)
        return (saw(1, t) * 0 + np.sin(sweep_phase(f)) * 0.15 + bp(rng.normal(0, 1, len(t)), 1500, 7000) * 0.35) * env_adsr(len(t), 0.02, 10, 1, 0.1)
    if kind == "static":
        t = t_axis(dur or 0.3)
        return hp(rng.normal(0, 1, len(t)), 1000) * 0.4 * env_adsr(len(t), 0.002, 10, 1, 0.05)
    if kind == "stab":
        t = t_axis(0.6)
        s = supersaw([62, 65, 69, 74], 0.6)
        return lp_sweep(s, 4000, 600) * np.exp(-t * 4) * 0.8
    if kind == "scribble":
        t = t_axis(dur or 0.6)
        am = np.abs(np.sin(2 * np.pi * (7 + 3 * np.sin(2 * np.pi * 1.3 * t)) * t)) ** 0.6
        return bp(rng.normal(0, 1, len(t)), 1800, 6000) * am * env_adsr(len(t), 0.02, 10, 1, 0.05) * 0.22
    if kind == "paper":
        t = t_axis(0.4)
        return bp_sweep(rng.normal(0, 1, len(t)), 2500, 800, 0.8) * np.sin(np.pi * t / t[-1]) ** 1.5 * 0.35
    if kind == "cough":
        t = t_axis(0.9)
        burst = lambda d, a: np.where(t >= d, np.exp(-(t - d) * 16) * (1 - np.exp(-(t - d) * 300)), 0) * a
        env = burst(0.0, 1.0) + burst(0.38, 0.8)
        return bp(rng.normal(0, 1, len(t)), 250, 2200) * env * 0.5 + np.sin(2 * np.pi * 140 * t) * env * 0.15
    if kind == "scratch":
        t = t_axis(0.35)
        return bp_sweep(rng.normal(0, 1, len(t)), 3000, 400, 3) * np.exp(-t * 6) * 0.8
    if kind == "kaching":
        t = t_axis(1.0)
        return (bell(2093, 1.0) + np.where(t > 0.08, np.roll(bell(2637, 1.0), int(0.08 * SR)), 0)) * 0.12 + hp(rng.normal(0, 1, len(t)), 5000) * np.exp(-t * 30) * 0.2
    if kind == "vent":  # night wind: slow gusts of low noise, fading in and out (an ambience bed, never in front)
        d = dur or 6.0
        t = t_axis(d)
        gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t + 1.0) * np.sin(2 * np.pi * 0.07 * t + 0.3)
        fade = np.clip(np.minimum(t / 1.2, (d - t) / 1.2), 0, 1)
        return lp(bp(rng.normal(0, 1, len(t)), 120, 900), 700) * gust * fade * 0.5
    if kind == "oiseaux":  # far birds over the meadow: a few soft chirps now and then
        d = dur or 6.0
        t = t_axis(d)
        out = np.zeros(len(t))
        r = np.random.default_rng(int(d * 1000) % 9973)
        at = r.uniform(0.3, 1.0)
        while at < d - 0.8:
            f0, n = r.uniform(2600, 4200), int(0.09 * SR)
            u = np.arange(n) / SR
            for k in range(int(r.integers(2, 4))):
                chirp = np.sin(2 * np.pi * (f0 * u + r.uniform(-4000, 4000) * u * u)) * np.sin(np.pi * u / u[-1]) ** 2 * 0.06
                a = int((at + k * 0.13) * SR)
                m = max(0, min(n, len(out) - a))
                out[a:a + m] += chirp[:m]
            at += r.uniform(1.4, 3.2)
        fade = np.clip(np.minimum(t / 0.8, (d - t) / 0.8), 0, 1)
        return reverb(out, 1.2, 0.3, seed=21)[:len(t)] * fade
    if kind == "geiger":  # one Geiger counter click: a dry, very short tick (discreet, never a pop)
        t = t_axis(0.012)
        return hp(rng.normal(0, 1, len(t)), 1800) * np.exp(-t * 900) * 0.5 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 1400) * 0.25
    if kind == "pluie":  # fine rain: soft broadband hiss with scattered drops, fading in and out (an ambience bed)
        d = dur or 6.0
        t = t_axis(d)
        r = np.random.default_rng(int(d * 1000) % 9973 + 3)
        hiss = bp(r.normal(0, 1, len(t)), 900, 7000) * 0.16
        drops = np.zeros(len(t))
        for at in np.cumsum(r.exponential(0.035, int(d / 0.035) + 20)):
            if at >= d - 0.02:
                break
            a = int(at * SR)
            k = np.arange(int(0.006 * SR)) / SR
            drops[a:a + len(k)] += np.sin(2 * np.pi * r.uniform(2500, 6000) * k) * np.exp(-k * 900) * r.uniform(0.02, 0.12)
        fade = np.clip(np.minimum(t / 1.5, (d - t) / 1.5), 0, 1)
        return lp(hiss + drops, 6500) * fade
    if kind == "salon":  # a living room in 1986: the low whine of a CRT, a faint mains hum, a wall clock (bed)
        d = dur or 6.0
        t = t_axis(d)
        r = np.random.default_rng(31)
        air = lp(r.normal(0, 1, len(t)), 300)
        air = air / (np.max(np.abs(air)) + 1e-9) * 0.12
        crt = np.sin(2 * np.pi * 15625 * t) * 0.004 + sum(np.sin(2 * np.pi * 50 * h * t) / h for h in (1, 2, 3)) * 0.012
        clock = np.zeros(len(t))
        for k in range(int(d)):
            add(clock, fx("tick" if k % 2 == 0 else "click"), k + 0.37, 0.18)
        fade = np.clip(np.minimum(t / 1.0, (d - t) / 1.0), 0, 1)
        return (air + crt + clock[:len(t)]) * fade
    if kind == "alarme":  # a far plant alarm, soft: a two-tone pulse with a slow attack (nothing sudden)
        d = dur or 4.0
        t = t_axis(d)
        f = np.where((t % 1.0) < 0.5, 740, 620)
        tone = np.sin(sweep_phase(f)) * 0.5 + np.sin(sweep_phase(f * 2)) * 0.12
        gate = 0.5 - 0.5 * np.cos(2 * np.pi * (t % 0.5) / 0.5)
        fade = np.clip(np.minimum(t / 1.2, (d - t) / 1.0), 0, 1)
        return reverb(lp(tone * gate, 2500), 1.5, 0.45, seed=33)[:len(t)] * fade * 0.35
    if kind == "telex":  # a teleprinter line: fast dry strikes (softer and quicker than the typewriter)
        d = dur or 1.5
        t = t_axis(d)
        out = np.zeros(len(t))
        r = np.random.default_rng(int(d * 100) + 7)
        at = 0.02
        while at < d - 0.03:
            k = t_axis(0.015)
            add(out, bp(r.normal(0, 1, len(k)), 1200, 5000) * np.exp(-k * 400) * r.uniform(0.15, 0.3), at, 1)
            at += r.uniform(0.045, 0.075)
        return out[:len(t)]
    if kind == "marteau":  # a judge's gavel, muffled: wood on wood, low body, no crack
        t = t_axis(0.5)
        return (lp(rng.normal(0, 1, len(t)), 900) * np.exp(-t * 40) * 0.6 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 18) * 0.4) * 0.6
    if kind == "clairon":  # a far bugle call in the gallery: four soft brass notes (G C E G), slow attack, echo
        t = t_axis(3.4)
        out = np.zeros(len(t))
        for i, (f, d) in enumerate(((392, 0.45), (523, 0.45), (659, 0.45), (784, 1.3))):
            n = t_axis(d)
            env = np.clip(n / 0.05, 0, 1) * np.clip((d - n) / 0.12, 0, 1)
            tone = lp(saw(f, n) * 0.6 + np.sin(2 * np.pi * f * n) * 0.4, 1800) * env * (1 + 0.04 * np.sin(2 * np.pi * 5.5 * n))
            add(out, tone, [0, 0.5, 1.0, 1.5][i], 0.5)
        return reverb(out, 2.5, 0.5, seed=41)[:len(t)] * 0.6
    if kind == "mer":  # the sea around a ship: slow swells of low noise, a hiss of foam on each one (an ambience bed)
        d = dur or 8.0
        t = t_axis(d)
        r = np.random.default_rng(int(d * 100) % 9973 + 5)
        houle = 0.5 + 0.5 * np.sin(2 * np.pi * 0.16 * t + 0.4) * np.sin(2 * np.pi * 0.07 * t + 1.1)
        bas = lp(r.normal(0, 1, len(t)), 400) * (0.4 + 0.6 * houle)
        ecume = bp(r.normal(0, 1, len(t)), 1500, 6000) * houle ** 3 * 0.25
        fade = np.clip(np.minimum(t / 1.5, (d - t) / 1.5), 0, 1)
        return (bas * 0.55 + ecume) * fade
    if kind == "moteur":  # a ship's diesel far below deck: a low steady hum (bed)
        d = dur or 8.0
        t = t_axis(d)
        hum = sum(np.sin(2 * np.pi * 42 * h * t + h) / h for h in (1, 2, 3, 4)) * (0.85 + 0.15 * np.sin(2 * np.pi * 7 * t))
        fade = np.clip(np.minimum(t / 2.0, (d - t) / 2.0), 0, 1)
        return lp(hum, 300) * 0.18 * fade
    if kind == "aura":  # a power-up: low engine hum that swells, a rising roar of air on top, then settles
        d = dur or 1.6
        t = t_axis(d)
        x = t / t[-1]
        env = np.clip(x / 0.35, 0, 1) ** 2 * np.clip((1 - x) / 0.35, 0, 1)
        hum = lp(saw(55, t) + saw(55.6, t) + saw(82.5, t) * 0.5, 320) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t))
        air = bp_sweep(rng.normal(0, 1, len(t)), 200, 3500, 1.5)
        return np.tanh((hum * 0.7 + air * 0.6) * env * 1.5) * 0.55
    if kind == "kicharge":  # an energy ball charging: a whine rising an octave and a half with a shimmer
        d = dur or 2.4
        t = t_axis(d)
        x = t / t[-1]
        f = 260 * 2 ** (1.5 * x) * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))
        ph = sweep_phase(f)
        tone = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
        shim = hp(rng.normal(0, 1, len(t)), 5000) * 0.25 * x
        return lp(tone, 3000) * (0.15 + 0.85 * x ** 1.5) * 0.22 + shim * 0.3
    if kind == "beam":  # the energy beam: a wide roar with a low body, steady then fading
        d = dur or 2.2
        t = t_axis(d)
        x = t / t[-1]
        env = np.clip(t / 0.08, 0, 1) * np.clip((1 - x) / 0.3, 0, 1)
        roar = bp(rng.normal(0, 1, len(t)), 150, 4000) * (0.8 + 0.2 * np.sin(2 * np.pi * 13 * t))
        body = np.sin(sweep_phase(70 + 10 * np.sin(2 * np.pi * 3 * t))) * 0.8
        return np.tanh((roar * 0.7 + body) * env * 1.3) * 0.6
    if kind == "grillon":  # one cricket in a dead silence: three short trills, then nothing
        t = t_axis(1.1)
        out = np.zeros(len(t))
        for i in range(3):
            k = t_axis(0.16)
            add(out, np.sin(2 * np.pi * 4300 * k) * (0.5 + 0.5 * np.sin(2 * np.pi * 55 * k)) * np.sin(np.pi * k / 0.16), 0.02 + i * 0.3, 0.3)
        return out[:len(t)]
    if kind == "foule":  # a village crowd cheering: many voices on "ah", swelling then settling (bed)
        d = dur or 3.0
        t = t_axis(d)
        r = np.random.default_rng(int(d * 100) + 11)
        out = np.zeros(len(t))
        for _ in range(26):
            f = r.uniform(130, 380) * (1 + 0.05 * np.sin(2 * np.pi * r.uniform(1.5, 4) * t + r.uniform(0, 6)))
            v = saw(1, sweep_phase(f) / (2 * np.pi))
            out += v * (0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(0.3, 1.1) * t + r.uniform(0, 6)))
        out = bp(out, 500, 1300) + 0.5 * bp(out, 1900, 3000) + 0.6 * bp(r.normal(0, 1, len(t)), 700, 3500)
        env = np.clip(t / 0.35, 0, 1) * np.clip((d - t) / (d * 0.5), 0, 1)
        return out / (np.max(np.abs(out)) + 1e-9) * env * 0.6
    if kind == "roue":  # a small squeaky wheel turning
        d = dur or 1.5
        t = t_axis(d)
        g = np.clip(np.sin(2 * np.pi * 2.6 * t), 0, 1) ** 3
        return np.sin(sweep_phase(1500 + 500 * g)) * g * 0.16 + lp(rng.normal(0, 1, len(t)), 500) * 0.12 * np.clip(np.minimum(t, d - t) / 0.2, 0, 1)
    raise ValueError(kind)


def main(cue_path, out_path):
    cues = json.load(open(cue_path))
    n = int(SR * cues["duration"])
    music = cues.get("music") or {}
    L, R = STYLES[music.get("style", "lofi")](n, music)
    L, R = L[:n], R[:n]
    mg = music.get("gain", 1.0)
    L, R = L * mg, R * mg
    fl, fr = np.zeros(n), np.zeros(n)
    cache = {}
    # "silence" cues: music and effects drop out completely (a real pause after a shock line)
    # "retour": seconds over which the bed comes back after the silence (a slow swell instead of a restart)
    hush = np.ones(n)
    for e in cues["events"]:
        if e["type"] == "silence":
            a, b = max(0, int(e["t"] * SR)), max(0, int((e["t"] + e.get("dur", 1.0)) * SR))
            hush[a:b] = 0
            r = int(e.get("retour", 0) * SR)
            if r > 0:
                m = max(0, min(r, n - b))
                x = np.linspace(0, 1, r)[:m]
                hush[b:b + m] = np.minimum(hush[b:b + m], x * x * (3 - 2 * x))
    k = int(0.06 * SR)
    hush = np.convolve(hush, np.ones(k) / k, mode="same")
    L, R = L * hush, R * hush
    for e in cues["events"]:
        if e["type"] == "silence":
            continue
        key = (e["type"], e.get("dur"))
        s = cache.get(key)
        if s is None:
            s = cache[key] = fx(e["type"], e.get("dur"))
        g = e.get("gain", 1.0) * 0.9
        pan = e.get("pan", 0.0)
        add(fl, s, e["t"], g * (1 - max(0, pan)))
        add(fr, s, e["t"], g * (1 + min(0, pan)))
    fl, fr = fl * hush, fr * hush
    if music.get("sfx_reverb"):
        fl = reverb(fl, 2.0, music["sfx_reverb"], seed=8)
        fr = reverb(fr, 2.0, music["sfx_reverb"], seed=9)
    voice = cues.get("voice")
    if voice:
        v = load_voice(voice["path"], n)
        # duck music + effects while the narrator speaks
        env = lp(np.abs(v), 6, 1)
        env = np.clip(env / (np.max(env) * 0.25 + 1e-9), 0, 1)
        duck = 1 - voice.get("duck", 0.55) * env
        L, R, fl, fr = L * duck, R * duck, fl * (0.5 + 0.5 * duck), fr * (0.5 + 0.5 * duck)
        L, R = L + fl, R + fr
        peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-9)
        bed = voice.get("bed", 0.3) / peak
        vg = voice.get("gain", 1.0) / max(np.max(np.abs(v)), 1e-9)
        if cues.get("stems"):  # check files: the bed and the voice alone, at the levels they have in the mix
            write(out_path.replace(".wav", "_fond.wav"), np.stack([L * bed, R * bed], axis=1))
            write(out_path.replace(".wav", "_voix.wav"), np.stack([v * vg, v * vg], axis=1))
        mix = np.stack([L * bed + v * vg, R * bed + v * vg], axis=1)
        mix = np.tanh(mix / np.max(np.abs(mix)) * 1.1) / np.tanh(1.1) * 0.95
        write(out_path, mix)
        return
    L, R = L + fl, R + fr
    edge = int(0.04 * SR)
    for ch in (L, R):
        ch[:edge] *= np.linspace(0, 1, edge)
        ch[-edge:] *= np.linspace(1, 0, edge)
    mix = np.stack([L, R], axis=1)
    write(out_path, np.tanh(mix / np.max(np.abs(mix)) * 1.5) * 0.93)


def load_voice(path, n):
    """Mono narration WAV resampled to SR, cleaned with a gentle high-pass, padded/cut to n samples."""
    with wave.open(path) as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype={2: np.int16, 4: np.int32}[sw]).astype(float)
    x = raw.reshape(-1, ch).mean(1)
    x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    x = hp(x, 90)
    out = np.zeros(n)
    out[: min(n, len(x))] = x[:n]
    return out


def write(out_path, mix):
    with wave.open(out_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
