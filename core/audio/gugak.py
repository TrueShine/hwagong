"""Korean traditional instruments (gugak), synthesised with numpy. Every function returns mono float32 @ sfx.SR, peak <= 0.9.

    import gugak as G
    G.janggu('deong')            # both heads: 'deong' (덩), 'kung' (쿵, left palm/bukpyeon), 'deok' (덕, right stick), 'giduk' (기덕, grace + deok)
    G.buk(); G.jing(3.0); G.kkwaenggwari(); G.moktak()
    G.daegeum('A4', 2.0)         # breathy bamboo flute with the membrane buzz (청), vibrato from 0.4 s
    G.haegeum('D5', 1.5, slide=[(0.5, 0), (1.0, 2)])   # nasal two-string fiddle; slide = [(time s, semitones)...]
String instruments (gayageum, geomungo) are presets of pluck.py.
"""
import numpy as np
from scipy.signal import butter, sosfilt

try:
    from .sfx import SR
    from .pluck import midi
except ImportError:
    from sfx import SR
    from pluck import midi

_rng = np.random.default_rng(17)


def _t(d): return np.arange(int(round(d * SR))) / SR
def _bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def _lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def _hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def _out(x, v=1.0):
    x = np.asarray(x, np.float64)
    if x.size == 0: return np.zeros(0, np.float32)   # a zero-length note is silence, not an error
    k = min(len(x), int(.01 * SR))
    if k: x[-k:] *= np.linspace(1, 0, k)   # no click at the end
    pk = np.abs(x).max()
    return (x / pk * .9 * float(np.clip(v, 0, 1)) if pk > 0 else x).astype(np.float32)


def _drum(f0, f1, tau, d, noise_lp, noise_amt):
    t = _t(d); f = f1 + (f0 - f1) * np.exp(-t / .04)   # quick pitch drop after the hit
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    hit = _lp(_rng.standard_normal(len(t)), noise_lp) * np.exp(-t / .02) * noise_amt
    return body + hit


def _deok(d=.35):
    t = _t(d)
    crack = _bp(_rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / .018)
    ping = np.sin(2 * np.pi * 330 * t) * np.exp(-t / .09) * .6
    return crack + ping


def janggu(stroke='deong', v=1.0):
    if stroke == 'kung': x = _drum(120, 82, .32, 1.0, 400, .5)
    elif stroke == 'deok': x = _deok()
    elif stroke == 'deong': x = _drum(120, 82, .32, 1.0, 400, .5); d = _deok(); x[:len(d)] += d * .8
    elif stroke == 'giduk':
        x = np.zeros(int(.5 * SR)); g, d = _deok() * .45, _deok(); x[:len(g)] += g; s = int(.07 * SR); x[s:s + len(d)] += d
    else: raise ValueError(f"unknown janggu stroke {stroke!r}; use 'deong', 'kung', 'deok' or 'giduk'")
    return _out(x, v)


def buk(v=1.0):
    x = _drum(78, 56, .55, 1.4, 300, .8)
    t = _t(.05); x[:len(t)] += _bp(_rng.standard_normal(len(t)), 800, 3000) * np.exp(-t / .006) * .3   # the stick
    return _out(x, v)


def _metal(partials, d, tau, attack, beat=1.0):
    t = _t(d); x = np.zeros(len(t))
    for i, (ratio, amp, f0) in enumerate(partials):
        bt = beat * (0.4 + 0.3 * i)   # neighbouring partials beat against each other: the gong's waver
        x += amp * np.sin(2 * np.pi * f0 * ratio * t) * (1 + .35 * np.sin(2 * np.pi * bt * t)) * np.exp(-t / (tau / (1 + .35 * i)))
    return x * (1 - np.exp(-t / attack))


def jing(d=3.0, v=1.0):
    if d <= 0: return np.zeros(0, np.float32)
    f0 = 196.0
    x = _metal([(r, a, f0) for r, a in ((1, 1), (1.49, .55), (2.02, .45), (2.44, .3), (2.97, .22), (3.56, .14), (4.1, .1))], d + .6, d / 2.2, .012)
    t = _t(.08); x[:len(t)] += _lp(_rng.standard_normal(len(t)), 900) * np.exp(-t / .02) * .25   # soft mallet
    return _out(x, v)


def kkwaenggwari(v=1.0):
    x = _metal([(r, a, 1180.0) for r, a in ((1, 1), (1.37, .8), (1.93, .55), (2.61, .4), (3.3, .25))], .6, .22, .001, beat=3.0)
    t = _t(.02); x[:len(t)] += _bp(_rng.standard_normal(len(t)), 3000, 9000) * np.exp(-t / .003) * .5
    return _out(x, v)


def moktak(v=1.0):
    t = _t(.25)
    x = np.sin(2 * np.pi * 610 * t) * np.exp(-t / .045) + .5 * np.sin(2 * np.pi * 1450 * t) * np.exp(-t / .02)
    x += _bp(_rng.standard_normal(len(t)), 700, 2500) * np.exp(-t / .008) * .4
    return _out(x, v)


def _curve(m, n, slide=None, vib=None):
    tt = np.arange(n) / SR; p = np.full(n, float(m))
    if slide:
        ts, ss = zip(*sorted(slide)); p += np.interp(tt, ts, ss)
    if vib:
        rate, depth, start = (vib + (0.4,))[:3]
        p += depth * np.sin(2 * np.pi * rate * tt) * np.clip((tt - start) / .3, 0, 1)
    return _hz(p)


def daegeum(pitch, dur, v=.8, breath=.25, vib=(5.0, .3), slide=None):
    n = int(round(dur * SR))
    if n == 0: return np.zeros(0, np.float32)
    f = _curve(midi(pitch), n, slide, vib); ph = 2 * np.pi * np.cumsum(f) / SR
    tone = sum(a * np.sin(k * ph) for k, a in ((1, 1), (2, .45), (3, .3), (4, .12), (5, .08)))
    buzz = np.tanh(3 * _bp(tone, 1800, 4500)) * .25   # the membrane (청) rattles in the upper harmonics
    air = _bp(_rng.standard_normal(n), 900, 5000) * breath
    env = np.minimum(1, np.arange(n) / (.12 * SR)) * np.minimum(1, (n - np.arange(n)) / (.15 * SR))
    return _out((tone + buzz + air) * env, v)


def haegeum(pitch, dur, v=.8, slide=None, vib=(6.0, .35)):
    n = int(round(dur * SR))
    if n == 0: return np.zeros(0, np.float32)
    f = _curve(midi(pitch), n, slide, vib); ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1   # bowed string
    x = _bp(saw, 600, 1400) * 1.0 + _bp(saw, 2200, 3200) * .6 + _lp(saw, 500) * .3   # nasal formants of the small resonator
    x += _bp(_rng.standard_normal(n), 2000, 6000) * .04   # bow hair
    env = np.minimum(1, np.arange(n) / (.08 * SR)) * np.minimum(1, (n - np.arange(n)) / (.12 * SR))
    return _out(x * env, v)
