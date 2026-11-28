"""방귀쟁이 며느리 — a puppet-play band (janggu, kkwaenggwari, buk, a reedy daegeum line, gayageum on the road, haegeum when she is sent away)
and the comic sounds of a wooden stage: two farts, a slide whistle, wooden clatter, boings, pear bonks, curtain swishes. Voice and mix →
out/mix.wav, cues.json. python mix.py [--lang ja]: a dubbed mix from voice/ja/ → out/mix.ja.wav (cues.json stays Korean)."""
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
first = lambda kind, k=0: [e for e in ev if e['type'] == kind][k]['t']
HUSH, HUSH2, BOOM, BOOM2, FALL = first('hush'), first('hush', 1), first('boom'), first('toot'), first('clatter')
CURT = [e['t'] for e in ev if e['type'] == 'curtain']   # open, shut, open, shut, open, close

# ── the band ──
def groove(a, b, beat, gain=1.0, kkwae=True):
    """a bar of four beats: deong . kung-deok kung . deok-kung; the small gong on the first beat of every bar"""
    pat = [(0, 'deong'), (1, 'kung'), (1.5, 'deok'), (2, 'kung'), (3, 'deok'), (3.5, 'kung')]
    t = a
    while t < b - 1e-6:
        for off, st in pat:
            at = t + off * beat
            if at < b: S.add(music, G.janggu(st, .8), at, .5 * gain, -.15)
        if kkwae: S.add(music, G.kkwaenggwari(.6), t, .14 * gain, .3)
        t += 4 * beat
def tune(a, b, beat, notes, inst='daegeum', gain=.3, pan=.25):
    t, i = a, 0
    while t < b - 1e-6:
        p, n = notes[i % len(notes)]
        if p:
            x = G.daegeum(p, n * beat * .95, v=.55, breath=.15, vib=(5.5, .25)) if inst == 'daegeum' else K.pluck('gayageum', p, n * beat * 1.4, vel=.7)
            S.add(music, x, t, gain, pan)
        t += n * beat; i += 1
def roll(at, d=.9, gain=.2):
    k = 0
    while k * .07 < d: S.add(music, G.kkwaenggwari(.4 + .6 * k * .07 / d), at + k * .07, gain, .3); k += 1

B = .45                                                                                    # the beat of the play
roll(0.0, 1.0); S.add(music, G.buk(1), 1.05, .5, 0)                                        # the band strikes up as the curtain opens
groove(1.1, HUSH, B, .8)
tune(1.1, HUSH, B, [('G4', 2), ('A4', 1), ('C5', 1), ('D5', 2), ('C5', 2), ('A4', 2), ('G4', 1), ('A4', 1), ('C5', 4),
                    (None, 4), ('D5', 1), ('E5', 1), ('D5', 2), ('C5', 2), ('A4', 2), ('G4', 4), (None, 4)])
# silence, then the fart: a big drum and gong, then the band goes wild while the family dangles
S.add(music, G.buk(1), BOOM, .7, 0); S.add(music, G.jing(2.5, .9), BOOM + .05, .35, 0)
groove(BOOM + .5, FALL - .1, .28, .9)
for k in range(10): S.add(music, G.kkwaenggwari(.8), BOOM + .5 + k * .28, .12, .35)
S.add(music, G.haegeum('D5', 2.6, v=.6, slide=[(0, 0), (1.6, -2), (2.4, -5)]), FALL + .6, .3, .25)   # sent away
S.add(music, G.haegeum('A4', 1.6, v=.5, slide=[(0, 0), (1.2, -3)]), FALL + 3.0, .25, .25)
roll(CURT[1] + .5, .8, .18)
# the road: a walking gayageum line over a light groove
road0 = CURT[2] + .2
groove(road0, HUSH2, B, .6, kkwae=False)
tune(road0, HUSH2, B, [('D4', 1), ('G4', 1), ('A4', 1), ('G4', 1), ('C5', 1), ('A4', 1), ('G4', 2)], inst='gayageum', gain=.32, pan=-.25)
# the second fart, the pears, then the festival to the end
S.add(music, G.buk(.8), BOOM2, .5, 0)
groove(BOOM2 + .6, CURT[3], B * .8, .9)
tune(BOOM2 + .6, CURT[3], B * .8, [('C5', 1), ('D5', 1), ('E5', 2), ('D5', 1), ('C5', 1), ('A4', 2)], gain=.26)
roll(CURT[3], .7, .18)
groove(CURT[4] + .1, DUR - .4, B, .9)
tune(CURT[4] + .3, DUR - .6, B, [('G4', 1), ('A4', 1), ('C5', 2), ('D5', 2), ('E5', 2), ('D5', 1), ('C5', 1), ('A4', 2), ('G4', 4)], gain=.3)
S.add(music, G.jing(2.2, .8), DUR - 1.0, .35, 0)

