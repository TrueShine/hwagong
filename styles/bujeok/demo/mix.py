"""구미호 — an eerie night on the pass: daegeum and haegeum over wind, a jing that opens the sky, a heartbeat on the buk, the seal coming down;
voice and mix → out/mix.wav, cues.json.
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

def line(a, b, beat, notes, inst='geomungo', gain=.4, pan=-.2, vel=.6):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# 1. the fox under the moon (0–10.3): a jing opens the sky, low geomungo, a daegeum that bends down
S.add(music, G.jing(5.0, .8), 0.0, .34, 0)
line(.6, 5.4, .9, ['A2', None, 'E3', None, 'D3', None, None, 'C3'], gain=.42)
S.add(music, G.daegeum('E4', 4.4, v=.4, slide=[(0, 0), (3.2, 0), (4.2, -2)]), 1.4, .24, .25)
S.add(music, G.haegeum('A4', 2.8, v=.5, slide=[(0, -5), (2.4, 2)]), 6.0, .22, .3)                       # the whirl climbs
line(6.1, 8.6, .12, ['E4', 'G4', 'A4', 'C5', 'A4', 'G4'], 'gayageum', .2, .1, .5)                     # tremolo of plucks
S.add(music, G.daegeum('A4', 2.0, v=.35), 8.4, .2, .25)
# 2. the pass (10.3–16.9): a slow walking line on the geomungo, the daegeum asks a question; then everything stops
line(10.4, 16.8, .62, ['A2', 'E3', 'A2', 'D3', 'A2', 'E3', 'G3', None], gain=.36)
S.add(music, G.daegeum('D4', 2.6, v=.35, slide=[(0, 0), (2.2, 1)]), 11.2, .2, .25)
S.add(music, G.daegeum('E4', 2.2, v=.35, slide=[(0, 0), (1.8, 3)]), 14.2, .2, .25)
# 3. the shadow (17.8–22.2): a heartbeat on the buk that quickens, a haegeum held high; the jing and a scrape on "nine tails!"
t, gap = 17.9, .95
while t < 21.8: S.add(music, G.buk(.55), t, .3, -.05); S.add(music, G.buk(.35), t + .2, .22, -.05); t += gap; gap = max(.55, gap - .08)
S.add(music, G.haegeum('E5', 3.0, v=.4, slide=[(0, 0), (2.8, 1)]), 18.0, .14, .3)
S.add(music, G.jing(3.5, .9), 20.6, .36, 0)
S.add(music, G.haegeum('B5', 1.4, v=.6, slide=[(0, 2), (1.2, -6)]), 20.6, .22, .2)
# 4. the talisman (22.2–29.4): a buk roll rising to the seal, a breath of silence, the seal and the big jing; the fox runs off down the gayageum
t = 22.4
while t < 24.15: S.add(music, G.buk(.3 + .5 * (t - 22.4) / 1.8), t, .3, 0); t += max(.09, .3 - (t - 22.4) * .12)
S.add(music, G.jing(5.0, 1.0), 24.6, .42, 0)
line(25.8, 27.4, .1, ['C5', 'A4', 'G4', 'E4', 'D4', 'C4', 'A3', 'G3'], 'gayageum', .28, .25, .6)
S.add(music, G.daegeum('A3', 3.4, v=.4, slide=[(0, 0), (3.0, -1)]), 27.4, .22, .2)
# 5. the village (29.4–34.5): the daegeum settles, the geomungo answers; a low soft jing to close
S.add(music, G.daegeum('E4', 2.6, v=.38), 29.8, .2, .25)
S.add(music, G.daegeum('D4', 3.2, v=.36, slide=[(0, 0), (2.8, -2)]), 32.0, .2, .25)
line(29.6, 34.0, .9, ['A2', None, 'E3', 'D3', None, 'A2'], gain=.34)
S.add(music, G.jing(3.0, .5), 33.0, .22, 0)

def wind(d):
    tt = S.t_(d); n = S.noise(d); x = S.bp(n, 200, 900) * (.6 + .4 * np.sin(2 * np.pi * .23 * tt) ** 2) + S.bp(n, 1200, 2600) * .2 * np.abs(np.sin(2 * np.pi * .11 * tt))
    return S.norm(x * np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 1.2))
def brush(d):   # a wet brush on paper: soft, rising and falling hiss
    tt = S.t_(d); x = S.bp(S.noise(d), 1500, 6000) * (.4 + .6 * np.abs(np.sin(np.pi * tt / min(d, .5)))) * np.sin(np.pi * tt / d); return S.norm(x)
def sweep():
    d = .5; tt = S.t_(d); return S.norm(S.bp(S.noise(d), 1200, 5000) * np.sin(np.pi * tt / d) ** 2)
def whirl(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 300, 1800) * (.5 + .5 * np.abs(np.sin(2 * np.pi * (1 + 3 * tt / d) * tt))) * np.sin(np.pi * tt / d); return S.norm(x)
def shimmer():
    out = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1760, 2349, 2637, 3520]): tt = S.t_(1.2); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 4); s = int(k * .09 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def steps(d, gap):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.lp(S.step(.8), 3000); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += gap
    return S.norm(out)
def swish():
    d = 1.0; tt = S.t_(d); return S.norm(S.bp(S.noise(d), 500, 3000) * np.sin(np.pi * tt / d) ** 3)
def stamp():
    x = S.thump(1, 60); c = S.clack(.7, .6); x[:len(c)] += c * .5; return S.norm(x)
def paper_pat():
    d = .25; tt = S.t_(d); return S.norm(S.bp(S.noise(d), 800, 4000) * np.exp(-tt / .04))
SFX = {'wind': (lambda e: wind(e['d']), .16), 'brush': (lambda e: brush(e['d']), .18), 'sweep': (lambda e: sweep(), .14), 'whirl': (lambda e: whirl(e['d']), .26),
       'shimmer': (lambda e: shimmer(), .16), 'steps': (lambda e: steps(e['d'], e['gap']), .16), 'swish': (lambda e: swish(), .3), 'sting': (lambda e: S.whoosh(.6, .8), .2),
       'paper': (lambda e: paper_pat(), .25), 'stamp': (lambda e: stamp(), .7), 'leap': (lambda e: S.whoosh(1.0, .9), .35)}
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
tt = np.arange(N) / SR   # two silences: before "꼬리가 아홉!" and the breath before the seal comes down
for a, b in ((16.9, 17.75), (24.2, 24.58)):
    out *= (1 - np.clip(np.minimum((tt - a) / .15, (b - tt) / .04), 0, 1) * .97)[:, None]
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
