"""Two consecutive frames of a still scene must look the same: no per-frame brightness flicker (seen in the tvtoon demo)."""
import os, subprocess, tempfile, unittest
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def two_frames(page, t):
    out = tempfile.mkdtemp()
    subprocess.run(['node', 'core/render/still.mjs', page, f'{t:.4f}', f'{t + 1 / 24:.4f}', '--size', '540x960', '--out', out], cwd=ROOT, check=True, capture_output=True)
    a, b = (np.asarray(Image.open(os.path.join(out, f)).convert('L'), np.float32) for f in sorted(os.listdir(out)))
    return a, b


class Flicker(unittest.TestCase):
    def test_tvtoon_frames_hold_still(self):
        a, b = two_frames(os.path.join(ROOT, 'styles', 'tvtoon', 'frames'), .5)
        self.assertLess(abs(a.mean() - b.mean()), .3, 'overall brightness jumps between frames')
        self.assertLess(np.abs(a - b).mean(), 1.0, 'pixels change between frames of a still picture')

    def test_hanji_paper_edges_hold_still(self):
        # the knife-cut edges and fibres are seeded: a still scene must not shimmer
        a, b = two_frames(os.path.join(ROOT, 'styles', 'hanji', 'frames'), .5)
        self.assertLess(np.abs(a - b).mean(), .05, 'paper edges or fibres change between frames of a still picture')   # seeded edges give 0; unseeded give ~0.4

    def test_panhwa_print_holds_still(self):
        # rough edges, specks and the off-register spot colour are seeded: a still print must not shimmer
        a, b = two_frames(os.path.join(ROOT, 'styles', 'panhwa', 'frames'), .5)
        self.assertLess(np.abs(a - b).mean(), .05, 'the print changes between frames of a still picture')

    def test_najeon_lid_holds_still(self):
        # the shell, its cracks and the glint depend on t only: two frames of a still lid are the same
        a, b = two_frames(os.path.join(ROOT, 'styles', 'najeon', 'frames'), .5)
        self.assertLess(np.abs(a - b).mean(), .05, 'the lid changes between frames of a still picture')


if __name__ == '__main__':
    unittest.main()
