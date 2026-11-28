"""Download a subtitle font for one dubbing language, cut to the characters the film uses:
    python core/render/fontget.py <project> --lang ja --family "Zen Old Mincho:wght@700"
Takes every character of the lines' "<lang>" field in <project>/lines.json, asks Google Fonts (css2 API, &text=) for that subset and writes
<project>/fonts/sub-<lang>.woff2. The font's copyright line goes into <project>/fonts/OFL.txt (Google Fonts serves only OFL and Apache fonts;
check the family's license page). Fonts per language: TECHNIQUE.md §7. Exit 0 ok, 1 bad input, 2 network problem."""
import argparse, io, json, os, re, sys, urllib.parse, urllib.request
from fontTools.ttLib import TTFont

UA = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/120 Safari/537.36'   # css2 answers woff2 only to a browser


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return r.read()
    except Exception as e: sys.exit(print(f'fontget.py: {url[:90]}…: {e}', file=sys.stderr) or 2)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--lang', required=True); ap.add_argument('--family', required=True)
    a = ap.parse_args()
    lines = json.load(open(os.path.join(a.project, 'lines.json'), encoding='utf-8'))
    text = ''.join(sorted({c for L in lines for c in (L.get(a.lang) or '') if not c.isspace()}))
    if not text: sys.exit(f'fontget.py: no line has "{a.lang}"')
    css = get('https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(a.family, safe=':@;,') + '&text=' + urllib.parse.quote(text)).decode()
    urls = re.findall(r'url\((https://[^)]+)\)', css)
    if not urls: sys.exit(f'fontget.py: Google Fonts sent no font for "{a.family}" (check the name and weight)')
    data = get(urls[0]); os.makedirs(os.path.join(a.project, 'fonts'), exist_ok=True)
    out = os.path.join(a.project, 'fonts', f'sub-{a.lang}.woff2'); open(out, 'wb').write(data)
    name = TTFont(io.BytesIO(data))['name']; copy = (name.getDebugName(0) or '').strip(); fam = a.family.split(':')[0]
    lp = os.path.join(a.project, 'fonts', 'OFL.txt'); old = open(lp, encoding='utf-8').read() if os.path.exists(lp) else ''
    if f'=== {fam} ===' not in old:
        with open(lp, 'a', encoding='utf-8') as f: f.write(f'\n=== {fam} === (a subset, for dubbed subtitles)\n{copy}\nSIL Open Font License 1.1, https://openfontlicense.org\n')
    print(f'{out}: {len(text)} characters, {len(data)} bytes')


if __name__ == '__main__': main()
