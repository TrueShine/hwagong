"""Start a new style: python core/newstyle.py <folder> --ko 분청사기 --en "Buncheong Ware" --group 도자기·공예 --version v0.10
Makes styles/<folder>/ with everything a style needs, already wired the way the finished styles are:
  style.json (registry fields + palette)       motifs.js (PALETTE, and the shared sample scene drawn with plain fills)
  STYLE.md (the ten sections)                  DEMO.md
  frames/ (three stills of the sample scene, fonts, lines.json, titles.txt — renders as it is)
  demo/ (index.html reading ?lang=, timeline.js, lines.json with all eight language fields, build.sh with the language loop,
         mix.py taking --lang, TREATMENT.md, YOUTUBE.md, CREDITS, titles.txt, fonts)
Everything still to be written is marked TODO(newstyle). The style starts with "status": "wip" in style.json, which keeps it out of the docs
and the demo-language tests; when it ships, delete that field (a test then fails while any mark is left) and run python core/styles_index.py. Groups: see core/styles_index.py GROUPS.
Exit 0 made, 1 the folder exists or a bad argument."""
import argparse, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'core')); from styles_index import GROUPS  # noqa: E402
T = 'TODO(newstyle)'
LANGS = ['en', 'ja', 'zh', 'th', 'vi', 'es', 'fr', 'de']
PALETTE = {'paper': '#EFE6D2', 'ink': '#1E1A16', 'sky': '#1E2747', 'moon': '#F3E7C4', 'mountain': '#3A4A76', 'hill': '#2E3B62',
           'ground': '#E8E4DA', 'wall': '#E6D9BC', 'roof': '#C9A060', 'tiger': '#E08A3E', 'accent': '#C13A2C'}
SECTIONS = ['본질과 아닌 것', '재료와 렌더', '색', '글자와 자막', '움직임', '카메라 문법', '소리 팔레트', '이 매체만의 장면 전환', '안내자', '피할 것']


