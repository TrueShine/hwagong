"""newstyle.py: a new style folder that already renders its frames, registers itself, and marks what is left to write."""
import glob, json, os, py_compile, re, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, 'core', 'newstyle.py')
SLUG = 'zz-newstyle-test'
TEXT = ('.md', '.js', '.json', '.html', '.py', '.sh', '.txt', '')   # '' = no extension (CREDITS)
marked = lambda d: [p for p in glob.glob(os.path.join(d, '**', '*'), recursive=True)
                    if os.path.isfile(p) and os.path.splitext(p)[1] in TEXT and 'TODO(newstyle)' in open(p, encoding='utf-8', errors='ignore').read()]


class NewStyle(unittest.TestCase):
    def setUp(self):
        self.d = os.path.join(ROOT, 'styles', SLUG); shutil.rmtree(self.d, ignore_errors=True)
        self.addCleanup(shutil.rmtree, self.d, ignore_errors=True)   # also .gitignore'd, and status wip keeps it out of the docs if it leaks

    def test_scaffold_renders_and_marks_what_is_left(self):
        r = subprocess.run([sys.executable, TOOL, SLUG, '--ko', '시험갈래', '--en', 'Test Style', '--group', '도자기·공예', '--version', 'v0.99'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        j = json.load(open(os.path.join(self.d, 'style.json'), encoding='utf-8'))
        self.assertEqual((j['slug'], j['ko'], j['group'], j['version'], j['status']), (SLUG, '시험갈래', '도자기·공예', 'v0.99', 'wip'))
        md = open(os.path.join(self.d, 'STYLE.md'), encoding='utf-8').read()
        for i in range(1, 11): self.assertRegex(md, rf'(?m)^## {i}\. ')
        out = tempfile.mkdtemp()
        subprocess.run(['node', 'core/render/still.mjs', os.path.join(self.d, 'frames'), '0.5', '1.5', '2.5', '--size', '1080x1920', '--out', out], cwd=ROOT, check=True, capture_output=True)
        self.assertEqual(len(glob.glob(os.path.join(out, '*.jpg'))), 3)
        subprocess.run(['sh', '-n', os.path.join(self.d, 'demo', 'build.sh')], check=True)
        py_compile.compile(os.path.join(self.d, 'demo', 'mix.py'), doraise=True)
        b = open(os.path.join(self.d, 'demo', 'build.sh'), encoding='utf-8').read()
        self.assertIn('for L in en ja zh th vi es fr de', b); self.assertIn(f'{SLUG}-demo', b)
        self.assertIn("get('lang')", open(os.path.join(self.d, 'demo', 'index.html'), encoding='utf-8').read())
        left = {os.path.relpath(p, self.d) for p in marked(self.d)}
        self.assertLessEqual({'STYLE.md', 'motifs.js', 'demo/lines.json', 'demo/CREDITS', 'demo/build.sh'}, left)
        self.assertIn('poster.jpg', b); self.assertIn('readcheck.mjs "$HERE" --size 1080x1920', b)
        self.assertRegex(b, r'still\.mjs "\$HERE" [\d.]+ --q clean=1 .*thumb\.py')   # the thumbnail frame has no words on it

    def test_scaffold_demo_lays_out_with_fit_and_reports_its_words(self):
        subprocess.run([sys.executable, TOOL, SLUG, '--ko', '시험갈래', '--en', 'Test Style', '--group', '도자기·공예', '--version', 'v0.99'], check=True, capture_output=True)
        demo = os.path.join(self.d, 'demo'); html = open(os.path.join(demo, 'index.html'), encoding='utf-8').read()
        self.assertIn("from '/core/layout.js'", html); self.assertIn('fit(P)', html); self.assertIn("has('clean')", html)
        rc = lambda *a: subprocess.run(['node', 'core/render/readcheck.mjs', demo, '--step', '0.25', *a], cwd=ROOT, capture_output=True, text=True)
        for size in ('1080x1920', '540x960'):   # the demo renders before any voice exists, and its title box is real and in the safe area at both sizes
            r = rc('--size', size); self.assertEqual(r.returncode, 0, size + r.stdout + r.stderr); self.assertIn('title', r.stdout)
        r = rc('--size', '1080x1920', '--q', 'clean=1'); self.assertEqual(r.returncode, 2, r.stdout)   # ?clean=1: no words on screen at all
        self.assertIn('never returned any text', r.stderr)

    def test_an_existing_folder_is_left_alone(self):
        r = subprocess.run([sys.executable, TOOL, 'minhwa', '--ko', 'x', '--en', 'x', '--group', '옛 그림', '--version', 'v0.1'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertIn('exists', r.stderr)

    def test_bad_folder_or_version_is_refused(self):
        for slug, ver in (('../x', 'v0.9'), ('Bad Name', 'v0.9'), (SLUG, '0.10')):
            r = subprocess.run([sys.executable, TOOL, slug, '--ko', 'x', '--en', 'x', '--group', '옛 그림', '--version', ver], capture_output=True, text=True)
            self.assertEqual(r.returncode, 1, (slug, ver)); self.assertFalse(os.path.exists(self.d))

    def test_no_released_style_still_has_scaffold_marks(self):   # a style in progress says "status": "wip" in its style.json
        for p in glob.glob(os.path.join(ROOT, 'styles', '*', 'style.json')):
            if json.load(open(p, encoding='utf-8')).get('status') == 'wip': continue
            self.assertEqual(marked(os.path.dirname(p)), [], p)


if __name__ == '__main__': unittest.main()
