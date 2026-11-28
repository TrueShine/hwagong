"""견우와 직녀 — a lacquer box of stars: geomungo and daegeum, a jing for the sky, thunder, rain, wings; voice and mix → out/mix.wav, cues.json.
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

rng = np.random.default_rng(51)
def line(a, b, beat, notes, inst='geomungo', gain=.4, pan=-.2, vel=.65):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.5, vel=vel), t, gain, pan)
        t += beat; i += 1

S.add(music, G.jing(5.0, .6), 0.2, .3, 0)                                                  # the sky opens
line(.6, 8, .75, ['D3', None, 'G3', 'A3', None, 'C4', 'A3', None])
S.add(music, G.daegeum('A4', 4.2, v=.45), 1.2, .26, .25)
line(8.2, 15.4, .6, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None], 'gayageum', .36)  # in love
S.add(music, G.daegeum('D5', 3.6, v=.4), 10.6, .22, .25)
S.add(music, G.jing(4.0, .9), 16.2, .4, 0)                                                 # the Jade Emperor
for k in range(6): S.add(music, G.buk(.8), 16.4 + k * .55, .28, -.1)
S.add(music, G.haegeum('A3', 3.6, v=.55, slide=[(0, 0), (3.0, -3)]), 20.4, .24, .25)       # pulled apart
line(24.2, 30.4, .9, ['A3', None, 'C4', None, 'D4', 'C4', None, None], gain=.34)        # longing
S.add(music, G.daegeum('C4', 5.0, v=.45, slide=[(0, 0), (4.0, -2)]), 24.6, .26, .25)
line(30.6, 35, .3, ['D4', 'E4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4'], 'gayageum', .32)  # the birds rise
line(35.2, 46, .5, ['D4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4'], 'gayageum', .36)  # the bridge and the meeting
S.add(music, G.daegeum('D5', 5.0, v=.45), 39.6, .24, .25)
line(46.2, 55.4, .7, ['D4', None, 'E4', 'G4', None, 'A4', 'G4', None], 'geomungo', .36)
S.add(music, G.jing(5.0, .5), 50.8, .26, 0)

def glint():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2093, 2637, 3136, 4186]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .07 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def sweep():
    d = .9; x = S.bp(S.noise(d), 300, 2400) * np.sin(np.pi * S.t_(d) / d) ** 2; return S.norm(x)
def loom_clack(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.clack(.9, .7); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += 1.05
    return S.norm(out[:int(d * SR)])
def thunder():
    d = 3.0; x = S.lp(S.brown(d), 260) * np.exp(-S.t_(d) * 1.1); c = S.crash(.8); x[:len(c)] += c[:len(x)] * .5; return S.norm(x)
def rain_noise(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 1500, 7000) * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.0); return S.norm(x)
def wings(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 400, 2500) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 7 * tt))) * np.sin(np.pi * tt / d); return S.norm(x)
SFX = {'glint': (lambda e: glint(), .3), 'sweep': (lambda e: sweep(), .3), 'loom': (lambda e: loom_clack(e['d']), .3), 'thunder': (lambda e: thunder(), .7),
       'apart': (lambda e: S.whoosh(1.0, .8), .35), 'rain': (lambda e: rain_noise(e['d']), .2), 'wings': (lambda e: wings(e['d']), .3)}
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
