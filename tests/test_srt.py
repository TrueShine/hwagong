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


if __name__ == '__main__':
    unittest.main()
