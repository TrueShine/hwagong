"""별주부전 — dancheong demo: a palace moan of daegeum and haegeum, a bouncing gayageum at the shore, a gliding haegeum under the sea, buk and
geomungo for the Dragon King, sly plucks for the rabbit's tale, janggu for the escape; brush swishes as the colours are laid, bubbles, splashes,
a boing for every hop. Two silences: before the King speaks, and before the leap. Voice and mix → out/mix.wav, cues.json.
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
R = np.random.default_rng(7)

def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.65, hold=1.5):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * hold, vel=vel), t, gain, pan)
        t += beat; i += 1
def drum(a, b, beat, strokes, gain=.3, pan=.15):
    t = a; i = 0
    while t < b - 1e-6:
        s = strokes[i % len(strokes)]
        if s: S.add(music, G.janggu(s, .8), t, gain, pan)
        t += beat; i += 1

# 1. the palace: the sick King (0–6.4)
S.add(music, G.jing(4.0, .5), 0.05, .26, 0)
S.add(music, G.daegeum('D4', 3.0, v=.4, slide=[(0, 0), (2.6, -2)]), .5, .22, .25)
line(.4, 6.2, .8, ['D3', None, 'A3', None, 'G3', None, 'F3', None], 'geomungo', .34)
S.add(music, G.haegeum('A3', 1.4, v=.5, slide=[(0, 0), (1.2, -5)]), 2.5, .2, -.25)       # a royal groan
S.add(music, G.haegeum('G3', 1.2, v=.45, slide=[(0, 0), (1.0, -4)]), 4.6, .16, -.25)
# 2. the shore: hopping gayageum and a light janggu (6.4–13)
line(6.6, 12.9, .3, ['G4', 'A4', 'C5', None, 'D5', 'C5', 'A4', None], 'gayageum', .34)
drum(6.6, 12.9, .6, ['kung', 'deok', None, 'deok'], .2)
S.add(music, G.daegeum('D5', 1.6, v=.35), 8.0, .14, .3)
# 3. under the sea: a gliding haegeum and falling plucks, then silence (13–15.85)
S.add(music, G.haegeum('D4', 2.6, v=.5, slide=[(0, 0), (2.2, 5)]), 13.1, .22, .2)
line(13.2, 15.8, .4, ['D5', 'C5', 'A4', 'G4', 'E4', 'D4'], 'gayageum', .28, .1, hold=2.2)
# 4. the hall (16.55–27.2): the King's low ostinato, the rabbit's sly plucks, the hurry
line(16.6, 20.4, .6, ['D2', 'A2', 'D3', None], 'geomungo', .4, -.1)
line(20.6, 23.9, .3, ['E5', None, 'D5', None, 'C5', 'A4', None, None], 'gayageum', .3, .2, hold=.8)
line(24.3, 27.0, .3, ['D3', 'D3', 'A3', 'D3', 'C4', 'A3', 'G3', 'A3'], 'geomungo', .34, -.1)
drum(24.3, 27.0, .3, ['deong', None, 'deok', 'deok'], .22)
# 5. the shore again: a run, silence, the leap, the rabbit's dance, the terrapin's sigh, a closing deong (27.2–34.6)
line(27.4, 28.25, .2, ['D4', 'E4', 'G4', 'A4'], 'gayageum', .3)
line(29.5, 32.6, .25, ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4'], 'gayageum', .34)
drum(29.5, 32.6, .5, ['deong', 'deok', 'kung', 'deok'], .22)
S.add(music, G.haegeum('A4', 2.0, v=.5, slide=[(0, 0), (1.8, -7)]), 32.7, .24, .2)        # the terrapin sighs
S.add(music, G.janggu('deong', 1.0), 34.0, .32, 0); S.add(music, G.jing(2.0, .4), 34.0, .2, 0)

def brush(d, lo=900, hi=5000):   # bristles over wood: band noise with a scrubbing wobble
    tt = S.t_(d); x = S.bp(S.noise(d), lo, hi) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 5.5 * tt))) * np.sin(np.pi * tt / d) ** .7; return S.norm(x)
def bubbles(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: p = S.pop(.6 + .4 * R.random()); s = int(t * SR); out[s:s + len(p)] += p[:len(out) - s] * (.4 + .6 * R.random()); t += .12 + R.random() * .35
    return S.norm(out[:int(d * SR)])
def splash():
    d = 1.0; tt = S.t_(d); x = S.lp(S.noise(d), 2500) * np.exp(-tt * 5); th = S.thump(.6, 90); x[:len(th)] += th[:len(x)] * .6; return S.norm(x)
def boing(): return S.norm(K.pluck('gayageum', 'D4', .7, vel=.8, bend=[(0, 0), (.25, 7)]))
def swim(d): tt = S.t_(d); x = S.lp(S.noise(d), 900) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 1.6 * tt))) * np.sin(np.pi * tt / d); return S.norm(x)
def boom(): x = G.buk(1.0); k = G.janggu('kung', .8); y = np.zeros(max(len(x), len(k))); y[:len(x)] += x; y[:len(k)] += k * .6; return S.norm(y)
def shock(): x = G.kkwaenggwari(1.0); d = G.janggu('deok', 1.0); y = np.zeros(max(len(x), len(d))); y[:len(x)] += x; y[:len(d)] += d; return S.norm(y)
def shimmer():
    out = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1568, 2093, 2637, 3136, 4186]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .09 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def title(): return S.norm(K.strum('gayageum', ['D4', 'G4', 'A4', 'D5'], 1.6, vel=.7, spread=.05))
SFX = {'paint': (lambda e: brush(e['d']), .22), 'recoat': (lambda e: brush(.5, 300, 2400), .3), 'title': (lambda e: title(), .3),
       'bubbles': (lambda e: bubbles(e['d']), .22), 'splash': (lambda e: splash(), .4), 'hop': (lambda e: boing(), .35), 'land': (lambda e: S.thump(.8, 80), .45),
       'swim': (lambda e: swim(e['d']), .3), 'boom': (lambda e: boom(), .45), 'shock': (lambda e: shock(), .4), 'tale': (lambda e: shimmer(), .25),
       'word': (lambda e: G.kkwaenggwari(.9), .3)}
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
