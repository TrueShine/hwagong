"""젊어지는 샘물 — a slow gayageum, a daegeum at the spring, janggu speeding up for the greedy neighbour, a silence before the baby's cry,
geomungo to close; cloth folding, thread pulling, water, gulps; voice and mix → out/mix.wav, cues.json.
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
R = np.random.default_rng(7)   # seeded: the same mix every build

def line(a, b, beat, notes, inst='gayageum', gain=.36, pan=-.2, vel=.6):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# ── the score ──
S.add(music, G.jing(4.0, .55), .3, .3, 0)                                                     # the bundle opens
line(1.2, 5.4, .6, ['D4', None, 'E4', 'G4', None, 'A4', 'G4', None])                          # the mountain path
S.add(music, G.daegeum('A4', 3.6, v=.42), 6.3, .24, .25)                                       # at the spring
line(6.4, 8.4, .9, ['D4', None, 'A3', None], 'geomungo', .32)
for t0 in (8.5, 13.9):                                                                          # young again: the gayageum sweeps up
    for k, p in enumerate(['D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5']): S.add(music, K.pluck('gayageum', p, .9, vel=.55), t0 + k * .1, .3, .1)
line(10.0, 11.6, .6, ['G4', 'A4', 'D5', None], gain=.3)
line(12.4, 15.2, .6, ['D4', None, 'G4', 'A4', None, 'G4'], gain=.3)
S.add(music, G.daegeum('D5', 2.2, v=.36), 15.0, .2, .25)
t, b = 15.4, .55                                                                                # the greedy neighbour: the janggu speeds up
while t < 21.3:
    S.add(music, G.janggu('deong' if int((t - 15.4) / b) % 4 == 0 else 'deok', .7), t, .26, -.1); t += b; b = max(.28, b * .965)
S.add(music, G.haegeum('A4', 1.4, v=.5, slide=[(0, 0), (1.2, -12)]), 21.4, .26, .2)            # he shrinks; then a beat of silence
line(23.4, 25.0, .8, ['A3', None, 'D4', None], 'geomungo', .26)
line(25.9, 29.3, .7, ['D4', None, 'E4', 'G4', None, 'A4', 'G4', 'E4'], 'geomungo', .34)        # wrapped and carried home
S.add(music, G.daegeum('G4', 3.0, v=.4), 26.4, .22, .25)
S.add(music, G.jing(4.5, .55), 30.6, .3, 0)                                                     # tied up again
line(30.9, 34.2, .8, ['D4', None, 'G4', None, 'E4', 'D4'], 'geomungo', .3)

# ── the sound effects (all synthesised) ──
def cloth(d=.45, lo=250, hi=3200):
    tt = S.t_(d); x = S.bp(S.noise(d), lo, hi) * np.sin(np.pi * tt / d) ** 1.5 * (.7 + .3 * np.sin(2 * np.pi * 9 * tt)); return S.norm(x)
def water(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 900, 5000) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 3.1 * tt) * np.sin(2 * np.pi * 1.7 * tt))) * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8); return S.norm(x)
def splash():
    d = .5; x = S.bp(S.noise(d), 700, 6000) * S.env_exp(d, .12); return S.norm(x)
def gulp(v=1.0):
    d = .22; tt = S.t_(d); f = 260 - 160 * tt / d; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d); return S.norm(S.lp(x, 900)) * v
def unpick(d):   # thread drawn out of silk: little zips
    out = np.zeros(int(d * SR)); t = 0.0
    while t < d - .1:
        z = S.bp(S.noise(.07), 2500, 9000) * S.env_exp(.07, .02); s = int(t * SR); out[s:s + len(z)] += z[:len(out) - s]; t += .09 + R.random() * .06
    return S.norm(out)
def stitches(n=6, gap=.08):   # a needle through silk
    out = np.zeros(int((n * gap + .2) * SR))
    for k in range(n): c = S.click(1.6 + R.random() * .3, .6); s = int(k * gap * SR); out[s:s + len(c)] += c[:len(out) - s]
    return S.norm(out)
def shrink(d):
    tt = S.t_(d); f = 900 * np.exp(-2.2 * tt); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .6 + S.bp(S.noise(d), 400, 3000) * .3 * np.sin(np.pi * tt / d); return S.norm(x)
def cry(d):      # a baby's "응애": a buzzy voice through two formants, rising and falling twice a second
    tt = S.t_(d); f0 = 430 + 120 * np.abs(np.sin(2 * np.pi * .95 * tt)) + 12 * np.sin(2 * np.pi * 6 * tt); ph = 2 * np.pi * np.cumsum(f0) / SR
    src = sum(np.sin(k * ph) / k for k in range(1, 12)); x = S.bp(src, 700, 1300) + .6 * S.bp(src, 2300, 3200)
    gate = np.clip(np.sin(2 * np.pi * .95 * tt) * 3, 0, 1) ** .5; return S.norm(x * gate * np.minimum(1, (d - tt) / .3))
def birds(d):
    out = np.zeros(int(d * SR))
    for t0 in np.arange(.3, d - .4, .9):
        c = .18; tt = S.t_(c); f = 3200 + 1400 * np.sin(np.pi * tt / c); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / c); s = int((t0 + R.random() * .3) * SR); out[s:s + len(x)] += x[:len(out) - s]
    return S.norm(out)
def knot():
    x = np.zeros(int(.6 * SR)); c = cloth(.3, 300, 2500); x[:len(c)] += c; th = S.thump(.6, 110); s = int(.25 * SR); x[s:s + len(th)] += th[:len(x) - s] * .7; return S.norm(x)
SFX = {
    'untie': (lambda e: cloth(.35, 400, 4000), .32), 'unfold': (lambda e: cloth(.5), .36), 'fold': (lambda e: cloth(.45, 200, 2600), .34),
    'tie': (lambda e: knot(), .4), 'title': (lambda e: stitches(), .22), 'birds': (lambda e: birds(e['d']), .1),
    'water': (lambda e: water(e['d']), .07), 'step': (lambda e: S.step(.6), .3), 'scoop': (lambda e: splash(), .3), 'sip': (lambda e: gulp(.8), .35),
    'unpick': (lambda e: unpick(e['d']), .26), 'swell': (lambda e: stitches(10, .12), .16), 'gulp': (lambda e: gulp(), .45),
    'shrink': (lambda e: shrink(e['d']), .3), 'cry': (lambda e: cry(e['d']), .3), 'corner': (lambda e: cloth(.28, 400, 3500), .3), 'knot': (lambda e: knot(), .34),
}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)
    if e['type'] == 'gulp': S.add(music, G.buk(.7), e['t'], .22, 0)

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
