"""혹부리 영감 — score, sound effects, voice and mix → out/mix.wav, cues.json.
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
rng = np.random.default_rng(9)
at = lambda typ: [e for e in ev if e['type'] == typ]
sec = {e['part']: e for e in at('music')}


def each_beat(part, fn):
    s = sec[part]; beat = 60 / s['bpm']; t = s['from']; i = 0
    while t < s['to'] - 1e-6: fn(t, i, beat); t += beat; i += 1


# ── the old men's songs: the haegeum sings (gyemyeonjo on D), the bad singer wobbles off pitch
TUNE = [('A4', 1), ('C5', .5), ('D5', 1.5), ('C5', .5), ('A4', .5), ('G4', 1), ('A4', 1.5), ('D4', 1), ('F4', .5), ('G4', 1.5)]
for s in at('song'):
    t, beat = s['from'], .42
    for i, (p, d) in enumerate(TUNE):
        if t >= s['to']: break
        dur = min(d * beat * 1.05, s['to'] - t)
        if s['good']: x = G.haegeum(p, dur, v=.8, slide=[(0, -.6), (min(.12, dur * .3), 0)])
        else: x = G.haegeum(K.midi(p) + rng.choice([-1.4, -.7, .8, 1.6]), dur, v=.8, slide=[(0, 0), (dur * .7, rng.choice([-2.5, 2]))], vib=(9, .9))
        S.add(music, x, t, .42, .15); t += d * beat

# ── gosu's drum: jungmori-ish strokes under the storyteller (buk on 1, kung/deok in between)
def gosu(t, i, beat):
    st = [G.buk(.9), None, G.janggu('deok'), None, G.janggu('kung'), G.janggu('deok')][i % 6]
    if st is not None: S.add(music, st, t, .32 if i % 6 else .5, -.1)
each_beat('open', gosu); each_beat('close', gosu)
for i, p in enumerate(['D4', 'F4', 'G4', 'A4', 'C5']): S.add(music, K.pluck('gayageum', p, .6, vel=.6), 5.0 + i * .2, .3, -.25)
# ── road: daegeum alone, a long breath that bends down as night falls
for t, p, d, sl in [(10.8, 'A4', 3.0, None), (14.2, 'G4', 2.6, [(0, 0), (2.2, -2)]), (17.2, 'D4', 2.6, None)]:
    S.add(music, G.daegeum(p, d, v=.55, breath=.32, slide=sl), t, .32, .2)
# ── dokkaebi play: janggu and kkwaenggwari (jajinmori feel); the greedy scene stops at the hush
def nori(t, i, beat):
    S.add(music, G.janggu(['deong', 'deok', 'kung', 'deok'][i % 4]), t, .3, .1)
    if i % 2 == 0: S.add(music, G.kkwaenggwari(.8), t, .18, -.3)
each_beat('joy', nori)
def nori_from(part, start):
    s = sec[part]; beat = 60 / s['bpm']; t = start; i = 0
    while t < s['to'] - 1e-6: nori(t, i, beat); t += beat; i += 1
nori_from('hut1', 21.8)
cut = int(23.4 * SR); music[cut:int(27.6 * SR)] *= 0   # the play stops for the question and answer (voices carry it)
nori_from('hut2', 33.6)   # the drums keep going under the bad song: the off-key singing is funnier for it
music[int(41.2 * SR):int(42.0 * SR)] *= 0              # second hush before the slap

# ── sound effects on the picture's events
def brush_swish(d=.5):
    n = S.noise(d); return S.norm(S.bp(n, 1800, 7000) * np.sin(np.pi * S.t_(d) / d) ** 1.5)
def paper(d=.45):
    x = S.whoosh(d, .6) * .6 + S.bp(S.noise(d), 2500, 8000) * (rng.random(int(round(d * SR))) > .97) * .8
    return S.norm(x * np.sin(np.pi * S.t_(d) / d))
def poof():
    return S.norm(S.lp(S.noise(.35), 900) * S.env_exp(.35, .08)) * .8
def slap():
    x = S.thump(1.0, 120); n = S.bp(S.noise(.12), 1200, 6000) * S.env_exp(.12, .02); x[:len(n)] += n * 1.2
    return S.norm(x)
def coins():
    out = np.zeros(int(1.0 * SR))
    for k in range(7):
        d = G.kkwaenggwari(.4 + rng.random() * .3); s = int(rng.random() * .7 * SR); out[s:s + len(d)] += d[:len(out) - s] * .5
    return S.norm(out)
SFX = {
    'buk': lambda e: (G.buk(1.0), .55, 0), 'brush': lambda e: (brush_swish(), .25, .1), 'seal': lambda e: (S.thump(1.0, 110), .5, .2),
    'creak': lambda e: (np.concatenate([S.creak(.6) for _ in range(3)]), .25, .3), 'poof': lambda e: (poof(), .5, .2),
    'swing': lambda e: (S.whoosh(.25, 1), .45, 0), 'pop': lambda e: (S.pop(1), .7, .1), 'coins': lambda e: (coins(), .35, -.2),
    'slap': lambda e: (slap(), .7, 0), 'page': lambda e: (paper(), .35, -.1),
}
for e in ev:
    f = SFX.get(e['type'])
    if f: x, gain, pan = f(e); S.add(fx, np.asarray(x, np.float32), e['t'], gain, pan)
    if e['type'] == 'steps':
        t = e['t']
        while t < e['to']: S.add(fx, S.thump(.45, 90), t, .22, -.2); t += .5

# ── ambience: market murmur by day, wind then insects at night
def bed(a, b, x, gain):
    tt = S.t_(b - a); x = np.pad(x, (0, max(0, len(tt) - len(x))))[:len(tt)]
    S.add(amb, x * np.minimum(1, np.minimum(tt / .8, (b - a - tt) / .8)), a, gain)
murmur = S.bp(S.brown(12), 200, 1400) * (1 + .5 * np.sin(2 * np.pi * .4 * S.t_(12)))
bed(0, 10.5, murmur, .1); bed(44, 48.6, murmur, .1)
wind = S.lp(S.brown(12), 500); bed(10.5, 20, wind, .1)
cr = S.bp(S.noise(24), 4200, 4800) * (np.sin(2 * np.pi * 26 * S.t_(24)) > .6) * (np.sin(2 * np.pi * .7 * S.t_(24)) > -.2)
bed(17, 44, cr, .05)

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
music *= (rms(voice) / rms(music)) * 10 ** (-9 / 20)
out = music * (1 - .5 * duck)[:, None] + amb * (1 - .3 * duck)[:, None] + fx * .9 + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {DUR:.1f}s, cues {len(cues)}')
