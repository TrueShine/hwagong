"""달나라 옥토끼 — a lullaby: a rocking gayageum in pyeongjo, a soft daegeum, the pestle as buk (쿵) and janggu (덕), the jar turning with a
porcelain ting, cobalt bleeding in as a breath; voice and mix → out/mix.wav, cues.json.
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
B = 60 / 86   # timeline.js BEAT
HITS = [e['t'] for e in ev if e['type'] == 'pound' and not e.get('soft')]

def rock(a, b, notes, inst='gayageum', gain=.34, pan=-.2, vel=.55, step=B / 2):
    """a rocking lullaby figure: notes in turn every half beat (None rests)"""
    t, i = a, 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, step * 3, vel=vel * (1 if i % 3 == 0 else .75), vib=(5.0, .15, .3)), t, gain, pan)
        t += step; i += 1

# 1. the moon (0–6.9): the gayageum rocks, a low geomungo under it, the daegeum enters with the title
rock(.1, 6.3, ['G4', 'D5', 'C5', 'A4', 'D5', 'C5', 'G4', 'E5', 'D5', 'C5', 'A4', 'G4'])
for t, p in ((.1, 'G2'), (2.9, 'C3'), (5.0, 'D3')): S.add(music, K.pluck('geomungo', p, 3.0, vel=.5), t, .4, -.1)
S.add(music, G.daegeum('D5', 3.6, v=.32, slide=[(0, -2), (.4, 0), (3.2, 0), (3.6, -2)]), 1.0, .2, .25)
# 2. the garden (7.4–11.55): the daegeum tells, the gayageum answers in the low register; a silence; the four hits on the beat
rock(7.5, 11.5, ['D4', 'G4', 'A4', 'C5', 'A4', 'G4'], gain=.3)
S.add(music, G.daegeum('G4', 2.4, v=.3, slide=[(0, 0), (2.0, 2)]), 7.7, .18, .25)
S.add(music, G.daegeum('A4', 1.8, v=.3), 10.0, .18, .25)
for h in HITS: S.add(music, G.buk(.9), h, .5, -.05); S.add(music, G.janggu('deok', .8), h + B / 2, .38, .1)
rock(HITS[-1] + B, 17.4, ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4'], gain=.32, vel=.6)   # brighter: the cakes are done
S.add(music, G.haegeum('E5', 1.6, v=.4, slide=[(0, -2), (.3, 0)]), 15.0, .14, .3)
# 3. down to the village (17.6–23.5): the gayageum walks down from high to low, the daegeum holds a long note
line_down = ['E5', 'D5', 'C5', 'A4', 'G4', 'E4', 'D4', 'C4', 'A3', 'G3']
for i, p in enumerate(line_down): S.add(music, K.pluck('gayageum', p, 1.6, vel=.55, vib=(5.0, .2, .3)), 17.6 + i * .56, .34, .15 - i * .03)
S.add(music, G.daegeum('C5', 4.0, v=.28, slide=[(0, 0), (3.4, 0), (4.0, -2)]), 18.6, .17, .25)
S.add(music, K.pluck('geomungo', 'G2', 3.0, vel=.5), 22.2, .36, -.1)
# 4. the room (24.5–32): a low haegeum, the rocking figure slower and softer; silence before "잘 자요"; a low jing to close
S.add(music, G.haegeum('G4', 3.2, v=.32, slide=[(0, -2), (.5, 0)]), 24.6, .14, .25)
rock(24.6, 27.9, ['G4', 'D5', 'C5', 'A4', 'G4', 'E4'], gain=.26, vel=.45, step=B * .75)
rock(29.0, 31.4, ['G4', 'C5', 'A4', 'G4'], gain=.22, vel=.4, step=B * .75)
S.add(music, G.jing(3.2, .5), 29.6, .22, 0)
S.add(music, K.pluck('geomungo', 'G2', 3.0, vel=.45), 29.6, .3, -.1)

def bleed(d):   # cobalt sinking into the glaze: a soft breath that swells and settles
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 600, 3200) * np.sin(np.pi * tt / d) ** 2 * (1 - .4 * tt / d))
def chime():
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([2349, 3136]): tt = S.t_(1.2); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .08 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def roll(d):   # the jar turning on its foot: a low ceramic grind that rises and falls
    tt = S.t_(d); x = S.bp(S.noise(d), 180, 900) * (.6 + .4 * np.sin(2 * np.pi * 9 * tt)) * np.sin(np.pi * tt / d) ** 1.5; return S.norm(x)
def ting():   # porcelain: a high, slightly inharmonic ring
    tt = S.t_(1.8); x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, a, k in ((1870, 1, 2.5), (4370, .5, 4), (7120, .25, 7))); return S.norm(x)
def pound(soft):   # the pestle in the dough: a dull thump with a sticky smack
    x = S.thump(1, 85); c = S.lp(S.clack(.5, .5), 1800); x[:len(c)] += c * .4; return S.norm(x) * (.45 if soft else 1)
def float_(d):
    tt = S.t_(d); return S.norm(S.bp(S.noise(d), 400, 2000) * np.sin(np.pi * tt / d) ** 2)
def wind(d):
    tt = S.t_(d); n = S.noise(d); return S.norm(S.bp(n, 200, 900) * (.6 + .4 * np.sin(2 * np.pi * .2 * tt) ** 2) * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.2))
SFX = {'bleed': (lambda e: bleed(e['d']), .14), 'chime': (lambda e: chime(), .12), 'turn': (lambda e: roll(e['d']), .26), 'clink': (lambda e: ting(), .2),
       'pound': (lambda e: pound(e.get('soft')), .55), 'float': (lambda e: float_(e['d']), .12), 'wind': (lambda e: wind(e['d']), .1)}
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
tt = np.arange(N) / SR   # two silences (timeline.js T.hush, T.hush2): before the pestle comes down, and before "잘 자요"
for a, b in ((11.55, 11.95), (28.0, 28.8)):
    out *= (1 - np.clip(np.minimum((tt - a) / .15, (b - tt) / .04), 0, 1) * .97)[:, None]
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
