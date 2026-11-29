"""우렁각시 — an embroidered tale: gayageum in pyeongjo over a light janggu, daegeum for the magic, haegeum and buk for the magistrate,
a fast janggu for the race; thread pulled through silk for every stitch, frogs in the paddy, a splash, dishes, wind, the river.
Voice and mix → out/mix.wav, cues.json.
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
R = np.random.default_rng(31)   # every scattered sound (frogs, crickets, stitches) is seeded: the same mix every build

# ── the score: pyeongjo on D (D E G A C) ──
def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.62):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel, vib=(5.5, .2, .3)), t, gain, pan)
        t += beat; i += 1
def janggu(a, b, beat, pattern, gain=.3):
    t = a; i = 0
    while t < b - 1e-6:
        st = pattern[i % len(pattern)]
        if st: S.add(music, G.janggu(st, .8), t, gain, .1)
        t += beat; i += 1

line(.1, 2.5, .5, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None])                            # dusk in the paddy; it stops for the answer
S.add(music, G.daegeum('A4', 4.4, v=.42, slide=[(0, -2), (.5, 0)]), 3.4, .24, .25)            # the snail has spoken
line(3.6, 8.0, .6, ['G4', None, 'A4', 'C5', None, 'A4', 'G4', None], gain=.34)
janggu(8.2, 11.6, .55, ['deong', None, 'kung', 'deok', None, 'kung'], .22)                   # walking home (a light gutgeori)
line(8.2, 11.6, .55, ['D4', 'E4', 'G4', 'E4', 'A4', None, 'G4', None], gain=.32)
S.add(music, G.daegeum('D5', 3.4, v=.45, slide=[(0, -3), (1.2, 0), (2.8, 2)]), 12.6, .26, .25)   # after the hush: she comes up out of the shell
for k, ch in enumerate([['D5', 'A4', 'G4'], ['E5', 'C5', 'A4'], ['G5', 'D5', 'A4']]): S.add(music, K.strum('gayageum', ch, 1.6, vel=.5, spread=.05), 13.0 + k * .8, .24, -.15)
S.add(music, G.jing(3.0, .45), 15.9, .2, 0)                                                     # the wedding
for k, ch in enumerate([['D4', 'G4', 'A4', 'D5'], ['E4', 'A4', 'C5', 'E5'], ['G4', 'C5', 'D5', 'G5'], ['D4', 'A4', 'D5', 'A5']]): S.add(music, K.strum('gayageum', ch, 1.4, vel=.6, spread=.04), 16.0 + k * .7, .32, -.1)
S.add(music, G.haegeum('A3', 2.8, v=.55, slide=[(0, 0), (2.2, -2)]), 19.0, .24, .25)            # the greedy magistrate
for k in range(4): S.add(music, G.buk(.7), 19.2 + k * .45, .22, -.1)
S.add(music, G.haegeum('C4', 2.2, v=.55, slide=[(0, 2), (1.5, 0)]), 21.6, .22, .25)
S.add(music, G.jing(2.4, .7), 22.2, .26, 0); S.add(music, G.buk(1.0), 22.2, .34, 0)
janggu(24.9, 29.0, .25, ['deong', 'deok', 'kung', 'deok', 'deong', None, 'kung', 'deok'], .22)   # the race (jajinmori)
line(24.9, 26.5, .25, ['D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', 'E4'], gain=.26)
S.add(music, K.strum('gayageum', ['D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5'], 1.4, vel=.6, spread=.04), 26.4, .34, -.1)   # the wind fills the sail
line(26.9, 29.0, .25, ['G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4', 'A4'], gain=.26)
line(29.3, 33.6, .7, ['D4', None, 'G4', 'A4', None, 'G4', 'E4', None], gain=.34)              # home together
S.add(music, G.daegeum('A4', 3.8, v=.4, slide=[(0, 0), (3.0, -2)]), 29.8, .22, .25)
S.add(music, K.strum('gayageum', ['D4', 'A4', 'D5', 'E5', 'A5'], 2.0, vel=.55, spread=.05), 33.7, .3, -.1)
S.add(music, G.jing(2.0, .35), 33.9, .14, 0)

# ── sound effects ──
def stitch_train(d, rate=7.0, hi=1.0):   # thread drawn through silk: a soft hiss up, a little tick as the needle goes in
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d:
        n = int(.09 * SR); tt = np.arange(n) / SR; x = S.bp(R.standard_normal(n), 2500 * hi, 7500) * np.sin(np.pi * tt / .09) ** 2 * .5
        c = S.click(1.8 * hi, .4); s = int(t * SR); out[s:s + n] += x[:len(out) - s]; s2 = s + n // 2; out[s2:s2 + len(c)] += c[:max(0, len(out) - s2)] * .4
        t += (1 / rate) * (.8 + .4 * R.random())
    return S.norm(out[:int(d * SR)]) if d > 0 else out
def glint():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2093, 2637, 3136, 4186]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .07 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def splash(v):
    d = .5; tt = S.t_(d); x = S.bp(S.noise(d), 600, 4000) * np.exp(-tt * 9); p = S.pop(1.0); x[:len(p)] += p[:len(x)] * .6; return S.norm(x) * v
def frogs(d):
    out = np.zeros(len(S.t_(d))); t = .3
    while t < d - .5:
        n = int(.22 * SR); tt = np.arange(n) / SR; f = 180 + 120 * R.random()
        x = np.sin(2 * np.pi * f * tt) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 28 * tt))) * np.sin(np.pi * tt / .22)
        s = int(t * SR); out[s:s + n] += S.lp(x, 1200)[:len(out) - s] * (.5 + .5 * R.random()); t += .35 + R.random() * .9
    return S.norm(out) * np.minimum(1, (d - S.t_(d)) / 1.2)
def crickets(d):
    tt = S.t_(d); x = np.sin(2 * np.pi * 4600 * tt) * (np.sin(2 * np.pi * 30 * tt) > .2) * (np.sin(2 * np.pi * .9 * tt) > 0)
    return S.norm(x) * np.minimum(1, tt / 1.5) * np.minimum(1, (d - tt) / 1.0)
def steps(d, v):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.step(.8 * v); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .45
    return S.norm(out[:int(d * SR)]) * min(1, v)
def water(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 250, 2600) * (.6 + .4 * np.sin(2 * np.pi * .7 * tt)) * np.minimum(1, tt / .6) * np.minimum(1, (d - tt) / .6); return S.norm(x)
def blow(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 500, 3200) * np.sin(np.pi * tt / d) ** 1.5; return S.norm(x)
for e in ev:
    k, t = e['type'], e['t']
    if k == 'stitch': S.add(fx, stitch_train(e['d']).astype(np.float32), t, .16, .15)
    if k == 'unpick': S.add(fx, stitch_train(e['d'], rate=16, hi=1.3).astype(np.float32), t, .12, -.15)
    if k == 'glint': S.add(fx, glint().astype(np.float32), t, .26, .1)
    if k == 'splash': S.add(fx, splash(e['v']).astype(np.float32), t, .3, .2)
    if k == 'frogs': S.add(fx, frogs(e['d']).astype(np.float32), t, .1, -.3)
    if k == 'night': S.add(fx, crickets(e['d']).astype(np.float32), t, .025, .3)
    if k == 'steps': S.add(fx, steps(e['d'], e.get('v', 1)).astype(np.float32), t, .22, -.1)
    if k == 'dishes':
        for i in range(e['n']): S.add(fx, (S.click(1.4, .7) + 0).astype(np.float32), t + i * .6 + .7, .2, .1); S.add(fx, S.ding(.35).astype(np.float32), t + i * .6 + .72, .08, .1)
    if k == 'thump': S.add(fx, S.thump(.9).astype(np.float32), t, .3, 0)
    if k == 'water': S.add(fx, water(e['d']).astype(np.float32), t, .12, 0)
    if k == 'blow': S.add(fx, blow(e['d']).astype(np.float32), t, .26, -.2)
    if k == 'surge': S.add(fx, S.whoosh(.9, .9).astype(np.float32), t, .34, .3); S.add(fx, splash(.8).astype(np.float32), t + .1, .22, .3)

# ── voice ──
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
