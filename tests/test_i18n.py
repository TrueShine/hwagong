"""The demos ship translated subtitles: every line carries every language, build.sh builds each one, and each .srt keeps the Korean timing."""
import glob, json, os, re, unittest
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ['en', 'ja', 'zh', 'th', 'vi', 'es', 'fr', 'de']
def released(s):
    p = os.path.join(ROOT, 'styles', s, 'style.json')
    return os.path.exists(p) and json.load(open(p, encoding='utf-8')).get('status') != 'wip'
DEMOS = sorted(s for s in os.listdir(os.path.join(ROOT, 'styles')) if released(s) and os.path.exists(os.path.join(ROOT, 'styles', s, 'demo', 'lines.json')))   # every style's demo except one still being built ("status": "wip")
times = lambda p: re.findall(r'^\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}$', Path(p).read_text(encoding='utf-8'), re.M)


class DemoLanguages(unittest.TestCase):
    def test_every_line_has_every_language(self):
        for s in DEMOS:
            for l in json.load(open(os.path.join(ROOT, 'styles', s, 'demo', 'lines.json'), encoding='utf-8')):
                for k in LANGS: self.assertTrue((l.get(k) or '').strip(), f'{s} {l["id"]}: no "{k}"')

    def test_build_sh_builds_every_language(self):
        for s in DEMOS:
            sh = open(os.path.join(ROOT, 'styles', s, 'demo', 'build.sh'), encoding='utf-8').read()
            m = re.search(r'^for L in ([a-z ]+); do .*srt\.py .*--lang \$L', sh, re.M)
            self.assertTrue(m, f'{s}: no language loop in build.sh'); self.assertEqual(m.group(1).split(), LANGS, s)

    def test_translated_srt_keeps_korean_timing(self):
        for s in DEMOS:
            d = os.path.join(ROOT, 'styles', s, 'demo'); ko = [p for p in glob.glob(os.path.join(d, '*.srt')) if os.path.basename(p).count('.') == 1]
            self.assertEqual(len(ko), 1, s)
            korean_times = times(ko[0])
            self.assertTrue(korean_times, ko[0])
            for k in LANGS:
                p = ko[0][:-4] + f'.{k}.srt'
                self.assertTrue(os.path.exists(p), p); self.assertEqual(times(p), korean_times, p)


if __name__ == '__main__': unittest.main()
