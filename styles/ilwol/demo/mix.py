"""단군신화 — a royal screen: slow court music (pak, jing, daegeum, geomungo, gayageum, buk, haegeum), the screen's hinges and panels,
sea and wind, the animals; voice and mix → out/mix.wav, cues.json. Music times follow timeline.js.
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

def line(a, b, beat, notes, inst='geomungo', gain=.4, pan=-.2, vel=.65):
    t = a; i = 0
    while t < b - 1e-6:
        p = notes[i % len(notes)]
        if p: S.add(music, K.pluck(inst, p, beat * 1.6, vel=vel), t, gain, pan)
        t += beat; i += 1

# 1. the screen opens (0–6.2): jing, a long daegeum, low geomungo in a slow court breath
S.add(music, G.jing(5.0, .7), .3, .34, 0)
S.add(music, G.daegeum('A4', 4.4, v=.45), 1.0, .26, .25)
line(.6, 6.0, 1.2, ['D3', None, 'A3', 'G3', None, 'D3'], gain=.42)
S.add(music, G.daegeum('D5', 2.6, v=.4, slide=[(0, -2), (.4, 0)]), 4.2, .22, .25)
# 2. the prayer (6.2–13.8): a quiet gayageum, the daegeum answers; the haegeum under Hwanung's word
line(6.4, 13.8, .8, ['D4', 'E4', 'G4', None, 'A4', 'G4', 'E4', None], 'gayageum', .34)
S.add(music, G.daegeum('G4', 3.6, v=.4), 7.0, .22, .25)
S.add(music, G.haegeum('D4', 3.4, v=.45), 10.7, .2, .25)
# 3. the hundred days (14.9–19.3): a buk on every sun and every moon, faster and faster, a haegeum climbing; then nothing until dawn
B = (5 - .25 - .35 * 4.4) / 4.4 ** 2
s, prev = 0.0, .25
while s < 4.4:
    u = .25 + .35 * s + B * s * s
    if int(u * 2) != int(prev * 2): S.add(music, G.buk(.9), 14.9 + s, .3, -.1); S.add(music, G.janggu('deong', .6), 14.9 + s, .14, .2)
    prev = u; s += 1 / 200
S.add(music, G.haegeum('A3', 4.4, v=.5, slide=[(0, 0), (4.2, 5)]), 14.9, .2, .25)
# 4. dawn and the change (19.9–25.4): a jing, a long daegeum, the gayageum brightening
S.add(music, G.jing(5.0, .6), 19.9, .3, 0)
S.add(music, G.daegeum('A4', 5.0, v=.45), 20.2, .24, .25)
line(20.5, 25.2, .5, ['A4', 'C5', 'D5', None, 'C5', 'A4', 'G4', None], 'gayageum', .3)
# 5. the first king (25.4–34): buk, geomungo and daegeum together, the fullest; a jing under the last title
for k in range(7): S.add(music, G.buk(.8), 25.6 + k * 1.2, .26, -.1)
line(25.6, 33.0, 1.2, ['D3', 'A3', 'G3', 'D4', None, 'A3'], gain=.42)
line(26.2, 33.0, .6, ['D4', None, 'E4', 'G4', None, 'A4', 'G4', None], 'gayageum', .26)
S.add(music, G.daegeum('D5', 3.6, v=.45), 26.0, .24, .25)
S.add(music, G.daegeum('A4', 3.4, v=.45, slide=[(0, 2), (.5, 0)]), 30.0, .24, .25)
S.add(music, G.jing(4.5, .7), 29.7, .32, 0)

def glint(base=2093):
    out = np.zeros(int(1.4 * SR))
    for k, f in enumerate([base, base * 1.26, base * 1.5, base * 2]): tt = S.t_(1.0); c = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5); st = int(k * .07 * SR); out[st:st + len(c)] += c
    return S.norm(out)
def chime(k):   # a small bright bell for each panel that turns over; the notes climb
    f = [880, 988, 1175, 1319][k]; tt = S.t_(1.6)
    return S.norm(sum(np.sin(2 * np.pi * f * m * tt) * np.exp(-tt * (3 + 2 * m)) / m for m in (1, 2.76, 5.4)))
def pak():   # the wooden clapper that opens and closes court music: several slats at once
    x = np.zeros(int(.4 * SR))
    for k, p in enumerate([.8, .74, .86]): c = S.clack(p, 1); st = int(k * .004 * SR); x[st:st + len(c)] += c[:len(x) - st]
    return S.norm(x)
def unfold(d):   # hinges creak and the silk swishes as the panels open out
    x = np.zeros(int((d + .6) * SR)); w = S.bp(S.noise(d), 500, 3000) * np.sin(np.pi * S.t_(d) / d) ** 2 * .5; x[:len(w)] += w
    for t in (.05, .5, 1.1, 1.7):
        c = S.creak(.8); st = int(t * SR); x[st:st + len(c)] += c[:len(x) - st] * .6
    return S.norm(x)
def turn(d):   # four panels turn over one after another: a swish and a soft wooden knock as each settles
    x = np.zeros(int((d + .5) * SR)); lag, span = .16, 1 - .16 * 3
    for i in range(4):
        w = S.whoosh(span * d, .7); st = int(i * lag * d * SR); x[st:st + len(w)] += w[:len(x) - st]
        c = S.click(.7, .5); st = int((i * lag + span) * d * SR); x[st:st + len(c)] += c[:len(x) - st] * .5
    return S.norm(x)
def sea(d):
    tt = S.t_(d); x = S.lp(S.bp(S.noise(d), 150, 1800), 1200) * (.55 + .45 * np.sin(2 * np.pi * tt / 4.2) ** 2) * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.0)
    return S.norm(x)
def wind(d):
    tt = S.t_(d); x = S.bp(S.noise(d), 300, 1500) * np.sin(np.pi * tt / d) * (.7 + .3 * np.sin(2 * np.pi * tt * .6)); return S.norm(x)
def breath():
    d = 1.6; tt = S.t_(d); x = S.bp(S.noise(d), 120, 600) * np.sin(np.pi * tt / d) ** 2; return S.norm(x)
def growl(): return S.norm(S.lp(S.roar(1.3, 1), 900))
def rustle():
    d = .7; return S.norm(S.bp(S.noise(d), 2000, 6000) * np.abs(np.sin(2 * np.pi * 9 * S.t_(d))) * np.sin(np.pi * S.t_(d) / d))
def cave(d):
    tt = S.t_(d); x = S.lp(S.brown(d), 220) * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .6); return S.norm(x)
def leap():
    x = S.whoosh(.6, 1); t = S.thump(.8, 60); y = np.zeros(int(1.2 * SR)); y[:len(x)] += x; st = int(.9 * SR); y[st:st + len(t)] += t[:len(y) - st]; return S.norm(y)
def steps(d, gap, heavy):
    x = np.zeros(int((d + .4) * SR)); t = 0.0
    while t < d: c = S.thump(.9, 55) if heavy else S.step(.7); st = int(t * SR); x[st:st + len(c)] += c[:len(x) - st]; t += gap
    return S.norm(x)
SFX = {'pak': (lambda e: pak(), .6), 'unfold': (lambda e: unfold(e['d']), .4), 'sea': (lambda e: sea(e['d']), .14), 'glint': (lambda e: glint(), .26),
       'rise': (lambda e: glint(1568), .16), 'wind': (lambda e: wind(e['d']), .2), 'turn': (lambda e: turn(e['d']), .3), 'breath': (lambda e: breath(), .22),
       'growl': (lambda e: growl(), .3), 'rustle': (lambda e: rustle(), .2), 'cave': (lambda e: cave(e['d']), .16), 'leap': (lambda e: leap(), .45),
       'steps': (lambda e: steps(e['d'], e['gap'], e.get('heavy')), .3), 'dawn': (lambda e: glint(2637), .3), 'chime': (lambda e: chime(e['k']), .24)}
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
