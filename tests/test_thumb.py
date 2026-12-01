"""thumb.py: a 16:9 and a 9:16 thumbnail with a big brush title from one frame."""
import os, subprocess, tempfile, unittest
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = os.path.join(ROOT, '.venv', 'bin', 'python')
TOOL = os.path.join(ROOT, 'core', 'render', 'thumb.py')
DEMO = os.path.join(ROOT, 'styles', 'minhwa', 'demo')
FRAME = os.path.join(ROOT, 'styles', 'minhwa', 'poster.jpg')


def run(title, *extra):
    out = tempfile.mkdtemp()
    r = subprocess.run([PY, TOOL, FRAME, out, '--title', title, '--font', os.path.join(DEMO, 'fonts', 'brush.woff2'),
                        '--sub-font', os.path.join(DEMO, 'fonts', 'batang.woff2'), *extra], capture_output=True, text=True)
    return r, out


class Thumb(unittest.TestCase):
    def test_two_sizes(self):
        r, out = run('해님 달님', '--sub', '떡 하나 주면 안 잡아먹지', '--seal', '민화')
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(Image.open(os.path.join(out, 'thumb_16x9.jpg')).size, (1280, 720))
        self.assertEqual(Image.open(os.path.join(out, 'thumb_9x16.jpg')).size, (1080, 1920))

    def test_long_title_fits(self):
        r, _ = run('해님 달님 떡 하나 주면 안 잡아먹지 해님 달님')
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_focus_moves_the_crop(self):
        r1, o1 = run('해님 달님', '--focus', '0.1'); r2, o2 = run('해님 달님', '--focus', '0.9')
        self.assertEqual(r1.returncode, 0, r1.stderr)
        a, b = (Image.open(os.path.join(o, 'thumb_16x9.jpg')).convert('L').resize((64, 36)) for o in (o1, o2))
        self.assertGreater(sum(abs(x - y) for x, y in zip(a.getdata(), b.getdata())), 1000)

    def test_band_right_puts_the_title_on_the_right(self):
        # the band sat always top-left and hid a face there (chaekgado); --band right moves it, so the left stays the picture's
        _, ol = run('해님 달님'); r, orr = run('해님 달님', '--band', 'right')
        self.assertEqual(r.returncode, 0, r.stderr)
        paper = lambda o, box: sum(1 for p in Image.open(os.path.join(o, 'thumb_16x9.jpg')).crop(box).getdata() if abs(p[0] - 244) + abs(p[1] - 234) + abs(p[2] - 210) < 40)
        L, R = (40, 60, 400, 360), (880, 60, 1240, 360)
        self.assertGreater(paper(ol, L), paper(ol, R)); self.assertGreater(paper(orr, R), paper(orr, L))

    def test_missing_glyph_fails(self):
        r, _ = run('꽃다리 장날')
        self.assertEqual(r.returncode, 1); self.assertIn('꽃', r.stdout + r.stderr)


class SubFits(unittest.TestCase):
    def test_long_sub_shrinks_to_the_band(self):
        import sys; sys.path.insert(0, os.path.join(ROOT, 'core', 'render')); import thumb
        from PIL import ImageDraw, Image
        font_of, _ = thumb.load(os.path.join(DEMO, 'fonts', 'batang.woff2'))
        text = '떡 하나 주면 안 잡아먹지~ 떡 하나 주면 안 잡아먹지~'
        size = thumb.fit_size(font_of, text, 500, 60)
        self.assertLessEqual(ImageDraw.Draw(Image.new('RGB', (1, 1))).textlength(text, font=font_of(size)), 500)
        self.assertEqual(thumb.fit_size(font_of, '떡', 500, 60), 60)


class TwoLineTitle(unittest.TestCase):
    def test_two_lines_and_sub_fit_the_band_height(self):
        import sys; sys.path.insert(0, os.path.join(ROOT, 'core', 'render')); import thumb
        font_of, _ = thumb.load(os.path.join(DEMO, 'fonts', 'brush.woff2'))
        lines, size = thumb.fit_title(font_of, '해님 달님 떡 하나 주면 안 잡아먹지', 600, 205, 99, max_h=300, sub=True)
        self.assertEqual(len(lines), 2)
        self.assertLessEqual(thumb.stack(font_of, lines, size, round(size * .32))[2], 300)


class InkHeight(unittest.TestCase):
    # Diphylleia draws its ink 0.36–1.31 × size below the y it is given; 1.05 × size per line put the sub on the title
    def setUp(self):
        import sys; sys.path.insert(0, os.path.join(ROOT, 'core', 'render')); import thumb; self.thumb = thumb
        self.font_of, _ = thumb.load(os.path.join(ROOT, 'styles', 'cheonghwa', 'demo', 'fonts', 'title.woff2'))

    def test_sub_sits_below_the_ink_of_a_tall_font(self):
        for lines in (['달나라 옥토끼'], ['달나라', '옥토끼']):
            ys, sub_y, total = self.thumb.stack(self.font_of, lines, 100, 32)
            F = self.font_of(100)
            self.assertLess(ys[-1] + F.getbbox(lines[-1])[3], sub_y)
            for a, b, l in zip(ys, ys[1:], lines): self.assertLess(a + F.getbbox(l)[3], b + F.getbbox(lines[1])[1])
            self.assertGreaterEqual(total, sub_y + 32)

    def test_title_and_sub_fit_the_band_height(self):
        lines, size = self.thumb.fit_title(self.font_of, '달나라 옥토끼', 600, 205, 99, max_h=200, sub=True)
        self.assertLessEqual(self.thumb.stack(self.font_of, lines, size, round(size * .32))[2], 200)


if __name__ == '__main__':
    unittest.main()
