"""도깨비 방망이 — score, cartoon sound effects, voice and mix → out/mix.wav, cues.json."""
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
rng = np.random.default_rng(21)

def groove(a, b, bpm, melody, gain=.42, kkw=True):
    """a bright 90s-cartoon groove in gugak: janggu jajinmori-ish, kkwaenggwari on the beat, gayageum tune on top"""
    beat = 60 / bpm; t = a; i = 0
    while t < b - 1e-6:
        S.add(music, G.janggu(['deong', 'deok', 'kung', 'deok'][i % 4]), t, .32, .1)
        if kkw and i % 2 == 0: S.add(music, G.kkwaenggwari(.7), t, .14, -.3)
        p = melody[i % len(melody)]
        if p: S.add(music, K.pluck('gayageum', p, beat * .9, vel=.7), t, gain, -.2)
        t += beat; i += 1

HAPPY = ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4', 'G4', None, 'E5', 'D5']
groove(0, 5, 132, HAPPY)
groove(5, 14, 112, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None])
# night: a sneaky haegeum and daegeum, then the feast dance, cut at the crack
for t0, p, d, sl in [(14.0, 'D5', 1.2, [(0, 0), (1.0, -2)]), (19.8, 'A4', .8, None)]: S.add(music, G.haegeum(p, d, v=.6, slide=sl), t0, .3, .25)
groove(15.2, 22.1, 140, ['D5', 'C5', 'A4', 'C5', 'D5', 'E5', 'D5', 'A4'], .38)
groove(24.0, 27.0, 150, HAPPY, .4)   # the good brother's joy
groove(27.4, 29.3, 140, ['D5', 'C5', 'A4', 'C5'], .34)
S.add(music, G.daegeum('D4', 4.0, v=.5, slide=[(0, 0), (3.5, -2)]), 30.4, .3, .2)   # the dokkaebi turn
groove(35.5, 39, 150, ['A4', 'C5', 'A4', 'G4'], .36)   # they laugh at him
groove(39, 45.6, 132, HAPPY)

def boing():
    tt = S.t_(.45); f = 220 + 260 * np.exp(-tt * 6) * (1 + .4 * np.sin(2 * np.pi * 14 * tt))
    return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 5))
def kkak():
    out = np.zeros(int(.6 * SR))
    for k in range(2):
        tt = S.t_(.16); f = 1400 + 900 * np.sin(np.pi * tt / .16)
        c = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * tt / .16); s = int(k * .24 * SR); out[s:s + len(c)] += c
    return S.norm(S.bp(out, 900, 5000))
def slide_down():
    tt = S.t_(1.2); f = 1400 * np.exp(-tt * 1.6) + 200
    return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, (1.2 - tt) / .2))
def crack():
    return S.norm(S.hp(S.noise(.06), 2000) * S.env_exp(.06, .006) + S.clack(1.2, 1)[:int(.06 * SR)])
def bonk():
    x = np.zeros(int(.8 * SR)); a = S.thump(1.0, 90); x[:len(a)] += a; b = boing(); x[int(.05 * SR):int(.05 * SR) + len(b)] += b * .6; return S.norm(x)
SFX = {'boing': (boing, .45), 'kkak': (kkak, .5), 'pop': (lambda: S.pop(1), .6), 'ttukttak': (lambda: np.r_[G.moktak(), np.zeros(int(.1 * SR)), G.moktak()], .55),
       'coins': (lambda: np.r_[S.ding(.6), S.ding(.5)], .3), 'crack': (crack, .8), 'whoosh': (lambda: S.whoosh(.5, 1), .5), 'bonk': (bonk, .8),
       'laugh': (lambda: G.haegeum('A5', 1.6, v=.7, slide=[(0, 0), (.4, 2), (.8, 0), (1.2, 2), (1.5, -3)], vib=(9, .8)), .3), 'iris': (slide_down, .4),
       'swish': (lambda: S.whoosh(.3, 1), .3)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(), np.float32), e['t'], gain, 0)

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
music *= (rms(voice) / rms(music)) * 10 ** (-9 / 20)
out = music * (1 - .5 * duck)[:, None] + fx * .9 + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
