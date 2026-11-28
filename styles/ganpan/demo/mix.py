"""홍길동전 — a trailer score in gugak: haegeum and geomungo in the night, a riser and a beat of silence, the card on a big drum and jing,
heavy buk under the villain, janggu at full gallop on the roof, bright gayageum for the village, drums and a long daegeum for the title.
Whooshes, hits, sword, puffs, crowd. Voice and mix → out/mix.wav, cues.json.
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
HUSH = [e['t'] for e in ev if e['type'] == 'hush']   # the music stops dead here for a beat (9.3–9.45, 16.95–17.2)

def line(a, b, beat, notes, inst='gayageum', gain=.4, pan=-.2, vel=.7):
    t, i = a, 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1
def drums(a, b, beat, pat, gain=.5):   # pat: janggu strokes / 'buk' / None per beat
    t, i = a, 0
    while t < b - 1e-6:
        s = pat[i % len(pat)]
        if s == 'buk': S.add(music, G.buk(.9), t, gain, -.1)
        elif s: S.add(music, G.janggu(s, .85), t, gain * .8, .1)
        t += beat; i += 1

# 1. the night: a haegeum's long sigh, a low buk like a heartbeat, the geomungo under the yard
S.add(music, G.haegeum('A4', 3.4, v=.55, slide=[(0, 0), (2.6, -2)]), .2, .3, .25)
for k in range(5): S.add(music, G.buk(.55), .4 + k * 1.6, .3, 0)
line(3.7, 9.0, .75, ['D2', None, 'A2', None, 'C3', 'A2', None, 'G2'], 'geomungo', .42)
S.add(music, G.haegeum('D4', 2.6, v=.6, slide=[(0, 0), (2.0, 1)]), 6.75, .3, .25)                        # the father's anger
# 2. the card: the drum and the jing after the silence, the drum walking on underneath
S.add(music, G.jing(4.5, 1.0), 9.45, .55, 0); S.add(music, G.buk(1.0), 9.45, .7, 0)
drums(10.05, 12.1, .6, ['buk', None, 'buk', 'kung'], .4)
# 3. the villain: heavy and slow, a haegeum creeping round him
drums(12.2, 16.9, .6, ['buk', 'kung', None, 'deok', 'buk', None, 'kung', 'deok'], .45)
S.add(music, G.haegeum('C4', 4.4, v=.5, slide=[(0, 0), (1.5, 1), (3.0, -1), (4.2, -3)]), 12.4, .26, .25)
# 4. the roof: the jing again, then janggu at a gallop (jajinmori), a high daegeum, gayageum running
S.add(music, G.jing(4.0, 1.0), 17.2, .5, 0); S.add(music, G.buk(1.0), 17.2, .7, 0)
drums(17.8, 22.0, .3, ['deong', None, 'kung', 'deok', 'kung', None, 'deong', 'deok'], .48)
S.add(music, G.daegeum('A5', 3.6, v=.5, slide=[(0, -2), (.4, 0)]), 18.0, .24, .2)
line(19.8, 22.0, .15, ['D5', 'E5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5'], 'gayageum', .3)
# 5. the village: bright and light
line(22.0, 26.0, .3, ['G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4'], 'gayageum', .36)
drums(22.0, 26.0, .6, ['deong', 'deok', 'kung', 'deok'], .35)
# 6. the title: three drums, the jing, a long daegeum over everything
for k, t in enumerate([27.0, 27.35]): S.add(music, G.buk(1.0), t, .7, 0)
S.add(music, G.jing(5.0, 1.0), 27.7, .55, 0); S.add(music, G.buk(1.0), 27.7, .75, 0)
S.add(music, G.daegeum('D5', 4.0, v=.5, slide=[(0, -2), (.5, 0)]), 27.9, .3, .2)
line(28.2, 31.4, .45, ['D4', 'G4', 'A4', 'D5', None, 'A4', 'G4', None], 'gayageum', .3)
for h in HUSH:   # cut the music clean: before the card (9.28–9.45, the drum lands after it) and before the roof (16.95–17.2)
    a, b, f = int((h - (.02 if h < 10 else .25)) * SR), int((h + (.15 if h < 10 else 0)) * SR), int(.06 * SR)
    music[a - f:a] *= np.linspace(1, 0, f)[:, None]; music[a:b] = 0

def riser(d):
    tt = S.t_(d); f = 300 + 2600 * (tt / d) ** 2; x = S.bp(S.noise(d), 200, 6000) * (tt / d) ** 2; x += np.sin(2 * np.pi * np.cumsum(f) / SR) * .3 * (tt / d); return S.norm(x)
def boom():
    x = S.thump(1.0, 48); c = S.crash(.7); out = np.zeros(max(len(x), len(c))); out[:len(x)] += x; out[:len(c)] += c * .5; return S.norm(out)
def sword():
    d = 1.6; tt = S.t_(d); x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, k in [(2850, 3), (4120, 4), (5530, 6)]); x[:int(.05 * SR)] += S.hp(S.noise(.05), 2000) * .5; return S.norm(x)
def puff():
    d = .5; tt = S.t_(d); x = S.bp(S.noise(d), 300, 3000) * np.exp(-tt * 7); return S.norm(x)
def bed(d, lo, hi, swell=1.0):   # a noise bed (night wind, roof wind, the murmur of a crowd)
    tt = S.t_(d); x = S.bp(S.noise(d), lo, hi) * np.minimum(1, tt / .6) * np.minimum(1, (d - tt) / .6) * (1 + .3 * np.sin(tt * swell)); return S.norm(x)
def cheer(d):
    tt = S.t_(d); x = sum(S.bp(S.noise(d), f, f * 1.6) * (.5 + .5 * np.sin(2 * np.pi * (3 + i) * tt)) for i, f in enumerate([400, 700, 1100, 1700])); return S.norm(x * np.minimum(1, tt / .15) * np.exp(-np.maximum(0, tt - .8) * 2))
def sacks():
    out = np.zeros(int(1.2 * SR))
    for k in range(3): c = S.thump(.9, 90); s = int(k * .22 * SR); out[s:s + len(c)] += c[:len(out) - s] * (1 - k * .2)
    return S.norm(out + np.pad(S.bp(S.noise(.8), 2000, 8000) * np.exp(-S.t_(.8) * 4), (0, len(out) - int(.8 * SR))) * .3)
SFX = {'whoosh': (lambda e: S.whoosh(.9, 1.0), .5), 'hit': (lambda e: S.norm(S.thump(1.0, 60)), .6), 'boom': (lambda e: boom(), .7),
       'riser': (lambda e: riser(e['d']), .35), 'sword': (lambda e: sword(), .3), 'pop': (lambda e: puff(), .4),
       'night': (lambda e: bed(e['d'], 150, 900, .7), .1), 'wind': (lambda e: bed(e['d'], 200, 1500, 1.3), .16), 'crowd': (lambda e: bed(e['d'], 300, 2500, 3.0), .12),
       'cheer': (lambda e: cheer(e['d']), .4), 'sacks': (lambda e: sacks(), .4)}
for e in ev:
    if e['type'] in SFX: f, gain = SFX[e['type']]; S.add(fx, np.asarray(f(e), np.float32), e['t'], gain, 0)
    if e['type'] == 'pop': S.add(fx, G.kkwaenggwari(.6), e['t'], .18, .3)

cues, starts = [], [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = S.compress(S.norm(soxr.resample(x, sr, SR).astype(np.float32), .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = min([starts[i + 1]['t'] if i + 1 < len(starts) else DUR] + [h + .05 for h in HUSH if h > e['t']])   # same as the page's SUBS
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
