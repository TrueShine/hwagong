"""용이 된 이무기 — one wet sheet: geomungo and daegeum over still water, a drip for every hundred years, a jing and a quickening buk for the
storm, a held silence, a haegeum climbing with the serpent, a big jing and bright gayageum for the dragon; water drops, the wet spreading,
wind, thunder, rain, the rush of the rise, dry-brush flicks; voice and mix → out/mix.wav, cues.json.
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
T_RISE = next(e['t'] for e in ev if e['type'] == 'rise'); T_TAKE = [e['t'] for e in ev if e['type'] == 'glint'][1]   # from events.json (timeline.js)
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))}
LANG = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else None
VDIR = os.path.join(HERE, 'voice', *([LANG] if LANG else []))
VDUR = json.load(open(os.path.join(VDIR, 'dur.json'), encoding='utf-8'))
N = int((DUR + 1.5) * SR)
music, fx, voice = (np.zeros((N, 2), np.float32) for _ in range(3))

def line(a, b, beat, notes, inst='geomungo', gain=.38, pan=-.2, vel=.62):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1
def drums(a, b, gap0, gap1, gain=.3):   # a buk that quickens from one gap to another
    t = a
    while t < b: S.add(music, G.buk(.8), t, gain, -.05); t += gap0 + (gap1 - gap0) * (t - a) / (b - a)

# the drop and the pool: one low geomungo note as it lands, a long daegeum breath, then a slow line while the years dry round the pool
S.add(music, K.pluck('geomungo', 'D2', 3.0, vel=.8), .28, .5, -.1)
S.add(music, G.daegeum('A4', 4.0, v=.4, slide=[(0, -2), (.5, 0)]), .9, .24, .25)
line(4.8, 10.2, .75, ['D3', None, 'A3', None, 'G3', None, 'C4', 'A3'])
# the two conditions: the pearl (gayageum, a high daegeum), the eyes (a low haegeum)
line(10.6, 16.8, .6, ['A4', None, 'D5', 'C5', None, 'A4', None, None], 'gayageum', .32)
S.add(music, G.daegeum('D5', 2.6, v=.4), 10.9, .22, .25)
S.add(music, G.haegeum('A3', 3.4, v=.45, slide=[(0, 0), (3.0, -1)]), 13.8, .2, .25)
# the storm: a jing, the buk quickening toward the second thunder, then everything stops (silence: only the rain)
S.add(music, G.jing(4.0, .9), 17.0, .42, 0)
drums(17.3, 21.0, .62, .22)
for k in range(8): S.add(music, G.janggu('deok', .6), 17.6 + k * .42, .18, .15)
# the rise breaks the silence: a big jing and a deep buk; the haegeum climbs an octave with the serpent; the buk quickens again; then a breath
S.add(music, G.jing(5.0, 1.0), T_RISE, .45, 0); S.add(music, G.buk(1.0), T_RISE, .45, 0)
S.add(music, G.haegeum('D4', 5.2, v=.55, slide=[(0, 0), (4.8, 12)]), T_RISE + .3, .26, .25)
drums(T_RISE + .6, 27.6, .5, .2, .26)
S.add(music, G.daegeum('A5', 1.8, v=.4), T_TAKE, .2, .2)
# the dragon: the biggest jing, bright gayageum falling and rising, a long daegeum under the title, a last soft jing
S.add(music, G.jing(5.0, 1.0), 28.3, .5, 0)
line(28.3, 30.0, .15, ['D5', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'], 'gayageum', .3, vel=.7)
line(30.0, 33.8, .6, ['D4', 'A4', 'D5', None, 'C5', 'A4', None, None], 'gayageum', .34)
S.add(music, G.daegeum('D5', 3.6, v=.45), 30.2, .24, .25)
S.add(music, G.jing(3.0, .5), 32.6, .22, 0)

def plop(p=1.0):   # a drop of water: a quick falling tone and a tick
    d = .35; tt = S.t_(d); f = 900 * p * np.exp(-tt * 9) + 380 * p; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 14)
    c = S.click(1.6, .6); x[:len(c)] += c[:len(x)] * .3; return S.norm(x)
def spread(d):   # the water taking the ink: a soft hiss that swells and settles
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 2500, 7000) * np.sin(np.pi * tt / d) ** 2)
def glint():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2093, 2637, 3136, 4186]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .07 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def gust(d):
    tt = S.t_(d); return S.norm(S.lp(S.brown(d), 500) * (.5 + .5 * np.sin(2 * np.pi * .4 * tt)) * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.2))
def thunder():
    d = 3.0; x = S.lp(S.brown(d), 260) * np.exp(-S.t_(d) * 1.1); c = S.crash(.8); x[:len(c)] += c[:len(x)] * .5; return S.norm(x)
def rain_noise(d):
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 1500, 7000) * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.0))
def rise(d):   # the rush of the climb: noise in three bands handing over from low to high
    tt = S.t_(d); n = S.noise(d); u = tt / d
    x = S.bp(n, 150, 600) * np.clip(1 - u * 2, 0, 1) + S.bp(n, 500, 2000) * np.sin(np.pi * np.clip(u * 1.4, 0, 1)) + S.bp(n, 1800, 6000) * np.clip(u * 1.6 - .5, 0, 1)
    return S.norm(x * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .5))
def brush(i):   # a dry brush flicked across paper
    d = .22; tt = S.t_(d); return S.norm(S.bp(S.noise(d), 1200 + 300 * (i % 3), 5200) * np.minimum(1, tt / .02) * np.exp(-tt * 14))
SFX = {'plop': (lambda e: plop(), .5), 'spread': (lambda e: spread(e['d']), .14), 'drip': (lambda e: plop(1.2 + .08 * e['i']), .22),
       'glint': (lambda e: glint(), .26), 'gust': (lambda e: gust(e['d']), .4), 'thunder': (lambda e: thunder(), .7),
       'rain': (lambda e: rain_noise(e['d']), .18), 'rise': (lambda e: rise(e['d']), .34), 'brush': (lambda e: brush(e['i']), .3)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, (e.get('i', 0) % 3 - 1) * .2)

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
