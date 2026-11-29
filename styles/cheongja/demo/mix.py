"""은혜 갚은 까치 — a celadon vase that turns: gayageum by day, daegeum and haegeum at night, a silence, three temple bells with their
slow beating (맥놀이), a tender daegeum at dawn; carving, snake, wings, chicks, the pot turning; voice and mix → out/mix.wav, cues.json.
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

def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.65, hold=1.5):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * hold, vel=vel), t, gain, pan)
        t += beat; i += 1

# 1. day: gayageum in pyeongjo; a low geomungo under the climbing snake; brighter when the stick goes up
line(.2, 6.2, .6, ['D4', None, 'E4', 'G4', None, 'A4', 'G4', None], gain=.34)
line(.4, 6.2, 1.2, ['D3', 'A2', 'C3', 'A2'], 'geomungo', .42, .1)
line(6.2, 8.9, .3, ['G4', 'A4', 'C5', 'D5', 'C5', 'A4'], gain=.3)
# 2. night: a soft jing as the back of the vase comes round, daegeum low and long, the haegeum sliding down for the snake
S.add(music, G.jing(4.0, .5), 9.8, .24, 0)
S.add(music, G.daegeum('D4', 4.0, v=.4), 10.2, .24, .25)
S.add(music, G.haegeum('A3', 3.4, v=.5, slide=[(0, 0), (2.8, -3)]), 11.0, .22, -.25)
S.add(music, G.daegeum('C4', 3.0, v=.4, slide=[(0, 0), (2.4, -2)]), 14.6, .22, .25)
# 3. silence from 17.8 until the first bell (the bells are in the effects)
# 4. dawn: a slow daegeum in gyemyeonjo, a sparse gayageum
S.add(music, G.daegeum('A4', 2.6, v=.4, slide=[(0, 0), (2.0, -2)]), 24.4, .22, .25)
S.add(music, G.daegeum('E4', 2.4, v=.38), 27.0, .2, .25)
line(24.8, 29.0, .8, ['A3', None, 'C4', None, 'D4', None, 'C4', None], gain=.3)
# 5. the front again: pyeongjo, brighter; a daegeum on top
line(29.6, DUR - .6, .5, ['G4', 'A4', 'C5', None, 'D5', 'C5', 'A4', None], gain=.32)
S.add(music, G.daegeum('D5', 3.4, v=.4), 30.4, .2, .25)

def env(d, a=.05, r=.2): tt = S.t_(d); return np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r)
def temple_bell(d=7.0, f0=78.0):   # a big bronze bell: inharmonic partials with long decays, the low hum beating slowly (맥놀이), a dull strike
    tt = S.t_(d); x = np.zeros_like(tt)
    for r, a, tau in [(.5, 1.0, 5.0), (1.0, .8, 4.0), (1.19, .45, 3.0), (1.5, .32, 2.4), (2.0, .4, 1.8), (2.52, .22, 1.3), (2.66, .18, 1.1), (3.01, .16, .9), (4.1, .1, .5)]:
        x += a * np.sin(2 * np.pi * f0 * r * tt + r) * np.exp(-tt / tau)
    x *= 1 + .38 * np.sin(2 * np.pi * .5 * tt)
    th = S.thump(1, 60); x[:len(th)] += th[:len(x)] * .6
    return S.norm(x * np.minimum(1, tt / .004))
def scrape(d):   # a tool cutting lines into leather-hard clay
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 1800, 6500) * (.45 + .55 * np.abs(np.sin(2 * np.pi * 5 * tt))) * env(d, .05, .3))
def slither(d): tt = S.t_(d); return S.norm(S.bp(S.noise(d), 350, 2200) * (.6 + .4 * np.sin(2 * np.pi * 1.3 * tt)) * env(d, .4, .4))
def chirps(d, f=3400, rate=5.0, seed=3):   # little high calls, unevenly spaced
    out = np.zeros(int(d * SR)); rng = np.random.default_rng(seed); t = 0.0
    while t < d - .2:
        n = int(.07 * SR); tt = np.arange(n) / SR; fr = f * (1 + .25 * tt / .07) * (1 + .05 * rng.random())
        c = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tt / .07); s = int(t * SR); out[s:s + n] += c[:len(out) - s]; t += (.5 + rng.random()) / rate
    return S.norm(out)
def wings(d): tt = S.t_(d); return S.norm(S.bp(S.noise(d), 400, 2500) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 6 * tt))) * np.sin(np.pi * tt / d))
def wind(d): tt = S.t_(d); return S.norm(S.bp(S.noise(d), 180, 900) * (.6 + .4 * np.sin(2 * np.pi * .3 * tt)) * env(d, 1.0, 1.0))
def steps(d, gap):
    out = np.zeros(int((d + .4) * SR)); t = 0.0
    while t < d: c = S.step(.7); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += gap
    return S.norm(out)
def turn(d):   # the pot turning on its stand: a low ceramic rumble, a clear tink as it settles
    x = S.lp(S.brown(d), 300) * np.sin(np.pi * S.t_(d) / d) * .7; c = S.ding(.6); s = int((d - .15) * SR); x = np.pad(x, (0, len(c))); x[s:s + len(c)] += c * .5
    return S.norm(x)
def glint():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2349, 2960, 3520, 4699]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .07 * SR); out[s:s + len(c)] += c
    return S.norm(out)
SFX = {'carve': (lambda e: scrape(e['d']), .12), 'slither': (lambda e: slither(e['d']), .2), 'chirp': (lambda e: chirps(e['d']), .1),
       'steps': (lambda e: steps(e['d'], e['gap']), .35), 'swish': (lambda e: S.whoosh(.4), .4), 'wings': (lambda e: wings(e['d']), .26),
       'turn': (lambda e: turn(e['d']), .4), 'wind': (lambda e: wind(e['d']), .12), 'bell': (lambda e: temple_bell(), .85),
       'morning': (lambda e: chirps(e['d'], 2600, 2.0, 9), .08), 'glint': (lambda e: glint(), .22)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)
S.add(fx, np.asarray(temple_bell(4.0), np.float32), DUR - 2.0, .16, 0)   # far away, the bell once more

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
