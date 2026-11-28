"""dub.py: which voice speaks each dubbed line, how long each line may last, and how much faster a line that runs over is made."""
import json, os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'core', 'tts'))
import dub  # noqa: E402


class Slots(unittest.TestCase):
    def test_a_line_lasts_until_the_next_line_starts(self):
        ev = [{'t': 5.0, 'type': 'voice', 'id': 'b'}, {'t': .5, 'type': 'voice', 'id': 'a'}, {'t': 3, 'type': 'pop'}]
        s = dub.slots(ev, 20.0)
        self.assertAlmostEqual(s['a'], 5.0 - .5 - dub.GAP); self.assertAlmostEqual(s['b'], 20.0 - 5.0 - dub.GAP)


class Rate(unittest.TestCase):
    def test_a_line_that_fits_keeps_its_rate(self):
        self.assertEqual(dub.next_rate(2.0, 3.0, 0, 1.25), 0)

    def test_a_line_that_runs_over_is_made_faster(self):
        r = dub.next_rate(3.3, 3.0, 0, 1.25)
        self.assertGreaterEqual(1 + r / 100, 3.3 / (3.0 * dub.FILL)); self.assertLessEqual(r, 25)

    def test_speed_up_stops_at_the_limit(self):
        self.assertEqual(dub.next_rate(6.0, 3.0, 0, 1.25), 25)

    def test_a_slot_of_nothing_asks_for_the_fastest(self):   # two lines starting GAP apart: no ZeroDivisionError
        self.assertEqual(dub.next_rate(1.0, 0.0, 0, 1.25), 25)

    def test_rate_counts_from_the_rate_already_used(self):   # 3.3 s at +10% means 3.63 s at +0%
        self.assertEqual(dub.next_rate(3.3, 3.0, 10, 1.5), dub.next_rate(3.63, 3.0, 0, 1.5))


class Voices(unittest.TestCase):
    def test_same_sex_voice_and_korean_pitch(self):
        L = dub.dubbed_lines([{'id': 'a', 'text': '호랑이', 'voice': 'ko-KR-InJoonNeural', 'pitch': '-14Hz', 'rate': '-8%', 'ja': 'とら', 'say': '호랑이!'},
                              {'id': 'b', 'text': '누이', 'voice': 'ko-KR-SunHiNeural', 'ja': 'いもうと'}], 'ja')
        self.assertEqual(L[0], {'id': 'a', 'text': 'とら', 'voice': 'ja-JP-KeitaNeural', 'pitch': '-14Hz', 'rate': '+0%'})
        self.assertEqual(L[1]['voice'], 'ja-JP-NanamiNeural')

    def test_missing_translation_or_unknown_voice_is_an_error(self):
        with self.assertRaises(SystemExit): dub.dubbed_lines([{'id': 'a', 'text': 'x', 'voice': 'ko-KR-SunHiNeural'}], 'ja')
        with self.assertRaises(SystemExit): dub.dubbed_lines([{'id': 'a', 'text': 'x', 'voice': 'xx-Unknown', 'ja': 'x'}], 'ja')
        with self.assertRaises(SystemExit): dub.dubbed_lines([{'id': 'a', 'text': 'x', 'voice': 'ko-KR-SunHiNeural', 'xx': 'x'}], 'xx')

    def test_a_line_may_name_its_own_dub_voice(self):
        L = dub.dubbed_lines([{'id': 'a', 'text': 'x', 'voice': 'ko-KR-SunHiNeural', 'ja': 'x', 'voice_ja': 'ja-JP-KeitaNeural'}], 'ja')
        self.assertEqual(L[0]['voice'], 'ja-JP-KeitaNeural')


class AsrLanguages(unittest.TestCase):   # asr_check.compare for the dubbing languages
    def setUp(self):
        import asr_check; self.compare = asr_check.compare

    def test_word_languages_ignore_case_punctuation_and_apostrophes(self):
        self.assertTrue(self.compare("D'où sort ce beau chant ?", 'D où sort ce beau chant', 'fr')[0])
        self.assertTrue(self.compare('¡Mentiroso! ¡Llévate otro bulto!', 'Mentiroso, llévate otro bulto.', 'es')[0])
        self.assertTrue(self.compare('Bạc ra đây, tuk-tak!', 'Bạc ra đây tuk tak', 'vi')[0])

    def test_word_languages_fail_on_a_changed_word(self):
        ok, why = self.compare('Gib mir einen Reiskuchen, dann fresse ich dich nicht', 'Gib mir einen Reiskuchen, dann fresse ich dich', 'de')
        self.assertFalse(ok); self.assertIn('nicht', why)   # a dropped word (here the negation) fails however long the line is

    def test_thai_is_compared_by_character(self):
        self.assertTrue(self.compare('อันนี้ให้พ่อ อันนี้ให้แม่!', 'อันนี้ให้พ่อ อันนี้ให้แม่', 'th')[0])
        self.assertFalse(self.compare('ทองจงออกมา ตุ๊กตั๊ก!', 'เงินจงออกมา', 'th')[0])


class NoAudioRetry(unittest.TestCase):   # edge-tts sometimes sends no audio for a good line (seen with th and vi voices); a retry gets it
    def test_no_audio_once_is_retried(self):
        import asyncio, types
        calls = []
        class NoAudioReceived(Exception): pass
        class Communicate:
            def __init__(self, *a, **k): pass
            async def save(self, p):
                calls.append(p)
                if len(calls) == 1: raise NoAudioReceived('no audio')
                open(p, 'wb').write(b'x')
        sys.modules['edge_tts'] = types.SimpleNamespace(Communicate=Communicate)
        import tts_ko; sleep = asyncio.sleep; asyncio.sleep = lambda s: sleep(0)   # tts_ko waits between tries
        try:
            out = os.path.join(tempfile.mkdtemp(), 'a.mp3'); asyncio.run(tts_ko.synth('x', 'v', '+0%', '+0Hz', out))
            self.assertEqual(len(calls), 2); self.assertTrue(os.path.exists(out))
        finally: del sys.modules['edge_tts']; asyncio.sleep = sleep


class DubSh(unittest.TestCase):
    def test_a_language_that_cannot_be_made_does_not_stop_the_others(self):
        d = tempfile.mkdtemp(); json.dump([{'id': 'a', 'text': '가', 'voice': 'ko-KR-SunHiNeural', 'ja': 'あ', 'zh': '啊'}], open(os.path.join(d, 'lines.json'), 'w'))
        json.dump({'dur': 3, 'ev': [{'t': 0, 'type': 'voice', 'id': 'a'}]}, open(os.path.join(d, 'events.json'), 'w'))
        r = subprocess.run(['sh', os.path.join(ROOT, 'core', 'render', 'dub.sh'), d, 'x', 'ja', 'zh'], capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(r.returncode, 1); self.assertIn('== zh', r.stdout)
        self.assertRegex(r.stderr, r'not made:.*ja.*zh')


class Cli(unittest.TestCase):
    def test_film_without_events_is_a_usage_error(self):
        d = tempfile.mkdtemp(); json.dump([{'id': 'a', 'text': 'x', 'voice': 'ko-KR-SunHiNeural', 'ja': 'x'}], open(os.path.join(d, 'lines.json'), 'w'))
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'core', 'tts', 'dub.py'), d, '--lang', 'ja'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1); self.assertIn('events.json', r.stderr)


if __name__ == '__main__': unittest.main()
