"""의좋은 형제 — a patchwork cloth at harvest: gayageum and geomungo, daegeum for the nights, haegeum for the puzzle; needle ticks, straw, steps, crickets.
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

BEAT = 60 / 84   # a slow gutgeori-like four
def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.62):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.5, vel=vel), t, gain, pan)
        t += beat; i += 1

S.add(music, G.jing(4.0, .6), 0.0, .3, 0)                                                    # the bundle opens
line(.9, 3.5, BEAT / 4, ['G4', 'A4', 'C5', 'A4', 'D5', 'C5', 'A4', 'G4'], gain=.24, vel=.5)  # quick little notes while the pieces are sewn on
line(3.6, 7.8, BEAT, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None])                      # harvest
for k in range(5): S.add(music, G.janggu('deong' if k % 2 == 0 else 'deok', .5), 3.6 + k * BEAT * 2, .14, .1)
S.add(music, G.daegeum('A4', 2.6, v=.4), 8.2, .2, .25)                                       # the elder's worry
S.add(music, G.daegeum('C5', 2.4, v=.4), 11.2, .2, .25)                                      # the younger's
S.add(music, G.daegeum('D4', 5.0, v=.45, slide=[(0, -2), (.5, 0)]), 13.4, .24, .25)          # night falls
line(14.6, 19.4, BEAT / 2, ['D4', None, 'G4', None, 'A4', 'G4', None, 'E4'], 'geomungo', .3, vel=.55)   # creeping back and forth
for k in range(7): S.add(music, G.janggu(['kung', 'deok', 'giduk'][k % 3], .35), 14.6 + k * BEAT, .12, .1)
S.add(music, G.haegeum('A4', 1.2, v=.5, slide=[(0, 0), (.9, 3)]), 20.8, .22, .25)           # puzzled
S.add(music, G.haegeum('C5', 1.0, v=.5, slide=[(0, 0), (.8, -2)]), 21.8, .22, .25)
S.add(music, G.daegeum('G4', 3.4, v=.42), 22.5, .22, .25)                                    # the second night
line(24.2, 25.7, BEAT / 2, ['D4', 'E4', 'G4', 'A4'], gain=.3, vel=.5)                       # closer and closer, then the hush
line(28.6, 32.4, BEAT / 2, ['D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', 'E5'], gain=.34, vel=.65)   # the hug: brightest
S.add(music, G.daegeum('D5', 3.6, v=.45), 28.8, .24, .25)
line(32.4, 34.0, BEAT, ['G4', 'D4'], 'geomungo', .32)
S.add(music, G.jing(3.0, .5), 33.9, .26, 0)                                                  # the knot

def rustle(d, lo=800, hi=6000):
    tt = S.t_(d); x = S.bp(S.noise(d), lo, hi) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 3.1 * tt))) * np.sin(np.pi * tt / d); return S.norm(x)
def stitches(d):   # the needle through cloth, a soft tick every 0.17 s with a little thread pulled after it
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d:
        c = S.click(1.6, .6); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s] * .8
        p = rustle(.09, 2500, 9000) * .25; s2 = int((t + .04) * SR); out[s2:s2 + len(p)] += p[:len(out) - s2]; t += .17
    return S.norm(out[:int(d * SR)])
def straw():
    x = rustle(.35, 1200, 7000); th = S.thump(.6, 90); x[:len(th)] += th[:len(x)] * .6; return S.norm(x)
def steps(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.step(.6); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .29
    return S.norm(out[:int(d * SR)])
def crickets(d):
    tt = S.t_(d); chirp = (np.sin(2 * np.pi * 26 * tt) > .6) * (np.sin(2 * np.pi * .9 * tt) > -.2)
    x = np.sin(2 * np.pi * 4300 * tt) * chirp * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.0); return S.norm(S.lp(x, 6000))
def glint():
    out = np.zeros(int(1.2 * SR))
    for k, f in enumerate([1568, 2093, 2637]): tt = S.t_(.9); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .08 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def bump():
    x = straw(); th = S.thump(1.0, 70); x[:len(th)] += th[:len(x)]; return S.norm(x)
def knot():
    x = rustle(.4, 600, 4000); th = S.thump(.7, 110); s = int(.25 * SR); x[s:s + len(th)] += th[:len(x) - s]; return S.norm(x)
SFX = {'untie': (lambda e: rustle(.35, 600, 4000), .3), 'cloth': (lambda e: rustle(e['d'], 500, 5000), .3), 'stitch': (lambda e: stitches(e['d']), .22),
       'straw': (lambda e: straw(), .34), 'lift': (lambda e: rustle(.3, 1200, 7000), .28), 'steps': (lambda e: steps(e['d']), .26),
       'crickets': (lambda e: crickets(e['d']), .05), 'glint': (lambda e: glint(), .2), 'bump': (lambda e: bump(), .5), 'knot': (lambda e: knot(), .4)}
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
