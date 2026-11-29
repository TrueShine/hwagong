"""The demo gallery (GitHub Pages): python core/gallery.py [--out site] [--check-links] [--root <repo>]
Reads every released style's style.json (the registry core/styles_index.py also reads) and writes <out>/index.html and <out>/posters/<slug>.jpg:
one card per style with its demo playing in the page (no download), a language switch for the eight dubbed versions, and links to the style's rules.
The films are the GitHub Release files named in demo.video; a dub is the same name with .<lang>.mp4 (core/render/dub.sh). GitHub serves those as
application/octet-stream, which iPhone Safari will not play in a <video>, so the page plays a smaller web copy (720p) from the Pages site itself, where
it is served as video/mp4; the release file stays as the link to open when a browser still will not play. --films fetches every release file, makes
the web copies under <out>/films/ (ffmpeg; a copy already there is kept, a copy no film needs is removed) and exits 1 if a film is missing.
A style still in progress ("status": "wip") or without a released video is left out. --check-links only asks GitHub that every film is there.
The page is built and published by .github/workflows/pages.yml on every push to main. Exit 0 ok, 1 a missing film (with --films or --check-links)."""
import argparse, glob, html, json, os, shutil, subprocess, sys, tempfile, urllib.parse, urllib.request

LANGS = [('ko', '한국어'), ('en', 'English'), ('ja', '日本語'), ('zh', '中文'), ('th', 'ไทย'), ('vi', 'Tiếng Việt'), ('es', 'Español'), ('fr', 'Français'), ('de', 'Deutsch')]
REPO = 'https://github.com/TrueShine/hwagong'
E = lambda s: html.escape(str(s), quote=True)


def styles(root):
    out = []
    for p in sorted(glob.glob(os.path.join(root, 'styles', '*', 'style.json'))):
        s = json.load(open(p, encoding='utf-8'))
        if s.get('status') == 'wip' or not (s.get('demo') or {}).get('video'): continue
        out.append(s)
    return sorted(out, key=lambda s: tuple(int(n) for n in s['version'][1:].split('.')))


def film(video, lang): return video if lang == 'ko' else video[:-4] + f'.{lang}.mp4'


# where a film's web copy lives on the site: films/<release tag>/<file name>, so a re-release under a new tag never reuses an old copy
def web(url): return 'films/' + '/'.join(p for p in urllib.parse.urlparse(url).path.split('/')[-2:] if p)


def card(s):
    d = s['demo']
    srcs = ' '.join(f'data-{k}="{E(web(film(d["video"], k)))}"' for k, _ in LANGS)
    return f'''<article class="card">
  <div class="screen"><video controls playsinline preload="none" poster="posters/{E(s["slug"])}.jpg" src="{E(web(d["video"]))}" data-full="{E(d["video"])}" {srcs}></video>
    <a class="fallback" href="{E(d["video"])}" hidden>이 브라우저에서 재생이 안 되면 영상 파일 열기</a></div>
  <div class="meta">
    <h2>{E(s["ko"])} <span class="en">{E(s["en"])}</span></h2>
    <p class="demo">「{E(d["title"])}」 · {E(d["seconds"])}초 · {E(s["version"])}</p>
    <p class="look">{E(s["look"])}</p>
    <p class="links"><a href="{REPO}/blob/main/styles/{E(s["slug"])}/STYLE.md">규칙 문서</a> · <a href="{REPO}/tree/main/styles/{E(s["slug"])}/demo">데모 소스</a></p>
  </div>
</article>'''


