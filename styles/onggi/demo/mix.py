"""바닷물이 짠 이유 — a jangdokdae of jars: gayageum and janggu for the magic millstone, haegeum and buk for the thief, a gayageum figure that
speeds up as the salt piles, silence, jing and geomungo as the boat sinks, daegeum on the sea floor, silence, jing and gayageum to close.
Sound: a finger wiping wet glaze, jars turning on stone, the millstone grinding, rice and salt pouring, the sea, a boat's creak, the sinking.
Voice and mix → out/mix.wav, cues.json. python mix.py [--lang ja]: a dubbed mix from voice/ja/ → out/mix.ja.wav (cues.json stays Korean)."""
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

def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.65, accel=1.0):
    t, i = a, 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat * (accel ** i); i += 1

# 1 the magic millstone: gayageum with janggu (deong on the first beat, deok on the third)
line(.2, 8.3, .55, ['D4', 'G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'G4'])
for k in range(0, 14, 2): S.add(music, G.janggu('deong' if k % 4 == 0 else 'deok', .8), .2 + k * .55, .3, .1)
S.add(music, G.daegeum('A4', 2.4, v=.5), 5.6, .26, .25)                                   # rice comes out
# 2 the thief: short haegeum notes and buk, quick
for k, p in enumerate(['A4', None, 'C5', 'A4', None, 'G4', 'E4', None] * 3):
    if p: S.add(music, G.haegeum(p, .24, v=.55), 8.5 + k * .35, .22, .2)
for k in range(10): S.add(music, G.buk(.6), 8.5 + k * .7, .26, -.1)
S.add(music, G.haegeum('D5', 1.8, v=.5, slide=[(0, -3), (.4, 0)]), 12.8, .2, .2)         # "salt, come out!"
# 3 the salt piles up: a gayageum figure that keeps getting faster, then breaks off at 20.6
line(15.2, 20.6, .4, ['D4', 'E4', 'G4', 'A4', 'G4', 'A4', 'C5', 'A4'], gain=.38, accel=.985)
for k in range(9): S.add(music, G.janggu('deok', .6), 15.2 + k * .6, .2, .1)
# (silence 20.6–23.4) 4 the boat sinks: jing and a falling geomungo
S.add(music, G.jing(5.0, .8), 23.45, .4, 0)
for k, p in enumerate(['A2', 'G2', 'E2', 'D2']): S.add(music, K.pluck('geomungo', p, 2.0, vel=.7), 23.6 + k * .8, .4, -.1)
# 5 the sea floor: a slow daegeum, a few soft gayageum notes
S.add(music, G.daegeum('D4', 3.2, v=.4, slide=[(0, 0), (2.6, -2)]), 26.4, .22, .25)
for k, p in enumerate(['A4', 'D5', 'C5']): S.add(music, K.pluck('gayageum', p, 1.6, vel=.4), 26.8 + k * .8, .26, -.2)
# (silence 29.4–30.8) 6 the end: jing, the brightest gayageum run, daegeum, a last deong
S.add(music, G.jing(4.5, .6), 30.85, .32, 0)
line(30.9, 32.7, .25, ['D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'], gain=.36)
S.add(music, K.strum('gayageum', ['D4', 'A4', 'D5'], 2.2, vel=.6), 32.7, .34, -.1)
S.add(music, G.daegeum('D5', 2.6, v=.42), 31.2, .22, .25)
S.add(music, G.janggu('deong', .9), 33.6, .3, .1)

def bumps(d, every, w):   # an envelope of soft swells, one per stroke
    tt = S.t_(d); e = np.zeros_like(tt); t = 0.0
    while t < d: e += np.exp(-((tt - t - w / 2) / (w / 3)) ** 2); t += every * (.8 + .4 * R.random())
    return np.minimum(e, 1)
def wipe(d): return S.norm(S.bp(S.noise(d), 700, 3200) * bumps(d, .34, .3))                 # a finger through wet glaze
def turn(d): tt = S.t_(d); return S.norm(S.lp(S.brown(d), 180) * (.7 + .3 * np.sin(2 * np.pi * 1.3 * tt)) * np.sin(np.pi * tt / d))
def grind(d):
    tt = S.t_(d); low = S.lp(S.brown(d), 380) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 1.6 * tt)))
    grit = S.bp(S.noise(d), 2000, 5000) * (R.random(len(tt)) > .97); return S.norm(low + grit * .4) * np.minimum(1, np.minimum(tt / .2, (d - tt) / .3))
def grains(d, lo, hi, rise=False):   # many small ticks (rice, salt), denser as it goes when rise
    tt = S.t_(d); dens = np.linspace(.3, 1, len(tt)) if rise else np.ones(len(tt))
    x = S.bp(S.noise(d), lo, hi) * (R.random(len(tt)) > 1 - .02 * dens) * 3 + S.bp(S.noise(d), lo, hi) * .15 * dens
    return S.norm(x) * np.minimum(1, np.minimum(tt / .15, (d - tt) / .3))
def run(d):
    out = np.zeros(int((d + .1) * SR)); t = 0.0
    while t < d: c = S.step(.8); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .19
    return out
def sea(d): tt = S.t_(d); return S.norm(S.lp(S.noise(d), 900) * (.5 + .5 * np.sin(2 * np.pi * .3 * tt) ** 2) * np.minimum(1, np.minimum(tt / 1, (d - tt) / 1)))
def sink():
    d = 1.8; tt = S.t_(d); f = 130 * np.exp(-tt * 1.2) + 40
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.6) + S.lp(S.brown(d), 300) * np.exp(-tt * 2) * .6
    return S.norm(x + np.pad(S.thump(.8, 60), (0, len(x)))[:len(x)] * .5)
def bubbles(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.pop(.6 + .4 * R.random()); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s] * (1 - t / d); t += .08 + R.random() * .25
    return out
def under(d): tt = S.t_(d); return S.norm(S.lp(S.brown(d), 140)) * np.minimum(1, np.minimum(tt / .8, (d - tt) / .8))
def tok():   # a knuckle on an onggi jar: a short, woody, ringing knock
    d = 1.2; tt = S.t_(d); x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / tau) for f, a, tau in [(420, 1, .25), (1130, .45, .12), (2210, .2, .06)])
    return S.norm(x + S.bp(S.noise(d), 800, 3000) * np.exp(-tt / .01) * .4)
SFX = {'wipe': (lambda e: wipe(e['d']), .16), 'turn': (lambda e: turn(e['d']), .2), 'glide': (lambda e: S.whoosh(e['d'] * .8, 1), .26),
       'grind': (lambda e: grind(e['d']), .26), 'rice': (lambda e: grains(e['d'], 2500, 7000), .14), 'run': (lambda e: run(e['d']), .22),
       'sea': (lambda e: sea(e['d']), .14), 'creak': (lambda e: S.creak(1), .3), 'salt': (lambda e: grains(e['d'], 3500, 9000, True), .16),
       'sink': (lambda e: sink(), .6), 'bubbles': (lambda e: bubbles(e['d']), .2), 'under': (lambda e: under(e['d']), .3), 'title': (lambda e: tok(), .4)}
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
