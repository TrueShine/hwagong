"""흥부와 놀부 — a woodcut film: pansori drum and gugak score, sawing, coins, a dokkaebi; voice and mix → out/mix.wav, cues.json."""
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
rng = np.random.default_rng(41)

def buk_jangdan(a, b, bpm, pattern, gain=.4):
    """the pansori drum: 'd' a full stroke, 't' a rim tap, '.' rest"""
    beat = 60 / bpm; t = a; i = 0
    while t < b - 1e-6:
        c = pattern[i % len(pattern)]
        if c == 'd': S.add(music, G.buk(1.0), t, gain, -.1)
        elif c == 't': S.add(music, G.janggu('deok', .6), t, gain * .6, .1)
        t += beat; i += 1
def tune(a, b, beat, notes, gain=.38, pan=-.2, inst='gayageum'):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.4, vel=.65), t, gain, pan)
        t += beat; i += 1

buk_jangdan(0, 9.2, 96, 'd.t.d.tt')
S.add(music, G.haegeum('D4', 3.4, v=.5, slide=[(0, 0), (2.6, -2)]), 5.4, .22, .25)   # 놀부's scorn
tune(9.4, 17, .55, ['A4', 'C5', 'D5', None, 'E5', 'D5', 'C5', None])                  # spring
S.add(music, G.daegeum('A4', 3.0, v=.45), 13.6, .24, .2)
tune(17.2, 21.2, .7, ['D4', None, 'G4', 'A4', None, 'C5'])
buk_jangdan(21.4, 25.0, 143, 'd.t.')                                                     # the saw keeps time with the drum
for k, p in enumerate(['D5', 'E5', 'G5', 'A5', 'C6', 'D6']): S.add(music, K.pluck('gayageum', p, .9, vel=.8), 25.1 + k * .09, .4, -.2)   # treasure
tune(26.0, 29.2, .3, ['D5', 'C5', 'A4', 'C5', 'D5', 'E5', 'D5', None], .34)
S.add(music, G.haegeum('A3', 3.0, v=.55, slide=[(0, 0), (.6, 1), (2.4, -3)]), 29.8, .24, .25)   # 놀부's plan
buk_jangdan(33.2, 36.2, 143, 'd.t.')
for k in range(10): S.add(music, G.kkwaenggwari(.8), 36.4 + k * .21, .2, .3)               # the dokkaebi
buk_jangdan(36.4, 42.6, 160, 'ddt.dtt.', .45)
S.add(music, G.daegeum('D4', 3.5, v=.5, slide=[(0, 0), (3.0, -3)]), 38.6, .22, .2)
tune(43.2, 49.6, .62, ['D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', None])
S.add(music, G.daegeum('D4', 4.6, v=.4), 45.0, .24, .2)

def press():
    x = np.zeros(int(.5 * SR)); a = S.thump(.9, 80); x[:len(a)] += a; b = S.clack(.7, .8); x[:len(b)] += b * .5; return S.norm(x)
def roll():
    d = .8; x = S.lp(S.brown(d), 900) * np.sin(np.pi * S.t_(d) / d); crk = S.bp(S.noise(d), 2000, 6000) * (rng.random(int(round(d * SR))) < 40 / SR) * 6
    return S.norm(x + np.convolve(crk, np.hanning(64), 'same'))
def chirp():
    out = np.zeros(int(.5 * SR))
    for k in range(3):
        tt = S.t_(.07); f = 3200 + 1500 * np.sin(np.pi * tt / .07); c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / .07); s = int(k * .11 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def flutter():
    d = 1.0; return S.norm(S.bp(S.noise(d), 600, 3000) * (.5 + .5 * np.sin(2 * np.pi * 18 * S.t_(d))) * np.sin(np.pi * S.t_(d) / d))
def steps(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: x = S.step(.6); s = int(t * SR); out[s:s + len(x)] += x[:len(out) - s]; t += .5
    return S.norm(out[:int(d * SR)])
def saw(d):
    """a two-man saw: rasping noise, loud on each pull and push (about 2.4 strokes a second)"""
    tt = S.t_(d); n = S.bp(S.noise(d), 900, 5200) + .4 * S.bp(S.noise(d), 200, 600)
    env = np.abs(np.sin(2 * np.pi * 1.19 * tt)) ** .6 * (1 + .3 * (rng.random(len(tt)) - .5))
    return S.norm(n * env)
def crack():
    x = np.zeros(int(.7 * SR)); a = S.clack(.6, 1); x[:len(a)] += a; b = S.crash(.6); x[int(.02 * SR):int(.02 * SR) + len(b)] += b[:len(x) - int(.02 * SR)] * .5; return S.norm(x)
def coins():
    out = np.zeros(int(1.6 * SR))
    for k in range(9): d = S.ding(.5 + .5 * rng.random()); s = int((k * .12 + rng.random() * .05) * SR); out[s:s + len(d)] += d[:len(out) - s] * (1 - k / 12)
    return S.norm(out)
def boom():
    x = np.zeros(int(1.0 * SR)); a = S.thump(1.0, 60); x[:len(a)] += a; b = S.crash(.8); x[:len(b)] += b[:len(x)] * .6; return S.norm(x)
def splat():
    out = np.zeros(int(.8 * SR))
    for k in range(6): d = .06 + rng.random() * .06; b = S.lp(S.noise(d), 700) * S.env_exp(d, .02); s = int((k * .1 + rng.random() * .05) * SR); out[s:s + len(b)] += b
    return S.norm(out)
def whack():
    x = np.zeros(int(.5 * SR)); a = S.thump(.9, 90); x[:len(a)] += a; b = S.clack(1.0, .9); x[:len(b)] += b * .6; return S.norm(x)
SFX = {'press': (lambda e: press(), .5), 'roll': (lambda e: roll(), .4), 'chirp': (lambda e: chirp(), .25), 'flutter': (lambda e: flutter(), .25),
       'steps': (lambda e: steps(e['d']), .25), 'saw': (lambda e: saw(e['d']), .3), 'crack': (lambda e: crack(), .6), 'coins': (lambda e: coins(), .35),
       'snap': (lambda e: S.click(1.4, 1), .5), 'boom': (lambda e: boom(), .75), 'splat': (lambda e: splat(), .45), 'whack': (lambda e: whack(), .55)}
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
