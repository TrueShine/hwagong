"""주몽 — a tomb wall lit by a torch: buk and daegeum, a war drum for the chase, bowstrings, hooves, water; voice and mix → out/mix.wav, cues.json.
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

rng = np.random.default_rng(61)
def drum(a, b, bpm, pattern, gain=.4):
    beat = 60 / bpm; t = a; i = 0
    while t < b - 1e-6:
        c = pattern[i % len(pattern)]
        if c == 'D': S.add(music, G.buk(1.0), t, gain, -.1)
        elif c == 'd': S.add(music, G.janggu('kung', .7), t, gain * .7, .1)
        elif c == 't': S.add(music, G.janggu('deok', .6), t, gain * .5, .1)
        t += beat; i += 1
def line(a, b, beat, notes, inst='geomungo', gain=.36):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.4, vel=.65), t, gain, -.2)
        t += beat; i += 1

S.add(music, G.jing(5.0, .7), .3, .32, 0)                                  # the tomb
S.add(music, G.daegeum('D4', 5.0, v=.45), 1.0, .26, .25)
line(5.6, 9.6, .5, ['D3', 'G3', 'A3', None])
line(10.2, 14.8, .8, ['A2', None, 'C3', 'A2', None, None], gain=.32)         # envy
S.add(music, G.haegeum('A3', 3.4, v=.5, slide=[(0, 0), (2.8, -2)]), 10.6, .22, .25)
drum(15.0, 27.8, 150, 'D.t.d.t.DdtDd.t.', .42)                              # the chase
line(15.0, 27.8, .4, ['D4', 'C4', 'A3', 'C4', 'D4', 'F4', 'D4', None], gain=.3)
S.add(music, G.jing(4.0, .8), 28.1, .3, 0)                                 # the river
S.add(music, G.daegeum('A4', 4.0, v=.5, slide=[(0, 0), (3.4, 2)]), 30.6, .26, .25)
for k, p in enumerate(['D4', 'G4', 'A4', 'D5', 'G5', 'A5']): S.add(music, K.pluck('gayageum', p, 1.0, vel=.7), 34.4 + k * .3, .35, -.2)   # the creatures rise
line(36.6, 42.6, .45, ['D4', 'G4', 'A4', 'C5', 'A4', 'G4'], 'gayageum', .32)
S.add(music, G.jing(6.0, 1.0), 43.0, .36, 0)                               # a kingdom
drum(43.2, 51.4, 90, 'D...d...', .36)
S.add(music, G.daegeum('D5', 6.0, v=.5), 44.0, .26, .25)
line(46.6, 51.6, .7, ['D4', 'E4', 'G4', 'A4', 'G4', 'E4'], 'gayageum', .32)

def twang():
    tt = S.t_(.5); f = 180 * (1 + .02 * np.exp(-tt * 20)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9) + .4 * S.noise(.5) * np.exp(-tt * 60)
    return S.norm(x)
def thunk(): return S.norm(S.thump(.8, 140) + np.r_[S.clack(.8, .6), np.zeros(max(0, int(.35 * SR) - len(S.clack(.8, .6))))][:int(.35 * SR)] * .4)
def hooves(d):
    out = np.zeros(int((d + .4) * SR)); t = 0.0; k = 0
    while t < d:
        for off in (0, .07, .16, .23): x = S.lp(S.noise(.07), 500) * S.env_exp(.07, .015) * (.8 + .2 * rng.random()); s = int((t + off) * SR); out[s:s + len(x)] += x[:len(out) - s]
        t += .42; k += 1
    return S.norm(out[:int(d * SR)])
def splash(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 500, 5000) * (np.abs(np.sin(2 * np.pi * 2.3 * tt)) ** 2) * np.sin(np.pi * tt / d); return S.norm(x)
def torch_whoosh():
    d = 1.0; x = S.lp(S.brown(d), 700) * np.sin(np.pi * S.t_(d) / d) ** 2; return S.norm(x)
SFX = {'twang': (lambda e: twang(), .4), 'thunk': (lambda e: thunk(), .45), 'hooves': (lambda e: hooves(e['d']), .32), 'splash': (lambda e: splash(e['d']), .3), 'torch': (lambda e: torch_whoosh(), .25)}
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
out = music * (1 - .5 * duck)[:, None] + fx * (1 - .35 * duck)[:, None] + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
