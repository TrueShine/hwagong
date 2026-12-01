"""김삿갓 — 문인화·사군자 demo: a slow geomungo for the scholar's room, one daegeum over the empty paper, a light gayageum walk, a teasing
haegeum at the stingy host's gate, silence after the slam and before the last seal; brush strokes on paper, steps, wind in the bamboo, a tiger's
yawn, knocks, a creak, the slam, seals pressed down. Voice and mix → out/mix.wav, cues.json.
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
CUE = {e['id']: e['t'] for e in ev if e['type'] == 'cue'}   # the picture's sections (timeline.js through the page's EV)

def line(a, b, beat, notes, inst='geomungo', gain=.4, pan=-.2, vel=.65):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# score (평조: G A C D E), ♩=72 for the room, faster for the road
b = 60 / 72
line(CUE['open'] + .2, CUE['road'] - .2, b, ['D3', None, 'G3', None, 'A3', 'C4', None, 'A3'], gain=.42)          # the room: geomungo
S.add(music, G.daegeum('A4', 4.6, v=.42, slide=[(0, -2), (.5, 0)]), CUE['open'] + .6, .24, .25)                   # over the empty paper
line(CUE['road'], CUE['turn'], 60 / 104, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None], 'gayageum', .34, .15)  # walking
S.add(music, G.daegeum('D5', 3.0, v=.38), CUE['road'] + 2.4, .2, .3)
line(CUE['turn'], CUE['host'], b, ['A3', None, 'D3', None], gain=.38)                                            # the scroll taken back, dusk
for k, (p, sl) in enumerate([('A4', [(0, 0), (.6, -2)]), ('G4', [(0, 0), (.5, 3)]), ('E4', [(0, 0), (.8, -3)])]):   # the stingy host: a teasing haegeum
    S.add(music, G.haegeum(p, 1.0, v=.5, slide=sl), CUE['host'] + .6 + k * 1.15, .24, .2)
S.add(music, G.janggu('deok', .8), CUE['silence'] + .02, .3, 0)                                                     # the slam lands, then silence until "허허"
S.add(music, G.janggu('kung', .7), CUE['reply'] + 1.4, .26, -.1)
line(CUE['reply'] + 1.6, CUE['away'] - .2, 60 / 90, ['G3', None, 'A3', 'C4', None, 'D4'], 'gayageum', .28)         # the reply: a light gayageum
line(CUE['away'] + .3, CUE['silence2'] - .4, b, ['D3', 'G3', None, 'A3', None, 'C4', 'D4', None], gain=.4)          # on the road again
S.add(music, G.daegeum('G4', 5.0, v=.4, slide=[(0, -2), (.6, 0)]), CUE['away'] + 1.0, .24, .25)
S.add(music, K.pluck('geomungo', 'G2', 3.0, vel=.8), CUE['silence2'] + .52, .5, 0)                                  # after the second silence

def brush(d):   # a brush on paper: soft filtered noise in strokes
    tt = S.t_(d); x = S.bp(S.noise(d), 900, 5000) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 2.6 * tt)) ** 2) * np.minimum(1, tt / .08) * np.minimum(1, (d - tt) / .2)
    return S.norm(x)
def wind(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 300, 1800) * (.6 + .4 * np.sin(2 * np.pi * .3 * tt)) * np.sin(np.pi * tt / d); return S.norm(x)
def steps(d):
    out = np.zeros(int((d + .4) * SR)); t = 0.0
    while t < d: c = S.lp(S.step(.7), 1800); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += 60 / 104
    return S.norm(out[:int(d * SR)])
def yawn():
    d = 1.1; tt = S.t_(d); f = 90 + 60 * np.sin(np.pi * tt / d); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + S.lp(S.noise(d), 600) * .4
    return S.norm(x * np.sin(np.pi * tt / d) ** 1.5)
def bloom():
    d = 1.4; tt = S.t_(d); return S.norm(S.lp(S.noise(d), 500) * np.sin(np.pi * tt / d) ** 2)
def seal():
    x = S.thump(.9, 90); n = S.bp(S.noise(.12), 600, 3000) * np.exp(-S.t_(.12) * 30); x[:len(n)] += n * .4; return S.norm(x)
SFX = {'brush': (lambda e: brush(e['d']), .22), 'unbrush': (lambda e: brush(e['d'])[::-1].copy(), .22), 'wind': (lambda e: wind(e['d']), .16),
       'steps': (lambda e: steps(e['d']), .2), 'yawn': (lambda e: yawn(), .32), 'bloom': (lambda e: bloom(), .22), 'knock': (lambda e: S.clack(.8, .9), .5),
       'creak': (lambda e: S.creak(.8), .3), 'slam': (lambda e: S.thump(1.0, 60), .7), 'seal': (lambda e: seal(), .5)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)
for e in ev:   # the slam's wooden crack on top of its thump
    if e['type'] == 'slam': S.add(fx, np.asarray(S.clack(.6, 1.0), np.float32), e['t'], .5, 0)

cues, starts = [], [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = S.compress(S.norm(soxr.resample(x, sr, SR).astype(np.float32), .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = starts[i + 1]['t'] if i + 1 < len(starts) else DUR
    cues.append({'t0': round(e['t'], 3), 't1': round(min(e['t'] + max(1.8, VDUR[e['id']] + .6), nxt - .05), 3), 'text': LINES[e['id']]['text']})
if not LANG: json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# the two silences: the music stops after the slam until the reply, and before the last seal
for a, z in [(CUE['silence'] + .35, CUE['reply']), (CUE['silence2'], CUE['silence2'] + .5)]:
    i0, i1 = int(a * SR), int(z * SR); music[i0:i1] = 0; music[i1:i1 + int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))[:, None]
    music[max(0, i0 - int(.25 * SR)):i0] *= np.linspace(1, 0, min(i0, int(.25 * SR)))[:, None]

from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
duck = uniform_filter1d(maximum_filter1d((np.abs(voice).max(axis=1) > .02).astype(np.float32), int(.25 * SR)), int(.15 * SR))
rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x).max(axis=1) > 1e-4] ** 2)))
music *= (rms(voice) / rms(music)) * 10 ** (-10 / 20)
out = music * (1 - .5 * duck)[:, None] + fx * (1 - .35 * duck)[:, None] + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
