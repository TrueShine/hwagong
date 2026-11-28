"""batch.py builds several films one after another and keeps going past a failure."""
import os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BATCH = os.path.join(ROOT, 'core', 'render', 'batch.py')


def film(root, name, body):
    d = os.path.join(root, name); os.makedirs(d)
    with open(os.path.join(d, 'build.sh'), 'w') as f: f.write(body)
    return d


def run(*dirs, env=None):
    return subprocess.run([sys.executable, BATCH, *dirs], capture_output=True, text=True, env=env)


class Batch(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()

    def test_all_ok(self):
        a = film(self.root, 'ep01', 'echo built a\n'); b = film(self.root, 'ep02', 'echo built b\n')
        r = run(a, b)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('ok', r.stdout); self.assertIn('2/2', r.stdout)
        self.assertIn('built a', open(os.path.join(a, 'out', 'build.log')).read())

    def test_failure_does_not_stop_the_rest(self):
        a = film(self.root, 'ep01', 'echo boom >&2; exit 3\n'); b = film(self.root, 'ep02', 'echo built b > "$(dirname "$0")/done"\n')
        r = run(a, b)
        self.assertEqual(r.returncode, 1)
        self.assertTrue(os.path.exists(os.path.join(b, 'done')))
        self.assertIn('FAIL', r.stdout); self.assertIn('1/2', r.stdout)
        self.assertIn('boom', open(os.path.join(a, 'out', 'build.log')).read())
        rerun = [l for l in r.stdout.splitlines() if 'batch.py' in l][-1]   # the line that rebuilds only the failed films
        self.assertIn(a, rerun); self.assertNotIn(b, rerun)

    def test_missing_build_sh_is_a_failure(self):
        d = os.path.join(self.root, 'empty'); os.makedirs(d)
        r = run(d)
        self.assertEqual(r.returncode, 1); self.assertIn('FAIL', r.stdout)

    def test_lib_defaults_to_the_library_root(self):
        a = film(self.root, 'ep01', 'echo "LIB=$LIB"\n')
        env = {k: v for k, v in os.environ.items() if k != 'LIB'}
        run(a, env=env)
        self.assertIn(f'LIB={ROOT}', open(os.path.join(a, 'out', 'build.log')).read())

    def test_no_dirs_is_usage(self):
        self.assertEqual(run().returncode, 2)


if __name__ == '__main__':
    unittest.main()
