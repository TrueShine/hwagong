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

    def test_every_language_points_at_its_dub_on_the_page_itself(self):
        # phones play the web copy from the Pages site (video/mp4); the release file stays as the fallback link
        gallery.build(self.root, self.out)
        html = open(os.path.join(self.out, 'index.html'), encoding='utf-8').read()
        for k, _ in gallery.LANGS:
            want = 'films/aaa.mp4' if k == 'ko' else f'films/aaa.{k}.mp4'
            self.assertIn(f'data-{k}="{want}"', html)
            self.assertIn(f'data-lang="{k}"', html)
        self.assertIn('data-full="https://example.com/aaa.mp4"', html)
        self.assertNotIn('src="https://example.com/', html)

    def test_web_name_keeps_the_release_tag(self):
        # a style re-released under a new tag with the same file name must not reuse the old web copy
        self.assertEqual(gallery.web('https://github.com/o/r/releases/download/v0.10.0/x-y.th.mp4'), 'films/v0.10.0/x-y.th.mp4')

    @unittest.skipUnless(shutil.which('ffmpeg'), 'needs ffmpeg')
    def test_films_fetches_shrinks_and_prunes(self):
        src = os.path.join(self.root, 'src'); os.makedirs(src)
        for name in ['eee.mp4'] + [f'eee.{k}.mp4' for k, _ in gallery.LANGS if k != 'ko']:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=1080x1920:rate=24:duration=1', '-f', 'lavfi', '-i', 'sine=duration=1',
                            '-pix_fmt', 'yuvj420p', '-shortest', os.path.join(src, name)], check=True)
        S = [{'slug': 'eee', 'demo': {'video': 'file://' + os.path.join(src, 'eee.mp4')}}]
        stale = os.path.join(self.out, 'films', 'old.mp4'); os.makedirs(os.path.dirname(stale)); open(stale, 'wb').write(b'x')
        self.assertEqual(gallery.films(S, self.out), [])
        w = os.path.join(self.out, gallery.web(S[0]['demo']['video']))
        r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height,pix_fmt,profile', '-of', 'csv=p=0', w], capture_output=True, text=True)
        self.assertEqual(r.stdout.strip(), 'High,720,1280,yuv420p')
        self.assertTrue(os.path.exists(w.replace('.mp4', '.th.mp4')))
        self.assertFalse(os.path.exists(stale))
        S[0]['demo']['video'] = 'file://' + os.path.join(src, 'gone.mp4')
        self.assertEqual(len(gallery.films(S, self.out)), len(gallery.LANGS))

    def test_the_real_registry_builds(self):
        out = tempfile.mkdtemp(); self.addCleanup(shutil.rmtree, out, True)
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'core', 'gallery.py'), '--out', out], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr); self.assertIn('styles', r.stdout)


if __name__ == '__main__': unittest.main()
