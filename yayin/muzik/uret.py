"""Ozgun (telifsiz) kisa fon muzikleri uretir: python3 uret.py  -> m1..m4.m4a"""
import os, subprocess, wave
import numpy as np

SR = 44100
KOK = os.path.dirname(os.path.abspath(__file__))


def nota(m):
    return 440 * 2 ** ((m - 69) / 12)


def ton(f, sure, a, b):
    t = np.arange(int(SR * sure)) / SR
    env = np.minimum(t / a, 1) * np.exp(-t / b) * np.minimum((sure - t) / 0.03, 1)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * env


def parca(bpm, akorlar, desen, tohum):
    rnd = np.random.default_rng(tohum)
    vurus = 60 / bpm
    olcu = vurus * 4
    x = np.zeros(int(SR * (olcu * len(akorlar) + 1)))

    def ekle(s, t, g):
        i = int(SR * t)
        n = min(len(s), len(x) - i)
        x[i:i + n] += g * s[:n]

    for i, akor in enumerate(akorlar):
        t0 = i * olcu
        for n in akor:                                   # yumusak zemin
            ekle(ton(nota(n), olcu, 0.25, 6), t0, 0.07)
        ekle(ton(nota(akor[0] - 24), vurus * 1.8, 0.01, 0.7), t0, 0.28)
        ekle(ton(nota(akor[0] - 24), vurus * 1.8, 0.01, 0.7), t0 + 2 * vurus, 0.22)
        for k, d in enumerate(desen):                    # arpej
            ekle(ton(nota(akor[d % 3] + 12), vurus / 2, 0.005, 0.18), t0 + k * vurus / 2, 0.14)
        for k in range(4):                               # hafif ritim
            t = np.arange(int(SR * 0.18)) / SR
            ekle(np.sin(2 * np.pi * (50 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 18), t0 + k * vurus, 0.30)
            h = np.diff(rnd.standard_normal(int(SR * 0.05) + 1)) * np.exp(-np.arange(int(SR * 0.05)) / (SR * 0.01))
            ekle(h, t0 + (k + 0.5) * vurus, 0.03)
    return x / np.abs(x).max() * 0.7


C, G, Am, F, Dm, Em = [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [62, 65, 69], [64, 67, 71]
PARCALAR = [(104, [C, G, Am, F, C], [0, 1, 2, 1, 0, 2, 1, 2]), (96, [Am, F, C, G, Am], [2, 1, 0, 1, 2, 1, 0, 1]),
            (112, [F, G, Em, Am, F, G], [0, 2, 1, 2, 0, 2, 1, 0]), (100, [Dm, G, C, Am, Dm], [0, 1, 2, 0, 1, 2, 1, 0])]

for i, (bpm, akorlar, desen) in enumerate(PARCALAR, 1):
    wav = os.path.join(KOK, "m%d.wav" % i)
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((parca(bpm, akorlar, desen, i) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "96k",
                    wav[:-3] + "m4a"], check=True)
    os.remove(wav)
