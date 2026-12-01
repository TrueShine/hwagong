"""개와 고양이와 구슬 — a box of painted horn panels: geomungo and gayageum, a quick janggu for the thief, silence while the bead falls, a
splash, daegeum under the water, haegeum and janggu for the quarrel, a jing when the bead comes home; voice and mix → out/mix.wav, cues.json.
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

def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.65):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# 0–4.6 the couple and the bead: geomungo, a long daegeum (평조 D E G A C)
line(.3, 4.6, .6, ['D3', None, 'G3', 'A3', None, 'C4', 'A3', 'G3'], 'geomungo', .4)
S.add(music, G.daegeum('A4', 3.6, v=.4), .9, .22, .25)
# 4.7–8.0 the thief: quick gayageum and janggu (자진모리-ish)
line(4.8, 8.0, .25, ['D4', 'E4', 'G4', 'E4', 'A4', 'G4', 'E4', 'D4'], 'gayageum', .3)
for k in range(13): S.add(music, G.janggu('deong' if k % 3 == 0 else 'deok', .7), 4.8 + k * .25, .2, 0)
# 8.1–11.6 over the river and the bead back: buoyant gayageum, buk on the arrival
line(8.2, 11.6, .4, ['G4', None, 'A4', 'C5', None, 'A4', 'G4', 'E4'], 'gayageum', .32)
S.add(music, G.buk(.8), 10.9, .3, 0)
# 11.6–13.9 swimming home, then silence: "yes!" and the slow fall
line(11.6, 13.8, .5, ['D4', None, 'E4', 'G4', None, 'E4'], 'gayageum', .28)
# 16.1–20.2 under the water: low daegeum
S.add(music, G.daegeum('D4', 4.0, v=.4, slide=[(0, 0), (3.4, -2)]), 16.4, .26, .2)
line(16.4, 20.2, .9, ['A3', None, 'C4', None, 'D4', None], 'geomungo', .3)
# 20.1–24.8 the quarrel: janggu from just before the cut, a scratchy haegeum
for k in range(18): S.add(music, G.janggu('deong' if k % 2 == 0 else 'deok', .8), 20.1 + k * .26, .22, 0)
S.add(music, G.haegeum('A4', 4.0, v=.5, slide=[(0, 0), (1, 2), (2, -1), (3.4, 1)]), 20.7, .22, .25)
# 24.9–26.3 the cat by the river, a breath of silence, then the bead out of the fish
line(24.9, 26.1, .6, ['G3', None, 'A3', None], 'geomungo', .3)
# 27.2– home again: the bead, a jing, the brightest gayageum
line(27.3, 29.8, .4, ['D4', 'G4', 'A4', 'C5', 'A4', 'G4'], 'gayageum', .32)
S.add(music, G.jing(4.5, .55), 29.9, .3, 0)
line(30.0, 34.4, .45, ['D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', None], 'gayageum', .34)
S.add(music, G.daegeum('D5', 4.0, v=.42), 30.2, .22, .25)

def burst(d, lo, hi, tau):
    return S.bp(S.noise(d), lo, hi) * S.env_exp(d, tau)
def glint():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2093, 2637, 3136, 4186]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .07 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def dabs(d, n=6):   # a brush laying paint on the back of the horn
    out = np.zeros(int((d + .3) * SR))
    for k in range(n): c = burst(.12, 800, 3500, .03); s = int(k * d / n * SR); out[s:s + len(c)] += c * (.6 + .4 * (k % 2))
    return S.norm(out)
def steps(d, gap=.2):
    out = np.zeros(int((d + .2) * SR)); t = 0.0
    while t < d: c = S.step(.8); s = int(t * SR); out[s:s + len(c)] += c; t += gap
    return S.norm(out)
def paddle(d):
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 300, 1800) * (.3 + .7 * np.abs(np.sin(2 * np.pi * 1.1 * tt)) ** 3))
def splash():
    d = 1.4; x = burst(d, 250, 4500, .18) + S.lp(S.noise(d), 400) * S.env_exp(d, .08); x[:int(.3 * SR)] += S.thump(1, 60)[:int(.3 * SR)] * .8
    for k in range(6): c = S.pop(.4); s = int((.15 + k * .11) * SR); x[s:s + len(c)] += c[:len(x) - s] * .3
    return S.norm(x)
def bubbles(d):
    out = np.zeros(int((d + .3) * SR))
    for k in range(9): c = S.pop(.5 + .05 * k); s = int(k * d / 9 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def quarrel(e):   # the dog's bark and the cat's hiss take turns, half a cycle of sin(t * 8) each, as the picture does
    d = e['d']; out = np.zeros(int((d + .5) * SR)); t = e['t']; dt = np.pi / 8
    k0 = int(np.ceil(t / dt))
    for k in range(k0, int((t + d) / dt)):
        s = int((k * dt - t) * SR)
        c = S.norm(S.lp(S.brown(.3), 500) * np.sin(np.pi * S.t_(.3) / .3)) if k % 2 == 0 else burst(.34, 3000, 9000, .12)
        out[s:s + len(c)] += c[:len(out) - s] * (1 if k % 2 == 0 else .6)
    return S.norm(out)
SFX = {'glint': (lambda e: glint(), .3), 'title': (lambda e: glint(), .18), 'paint': (lambda e: dabs(e['d']), .14), 'glide': (lambda e: S.whoosh(.7, .6), .12),
       'gone': (lambda e: S.whoosh(.5, 1), .3), 'run': (lambda e: steps(e['d']), .25), 'swim': (lambda e: paddle(e['d']), .25), 'hop': (lambda e: S.pop(1), .3),
       'slip': (lambda e: S.ding(.6), .18), 'splash': (lambda e: splash(), .75), 'bubbles': (lambda e: bubbles(e['d']), .25), 'gulp': (lambda e: S.thump(1, 110), .45),
       'quarrel': (quarrel, .32), 'pop': (lambda e: S.pop(1), .5), 'home': (lambda e: glint(), .4)}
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
