"""styles_index.py: the style registry (styles/*/style.json) is the one source for the gallery in README.md and the list in styles/README.md."""
import json, os, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, 'core', 'styles_index.py')
run = lambda root, *a: subprocess.run([sys.executable, TOOL, '--root', root, *a], capture_output=True, text=True)


def copy_repo():
    d = tempfile.mkdtemp()
    for f in ['README.md']: shutil.copy(os.path.join(ROOT, f), d)
    os.makedirs(os.path.join(d, 'styles'))
    shutil.copy(os.path.join(ROOT, 'styles', 'README.md'), os.path.join(d, 'styles'))
    for s in ['minhwa', 'pungsokhwa', 'jingyeong', 'tvtoon', 'hanji']:   # released styles only: a style being built elsewhere can't break these tests
        os.makedirs(os.path.join(d, 'styles', s)); shutil.copy(os.path.join(ROOT, 'styles', s, 'style.json'), os.path.join(d, 'styles', s))
    assert run(d).returncode == 0   # the docs as these five alone make them (the repo's may already list styles shipped since)
    return d


class StylesIndex(unittest.TestCase):
    def test_repo_docs_are_up_to_date(self):
        r = run(ROOT, '--check'); self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_a_new_style_shows_up_in_both_docs(self):
        d = copy_repo(); os.makedirs(os.path.join(d, 'styles', 'zz'))
        j = json.load(open(os.path.join(d, 'styles', 'minhwa', 'style.json'), encoding='utf-8'))
        j.update(slug='zz', ko='시험갈래', en='Test Style', version='v0.10', demo={'title': '시험 데모', 'seconds': 30, 'video': None})
        json.dump(j, open(os.path.join(d, 'styles', 'zz', 'style.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        self.assertEqual(run(d, '--check').returncode, 1)   # out of date until rewritten
        r = run(d); self.assertEqual(r.returncode, 0, r.stderr)
        readme, lst = (open(os.path.join(d, *p), encoding='utf-8').read() for p in (['README.md'], ['styles', 'README.md']))
        self.assertIn('styles/zz/poster.jpg', readme); self.assertIn('시험 데모', readme)
        self.assertIn('[`zz`](zz/STYLE.md)', lst)
        self.assertLess(lst.index('`hanji`'), lst.index('`zz`'))   # v0.6 before v0.10: versions sort as numbers
        self.assertEqual(run(d, '--check').returncode, 0)

    def test_a_style_in_progress_stays_out_of_the_docs(self):
        d = copy_repo(); os.makedirs(os.path.join(d, 'styles', 'wip'))
        json.dump({'slug': 'wip', 'ko': '만드는중', 'status': 'wip'}, open(os.path.join(d, 'styles', 'wip', 'style.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        r = run(d, '--check'); self.assertEqual(r.returncode, 0, r.stderr)   # no registry fields needed yet, nothing added to the docs

    def test_a_missing_field_or_unknown_group_is_an_error(self):
        d = copy_repo(); p = os.path.join(d, 'styles', 'minhwa', 'style.json'); j = json.load(open(p, encoding='utf-8'))
        json.dump({**j, 'group': '없는 묶음'}, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
        r = run(d); self.assertEqual(r.returncode, 1); self.assertIn('group', r.stderr)
        del j['look']; json.dump(j, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
        r = run(d); self.assertEqual(r.returncode, 1); self.assertIn('look', r.stderr)


if __name__ == '__main__': unittest.main()
