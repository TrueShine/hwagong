"""core/gallery.py: one card per released style, every dub language wired, styles in progress left out."""
import json, os, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'core'))
import gallery  # noqa: E402


class Gallery(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(); self.addCleanup(shutil.rmtree, self.root, True)
        def style(slug, **kw):
            d = os.path.join(self.root, 'styles', slug); os.makedirs(d)
            s = {'slug': slug, 'ko': slug, 'en': slug, 'version': 'v0.1', 'look': '그림', 'demo': {'title': '데모', 'seconds': 30, 'video': f'https://example.com/{slug}.mp4'}}
            s.update(kw); json.dump(s, open(os.path.join(d, 'style.json'), 'w'), ensure_ascii=False)
            open(os.path.join(d, 'poster.jpg'), 'wb').write(b'jpg')
        style('aaa'); style('bbb', status='wip'); style('ccc', demo={'title': '데모', 'seconds': 30, 'video': None}); style('ddd', version='v0.10')
        self.out = os.path.join(self.root, 'site')

    def test_released_styles_only_in_version_order(self):
        S = gallery.build(self.root, self.out)
        self.assertEqual([s['slug'] for s in S], ['aaa', 'ddd'])
        html = open(os.path.join(self.out, 'index.html'), encoding='utf-8').read()
        self.assertEqual(html.count('<article class="card">'), 2)
        self.assertNotIn('bbb', html); self.assertTrue(os.path.exists(os.path.join(self.out, 'posters', 'aaa.jpg')))

    def test_every_language_points_at_its_dub(self):
        gallery.build(self.root, self.out)
        html = open(os.path.join(self.out, 'index.html'), encoding='utf-8').read()
        for k, _ in gallery.LANGS:
            want = 'https://example.com/aaa.mp4' if k == 'ko' else f'https://example.com/aaa.{k}.mp4'
            self.assertIn(f'data-{k}="{want}"', html)
            self.assertIn(f'data-lang="{k}"', html)

    def test_the_real_registry_builds(self):
        out = tempfile.mkdtemp(); self.addCleanup(shutil.rmtree, out, True)
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'core', 'gallery.py'), '--out', out], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr); self.assertIn('styles', r.stdout)


if __name__ == '__main__': unittest.main()
