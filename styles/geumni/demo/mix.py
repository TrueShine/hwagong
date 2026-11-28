"""바리공주 — a gold-ink sutra page: geomungo and daegeum, haegeum at the sickbed, buk on the river of the dead, a wood block for nine years;
brush scratches, page folds, water, the staff, chimes; voice and mix → out/mix.wav, cues.json.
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

def line(a, b, beat, notes, inst='geomungo', gain=.4, pan=-.2, vel=.65):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# the river: geomungo and a long daegeum under the gold lines drawing themselves
line(.4, 5.0, .75, ['D3', None, 'G3', 'A3', None, 'C4', 'A3', None])
S.add(music, G.daegeum('A4', 4.0, v=.4), 1.0, .24, .25)
# the sickbed: a slow haegeum, sparse geomungo
line(5.4, 12.2, .9, ['A2', None, 'D3', None, 'E3', 'D3', None, None], gain=.34)
S.add(music, G.haegeum('E4', 3.4, v=.5, slide=[(0, 0), (2.8, -2)]), 5.6, .24, .25)
S.add(music, G.haegeum('D4', 2.8, v=.5), 9.2, .22, .25)
# the river of the dead: the buk drives the boat, then stops dead (silence 15.2–16.0)
for k in range(6): S.add(music, G.buk(.9 if k % 3 == 0 else .55), 12.45 + k * .45, .3, -.1)
line(12.4, 15.2, .45, ['D3', None, 'D3', 'F3', None, 'D3'], gain=.3, vel=.7)
# Mujangseung: big drum, a low haegeum sliding down, slow drum beats
S.add(music, G.haegeum('A3', 3.6, v=.6, slide=[(0, 0), (3.2, -3)]), 16.4, .26, .25)
for k in range(3): S.add(music, G.buk(.6), 17.4 + k * 1.0, .26, -.1)
# nine years: a daegeum over the wood block (the ticks are sound events)
S.add(music, G.daegeum('C5', 2.8, v=.4), 20.8, .22, .25)
S.add(music, G.daegeum('D5', 1.6, v=.42), 23.4, .24, .25)
# (silence 24.6–25.4) the revival: the gayageum brightens and climbs
line(25.8, 29.6, .3, ['D4', 'E4', 'G4', 'A4', 'C5', 'A4', 'D5', 'C5'], 'gayageum', .34, vel=.6)
S.add(music, G.daegeum('D5', 2.6, v=.45), 27.2, .24, .25)
# the goddess: gayageum and daegeum together, the geomungo closes
line(30.0, 33.4, .5, ['D4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4'], 'gayageum', .34)
S.add(music, G.daegeum('A4', 3.4, v=.42), 30.2, .24, .25)
S.add(music, K.pluck('geomungo', 'D3', 2.0, vel=.7), 33.0, .4, -.2)

def chime(fs, d=1.2, gap=.07):
    out = np.zeros(int((d + gap * len(fs)) * SR))
    for k, f in enumerate(fs): tt = S.t_(d); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 4); s = int(k * gap * SR); out[s:s + len(c)] += c
    return S.norm(out)
def draw(d):   # a fine brush scratching gold onto paper: short soft strokes
    out = np.zeros(int((d + .3) * SR)); R = np.random.default_rng(7); t = 0.0
    while t < d:
        l = .12 + R.random() * .2; x = S.bp(S.noise(l), 2500, 7000) * np.sin(np.pi * S.t_(l) / l) ** 2; s = int(t * SR); out[s:s + len(x)] += x * (.5 + R.random() * .5); t += l * .7
    return S.norm(out)
def fold():   # a stiff folded page turning over
    d = .9; x = S.bp(S.noise(d), 400, 3000) * np.sin(np.pi * S.t_(d) / d) ** 3; c = S.clack(.6, .5); x[int(.62 * SR):int(.62 * SR) + len(c)] += c[:len(x) - int(.62 * SR)] * .4; return S.norm(x)
def water(d):
    tt = S.t_(d); x = S.lp(S.brown(d), 900) * np.minimum(1, tt / .6) * np.minimum(1, (d - tt) / .3) * (.7 + .3 * np.sin(2 * np.pi * .8 * tt)); return S.norm(x)
def staff():
    x = np.zeros(int(2.0 * SR)); b = G.buk(1.0); x[:len(b)] += b; t = S.thump(1.0, 55); x[:len(t)] += t * .8; c = chime([1568, 2093, 1760], .9, .03); x[int(.02 * SR):int(.02 * SR) + len(c)] += c * .25; return S.norm(x)
SFX = {'jing': (lambda e: G.jing(5.0, .7), .3), 'draw': (lambda e: draw(e['d']), .16), 'fold': (lambda e: fold(), .28), 'water': (lambda e: water(e['d']), .3),
       'staff': (lambda e: staff(), .6), 'tick': (lambda e: G.moktak(.8), .35), 'glint': (lambda e: chime([2093, 2637, 3136, 4186]), .22),
       'sprinkle': (lambda e: chime([3136, 3520, 2637, 3951, 3136, 4186], .8, .09), .22), 'bloom': (lambda e: chime([[1175, 1319, 1568, 1760, 2093][e['i']] * 2], 1.4), .2)}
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
