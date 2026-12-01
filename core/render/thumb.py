"""YouTube thumbnails from one frame of the film: a big brush title on a hanji band, a sub line and a red seal.
    python core/render/thumb.py <frame.jpg> <out_dir> --title "…" [--sub "…"] [--seal "…"]
                                --font <project>/fonts/brush.woff2 [--sub-font <project>/fonts/batang.woff2] [--focus 0.42] [--band right]
Writes <out_dir>/thumb_16x9.jpg (1280×720, search and suggestions) and <out_dir>/thumb_9x16.jpg (1080×1920, Shorts).
The title shrinks to fit and wraps to two lines at a space when one line would be too small.
Exit 0 written, 1 a character of the title, sub or seal is missing from its font (listed), 2 bad arguments."""
import argparse, io, os, sys
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

PAPER, INK, RED, SUBC = (244, 234, 210), (33, 27, 21), (193, 58, 44), (138, 42, 32)


def load(path):
    """a woff2 subset → (PIL font factory, set of code points it has)"""
    f = TTFont(path); cps = set(f.getBestCmap()); f.flavor = None
    buf = io.BytesIO(); f.save(buf); data = buf.getvalue()
    return (lambda size: ImageFont.truetype(io.BytesIO(data), size)), cps


def missing(text, cps): return sorted({c for c in text if not c.isspace() and ord(c) not in cps})


def cover(img, w, h, focus_y=.42):
    """scale the frame to cover w×h and crop around the given height (titles and faces sit in the upper half)"""
    k = max(w / img.width, h / img.height); im = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    x = (im.width - w) // 2; y = int(min(max(0, im.height * focus_y - h / 2), im.height - h))
    return im.crop((x, y, x + w, y + h))


def stack(font_of, lines, size, sub_h=0):
    """where to draw the title lines and the sub line, by the real ink of the font (fonts differ: Diphylleia's ink sits
    0.36–1.31 × size below the y it is drawn at, a brush font's 0–0.92): (y of each line, y of the sub's ink top, block height)"""
    f = font_of(size); boxes = [f.getbbox(l) for l in lines]
    top, h, gap = min(b[1] for b in boxes), max(b[3] for b in boxes) - min(b[1] for b in boxes), size * .08
    ys = [i * (h + gap) - top for i in range(len(lines))]
    block = len(lines) * h + (len(lines) - 1) * gap
    return ys, block + sub_h * .4, block + (sub_h * 1.4 if sub_h else 0)


def fit_title(font_of, text, max_w, max_size, min_size, max_h=None, sub=False):
    """largest size at which the title fits max_w on one line; otherwise two lines split at the space nearest the middle.
    With max_h, the lines and the sub line under them (0.32 × size) also fit max_h, measured by the ink (stack)."""
    d = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    width = lambda s, sz: d.textlength(s, font=font_of(sz))
    tall = lambda ls, sz: max_h is not None and stack(font_of, ls, sz, round(sz * .32) if sub else 0)[2] > max_h
    for size in range(max_size, min_size - 1, -4):
        if width(text, size) <= max_w and not tall([text], size): return [text], size
    words = text.split()
    if len(words) > 1:
        best = min(range(1, len(words)), key=lambda i: abs(len(' '.join(words[:i])) - len(' '.join(words[i:]))))
        lines = [' '.join(words[:best]), ' '.join(words[best:])]
        for size in range(max_size, 20, -4):
            if max(width(l, size) for l in lines) <= max_w and not tall(lines, size): return lines, size
    size = min_size
    while size > 20 and width(text, size) > max_w: size -= 2
    return [text], size


def fit_size(font_of, text, max_w, size):
    """the largest size up to `size` at which text fits max_w"""
    d = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    while size > 12 and d.textlength(text, font=font_of(size)) > max_w: size -= 2
    return size


