"""Gugak palette: gayageum/geomungo presets in pluck.py and the instruments in gugak.py."""
import os, sys, unittest
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'core', 'audio'))
import sfx, pluck, gugak  # noqa: E402

SR = sfx.SR


class Gugak(unittest.TestCase):
    def sound(self, x):
        self.assertEqual(x.dtype, np.float32); self.assertEqual(x.ndim, 1)
        self.assertTrue(np.isfinite(x).all()); self.assertTrue(0 < np.abs(x).max() <= 1.0)

    def test_every_instrument_is_a_sound(self):
        for x in [gugak.janggu(s) for s in ('deong', 'kung', 'deok', 'giduk')] + [gugak.buk(), gugak.jing(), gugak.kkwaenggwari(),
                  gugak.moktak(), gugak.daegeum('A4', 2.0), gugak.haegeum('D5', 1.5), gugak.haegeum('D5', 1.5, slide=[(0.5, 0), (1.0, 2)])]:
            self.sound(x)

    def test_lengths(self):
        self.assertAlmostEqual(len(gugak.daegeum('A4', 2.0)) / SR, 2.0, delta=0.02)
        self.assertGreaterEqual(len(gugak.jing(3.0)) / SR, 3.0)
        self.assertLessEqual(len(gugak.janggu('deong')) / SR, 1.5)

    def test_string_presets(self):
        for name, p in (('gayageum', 'D4'), ('geomungo', 'D3')):
            x = pluck.pluck(name, p, 2); self.sound(x)
            self.assertTrue(2.0 <= len(x) / SR <= 2.35, len(x) / SR)   # dur + the preset's release tail

    def test_zero_length_notes(self):
        for x in (gugak.daegeum('A4', 0), gugak.haegeum('D5', 0), gugak.jing(0)):
            self.assertTrue(np.isfinite(x).all())
            self.assertEqual(x.dtype, np.float32); self.assertEqual(len(x), 0)

    def test_unknown_stroke_is_refused(self):
        with self.assertRaises(ValueError): gugak.janggu('boom')


if __name__ == '__main__':
    unittest.main()