PAGE = '''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>화공 데모 갤러리</title>
<meta name="description" content="화공(hwagong): 한국화 스타일의 짧은 영상을 코드로 만드는 Claude Code 스킬. 갈래마다 데모 영상을 바로 재생하고, 8개 언어 더빙판으로 바꿔 볼 수 있습니다.">
<style>
:root {{ --bg: #17110D; --panel: #231A14; --ink: #F1E6CF; --muted: #BFAE92; --accent: #D9542A; --line: #3A2C22; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif; }}
header, main, footer {{ max-width: 1180px; margin: 0 auto; padding: 0 16px; }}
header {{ padding-top: 40px; }}
h1 {{ font-size: clamp(28px, 5vw, 44px); margin: 0 0 6px; letter-spacing: -.01em; }}
h1 small {{ font-size: .45em; color: var(--muted); font-weight: 500; margin-left: 8px; }}
.lead {{ color: var(--muted); max-width: 720px; margin: 0 0 18px; }}
.lead a, .links a, footer a {{ color: var(--ink); text-decoration-color: var(--accent); text-underline-offset: 3px; }}
.langs {{ display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 28px; align-items: center; }}
.langs span {{ color: var(--muted); margin-right: 4px; }}
.langs button {{ background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: 999px; padding: 7px 14px; font: inherit; font-size: 14px; cursor: pointer; }}
.langs button[aria-pressed="true"] {{ background: var(--accent); border-color: var(--accent); color: #fff; }}
.langs button:focus-visible {{ outline: 2px solid var(--ink); outline-offset: 2px; }}
.grid {{ display: grid; gap: 22px; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); padding-bottom: 40px; }}
.card {{ background: var(--panel); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }}
.screen {{ position: relative; aspect-ratio: 9 / 16; background: #000; }}
.screen video {{ width: 100%; height: 100%; display: block; object-fit: cover; background: #000; }}
.fallback {{ position: absolute; left: 10px; right: 10px; bottom: 60px; background: rgba(0,0,0,.75); color: #fff; padding: 8px 10px; border-radius: 8px; font-size: 13px; }}
.meta {{ padding: 14px 16px 16px; }}
.meta h2 {{ font-size: 20px; margin: 0 0 4px; }}
.meta .en {{ color: var(--muted); font-size: 13px; font-weight: 500; margin-left: 4px; }}
.demo {{ margin: 0 0 6px; color: var(--accent); font-size: 14px; font-weight: 600; }}
.look {{ margin: 0 0 10px; color: var(--muted); font-size: 14px; }}
.links {{ margin: 0; font-size: 14px; }}
footer {{ color: var(--muted); font-size: 14px; padding-bottom: 40px; border-top: 1px solid var(--line); padding-top: 18px; }}
code {{ background: var(--panel); border: 1px solid var(--line); padding: 2px 6px; border-radius: 6px; font-size: .92em; }}
</style></head>
<body>
<header>
  <h1>화공 <small>hwagong · 데모 갤러리</small></h1>
  <p class="lead">한국화 스타일의 짧은 영상을 코드로 만드는 <a href="{repo}">Claude Code 스킬</a>입니다. 그림·음악·효과음은 모두 코드로 만들고, 목소리는 TTS입니다. 갈래마다 데모를 바로 재생할 수 있고, 아래에서 언어를 고르면 그 언어로 더빙한 판으로 바뀝니다.</p>
  <div class="langs" role="group" aria-label="영상 언어"><span>언어</span>{langs}</div>
</header>
<main><div class="grid">
{cards}
</div></main>
<footer>
  <p>{n}개 갈래. 설치: Claude Code에서 <code>/plugin marketplace add TrueShine/hwagong</code> 다음 <code>/plugin install hwagong@hwagong</code>. 소스와 갈래 규칙은 <a href="{repo}">GitHub</a>에 있습니다.</p>
</footer>
<script>
// one language for every player; a player that was playing keeps playing from the same moment in the new language
const buttons = [...document.querySelectorAll('.langs button')], videos = [...document.querySelectorAll('video')];
function pick(lang) {{
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  for (const v of videos) {{
    const src = v.dataset[lang]; if (!src || v.getAttribute('src') === src) continue;
    const at = v.currentTime, playing = !v.paused; v.setAttribute('src', src); v.load();
    if (at > 0) v.addEventListener('loadedmetadata', () => {{ v.currentTime = Math.min(at, v.duration || at); if (playing) v.play(); }}, {{ once: true }});
  }}
  try {{ localStorage.setItem('hwagong-lang', lang); }} catch (e) {{}}
}}
buttons.forEach(b => b.addEventListener('click', () => pick(b.dataset.lang)));
// only one film plays at a time
videos.forEach(v => v.addEventListener('play', () => videos.forEach(o => {{ if (o !== v) o.pause(); }})));
// if a browser will not play the web copy, offer the full release file (in the language being shown) to open directly
videos.forEach(v => v.addEventListener('error', () => {{ const a = v.parentElement.querySelector('.fallback'), k = Object.keys(v.dataset).find(k => k !== 'full' && v.dataset[k] === v.getAttribute('src')) || 'ko';
  a.href = k === 'ko' ? v.dataset.full : v.dataset.full.replace(/\\.mp4$/, '.' + k + '.mp4'); a.hidden = false; }}));
let saved = 'ko'; try {{ saved = localStorage.getItem('hwagong-lang') || 'ko'; }} catch (e) {{}}
pick(buttons.some(b => b.dataset.lang === saved) ? saved : 'ko');
</script>
</body></html>
'''


