"""Every character a film shows must be in its fonts (subset fonts otherwise fall back silently to a system font).
    python core/render/fontcheck.py <project>
Subtitles: the "text" and "who" of every line in <project>/lines.json are checked against the subtitle font, fonts/batang.woff2
(every fonts/*.woff2 when there is no batang.woff2). Titles: every character in <project>/titles.txt (titles, seals, sound words)
is checked against every fonts/*.woff2. A dubbing font fonts/sub-<lang>.woff2 (sub-ja.woff2) is checked against every line's
"<lang>" translation only. Exit 0 all covered, 1 characters missing (listed), 2 nothing to check."""
import glob, json, os, re, sys
from fontTools.ttLib import TTFont

if len(sys.argv) != 2: print(__doc__, file=sys.stderr); sys.exit(2)
P = sys.argv[1]
ink = lambda s: {c for c in s if not c.isspace()}
subs, titles, langs = set(), set(), {}
lp, tp = os.path.join(P, 'lines.json'), os.path.join(P, 'titles.txt')
if os.path.exists(lp):
    LINES = json.load(open(lp, encoding='utf-8'))
    for L in LINES: subs |= ink(L.get('text', '') + L.get('who', ''))
lang_of = lambda f: (m := re.fullmatch(r'sub-([a-z]{2,3})\.woff2', os.path.basename(f))) and m[1]
if os.path.exists(tp): titles = ink(open(tp, encoding='utf-8').read())
fonts = sorted(glob.glob(os.path.join(P, 'fonts', '*.woff2')))
if not (subs or titles) or not fonts: print('fontcheck: nothing to check (need lines.json or titles.txt, and fonts/*.woff2)', file=sys.stderr); sys.exit(2)
sub_font = os.path.join(P, 'fonts', 'batang.woff2')
bad = 0
for f in fonts:
    if (lang := lang_of(f)) and not os.path.exists(lp): print(f'SKIP    {os.path.basename(f)}: no lines.json to check it against'); continue
    if lang: need = set().union(*(ink(L.get(lang) or '') for L in LINES))
    else: need = titles | (subs if (f == sub_font or not os.path.exists(sub_font)) else set())
    cmap = TTFont(f).getBestCmap()
    miss = sorted(c for c in need if ord(c) not in cmap)
    fix = f'core/render/fontget.py {P} --lang {lang} --family …' if lang else 'download the font again with these characters (TECHNIQUE.md §8)'
    if miss: bad = 1; print(f"MISSING {os.path.basename(f)}: {''.join(miss)}  → {fix}")
    else: print(f"OK      {os.path.basename(f)}: {len(need)} characters")
sys.exit(bad)
