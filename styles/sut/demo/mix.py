"""삼년고개 — charcoal on paper: a light gayageum walk, a buk for the fall, haegeum and geomungo for the sick room, a fast jajinmori janggu
for the roll, kkwaenggwari and a jing at the end; charcoal scratching, the eraser's rub, footsteps, thuds and a soft thump for every turn
down the hill; voice and mix → out/mix.wav, cues.json.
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
at = lambda kind: [e for e in ev if e['type'] == kind]


def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.65):
    t, i = a, 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1


def drum(a, b, beat, pat, gain=.3):   # janggu: 'D' deong, 'K' kung, 'd' deok, '.' rest
    t, i = a, 0
    while t < b - 1e-6:
        c = pat[i % len(pat)]
        if c != '.': S.add(music, G.janggu({'D': 'deong', 'K': 'kung', 'd': 'deok'}[c]), t, gain, .1)
        t += beat; i += 1


# 1. the walk down the hill, light and a little jaunty; it stops dead when he trips (silence until the thud)
trip = at('trip')[0]['t']; land = at('thud')[0]['t']
line(.1, trip - .05, .25, ['G4', 'A4', 'C5', None, 'A4', 'G4', 'E4', None])
S.add(music, G.buk(1.0), land, .5, 0)
S.add(music, G.haegeum('D4', 2.2, v=.5, slide=[(0, 0), (1.6, -5)]), land + .35, .26, .2)       # uh-oh
S.add(music, G.daegeum('A3', 3.0, v=.4, slide=[(0, 0), (2.5, -2)]), 3.6, .2, .25)
# 2. the sick room: a slow geomungo, a moaning haegeum; a hush just before the door opens; the door lets the gayageum back in
line(7.3, 13.0, .9, ['D3', None, 'F3', None, 'A3', 'G3', None, None], 'geomungo', .34)
S.add(music, G.haegeum('A3', 3.4, v=.5, slide=[(0, 0), (2.8, -3)]), 8.0, .22, .25)
S.add(music, G.haegeum('G3', 2.6, v=.45, slide=[(0, 0), (2.0, -2)]), 11.2, .2, .25)
door = at('door')[0]['t']
line(door + .1, door + 1.2, .14, ['D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5'], 'gayageum', .3)
line(14.4, 17.4, .45, ['G4', None, 'A4', None, 'C5', None, 'A4', None], 'gayageum', .26)
idea = at('idea')[0]['t']
S.add(music, G.kkwaenggwari(.8), idea, .32, .1); S.add(music, K.strum('gayageum', ['G4', 'C5', 'D5', 'G5'], 1.6, vel=.8), idea + .1, .36, -.1)
drum(18.9, 19.9, .2, ['K', '.', 'd', 'd', 'K'], .22)                                                  # the next scene's drum comes in under the wipe
# 3. a breath at the crest (silence), then the roll: fast jajinmori janggu and running gayageum, until he lands
roll0 = at('roll')[0]['t']; land2 = at('land')[0]['t']
S.add(music, G.buk(1.0), roll0, .5, 0)
drum(roll0, land2, .2, ['D', '.', 'd', 'K', '.', 'd'], .3)
line(roll0, land2, .1, ['G5', 'E5', 'D5', 'C5', 'A4', 'G4', 'E4', 'D4'], 'gayageum', .28, .25, .6)
S.add(music, G.buk(1.0), land2, .45, 0)
line(26.0, DUR - 1.0, .3, ['G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4', None], 'gayageum', .34)
for k in range(8): S.add(music, G.kkwaenggwari(.6), 26.0 + k * .6, .16, .15)
jt = at('scratch')[-1]['t']; S.add(music, G.jing(min(5.0, DUR - jt - .7), .6), jt, .3, 0)   # rings out before the film ends


# charcoal and eraser sounds
def scratch(d):   # charcoal dragged over the tooth: bursts of band-passed noise
    tt = S.t_(d); x = S.bp(S.noise(d), 1800, 7000) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 3.1 * tt)) ** 2) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .15)
    return S.norm(x)
def rub(d=1.0):   # the eraser / a finger rubbing: soft low noise swelling and fading
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 300, 2200) * np.sin(np.pi * tt / d) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 6 * tt)))
def slide(d=.8):   # a paper door sliding in its wooden groove
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 200, 1400) * np.sin(np.pi * tt / d) * (.7 + .3 * np.sin(2 * np.pi * 40 * tt)))
SFX = {'scratch': (lambda e: scratch(e.get('d', .8)), .22), 'wipe': (lambda e: rub(1.1), .4), 'rub': (lambda e: rub(.7), .3),
       'step': (lambda e: S.step(e.get('v', 1)), .4), 'trip': (lambda e: S.whoosh(.3, .7), .3), 'thud': (lambda e: S.thump(1.0, 60), .8),
       'stick': (lambda e: S.clack(1.2, .8), .35), 'door': (lambda e: slide(.8), .35), 'idea': (lambda e: S.ding(.6), .25),
       'whoosh': (lambda e: S.whoosh(.4, .8), .35), 'turn': (lambda e: S.thump(.5, 90), .45), 'land': (lambda e: S.thump(1.0, 70), .7)}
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
