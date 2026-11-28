"""호랑이와 곶감 — a small shadow-puppet stage: score, winter wind, paper sounds, voice and mix → out/mix.wav, cues.json."""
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
LANG = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else None   # a dubbed mix (--lang ja): voice/ja/ → out/mix.ja.wav; cues.json stays Korean
VDIR = os.path.join(HERE, 'voice', *([LANG] if LANG else []))
VDUR = json.load(open(os.path.join(VDIR, 'dur.json'), encoding='utf-8'))
N = int((DUR + 1.5) * SR)
music, fx, voice = (np.zeros((N, 2), np.float32) for _ in range(3))
rng = np.random.default_rng(31)

def tune(a, b, beat, notes, gain=.4, pan=-.2):
    """one gayageum, plucked slowly, as at a small puppet stage"""
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck('gayageum', p, beat * 1.6, vel=.6), t, gain, pan)
        t += beat; i += 1

NIGHT = ['D4', None, 'E4', 'G4', None, 'A4', 'G4', None, 'E4', 'D4', None, None]
tune(0, 6, .62, NIGHT)
tune(6.6, 16.4, .7, ['A3', None, 'C4', 'D4', None, None, 'C4', 'A3', None, None])
for t0, p, d in [(.4, 'D4', 4.6), (6.2, 'A3', 5.0), (17.6, 'D4', 3.0), (20.6, 'C4', 3.4)]: S.add(music, G.daegeum(p, d, v=.45), t0, .26, .25)
S.add(music, G.daegeum('A3', 2.4, v=.4, slide=[(0, 0), (2.0, -3)]), 24.0, .26, .2)   # the light goes out
# the thief creeps: a few dry janggu taps and a sneaky haegeum
for k in range(9): S.add(music, G.janggu('deok' if k % 2 else 'kung', .5), 25.8 + k * .62, .16, -.1)
S.add(music, G.haegeum('E4', 1.2, v=.45, slide=[(0, 0), (.9, 2)]), 28.6, .2, .3)
# the run: janggu jajinmori and a quick gayageum, then the calm close
beat = 60 / 150; t = 33.0; i = 0
while t < 45.0:
    S.add(music, G.janggu(['deong', 'deok', 'kung', 'deok'][i % 4]), t, .3, .1)
    p = ['D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', None][i % 8]
    if p: S.add(music, K.pluck('gayageum', p, beat * .9, vel=.7), t, .34, -.2)
    t += beat; i += 1
tune(44.6, 49.4, .6, ['D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', None])
S.add(music, G.daegeum('D4', 4.4, v=.4), 45.0, .24, .2)

def rustle(d=.35):
    """paper sliding: band-passed noise with little crinkles"""
    n = S.noise(d); crk = (rng.random(len(n)) < 60 / SR).astype(float); crk = np.convolve(crk, np.hanning(int(.004 * SR)), 'same')
    env = np.sin(np.pi * S.t_(d) / d)
    return S.norm(S.bp(n * (.3 + 2 * crk), 1500, 7000) * env)
def wind(d):
    x = S.lp(S.brown(d), 500); lfo = .55 + .45 * np.sin(2 * np.pi * S.t_(d) / 7.3) * np.sin(2 * np.pi * S.t_(d) / 3.1)
    return S.norm(x * lfo)
def cry(d):
    """the baby's wail on a haegeum: 'ang—, ang—' rising and falling"""
    out = np.zeros(int((d + 1) * SR)); t = 0.0; k = 0
    while t < d - .6:
        w = G.haegeum(['A5', 'B5', 'A5', 'G5'][k % 4], .75, v=.6, slide=[(0, 0), (.25, 1), (.6, -4)], vib=(7, .6)); s = int(t * SR)
        out[s:s + len(w)] += w[:len(out) - s]; t += .95 + .1 * (k % 3); k += 1
    return S.norm(out[:int(d * SR)])
def shiver():
    d = 1.4; x = S.lp(S.noise(d), 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 26 * S.t_(d)))) * np.exp(-S.t_(d) * 1.2)
    return S.norm(x)
def gallop(d):
    out = np.zeros(int((d + .5) * SR)); t = 0.0; k = 0
    while t < d:
        x = S.lp(S.noise(.09), 420) * S.env_exp(.09, .022) * (.7 if k % 2 else 1)   # paws on snow: soft, low
        s = int(t * SR); out[s:s + len(x)] += x[:len(out) - s] * (1 - .6 * t / d); t += .19; k += 1
    return S.norm(out[:int(d * SR)])
SFX = {'rustle': (lambda e: rustle(.4), .35), 'swipe': (lambda e: rustle(1.0), .45), 'growl': (lambda e: S.roar(1.1, .7), .3),
       'cry': (lambda e: cry(e['d']), .34), 'hush': (lambda e: K.pluck('gayageum', 'D5', 1.2, vel=.5), .3), 'shiver': (lambda e: shiver(), .3),
       'puff': (lambda e: S.whoosh(.5, .5), .25), 'creak': (lambda e: S.creak(), .35), 'whoosh': (lambda e: S.whoosh(.5, 1), .5),
       'thump': (lambda e: S.thump(1.0, 70), .8), 'gallop': (lambda e: gallop(e['d']), .3), 'wind': (lambda e: wind(e['d']), .16)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)

cues = []
starts = [e for e in ev if e['type'] == 'voice']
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
