"""The style registry → the docs: python core/styles_index.py [--check] [--root <repo>]
Reads every styles/*/style.json and rewrites two generated blocks: the poster gallery at the top of README.md (between
<!-- gallery:start --> and <!-- gallery:end -->) and the style list in styles/README.md (between <!-- styles:start --> and
<!-- styles:end -->). --check writes nothing and exits 1 if a block is out of date (a test runs it); run without it after adding a style.
Each style.json needs slug, ko, en, version (v0.6), group (one of GROUPS), look (what the pictures look like), fits (what films it suits)
and demo {title, seconds, video} (video null until the release is out). A style being built says "status": "wip": it stays out of the
docs and needs none of these yet (newstyle.py starts every style that way; remove the field when it ships). Exit 0 ok, 1 a bad style.json or (with --check) stale docs."""
import argparse, glob, json, os, re, sys

GROUPS = ['옛 그림', '도자기·공예', '종이·인쇄·글씨', '돌·벽·건축', '근현대 레트로', '놀이·무대', '재료가 주인공']
NEED = ['slug', 'ko', 'en', 'version', 'group', 'look', 'fits', 'demo']
PER_ROW = 5


def load(root):
    styles, bad = [], []
    for p in sorted(glob.glob(os.path.join(root, 'styles', '*', 'style.json'))):
        where = os.path.relpath(p, root)
        try: s = json.load(open(p, encoding='utf-8'))
        except ValueError as e: bad.append(f'{where}: not valid JSON ({e})'); continue
        if s.get('status') == 'wip': continue
        miss = [k for k in NEED if not s.get(k)] + [f'demo.{k}' for k in ('title', 'seconds') if not (s.get('demo') or {}).get(k)]
        if miss: bad.append(f'{where}: missing {", ".join(miss)}')
        elif s['group'] not in GROUPS: bad.append(f'{where}: group "{s["group"]}" is not one of {", ".join(GROUPS)}')
        elif not re.fullmatch(r'v\d+\.\d+', str(s['version'])): bad.append(f'{where}: version "{s["version"]}" should look like v0.6')
        else: styles.append(s)
    if bad: sys.exit('\n'.join(f'styles_index.py: {b}' for b in bad))
    return sorted(styles, key=lambda s: tuple(int(n) for n in s['version'][1:].split('.')))


def gallery(styles):
    out = ['<table>']
    for i in range(0, len(styles), PER_ROW):
        row = styles[i:i + PER_ROW]
        out.append('<tr>' + ''.join(f'<th>{s["ko"]}</th>' for s in row) + '</tr>')
        out.append('<tr>\n' + '\n'.join(f'<td><img src="styles/{s["slug"]}/poster.jpg" width="200" alt="{s["ko"]} 데모 「{s["demo"]["title"]}」"></td>' for s in row) + '\n</tr>')
        link = lambda d: f'▶ <a href="{d["video"]}">「{d["title"]}」</a> {d["seconds"]}초' if d.get('video') else f'「{d["title"]}」 준비 중'
        out.append('<tr>\n' + '\n'.join(f'<td>{link(s["demo"])}</td>' for s in row) + '\n</tr>')
    return '\n'.join(out + ['</table>'])


def table(styles):
    rows = ['| 갈래 | 영어 | 폴더 | 상태 | 묶음 | 어떤 그림인가 | 어울리는 영상 |', '|---|---|---|---|---|---|---|']
    rows += [f'| {s["ko"]} | {s["en"]} | [`{s["slug"]}`]({s["slug"]}/STYLE.md) | {s["version"]} | {s["group"]} | {s["look"]} | {s["fits"]} |' for s in styles]
    return '\n'.join(rows)


def put(text, name, block, path):
    a, b = f'<!-- {name}:start -->', f'<!-- {name}:end -->'
    if a not in text or b not in text: sys.exit(f'styles_index.py: {path} has no {a} … {b} block')
    i = text.index(a) + len(a); j = text.find(b, i)
    if j < 0: sys.exit(f'styles_index.py: {path}: {b} must come after {a}')
    return text[:i] + '\n' + block + '\n' + text[j:]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true')
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    a = ap.parse_args(); styles = load(a.root); stale = []
    for rel, name, block in (('README.md', 'gallery', gallery(styles)), (os.path.join('styles', 'README.md'), 'styles', table(styles))):
        p = os.path.join(a.root, rel); old = open(p, encoding='utf-8').read(); new = put(old, name, block, rel)
        if new == old: continue
        if a.check: stale.append(rel)
        else: open(p, 'w', encoding='utf-8').write(new); print(f'styles_index.py: rewrote {rel}')
    if stale: sys.exit(f'styles_index.py: out of date: {", ".join(stale)} — run python core/styles_index.py')
    print(f'styles_index.py: {len(styles)} styles')


if __name__ == '__main__': main()
