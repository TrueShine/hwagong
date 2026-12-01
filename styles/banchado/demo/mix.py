"""정조의 화성 행차 — a royal march (buk, janggu, jing, daegeum like a taepyeongso line), a hush at the river, geomungo under the boats,
the march again over the bridge and a long daegeum note as the whole record comes into view; footsteps, hooves, water, wooden knocks;
voice and mix → out/mix.wav, cues.json. python mix.py [--lang ja]: a dubbed mix from voice/ja/ → out/mix.ja.wav (cues.json stays Korean)."""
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
rng = np.random.default_rng(1795)

BEAT = .6   # 100 bpm, a walking march

def march(a, b, gain=1.0):
    """drums under the procession: buk on 1 and 3, janggu deong/deok between, a jing at every fourth bar"""
    k = 0; t = a
    while t < b - 1e-6:
        if k % 16 == 0: S.add(music, G.jing(3.0, .5), t, .22 * gain, 0)
        if k % 2 == 0: S.add(music, G.buk(.8 if k % 4 == 0 else .55), t, .34 * gain, -.1)
        S.add(music, G.janggu('deong' if k % 4 == 0 else 'deok' if k % 2 else 'kung', .5), t, .2 * gain, .15)
        t += BEAT; k += 1

def tune(a, notes, gain=.24, pan=.25):
    """a daegeum line in long notes, (pitch or None, beats)"""
    t = a
    for p, n in notes:
        if p: S.add(music, G.daegeum(p, n * BEAT * .95, v=.55), t, gain, pan)
        t += n * BEAT

march(0, 12.6)
tune(.6, [('A4', 2), ('C5', 2), ('D5', 4), ('E5', 2), ('D5', 2), ('C5', 2), ('A4', 2), ('C5', 2), ('D5', 3), (None, 1)])
for k in range(6): S.add(music, K.pluck('geomungo', ['D3', 'A2', 'D3', 'C3', 'A2', 'G2'][k], 2.2, vel=.6), 15.4 + k * .7, .3, -.2)   # the boats row in
S.add(music, G.haegeum('A3', 4.0, v=.45, slide=[(0, 0), (3.2, 2)]), 15.6, .16, .3)
S.add(music, G.jing(5.0, .9), 19.6, .36, 0)                                                     # the bridge stands: the march again
march(19.6, 27.0, 1.1)
tune(19.9, [('D5', 2), ('E5', 2), ('G5', 4), ('E5', 2), ('D5', 2), ('C5', 2), ('D5', 4)])
S.add(music, G.jing(6.0, .7), 27.5, .3, 0)                                                      # the whole record comes into view
S.add(music, G.daegeum('D5', 5.5, v=.5, slide=[(0, -2), (.5, 0)]), 27.6, .24, .2)
for k, p in enumerate(['A4', 'G4', 'E4', 'D4', 'E4', 'D4']): S.add(music, K.pluck('gayageum', p, 2.0, vel=.55), 28.4 + k * .9, .3, -.25)

def rustle(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 1500, 6500) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 1.3 * tt))) * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .6)
    return S.norm(x + S.lp(S.brown(d), 180) * .5 * np.sin(np.pi * tt / d))
def footsteps(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d:
        c = S.lp(S.noise(.08), 900) * S.env_exp(.08, .02); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s] * (.5 + .5 * rng.random())
        if rng.random() < .18: c = S.clack(.55, .6); out[s:s + len(c)] += c[:len(out) - s] * .5   # a hoof now and then
        t += .11 + rng.random() * .1
    tt = np.arange(len(out)) / SR; return S.norm(out * np.minimum(1, tt / .5) * np.minimum(1, np.maximum(0, d - tt) / .6))
def river(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 200, 1800) * (.7 + .3 * np.sin(2 * np.pi * .3 * tt)) + S.lp(S.brown(d), 300) * .6
    return S.norm(x * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.2))
def boat(e):
    x = np.zeros(int(.6 * SR)); a = S.thump(1, 90 + 6 * (e['i'] % 3)); x[:len(a)] += a; c = S.clack(.7, .8); x[:len(c)] += c * .5
    sp = S.bp(S.noise(.5), 600, 3000) * S.env_exp(.5, .15); x[:len(sp)] += sp * .3   # a splash as it settles
    return S.norm(x)
def planks(d):
    out = np.zeros(int((d + .3) * SR)); t = 0.0
    while t < d: c = S.clack(.9 + .2 * rng.random(), .8); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .13
    return S.norm(out)
SFX = {'unroll': (lambda e: rustle(e['d']), .3), 'march': (lambda e: footsteps(e['d']), .22), 'river': (lambda e: river(e['d']), .18),
       'boat': (boat, .4), 'planks': (lambda e: planks(e['d']), .3), 'gate': (lambda e: G.moktak(.7), .3), 'pull': (lambda e: S.whoosh(1.6, .6), .25)}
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
music *= (rms(voice) / rms(music)) * 10 ** (-9 / 20)
out = music * (1 - .5 * duck)[:, None] + fx * (1 - .35 * duck)[:, None] + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
