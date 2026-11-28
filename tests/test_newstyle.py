"""newstyle.py: a new style folder that already renders its frames, registers itself, and marks what is left to write."""
import glob, json, os, py_compile, re, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, 'core', 'newstyle.py')
SLUG = 'zz-newstyle-test'


class NewStyle(unittest.TestCase):
    def setUp(self): self.d = os.path.join(ROOT, 'styles', SLUG); shutil.rmtree(self.d, ignore_errors=True)
    def tearDown(self): shutil.rmtree(self.d, ignore_errors=True)

    def test_scaffold_renders_and_marks_what_is_left(self):
        r = subprocess.run([sys.executable, TOOL, SLUG, '--ko', '시험갈래', '--en', 'Test Style', '--group', '도자기·공예', '--version', 'v0.99'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        j = json.load(open(os.path.join(self.d, 'style.json'), encoding='utf-8'))
        self.assertEqual((j['slug'], j['ko'], j['group'], j['version']), (SLUG, '시험갈래', '도자기·공예', 'v0.99'))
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
        left = [p for p in glob.glob(os.path.join(self.d, '**', '*'), recursive=True) if os.path.isfile(p) and 'TODO(newstyle)' in open(p, encoding='utf-8', errors='ignore').read()]
        self.assertGreaterEqual(len(left), 4)   # STYLE.md, motifs.js, the demo's lines, treatment…

    def test_an_existing_folder_is_left_alone(self):
        r = subprocess.run([sys.executable, TOOL, 'minhwa', '--ko', 'x', '--en', 'x', '--group', '옛 그림', '--version', 'v0.1'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertIn('exists', r.stderr)

    def test_no_released_style_still_has_scaffold_marks(self):
        for p in glob.glob(os.path.join(ROOT, 'styles', '*', 'style.json')):
            d = os.path.dirname(p)
            if os.path.basename(d) == SLUG: continue
            for f in glob.glob(os.path.join(d, '**', '*.*'), recursive=True):
                if f.endswith(('.md', '.js', '.json', '.html', '.py', '.sh', '.txt')): self.assertNotIn('TODO(newstyle)', open(f, encoding='utf-8').read(), f)


if __name__ == '__main__': unittest.main()
