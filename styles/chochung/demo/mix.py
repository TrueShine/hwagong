"""풀벌레의 사계절 — a garden on silk through the year: gayageum in spring, daegeum in summer, a few geomungo notes for the mantis, haegeum
and crickets in autumn, a hush and low geomungo in winter, the spring tune again at the end; the brush, the blooms, wings, cicada, cricket, wind.
python mix.py [--lang ja]: a dubbed mix from voice/ja/ → out/mix.ja.wav (cues.json stays Korean)."""
import json, os, sys
import numpy as np, soundfile as sf, soxr

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as S, pluck as K, gugak as G  # noqa: E402

SR = S.SR
EV = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR, ev = EV['dur'], EV['ev']
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))}
LANG = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else None
VDIR = os.path.join(HERE, 'voice', *([LANG] if LANG else []))
VDUR = json.load(open(os.path.join(VDIR, 'dur.json'), encoding='utf-8'))
N = int((DUR + 1.5) * SR)
music, fx, voice = (np.zeros((N, 2), np.float32) for _ in range(3))

B = 60 / 90   # one beat at 90 bpm

def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.6):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

SPRING = ['G4', 'A4', 'C5', None, 'D5', 'C5', 'A4', None]
line(.4, 10.0, B, SPRING)                                                                     # spring
S.add(music, G.daegeum('D5', 3.0, v=.35), 2.6, .18, .25)
S.add(music, G.daegeum('G4', 3.6, v=.45), 10.4, .24, .25)                                     # summer: a long breath, the strings quicken
line(10.4, 14.2, B / 2, ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4'], gain=.26)
for k, p in enumerate(['G2', 'D3', 'G2']): S.add(music, K.pluck('geomungo', p, 2.4, vel=.7), 14.4 + k * 1.333, .4, -.1)   # the mantis waits
S.add(music, K.pluck('geomungo', 'D2', 2.0, vel=.7), 18.8, .4, -.1)                         # autumn evening
S.add(music, G.haegeum('D4', 2.0, v=.5, slide=[(0, 0), (1.6, -2)]), 18.9, .22, .25)
S.add(music, G.haegeum('C4', 1.4, v=.5), 21.0, .22, .25)
S.add(music, G.haegeum('A3', 1.1, v=.45, slide=[(0, 0), (.9, -2)]), 22.4, .2, .25)
S.add(music, K.pluck('geomungo', 'G2', 2.0, vel=.6), 20.8, .32, -.1)
# 23.6–24.8: nothing but the first breath of winter wind
S.add(music, K.pluck('geomungo', 'G2', 3.0, vel=.6), 24.9, .38, -.1)                        # winter
S.add(music, G.daegeum('G4', 2.6, v=.3, breath=.5), 26.0, .16, .25)
S.add(music, K.pluck('geomungo', 'D3', 2.4, vel=.55), 27.0, .34, -.1)
line(28.8, 31.4, B, SPRING)                                                                   # spring again
S.add(music, G.jing(3.0, .5), 30.8, .2, 0)

def brush(d):   # a fine brush drawing lines on silk: short soft scratches
    out = np.zeros(int(d * SR)); R = np.random.default_rng(5); t = 0.0
    while t < d - .3:
        L = .12 + R.random() * .25; x = S.bp(S.noise(L), 2500, 7000) * np.sin(np.pi * S.t_(L) / L) ** 2; i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i] * (.5 + R.random() * .5); t += L * (.6 + R.random() * .6)
    return S.norm(out)
def bloom():    # water soaking out over silk: a soft low swell
    d = 1.3; tt = S.t_(d); return S.norm(S.lp(S.noise(d), 700) * np.sin(np.pi * tt / d) ** 2)
def flutter(d):
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 300, 1400) * (.5 + .5 * np.sin(2 * np.pi * 11 * tt)) * np.sin(np.pi * tt / d))
def buzz(d):    # the dragonfly's wings
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 110, 420) * (1 + .6 * np.sin(2 * np.pi * 32 * tt)) * np.minimum(1, tt / .5) * np.minimum(1, (d - tt) / .8))
def cicada(d):  # maem-maem: buzzy pulses that swell and fall
    tt = S.t_(d); ph = (tt % .5) / .5; env = np.sin(np.pi * np.clip(ph / .8, 0, 1)) ** 1.5 * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .3)
    return S.norm(S.bp(S.noise(d), 3800, 7200) * (.55 + .45 * np.sin(2 * np.pi * 140 * tt)) * env)
def cricket(d): # trains of three short chirps
    tt = S.t_(d); ph = tt % .62; env = sum(((ph > k * .07) & (ph < k * .07 + .035)).astype(float) for k in range(3))
    return S.norm(np.sin(2 * np.pi * 4600 * tt) * env * np.minimum(1, (d - tt) / .3))
def wind(d):
    tt = S.t_(d); return S.norm(S.lp(S.brown(d), 500) * (.6 + .4 * np.sin(2 * np.pi * .3 * tt)) * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.0))
def rustle():
    d = .45; return S.norm(S.bp(S.noise(d), 1500, 5000) * np.sin(np.pi * S.t_(d) / d))
SFX = {'brush': (lambda e: brush(e['d']), .14), 'seal': (lambda e: S.thump(1, 120), .3), 'hop': (lambda e: S.click(1.3), .22), 'flutter': (lambda e: flutter(e['d']), .07),
       'bloom': (lambda e: bloom(), .3), 'buzz': (lambda e: buzz(e['d']), .12), 'cicada': (lambda e: cicada(e['d']), .09), 'rustle': (lambda e: rustle(), .15),
       'cricket': (lambda e: cricket(e['d']), .06), 'wind': (lambda e: wind(e['d']), .25), 'pop': (lambda e: S.pop(), .18)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)

cues, starts = [], [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = S.compress(S.norm(soxr.resample(x, sr, SR).astype(np.float32), .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = starts[i + 1]['t'] if i + 1 < len(starts) else DUR
    cues.append({'t0': round(e['t'], 3), 't1': round(min(e['t'] + max(1.8, VDUR[e['id']] + .6), nxt - .05), 3), 'text': LINES[e['id']]['text']})
if not LANG: json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
duck = uniform_filter1d(maximum_filter1d((np.abs(voice).max(axis=1) > .02).astype(np.float32), int(.25 * SR)), int(.15 * SR))
rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x).max(axis=1) > 1e-4] ** 2)))
music *= (rms(voice) / rms(music)) * 10 ** (-10 / 20)
out = music * (1 - .5 * duck)[:, None] + fx * (1 - .3 * duck)[:, None] + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
