"""훈민정음 이야기 — a bookcase of letters: gayageum and daegeum over a soft janggu, wood sliding, books set down, pages turning, brush strokes;
voice and mix → out/mix.wav, cues.json.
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

def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.6):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# the shelf fills up: a quick bright gayageum figure on the janggu, then the king's things: daegeum and geomungo, slow
for k in range(6): S.add(music, G.janggu('deong' if k % 3 == 0 else 'deok', .7), k * .75, .3, .1)
line(0.0, 4.4, .375, ['D4', 'E4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4'], gain=.3)
line(4.6, 10.4, .9, ['D3', None, 'A3', None, 'G3', None, 'C4', 'A3'], 'geomungo', .38)
S.add(music, G.daegeum('A4', 3.0, v=.45), 5.0, .24, .25)
S.add(music, G.daegeum('D5', 2.8, v=.45, slide=[(0, -2), (.4, 0)]), 7.9, .24, .25)
# the consonants: a light line that stops before the tongue's line is drawn (silence), and comes back once ㄱ has landed
line(10.8, 15.1, .6, ['G4', None, 'A4', 'C5', None, 'A4', 'G4', None])
line(17.3, 21.8, .6, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None])
# the vowels: haegeum under a gayageum that plucks with each picture
S.add(music, G.haegeum('D4', 4.0, v=.4), 22.3, .18, .25)
line(22.4, 29.0, .55, ['A4', None, 'G4', 'E4', None, 'D4', 'E4', None], gain=.32)
# silence before the end, then a jing and the brightest figure
S.add(music, G.jing(4.5, .55), 29.9, .3, 0)
line(30.0, 34.3, .4, ['D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', None], gain=.34)
S.add(music, G.daegeum('A5', 3.6, v=.4), 30.6, .2, .25)

def slide():
    d = .5; tt = S.t_(d); x = S.bp(S.noise(d), 250, 1800) * np.minimum(1, tt / .15) * np.exp(-tt * 3)
    c = S.clack(.8, .8); x[-len(c):] += c * .6; return S.norm(x)
def page():
    d = .32; tt = S.t_(d); x = S.hp(S.noise(d), 1400) * (np.exp(-((tt - .06) / .04) ** 2) + .7 * np.exp(-((tt - .2) / .06) ** 2)); return S.norm(x)
def brush(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 900, 4200) * np.sin(np.pi * tt / d) ** .7 * (.6 + .4 * np.sin(2 * np.pi * 3 * tt)); return S.norm(x)
def book():
    x = S.thump(1, 90).copy(); c = S.clack(.7); n = min(len(x), len(c)); x[:n] += c[:n] * .3; return S.norm(x)
SFX = {'slide': (lambda e: slide(), .28), 'book': (lambda e: book(), .3),
       'glide': (lambda e: S.whoosh(1.0, .6), .1), 'lift': (lambda e: S.click(.6), .22), 'page': (lambda e: page(), .3),
       'paint': (lambda e: brush(e['d']), .12), 'tongue': (lambda e: S.pop(.6), .12), 'stroke': (lambda e: brush(e['d']), .2),
       'land': (lambda e: S.ding(), .2), 'dot': (lambda e: S.pop(), .14), 'title': (lambda e: S.ding(.8), .14)}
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
