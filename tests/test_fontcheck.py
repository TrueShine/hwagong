"""fontcheck.py: every character a film uses must be in each of its fonts."""
import json, os, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = os.path.join(ROOT, '.venv', 'bin', 'python')
TOOL = os.path.join(ROOT, 'core', 'render', 'fontcheck.py')
DEMO = os.path.join(ROOT, 'styles', 'minhwa', 'demo')


class FontCheck(unittest.TestCase):
    def test_demo_is_covered(self):
        r = subprocess.run([PY, TOOL, DEMO], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_missing_glyph_fails(self):
        d = tempfile.mkdtemp(); shutil.copytree(os.path.join(DEMO, 'fonts'), os.path.join(d, 'fonts'))
        with open(os.path.join(d, 'lines.json'), 'w', encoding='utf-8') as f: json.dump([{"id": "a", "text": "꽃다리 시장"}], f, ensure_ascii=False)
        r = subprocess.run([PY, TOOL, d], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertIn('꽃', r.stdout + r.stderr)

    def test_language_font_is_checked_against_its_translation_only(self):
        d = tempfile.mkdtemp(); shutil.copytree(os.path.join(DEMO, 'fonts'), os.path.join(d, 'fonts'))
        shutil.copy(os.path.join(DEMO, 'fonts', 'batang.woff2'), os.path.join(d, 'fonts', 'sub-xx.woff2'))
        with open(os.path.join(d, 'titles.txt'), 'w', encoding='utf-8') as f: f.write('해님 달님')   # titles are not the language font's job
        L = lambda xx: json.dump([{"id": "a", "text": "달님", "xx": xx}], open(os.path.join(d, 'lines.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        L('달님'); r = subprocess.run([PY, TOOL, d], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr); self.assertIn('sub-xx.woff2', r.stdout)
        L('Ω달'); r = subprocess.run([PY, TOOL, d], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertIn('MISSING sub-xx.woff2: Ω', r.stdout)


if __name__ == '__main__':
    unittest.main()