# ── the stage sounds ──
def fart(d=1.1, f0=92, f1=62, wob=24, v=1.0):
    """a comic tuba-ish bwoomp: a buzzy low tone sliding down, wobbling, with a little breath; family-friendly, not wet"""
    t = S.t_(d); f = f0 + (f1 - f0) * t / d; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 9)) * (.65 + .35 * np.sin(2 * np.pi * wob * t))
    x = S.lp(x, 1100) + S.bp(S.noise(d), 200, 900) * .12
    env = np.minimum(1, t / .02) * np.minimum(1, (d - t) / .25) * (1 - .3 * t / d)
    return S.norm(x * env) * v
def whistle(d=.5):
    t = S.t_(d); f = 600 * (3 ** (t / d)) * (1 + .02 * np.sin(2 * np.pi * 7 * t)); return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, (d - t) / .05)) * .7
def boing(f0=210):
    d = .45; t = S.t_(d); f = f0 * (1 + .25 * np.exp(-t * 8) * np.sin(2 * np.pi * 14 * t)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    c = S.clack(1.2, .6); x[:len(c)] += c[:len(x)] * .5; return S.norm(x)
def clatter():
    out = np.zeros(int(1.0 * SR)); R = np.random.default_rng(7)
    for k in range(9): c = S.clack(.7 + R.random() * .9, .6 + R.random() * .4); s = int((k * .07 + R.random() * .05) * SR); out[s:s + len(c)] += c[:len(out) - s]
    return S.norm(out)
def steps(d):
    out = np.zeros(int((d + .3) * SR)); t, k = 0.0, 0
    while t < d: c = S.click(1.2 + .3 * (k % 2), .7); s = int(t * SR); out[s:s + len(c)] += c[:len(out) - s]; t += .35; k += 1
    return S.norm(out)
def chime():
    out = np.zeros(int(1.2 * SR))
    for k, f in enumerate([1568, 2093, 2637]): tt = S.t_(.9); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); s = int(k * .08 * SR); out[s:s + len(c)] += c
    return S.norm(out)
def swish(): d = .75; return S.norm(S.bp(S.noise(d), 250, 2200) * np.sin(np.pi * S.t_(d) / d) ** 2)
SFX = {'boom': (lambda e: fart(), .8), 'toot': (lambda e: fart(.5, 150, 120, 30), .6), 'peep': (lambda e: fart(.25, 260, 230, 36), .45),
       'whistle': (lambda e: whistle(e['d']), .25), 'clatter': (lambda e: clatter(), .45), 'curtain': (lambda e: swish(), .3),
       'slide': (lambda e: S.whoosh(.4, .7), .25), 'land': (lambda e: boing(180), .3), 'boing': (lambda e: boing(240), .22),
       'creak': (lambda e: S.creak(.6), .2), 'steps': (lambda e: steps(e['d']), .3), 'bonk': (lambda e: S.clack(1.5, .8), .25), 'gift': (lambda e: chime(), .22)}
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
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
