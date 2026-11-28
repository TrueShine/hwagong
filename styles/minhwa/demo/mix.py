"""해님 달님 — score, sound effects, voice and mix → out/mix.wav, cues.json.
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
rng = np.random.default_rng(5)
at = lambda typ: [e for e in ev if e['type'] == typ]
sec = {e['part']: e for e in at('music')}

# ── score: pentatonic (pyeongjo on G: G A C D E), gayageum melody, daegeum breath, janggu rhythm
PY_ = ['G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5']
GY_ = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5']   # gyemyeonjo colour for the night


def bars(part, fn):
    s = sec[part]; beat = 60 / s['bpm']; t = s['from']; i = 0
    while t < s['to'] - 1e-6:
        fn(t, i, beat); t += beat; i += 1


def melody(part, notes, every=1, vel=.7, transpose=0, gain=.5, pan=-.2, vib=True):
    seq = list(notes)
    def f(t, i, beat):
        if i % every: return
        p = seq[(i // every) % len(seq)]
        if p is None: return
        m = K.midi(p) + transpose
        S.add(music, K.pluck('gayageum', m, beat * every * .95, vel=vel, vib=(5.5, .3, .25) if vib else None), t, gain, pan)
    bars(part, f)


def jang(part, pattern, gain=.35):
    def f(t, i, beat):
        st = pattern[i % len(pattern)]
        if st: S.add(music, G.janggu(st), t, gain, .1)
    bars(part, f)


# hook: roar is the downbeat; one gayageum run answers it
S.add(music, G.buk(), 0.35, .7)
for i, p in enumerate(['D4', 'E4', 'G4', 'A4', 'C5', 'D5']): S.add(music, K.pluck('gayageum', p, .5, vel=.7), 2.9 + i * .18, .45, -.2)
# title: gutgeori feel, the melody climbs then settles
jang('title', ['deong', None, 'kung', 'deok', None, 'kung'])
melody('title', ['G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4', None], every=1)
S.add(music, G.daegeum('D5', 3.0, v=.6, slide=[(0, -2), (.4, 0)]), sec['title']['from'] + 2.0, .3, .25)
# passes: faster each time (the melody is transposed up two semitones per pass)
passes = [e['t'] for e in at('pop')]
jang('pass', ['deong', 'deok', 'kung', 'deok'], .32)
for k, p0 in enumerate([sec['pass']['from']] + passes):
    p1 = passes[k] if k < len(passes) else sec['pass']['to']
    beat = 60 / (108 + 12 * k); t = p0; i = 0
    while t < p1 - 1e-6 and t < sec['pass']['to']:
        S.add(music, K.pluck('gayageum', K.midi(['D4', 'E4', 'G4', 'A4', 'G4', 'E4'][i % 6]) + 2 * k, beat * .9, vel=.65), t, .45, -.2); t += beat; i += 1
for p in passes: S.add(music, G.buk(.9), p, .6)
# night: jing opens it, a daegeum line over sparse geomungo, haegeum when the paper tears
S.add(music, G.jing(4.0), sec['night']['from'], .45)
for t, p, d in [(24.6, 'A4', 3.5), (28.4, 'G4', 2.6), (31.2, 'D5', 3.2), (36.0, 'C5', 2.8)]: S.add(music, G.daegeum(p, d, v=.55, breath=.3), t, .3, .2)
bars('night', lambda t, i, beat: S.add(music, K.pluck('geomungo', ['D3', 'A2', 'D3', 'G2'][(i // 2) % 4], beat * 1.6, vel=.8), t, .55, -.1) if i % 2 == 0 else None)
tear = at('tear')[0]['t']
S.add(music, G.haegeum('A5', 1.6, slide=[(0, 0), (1.2, -3)]), tear + .05, .3, .3)
# rope: brisk, rising; everything stops at the snap
jang('rope', ['deong', None, 'deok', 'kung'], .3)
snap = at('snap')[0]['t']
def rope_mel(t, i, beat):
    if t < snap - .1: S.add(music, K.pluck('gayageum', K.midi(PY_[3 + i % 6]) + (2 if t > at('rope')[0]['t'] else 0), beat * .9, vel=.6), t, .4, -.2)
bars('rope', rope_mel)
S.add(music, G.haegeum('D5', 2.6, slide=[(0, 0), (2.4, 7)]), at('rope')[0]['t'], .28, .3)
# trim the rope section's music at the snap (second silence follows the fall)
cut = int(snap * SR); music[cut:int(sec['peak']['from'] * SR)] *= np.linspace(1, 0, max(1, int(sec['peak']['from'] * SR) - cut))[:, None] ** 4
# peak: jing, then a daegeum melody that climbs to the top note and a gayageum shimmer
b = at('bloom')[0]['t']
S.add(music, G.jing(5.0), b, .55)
for t, p, d in [(b + .6, 'A4', 1.6), (b + 2.2, 'C5', 1.4), (b + 3.6, 'D5', 1.6), (b + 5.2, 'G5', 2.0)]: S.add(music, G.daegeum(p, d, v=.6), t, .32, .2)
for i, p in enumerate(['G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5'] * 2): S.add(music, K.pluck('gayageum', p, .7, vel=.5), b + 1.0 + i * .38, .28, -.3)
# close: cheerful, then a last janggu stroke at the loop point
jang('close', ['deong', None, 'deok', 'kung', 'deok', None])
melody('close', ['D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', None], every=1, gain=.42)
S.add(music, G.janggu('deong'), DUR - .1, .4)

# ── sound effects on the picture's events
def brush_swish(d=.5):
    n = S.noise(d); e = np.sin(np.pi * S.t_(d) / d) ** 1.5
    return S.norm(S.bp(n, 1800, 7000) * e * (1 + .6 * np.sin(2 * np.pi * 13 * S.t_(d))))

def paper(d=.45):
    x = S.whoosh(d, .6) * .6 + S.bp(S.noise(d), 2500, 8000) * (rng.random(int(round(d * SR))) > .97) * .8
    return S.norm(x * np.sin(np.pi * S.t_(d) / d))

def tear_snd(d=.38):
    crack = S.bp(S.noise(d), 900, 5000) * (rng.random(int(round(d * SR))) > .85)
    return S.norm(S.lp(crack, 6000) * S.env_exp(d, .12))

def snap_snd():
    return S.norm(S.hp(S.noise(.08), 1500) * S.env_exp(.08, .01) + S.creak(.7)[:int(.08 * SR)] * .3)

def knock_snd():
    x = S.thump(1.0, 150); c = S.clack(.5, .7); x[:len(c)] += c * .5
    return x

SFX = {
    'roar': lambda e: (S.roar(1.4, 1.0), .6, 0),
    'brush': lambda e: (brush_swish(), .25, .1),
    'seal': lambda e: (S.thump(1.0, 110), .55, .2),
    'flap': lambda e: (np.concatenate([S.whoosh(.12, 1)] * 3), .25, .4),
    'whoosh': lambda e: (S.whoosh(.3, 1), .35, .4),
    'pop': lambda e: (S.pop(1), .4, .3),
    'chomp': lambda e: (np.concatenate([S.clack(.7, 1), np.zeros(int(.08 * SR)), S.clack(.6, .8)]), .45, .2),
    'jing': lambda e: (np.zeros(10, np.float32), 0, 0),   # scored in the music
    'knock': lambda e: (knock_snd(), .6, 0),
    'tear': lambda e: (tear_snd(), .5, .1),
    'scramble': lambda e: (S.bp(S.noise(1.6), 1500, 6000) * np.abs(np.sin(np.pi * S.t_(1.6) * 7)) ** 3 * .6, .25, -.1),
    'rope': lambda e: (np.concatenate([S.creak(.5) for _ in range(5)]), .22, .1),
    'rope_old': lambda e: (np.concatenate([S.creak(.6) for _ in range(4)]), .25, .3),
    'snap': lambda e: (snap_snd(), .55, .3),
    'thud': lambda e: (G.buk(1.0), .7, .2),
    'bloom': lambda e: (S.ding(.6), .2, 0),
    'page': lambda e: (paper(), .35, -.1),
}
for e in ev:
    f = SFX.get(e['type'])
    if f:
        x, gain, pan = f(e)
        if gain: S.add(fx, np.asarray(x, np.float32), e['t'], gain, pan)
    if e['type'] == 'steps':
        t = e['t']
        while t < e['to']: S.add(fx, S.thump(.5, 90), t, .25, -.2); t += .36
    if e['type'] == 'thud':   # the comic tag after the fall: two wood-block knocks
        S.add(fx, G.moktak(), e['t'] + .22, .5, .2); S.add(fx, G.moktak(), e['t'] + .42, .5, .2)

# ── ambience: mountain wind by day, crickets at night; nothing in the two silences except a breath of wind
def bed(a, b, x, gain):
    tt = S.t_(b - a); x = np.pad(x, (0, max(0, len(tt) - len(x))))[:len(tt)]
    S.add(amb, x * np.minimum(1, np.minimum(tt / .8, (b - a - tt) / .8)), a, gain)
wind = S.lp(S.brown(DUR + 1), 500)
bed(0, 23.6, wind, .12); bed(23.6, 50.2, wind[int(23.6 * SR):], .06); bed(50.2, DUR, wind[int(50.2 * SR):], .08)
cr = S.bp(S.noise(16), 4200, 4800) * (np.sin(2 * np.pi * 26 * S.t_(16)) > .6) * (np.sin(2 * np.pi * .7 * S.t_(16)) > -.2)
bed(25.5, 41.0, cr, .05)

# ── voice: compress each line, place it, and write the subtitle cues
cues = []
starts = [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = soxr.resample(x, sr, SR).astype(np.float32)
    x = S.compress(S.norm(x, .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = starts[i + 1]['t'] if i + 1 < len(starts) else DUR
    cues.append({'t0': round(e['t'], 3), 't1': round(min(e['t'] + max(1.8, VDUR[e['id']] + .6), nxt - .05), 3), 'text': LINES[e['id']]['text']})
if not LANG: json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ── mix: duck the music and ambience under the voice, balance, limit
venv = np.abs(voice).max(axis=1)
from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
duck = uniform_filter1d(maximum_filter1d((venv > .02).astype(np.float32), int(.25 * SR)), int(.15 * SR))
gain = 1 - .55 * duck
rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x).max(axis=1) > 1e-4] ** 2))) if np.any(np.abs(x) > 1e-4) else 1.0
music *= (rms(voice) / rms(music)) * 10 ** (-10 / 20)   # voice about 10 dB over the music
out = music * gain[:, None] + amb * (1 - .3 * duck)[:, None] + fx * .9 + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{LANG}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
# low-end check: 20-120 Hz energy relative to the rest
X = np.abs(np.fft.rfft(out[:, 0][::4])); f = np.fft.rfftfreq(len(out[:, 0][::4]), 4 / SR)
lo, rest = X[(f > 20) & (f < 120)].sum(), X[f >= 120].sum()
print(f'mix: {DUR:.1f}s, low/rest energy {20 * np.log10(lo / rest):.1f} dB, cues {len(cues)}')
