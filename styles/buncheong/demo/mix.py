"""팥죽할멈과 호랑이 — a buncheong kitchen: geomungo and buk for the tiger, a slow gayageum and haegeum for the crying granny, silence and a jing
for the night, janggu at jajinmori speed for the chain of tricks, a bright gayageum at the end; brush, fire, hops, pop, slip, jab, thud, roll,
heave and splash; voice and mix → out/mix.wav, cues.json.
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
HIT = {e['type']: e['t'] for e in ev if e['type'] in ('pop', 'slip', 'jab', 'thud', 'roll', 'heave', 'splash')}

def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.65, hold=1.5):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * hold, vel=vel), t, gain, pan)
        t += beat; i += 1

# 1. the tiger, too close: low geomungo and the buk
line(.1, 4.4, .6, ['D3', None, 'A2', None, 'D3', 'C3', 'A2', None], 'geomungo', .5)
for tb in (.3, 1.5, 2.7, 3.9): S.add(music, G.buk(.9), tb, .32, -.1)
# 2. the crying granny: slow gayageum in gyemyeonjo, a haegeum that sobs downward; a moktak when each helper lands
line(4.6, 14.4, .6, ['A3', None, 'C4', 'D4', None, 'E4', 'D4', None, 'C4', None, 'A3', None], gain=.36)
S.add(music, G.haegeum('A4', 3.4, v=.5, slide=[(0, 0), (2.6, -3)]), 4.9, .22, .25)
S.add(music, G.haegeum('E4', 2.8, v=.45, slide=[(0, 0), (2.2, -2)]), 8.6, .18, .25)
for e in ev:
    if e['type'] == 'land': S.add(music, G.moktak(.8), e['t'], .3, .15)
# 3. night: silence, then the jing with the roar
S.add(music, G.jing(4.0, .8), 15.2, .34, 0)
# 4. the chain: janggu at jajinmori speed (0.3 s), a quick gayageum on top; a buk on every hit
beat, strokes = .3, ['deong', 'deok', 'kung', 'deok', 'deok', 'kung']
t, i = 18.8, 0
while t < 28.6: S.add(music, G.janggu(strokes[i % 6], .8), t, .3, 0); t += beat; i += 1
line(19.1, 28.6, .3, ['D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', None], gain=.26, hold=1.2)
for k in ('pop', 'slip', 'jab', 'thud', 'roll', 'heave'): S.add(music, G.buk(1.0), HIT[k], .34, -.1)
# 5. the river: the kkwaenggwari with the splash; 6. home: a bright gayageum in pyeongjo
S.add(music, G.kkwaenggwari(1.0), HIT['splash'], .28, .2)
line(31.4, DUR - .4, .45, ['G4', 'A4', 'C5', None, 'D5', 'C5', 'A4', 'G4', None, 'E5', 'D5', None], gain=.36)
S.add(music, G.jing(3.0, .5), DUR - 2.4, .22, 0)

def env(d, a=.05, r=.2): tt = S.t_(d); return np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r)
def swish(d):   # a wide gwiyal brush dragged over clay: bristly noise that swells and dies
    tt = S.t_(d); x = S.bp(S.noise(d), 700, 5200) * np.sin(np.pi * tt / d) ** 1.5 * (.75 + .25 * np.sin(2 * np.pi * 23 * tt)); return S.norm(x)
def scrape(d):   # a nail scratching letters into slip: high, jittery
    tt = S.t_(d); x = S.bp(S.noise(d), 2500, 8000) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 7 * tt))) * env(d, .05, .3); return S.norm(x)
def fire(d):     # a low hearth roar with crackles
    x = S.lp(S.brown(d), 500) * .5; rng = np.random.default_rng(7)
    for tc in rng.uniform(0, d - .1, int(d * 6)): c = S.click(1.2 + rng.random(), .6); s = int(tc * SR); x[s:s + len(c)] += c[:len(x) - s] * .35
    return S.norm(x * env(d, .6, .6))
def wind(d): tt = S.t_(d); return S.norm(S.bp(S.noise(d), 180, 900) * (.6 + .4 * np.sin(2 * np.pi * .4 * tt)) * env(d, .8, .8))
def sweep_tone(f0, f1, d):   # a slide whistle
    tt = S.t_(d); f = f0 * (f1 / f0) ** (tt / d); return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, .02, .15))
def splash():
    d = 1.4; x = S.bp(S.noise(d), 250, 6000) * np.exp(-S.t_(d) * 3.2); x[:int(.3 * SR)] += S.thump(1, 60)[:int(.3 * SR)] * .8; return S.norm(x)
def water(d): tt = S.t_(d); return S.norm(S.bp(S.noise(d), 400, 2500) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 3 * tt))) * env(d, .4, .4))
def spoons():
    out = np.zeros(int(1.4 * SR))
    for k, tc in enumerate((0, .28, .5, .9)): c = S.clack(1.8 + k * .2, .8); s = int(tc * SR); out[s:s + len(c)] += c[:len(out) - s]
    return S.norm(out)
LAND = {'egg': lambda: S.click(1.6, 1), 'awl': lambda: S.ding(.8), 'dung': lambda: S.norm(S.lp(S.noise(.25), 400) * S.env_exp(.25, .05)),
        'millstone': lambda: S.thump(1, 55), 'mat': lambda: S.clack(.8, 1), 'jige': lambda: S.clack(.6, 1)}
SFX = {
    'sweep': (lambda e: swish(e['d'] + .15), .32), 'scrape': (lambda e: scrape(e['d']), .14), 'growl': (lambda e: S.roar(1.6), .4),
    'fire': (lambda e: fire(e['d']), .1), 'land': (lambda e: LAND[e['kind']](), .4), 'wind': (lambda e: wind(e['d']), .14), 'step': (lambda e: S.thump(.7, 48), .45),
    'pop': (lambda e: S.norm(S.pop(1) + np.pad(S.crash(.5), (0, 0))[:len(S.pop(1))] * .3), .55), 'slip': (lambda e: sweep_tone(1500, 380, .55), .25),
    'jab': (lambda e: S.norm(np.concatenate([S.ding(1)[:int(.08 * SR)], sweep_tone(400, 1900, .45)])), .3), 'thud': (lambda e: S.norm(S.thump(1, 52) + S.crash(.4)[:len(S.thump(1, 52))] * .2), .7),
    'roll': (lambda e: S.rumble(.9, .8), .4), 'heave': (lambda e: S.creak(1), .35), 'splash': (lambda e: splash(), .6), 'water': (lambda e: water(e['d']), .16),
    'spoon': (lambda e: spoons(), .3),
}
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