def compose(frame, W, H, band, title_font, sub_font, a):
    """band = (x0, y0, x1, y1) as fractions of the frame"""
    img = cover(frame, W, H, a.focus).convert('RGBA')
    x0, y0, x1, y1 = (round(v * s) for v, s in zip(band, (W, H, W, H)))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0)); od = ImageDraw.Draw(over)
    od.rectangle((x0, y0, x1, y1), fill=PAPER + (232,)); od.rectangle((x0, y0, x1, y1), outline=INK + (255,), width=max(3, W // 300))
    img = Image.alpha_composite(img, over); d = ImageDraw.Draw(img)
    pad = round((y1 - y0) * .1); seal_w = round((y1 - y0) * .42) if a.seal else 0
    lines, size = fit_title(title_font, a.title, x1 - x0 - 2 * pad - seal_w, round((y1 - y0) * .62), round((y1 - y0) * .3), max_h=(y1 - y0) - 2 * pad, sub=bool(a.sub))
    f = title_font(size); sub_h = round(size * .32) if a.sub else 0
    ys, sub_y, block = stack(title_font, lines, size, sub_h); ty = y0 + ((y1 - y0) - block) / 2
    for y, line in zip(ys, lines):
        d.text((x0 + pad, ty + y), line, font=f, fill=INK, stroke_width=max(2, size // 28), stroke_fill=(255, 250, 238))
    if a.sub and sub_font:
        sf = sub_font(fit_size(sub_font, a.sub, x1 - x0 - 2 * pad, sub_h))
        d.text((x0 + pad, ty + sub_y - sf.getbbox(a.sub)[1]), a.sub, font=sf, fill=SUBC)
    if a.seal:
        s = seal_w; sx, sy = x1 - pad - s, y0 + pad
        d.rounded_rectangle((sx, sy, sx + s, sy + s), radius=s // 10, fill=RED)
        chars = list(a.seal)[:4]; cols = 2 if len(chars) > 2 else 1; rows = (len(chars) + cols - 1) // cols; fs = round(s * (.4 if cols > 1 else .42))
        sf = title_font(fs)
        for i, ch in enumerate(chars):
            col, row = i // rows, i % rows
            cx = sx + s * ((.72 if col == 0 else .28) if cols > 1 else .5); cy = sy + s * ((.3 + row * .42) if rows > 1 else .5)
            d.text((cx, cy), ch, font=sf, fill=PAPER, anchor='mm')
    return img.convert('RGB')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('frame'); ap.add_argument('out_dir')
    ap.add_argument('--title', required=True); ap.add_argument('--sub'); ap.add_argument('--seal')
    ap.add_argument('--font', required=True); ap.add_argument('--sub-font')
    ap.add_argument('--focus', type=float, default=.42, help='height (0 top .. 1 bottom) of the frame the crop centres on')
    ap.add_argument('--band', choices=('left', 'right'), default='left', help='side of the 16:9 title band (right when the picture\'s subject is on the left)')
    a = ap.parse_args()
    title_font, tcps = load(a.font)
    sub_font, scps = load(a.sub_font) if a.sub_font else (None, set())
    miss = missing(a.title + (a.seal or ''), tcps) + (missing(a.sub, scps) if a.sub and a.sub_font else [])
    if miss:
        print(f"thumb.py: missing from the fonts: {''.join(miss)}  → download the fonts again with these characters (TECHNIQUE.md §8)")
        sys.exit(1)
    frame = Image.open(a.frame).convert('RGB'); os.makedirs(a.out_dir, exist_ok=True)
    compose(frame, 1280, 720, (.03, .06, .6, .52) if a.band == 'left' else (.4, .06, .97, .52), title_font, sub_font, a).save(os.path.join(a.out_dir, 'thumb_16x9.jpg'), quality=92)
    compose(frame, 1080, 1920, (.06, .1, .9, .3), title_font, sub_font, a).save(os.path.join(a.out_dir, 'thumb_9x16.jpg'), quality=92)
    print(os.path.join(a.out_dir, 'thumb_16x9.jpg')); print(os.path.join(a.out_dir, 'thumb_9x16.jpg'))


if __name__ == '__main__':
    main()