def files(slug, ko, en, group, version):
    pal = json.dumps(PALETTE, ensure_ascii=False)
    name = f'{slug}-demo'
    fonts_face = "await Promise.all([new FontFace('Title', 'url(fonts/title.woff2)'), new FontFace('Batang', 'url(fonts/batang.woff2)', { weight: '700' })"
    return {
        'style.json': json.dumps({'slug': slug, 'status': 'wip', 'ko': ko, 'en': en, 'version': version, 'group': group, 'look': f'{T}: 어떤 그림인가 한 줄',
                                  'fits': f'{T}: 어울리는 영상', 'demo': {'title': f'{T}: 데모 제목', 'seconds': 30, 'video': None},
                                  'size': '1080x1920', 'fps': 24, 'fonts': ['Jua', 'Gowun Batang'], 'palette': PALETTE}, ensure_ascii=False, indent=2) + '\n',
        'motifs.js': f"""// {ko} motifs. {T}: give the sample scene this style's material (see core/sample-scene.js for the pieces), then add the sets
// and characters the demo needs. Characters take pose objects and move only the way STYLE.md §5 says.
import {{ drawSample }} from '../../core/sample-scene.js';

export const PALETTE = {pal};
const C = PALETTE;

// the shared sample scene in this style; until it has its own look it uses the plain fills of drawSample
export function sample(P) {{
  drawSample(P, {{
    sky: () => {{ P.g.fillStyle = C.sky; P.g.fillRect(0, 0, P.W, P.H); }},
  }});
}}
""",
        'STYLE.md': f'# {ko} ({en}) — 갈래 규칙\n\n> {T}: 이 갈래를 한 문단으로. 참고(문법만): 무엇에서 배우고 무엇을 베끼지 않는지.\n\n'
                    + ''.join(f'## {i}. {s}\n\n{T}\n\n' for i, s in enumerate(SECTIONS, 1)),
        'DEMO.md': f'# {ko} 데모 — 만든 방법\n\n예시 하나일 뿐입니다. 이야기·구성·샷·타이밍을 다시 쓰지 마세요. 여기서 배울 것은 기법입니다.\n\n- **다시 만들기:** `sh styles/{slug}/demo/build.sh`\n\n## 배울 만한 기법\n- {T}\n',
        'frames/index.html': f"""<!doctype html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:#000}}canvas{{display:block}}</style></head><body>
<script type="module">
// {ko} style frames: t 0..1, 1..2, 2..3 — three stills. They start as the shared sample scene; {T}: three scenes that show this style best.
import {{ createPainter }} from '/core/brush.js';
import {{ PALETTE as C, sample }} from '/styles/{slug}/motifs.js';
const W = innerWidth, H = innerHeight;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
const g = cv.getContext('2d');
{fonts_face}].map(f => f.load().then(x => document.fonts.add(x))));
const P = createPainter(g, {{ W, H, paper: C.paper, ink: C.ink, titleFont: 'Title', bodyFont: 'Batang' }});
const L = Object.fromEntries((await (await fetch('lines.json')).json()).map(l => [l.id, l]));
const say = id => P.subtitle(L[id].text, {{ who: L[id].who }});
window.DUR = 3;
window.render = t => {{
  P.begin(); const k = Math.min(2, Math.floor(t));
  sample(P);
  if (k === 2) P.title('호랑이와 곶감', W / 2, 320, 120, {{ color: C.paper }});
  say(['a', 'b', 'c'][k]);
}};
window.READY = true;
</script></body></html>
""",
        'frames/lines.json': '[\n {"id": "a", "text": "눈 내리는 겨울밤, 배고픈 호랑이가 마을로 내려왔어요."},\n {"id": "b", "who": "엄마", "text": "자, 곶감 먹으렴!"},\n {"id": "c", "who": "호랑이", "text": "으악, 곶감이 나를 잡았다!"}\n]\n',
        'frames/titles.txt': '호랑이와 곶감\n',
        'demo/timeline.js': f"""// The one source of timing for picture, voice, music, sound and subtitles. Seconds. {T}: the demo's sections and lines.
export const DUR = 30;
export const SEC = {{ open: [0, 30] }};
export const SAY = [['l1', .5]];
""",
        'demo/lines.json': '[\n ' + json.dumps({'id': 'l1', 'text': f'{T}: 첫 대사', 'voice': 'ko-KR-SunHiNeural', 'rate': '+0%', **{k: T for k in LANGS}}, ensure_ascii=False) + '\n]\n',
        'demo/titles.txt': f'{T}\n',
        'demo/index.html': f"""<!doctype html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:#000}}canvas{{display:block}}</style></head><body>
<script type="module">
// {ko} demo film. {T}: the scenes. One example among many: its story, shots and timings are not a template.
import {{ createPainter }} from '/core/brush.js';
import {{ fit }} from '/core/layout.js';
import {{ PALETTE as C, sample }} from '/styles/{slug}/motifs.js';
import {{ DUR, SEC, SAY }} from './timeline.js';
const W = innerWidth, H = innerHeight;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
const g = cv.getContext('2d');
const Q = new URLSearchParams(location.search), LANG = Q.get('lang'), CLEAN = Q.has('clean');   // ?lang=ja: a dubbed version (its subtitles, font, voice lengths); ?clean=1: no subtitles, titles or words (thumbnail frames)
{fonts_face}, ...(LANG ? [new FontFace('SubL', `url(fonts/sub-${{LANG}}.woff2)`, {{ weight: '700' }})] : [])].map(f => f.load().then(x => document.fonts.add(x))));
const LINES = Object.fromEntries((await (await fetch('lines.json')).json()).map(l => [l.id, l]));
const DURS = await fetch(LANG ? `voice/${{LANG}}/dur.json` : 'voice/dur.json').then(r => r.ok ? r.json() : {{}});   // no voices before the first build.sh: 2 s a line
const P = createPainter(g, {{ W, H, paper: C.paper, ink: C.ink, titleFont: 'Title', bodyFont: LANG ? 'SubL' : 'Batang' }});
const SUBS = SAY.map(([id, t0], i) => {{ const next = SAY[i + 1]?.[1] ?? DUR; return {{ id, t0, t1: Math.min(t0 + Math.max(1.8, (DURS[id] ?? 2) + .6), next - .05) }}; }});
const L = fit(P);   // places the 1080x1920 design coordinates below on the real canvas (core/layout.js): the same page renders at 540x960
// on-screen words [id, text, t0, t1, x, y, size], x/y the centre and baseline in design coordinates. {T}: the demo's own words.
const WORDS = [['title', '호랑이와 곶감', .5, 5, 540, 320, 120]];
const shown = t => CLEAN ? [] : WORDS.filter(w => t >= w[2] && t < w[3]).map(([id, text, , , x, y, size]) => ({{ id, text, at: L.at(x, y), size: L.len(size) }}));
const boxOf = ({{ text, at: [x, y], size }}) => {{   // where P.title draws it: centred on x, baseline y, shadow 3 px down-right
  g.font = `${{size}}px Title`; const m = g.measureText(text);
  return {{ x0: x - m.width / 2, y0: y - m.actualBoundingBoxAscent, x1: x + m.width / 2 + 3, y1: y + m.actualBoundingBoxDescent + 3 }};
}};

function open(t) {{ sample(P); }}
const SCENES = [['open', open]];
window.DUR = DUR;
window.render = t => {{
  P.begin();
  const [, fn] = SCENES.find(([k]) => t >= SEC[k][0] && t < SEC[k][1]) ?? SCENES[SCENES.length - 1];
  g.save(); fn(t); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const w of shown(t)) P.title(w.text, ...w.at, w.size, {{ color: C.paper }});
  const sub = !CLEAN && SUBS.find(s => t >= s.t0 && t < s.t1);
  if (sub) P.subtitle(LANG ? LINES[sub.id][LANG] : LINES[sub.id].text, LANG ? {{}} : {{ who: LINES[sub.id].who }});
}};
window.TEXTS = t => shown(t).map(w => ({{ id: w.id, text: w.text, ...boxOf(w) }}));   // for core/render/readcheck.mjs (not the subtitles)
window.EV = SAY.map(([id, t]) => ({{ t, type: 'voice', id }}));
window.READY = true;
</script></body></html>
""",
        'demo/build.sh': f"""#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" {name} <langs>
set -e
HERE=$(dirname "$(realpath "$0")")
LIB=${{LIB:-$(cd "$HERE/../../.." && pwd)}}
export LIB
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/{name}.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/{name}.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/{name}.mp4" 24 0
# {T}: the poster frame (the most striking moment) and the thumbnail frame (?clean=1: the same picture with no words on it)
node core/render/still.mjs "$HERE" 1.0 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_1.0.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 2.0 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_2.0.jpg" "$HERE" --title "{T}" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
""",
        'demo/mix.py': f'''"""{ko} demo — score, sound effects, voice and mix → out/mix.wav, cues.json. {T}: the score and the sound effects (STYLE.md §7).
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
LINES = {{l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))}}
LANG = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else None
VDIR = os.path.join(HERE, 'voice', *([LANG] if LANG else []))
VDUR = json.load(open(os.path.join(VDIR, 'dur.json'), encoding='utf-8'))
N = int((DUR + 1.5) * SR)
music, fx, voice = (np.zeros((N, 2), np.float32) for _ in range(3))

t, i, beat = 0.0, 0, 60 / 90   # a quiet gayageum line under everything until the score is written
while t < DUR - 1:
    S.add(music, K.pluck('gayageum', ['D4', 'E4', 'G4', 'A4'][i % 4], beat * .9, vel=.6), t, .35, -.2); t += beat; i += 1

cues, starts = [], [e for e in ev if e['type'] == 'voice']
for i, e in enumerate(starts):
    x, sr = sf.read(os.path.join(VDIR, e['id'] + '.wav'), dtype='float32')
    x = S.compress(S.norm(soxr.resample(x, sr, SR).astype(np.float32), .9), thr=.3, ratio=3).astype(np.float32)
    S.add(voice, x, e['t'], .55, 0)
    nxt = starts[i + 1]['t'] if i + 1 < len(starts) else DUR
    cues.append({{'t0': round(e['t'], 3), 't1': round(min(e['t'] + max(1.8, VDUR[e['id']] + .6), nxt - .05), 3), 'text': LINES[e['id']]['text']}})
if not LANG: json.dump(cues, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

from scipy.ndimage import maximum_filter1d, uniform_filter1d   # noqa: E402
duck = uniform_filter1d(maximum_filter1d((np.abs(voice).max(axis=1) > .02).astype(np.float32), int(.25 * SR)), int(.15 * SR))
rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x).max(axis=1) > 1e-4] ** 2)))
music *= (rms(voice) / rms(music)) * 10 ** (-10 / 20)
out = music * (1 - .5 * duck)[:, None] + fx * .9 + voice
out = np.stack([S.limit(out[:, c], .95) for c in range(2)], axis=1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', f'mix.{{LANG}}.wav' if LANG else 'mix.wav'), out[:int(DUR * SR)], SR, subtype='PCM_24')
print(f'mix: {{DUR:.1f}}s, cues {{len(cues)}}')
''',
        'demo/TREATMENT.md': f'# {T}: 데모 제목 — 기획서\n\n## 구조 후보\n1. {T}\n\n## 한 줄 요약과 흐름\n{T}\n\n## 샷 목록\n| # | 시각 | 크기·이동 | 이유 |\n|---|---|---|---|\n| 1 | 0– | {T} | |\n\n## 소리 설계\n{T}\n',
        'demo/YOUTUBE.md': f'## 제목 후보\n1. {T}\n## 설명\n{T}\n그림·음악·효과음은 모두 코드로 만들었고, 목소리는 마이크로소프트 TTS입니다.\n## 해시태그\n#Shorts #옛이야기\n## 고정 댓글\n{T}\n'
                           + ''.join(f'\n## {h}\n{T}\n' for h in ['English', '日本語', '中文（简体）', 'ไทย', 'Tiếng Việt', 'Español', 'Français', 'Deutsch']),
        'demo/CREDITS': f'{T}: 데모 제목 (hwagong {slug} demo) — third-party material\n\nVoice: Microsoft Edge text-to-speech via edge-tts (https://github.com/rany2/edge-tts).\nFonts: see fonts/OFL.txt (SIL Open Font License 1.1). {T}: download the subsets for the demo\'s own text (TECHNIQUE.md §8).\nMusic and sound effects: synthesised in code (core/audio), no samples.\nPictures: drawn in code (styles/{slug}/), no images.\nStory: {T}\n',
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slug'); ap.add_argument('--ko', required=True); ap.add_argument('--en', required=True)
    ap.add_argument('--group', required=True); ap.add_argument('--version', required=True)
    a = ap.parse_args()
    if not re.fullmatch(r'[a-z][a-z0-9-]*', a.slug): sys.exit(f'newstyle.py: folder "{a.slug}": lower-case letters, digits and - only (e.g. buncheong)')
    if not re.fullmatch(r'v\d+\.\d+', a.version): sys.exit(f'newstyle.py: version "{a.version}" should look like v0.10')
    d = os.path.join(ROOT, 'styles', a.slug)
    if os.path.exists(d): sys.exit(f'newstyle.py: {d} exists; pick another folder name')
    if a.group not in GROUPS: sys.exit(f'newstyle.py: group "{a.group}" is not one of {", ".join(GROUPS)}')
    for rel, text in files(a.slug, a.ko, a.en, a.group, a.version).items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(text)
    fonts = os.path.join(ROOT, 'styles', 'hanji', 'frames', 'fonts')   # covers the sample scene's text; the demo needs its own subsets
    for sub in ('frames', 'demo'): shutil.copytree(fonts, os.path.join(d, sub, 'fonts'))
    os.chmod(os.path.join(d, 'demo', 'build.sh'), 0o755)
    print(f'newstyle.py: made styles/{a.slug}/ — next: the material in motifs.js, frames (node core/render/still.mjs styles/{a.slug}/frames 0.5 1.5 2.5 '
          f'--size 1080x1920), STYLE.md, the demo; every {T} must go; then python core/styles_index.py')


if __name__ == '__main__': main()