def build(root, out):
    S = styles(root)
    os.makedirs(os.path.join(out, 'posters'), exist_ok=True)
    for s in S:
        src = os.path.join(root, 'styles', s['slug'], 'poster.jpg')
        if os.path.exists(src): shutil.copyfile(src, os.path.join(out, 'posters', f'{s["slug"]}.jpg'))
    langs = ''.join(f'<button type="button" data-lang="{k}" aria-pressed="false">{E(name)}</button>' for k, name in LANGS)
    page = PAGE.format(repo=REPO, langs=langs, cards='\n'.join(card(s) for s in S), n=len(S))
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
    open(os.path.join(out, '.nojekyll'), 'w').close()
    return S


# the web copy: 720p (the long side 1280), H.264 High 3.1 in limited-range yuv420p, AAC 96k, moov first. About 2 MB for 30 s.
SHRINK = ['-vf', "scale='if(gt(iw,ih),1280,-2)':'if(gt(iw,ih),-2,1280)':flags=lanczos:out_range=tv", '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '3.1',
          '-preset', 'veryfast', '-crf', '30', '-maxrate', '2500k', '-bufsize', '5000k', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart']


def films(S, out):
    """Make the web copy of every film under out/films (keeping copies already there, removing ones no film needs). Returns the films it could not get."""
    want, bad = {}, []
    for s in S:
        for k, _ in LANGS: u = film(s['demo']['video'], k); want[os.path.join(out, web(u))] = u
    for f in glob.glob(os.path.join(out, 'films', '**', '*'), recursive=True):
        if os.path.isfile(f) and f not in want: os.remove(f)
    for dst, u in want.items():
        if os.path.exists(dst): continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with tempfile.TemporaryDirectory() as t:
            src, part = os.path.join(t, 'src.mp4'), os.path.join(t, 'web.mp4')
            try:
                urllib.request.urlretrieve(u, src)
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, *SHRINK, part], check=True)
            except Exception as e:
                bad.append(f'{u} ({e})'); continue
            shutil.move(part, dst)   # only a finished copy lands in films/, so a broken run never leaves half a film to keep
    return bad


def missing(S):
    bad = []
    for s in S:
        for k, _ in LANGS:
            u = film(s['demo']['video'], k)
            try:
                with urllib.request.urlopen(urllib.request.Request(u, method='HEAD'), timeout=30) as r:
                    if r.status >= 400: bad.append(u)
            except Exception: bad.append(u)
    return bad


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='site'); ap.add_argument('--check-links', action='store_true'); ap.add_argument('--films', action='store_true')
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    a = ap.parse_args(); out = os.path.join(a.root, a.out) if not os.path.isabs(a.out) else a.out
    S = build(a.root, out)
    print(f'gallery.py: {len(S)} styles → {os.path.relpath(out)}/index.html')
    if a.check_links:
        bad = missing(S)
        for u in bad: print(f'gallery.py: missing film: {u}', file=sys.stderr)
        if bad: sys.exit(1)
        print(f'gallery.py: all {len(S) * len(LANGS)} films are there')
    if a.films:
        bad = films(S, out)
        for u in bad: print(f'gallery.py: missing film: {u}', file=sys.stderr)
        if bad: sys.exit(1)
        print(f'gallery.py: {len(S) * len(LANGS)} web copies in {os.path.relpath(out)}/films')


if __name__ == '__main__': main()
