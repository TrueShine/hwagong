"""srt.py refuses subtitles that stay on screen for less than the minimum hold."""
import json, os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRT = os.path.join(ROOT, 'core', 'render', 'srt.py')


def run(cues, *args):
    d = tempfile.mkdtemp(); c = os.path.join(d, 'cues.json'); o = os.path.join(d, 'out.srt')
    with open(c, 'w', encoding='utf-8') as f: json.dump(cues, f, ensure_ascii=False)
    return subprocess.run([sys.executable, SRT, c, o, *args], capture_output=True, text=True), o


class Srt(unittest.TestCase):
    def test_long_enough_passes(self):
        r, o = run([{'t0': 0, 't1': 2.0, 'text': '가'}, {'t0': 2.0, 't1': 4.5, 'text': '나'}])
        self.assertEqual(r.returncode, 0, r.stderr); self.assertTrue(os.path.exists(o))

    def test_short_cue_fails(self):   # cut short by the next cue: 1.2 s on screen
        r, _ = run([{'t0': 0, 't1': 3.0, 'text': '가'}, {'t0': 1.2, 't1': 4.0, 'text': '나'}])
        self.assertEqual(r.returncode, 1); self.assertIn('1.20', r.stderr)

    def test_failure_removes_the_old_file(self):
        r, o = run([{'t0': 0, 't1': 2.0, 'text': '가'}])
        self.assertTrue(os.path.exists(o))
        with open(os.path.join(os.path.dirname(o), 'cues.json'), 'w', encoding='utf-8') as f: json.dump([{'t0': 0, 't1': 1.0, 'text': '가'}], f)
        r = subprocess.run([sys.executable, SRT, os.path.join(os.path.dirname(o), 'cues.json'), o], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertFalse(os.path.exists(o))

    def test_min_can_be_lowered(self):
        r, _ = run([{'t0': 0, 't1': 1.2, 'text': '가'}], '--min', '1.0')
        self.assertEqual(r.returncode, 0, r.stderr)

    def _lines(self, rows):
        d = tempfile.mkdtemp(); p = os.path.join(d, 'lines.json')
        with open(p, 'w', encoding='utf-8') as f: json.dump(rows, f, ensure_ascii=False)
        return p

    def test_lang_writes_the_translation_at_the_same_times(self):
        L = self._lines([{'id': 'a', 'text': '가', 'en': 'Ga'}, {'id': 'b', 'text': '나', 'en': 'Na'}])
        r, o = run([{'t0': 0, 't1': 2.0, 'text': '가'}, {'t0': 2.0, 't1': 4.5, 'text': '나'}], '--lang', 'en', '--lines', L)
        self.assertEqual(r.returncode, 0, r.stderr)
        s = open(o, encoding='utf-8').read()
        self.assertIn('00:00:00,000 --> 00:00:02,000\nGa', s); self.assertIn('00:00:02,000 --> 00:00:04,500\nNa', s); self.assertNotIn('가', s)

    def test_lang_missing_translation_fails_and_names_every_line(self):
        L = self._lines([{'id': 'a', 'text': '가'}, {'id': 'b', 'text': '나', 'en': 'Na'}, {'id': 'c', 'text': '다'}])
        r, o = run([{'t0': 0, 't1': 2.0, 'text': '가'}, {'t0': 2.0, 't1': 4.0, 'text': '나'}, {'t0': 4.0, 't1': 6.0, 'text': '다'}], '--lang', 'en', '--lines', L)
        self.assertEqual(r.returncode, 1); self.assertIn('가', r.stderr); self.assertIn('다', r.stderr); self.assertFalse(os.path.exists(o))

    def test_lang_cue_not_in_lines_fails(self):
        L = self._lines([{'id': 'a', 'text': '가', 'en': 'Ga'}])
        r, _ = run([{'t0': 0, 't1': 2.0, 'text': '없는 줄'}], '--lang', 'en', '--lines', L)
        self.assertEqual(r.returncode, 1); self.assertIn('없는 줄', r.stderr)

    def test_lang_same_text_two_translations_fails(self):
        L = self._lines([{'id': 'a', 'text': '얼쑤!', 'en': 'Eolssu!'}, {'id': 'b', 'text': '얼쑤!', 'en': "Eolssu, that's the tale!"}])
        r, _ = run([{'t0': 0, 't1': 2.0, 'text': '얼쑤!'}], '--lang', 'en', '--lines', L)
        self.assertEqual(r.returncode, 1); self.assertIn('Eolssu!', r.stderr); self.assertIn("that's the tale", r.stderr)

    def test_lines_without_lang_is_usage(self):   # would otherwise write Korean into an .en.srt
        L = self._lines([{'id': 'a', 'text': '가', 'en': 'Ga'}])
        r, _ = run([{'t0': 0, 't1': 2.0, 'text': '가'}], '--lines', L)
        self.assertEqual(r.returncode, 2)

    def test_lang_needs_lines(self):
        r, _ = run([{'t0': 0, 't1': 2.0, 'text': '가'}], '--lang', 'en')
        self.assertEqual(r.returncode, 2)


if __name__ == '__main__':
    unittest.main()
