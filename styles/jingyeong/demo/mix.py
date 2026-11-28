"""선녀와 나무꾼 — score, sound effects, ambience, voice and mix → out/mix.wav, cues.json.
Reads events.json (node core/render/events.mjs <this folder>), lines.json and voice/ (core/tts/tts_ko.py)."""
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
music, fx, amb, voice = (np.zeros((N, 2), np.float32) for _ in range(4))
rng = np.random.default_rng(13)
at = lambda typ: [e for e in ev if e['type'] == typ]
first = lambda typ: at(typ)[0]['t']

# ── score: geomungo for the mountains, daegeum for air, haegeum up high for the maiden, gayageum for the village
# descent: haegeum high notes falling, a bell and a soft jing
for i, (p, d) in enumerate([('A5', 1.2), ('G5', 1.0), ('E5', 1.2), ('D5', 1.6)]): S.add(music, G.haegeum(p, d, v=.6, slide=[(0, .6), (.2, 0)]), .4 + i * 1.3, .3, .25)
S.add(music, G.jing(4.0, .6), .3, .3)
# falls and title: a daegeum line and a geomungo stroke as the rocks rise
S.add(music, K.pluck('geomungo', 'D2', 2.5, vel=.9), 6.0, .6, -.1)
for t, p, d in [(6.4, 'A4', 2.2), (8.8, 'D5', 2.0)]: S.add(music, G.daegeum(p, d, v=.55, breath=.3), t, .3, .2)
# forest: geomungo pulse, quicker as the deer runs in
t = 11.0
while t < 22: S.add(music, K.pluck('geomungo', ['D3', 'A2', 'D3', 'G2'][int(t * 2) % 4], 1.4, vel=.75), t, .45, -.1); t += 1.0 if not (12 <= t < 14) else .5
# pond: silence for the theft, then a low daegeum
S.add(music, G.daegeum('D4', 4.0, v=.5, breath=.35, slide=[(0, 0), (3.5, -1)]), 26.0, .3, .2)
# village: a gayageum phrase per season (spring bright, autumn falling, winter sparse)
for s0, notes in [(32.3, ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4']), (36.3, ['E5', 'D5', 'C5', 'A4', 'G4', 'A4', 'G4', 'E4']), (40.3, ['D4', None, 'G4', None, 'A4', None, 'D5', None])]:
    for i, p in enumerate(notes):
        if p: S.add(music, K.pluck('gayageum', p, .8, vel=.6, vib=(5.5, .25, .3)), s0 + i * .45, .4, -.2)
# ascend: after the second silence, jing + bell + haegeum climbing
h2 = first('jing')
S.add(music, G.jing(5.0), h2, .5)
for i, p in enumerate(['D5', 'E5', 'G5', 'A5', 'D6']): S.add(music, G.haegeum(p, 1.1, v=.6), h2 + .4 + i * .95, .3, .25)
S.add(music, G.daegeum('A4', 4.0, v=.5), h2 + .8, .25, -.2)
# end: one geomungo stroke under the line, then the daegeum that opened the film
S.add(music, K.pluck('geomungo', 'D2', 3.0, vel=.8), 56.4, .55, -.1)
S.add(music, G.daegeum('A4', 3.0, v=.45, breath=.4), 58.8, .28, .2)

# ── sound effects
def bell():
    x = S.ding(.8); y = np.zeros(int(2.0 * SR), np.float32); y[:len(x)] += x; y[int(.18 * SR):int(.18 * SR) + len(x)] += x * .5; return y
def cloth(d=.6): return S.norm(S.bp(S.noise(d), 1500, 6000) * np.sin(np.pi * S.t_(d) / d) ** 2)
def rustle(d=.9): return S.norm(S.bp(S.noise(d), 2000, 7000) * (np.abs(np.sin(np.pi * S.t_(d) * 9)) ** 4))
def brush_swish(d=.8): return S.norm(S.bp(S.noise(d), 1800, 7000) * np.sin(np.pi * S.t_(d) / d) ** 1.5)
def paper(d=.45): return S.norm(S.whoosh(d, .6) * np.sin(np.pi * S.t_(d) / d))
SFX = {'bell': (bell, .25, .1), 'brush': (brush_swish, .25, .1), 'seal': (lambda: S.thump(1.0, 110), .45, .2), 'rustle': (rustle, .35, -.2),
       'cloth': (cloth, .35, -.1), 'season': (lambda: S.ding(.4), .12, .2), 'page': (paper, .25, -.1)}
for e in ev:
    if e['type'] in SFX: f, gain, pan = SFX[e['type']]; S.add(fx, np.asarray(f(), np.float32), e['t'], gain, pan)
    if e['type'] == 'hooves':
        t = e['t']
        while t < e['to']: S.add(fx, S.clack(.5, .7), t, .25, .3); t += .14

# ── ambience: wind in the sky, the waterfall by the rocks, birds in the forest, insects at night, the river in the village
def bed(a, b, x, gain, pan=0):
    tt = S.t_(b - a); x = np.pad(x, (0, max(0, len(tt) - len(x))))[:len(tt)]
    S.add(amb, x * np.minimum(1, np.minimum(tt / .8, (b - a - tt) / .8)), a, gain, pan)
wind = S.lp(S.brown(12), 600); falls = S.lp(S.hp(S.noise(20), 300), 2500)
def birds(d):
    out = np.zeros(int(d * SR))
    for k in range(int(d * 1.5)):
        tt = S.t_(.12); f = 2800 + rng.random() * 1500
        c = np.sin(2 * np.pi * np.cumsum(f * (1 + .4 * np.sin(2 * np.pi * 30 * tt))) / SR) * np.sin(np.pi * tt / .12)
        s = int(rng.random() * (d - .3) * SR); out[s:s + len(c)] += c * .5; out[s + int(.16 * SR):s + int(.16 * SR) + len(c)] += c * .35
    return out
cr = S.bp(S.noise(12), 4200, 4800) * (np.sin(2 * np.pi * 26 * S.t_(12)) > .6)
river = S.bp(S.noise(12), 400, 1800) * (1 + .3 * np.sin(2 * np.pi * .5 * S.t_(12)))
bed(0, 6, wind, .14); bed(6, 11, falls, .1); bed(11, 22, birds(11), .12, .3); bed(11, 22, wind, .06)
bed(22, 32, falls, .07); bed(22, 32, cr, .05); bed(32, 44, river, .06); bed(44, 54, wind, .1); bed(54, 62, falls, .1)

# ── voice
cues = []
starts = [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = S.compress(S.norm(soxr.resample(x, sr, SR).astype(np.float32), .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = starts[i + 1]['t'] if i + 1 < len(starts) else DUR
    cues.append({'t0': round(e['t'], 3), 't1': round(min(e['t'] + max(1.8, VDUR[e['id']] + .6), nxt - .05), 3), 'text': LINES[e['id']]['text']})
if not LANG: json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ── mix
from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
duck = uniform_filter1d(maximum_filter1d((np.abs(voice).max(axis=1) > .02).astype(np.float32), int(.25 * SR)), int(.15 * SR))
rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x).max(axis=1) > 1e-4] ** 2))) if np.any(np.abs(x) > 1e-4) else 1.0
music *= (rms(voice) / rms(music)) * 10 ** (-10 / 20)
out = music * (1 - .5 * duck)[:, None] + amb * (1 - .3 * duck)[:, None] + fx * .9 + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
