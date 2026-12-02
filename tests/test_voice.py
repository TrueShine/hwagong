"""Korean voice: tts_ko.py (edge-tts default, Azure switch) and asr_check.py --lang ko."""
import importlib.util, io, json, os, subprocess, sys, tempfile, unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest.mock import patch
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = os.path.join(ROOT, '.venv', 'bin', 'python')
TTS = os.path.join(ROOT, 'core', 'tts', 'tts_ko.py')
ASR = os.path.join(ROOT, 'core', 'tts', 'asr_check.py')
LINE = [{"id": "a", "text": "옛날 옛적에 호랑이가 살았답니다."}]


def run(args, env=None):
    e = {k: v for k, v in os.environ.items() if not k.startswith('AZURE_SPEECH_')}
    e.update(env or {})
    return subprocess.run([PY, *args], capture_output=True, text=True, env=e, cwd=ROOT)


class Voice(unittest.TestCase):
    def setUp(self):
        self.dir = self.enterContext(tempfile.TemporaryDirectory()); self.lines = os.path.join(self.dir, 'lines.json'); self.out = os.path.join(self.dir, 'out')
        Path(self.lines).write_text(json.dumps(LINE, ensure_ascii=False))

    @unittest.skipUnless(os.environ.get('HWAGONG_TEST_ONLINE') == '1', 'set HWAGONG_TEST_ONLINE=1 for live TTS/ASR')
    def test_edge_line(self):
        for package in ('edge_tts', 'faster_whisper'):
            self.assertIsNotNone(importlib.util.find_spec(package), f'{package} missing: install the voice tier with setup.sh deps voice')
        r = run([TTS, self.lines, self.out, '--engine', 'edge'])
        self.assertEqual(r.returncode, 0, r.stderr)
        info = sf.info(os.path.join(self.out, 'a.wav'))
        self.assertEqual(info.samplerate, 24000)
        self.assertTrue(1.0 <= info.duration <= 6.0, info.duration)
        a = run([ASR, self.lines, self.out, '--lang', 'ko'])
        self.assertEqual(a.returncode, 0, a.stdout + a.stderr)

    def test_offline_message(self):
        from core.tts import tts_ko
        stderr = io.StringIO()
        with (patch.dict(sys.modules, {'edge_tts': object()}),
              patch.object(tts_ko, 'synth', side_effect=ConnectionError('offline')) as synth,
              patch.object(sys, 'argv', [TTS, self.lines, self.out, '--engine', 'edge']),
              redirect_stderr(stderr), self.assertRaises(SystemExit) as error):
            tts_ko.main()
        synth.assert_awaited_once()
        self.assertEqual(error.exception.code, 2)
        self.assertIn('인터넷', stderr.getvalue()); self.assertIn('녹음', stderr.getvalue())
        self.assertFalse(os.path.exists(os.path.join(self.out, 'a.wav')))

    def test_recording_path_is_relative_to_lines(self):
        import numpy as np
        sf.write(os.path.join(self.dir, 'rec.wav'), (0.3 * np.sin(np.arange(48000) / 48000 * 2 * np.pi * 220)).astype('float32'), 48000)
        Path(self.lines).write_text(json.dumps([{"id": "a", "text": "녹음", "file": "rec.wav"}], ensure_ascii=False))
        r = run([TTS, self.lines, self.out])   # run() works from the library root, as the skill does
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(sf.info(os.path.join(self.out, 'a.wav')).samplerate, 24000)   # recordings are resampled like every line

    def test_engine_default(self):
        r = run([TTS, self.lines, self.out, '--dry-run'], {'AZURE_SPEECH_KEY': 'x', 'AZURE_SPEECH_REGION': 'koreacentral'})
        self.assertEqual(r.stdout.splitlines()[0], 'engine=azure')
        r = run([TTS, self.lines, self.out, '--dry-run'], {'AZURE_SPEECH_KEY': 'x'})
        self.assertEqual(r.stdout.splitlines()[0], 'engine=edge')


class KoreanCompare(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, os.path.join(ROOT, 'core', 'tts')); import asr_check; self.compare = asr_check.compare

    def test_spelling_by_sound_passes(self):   # Whisper writes 옛적에 as it sounds: 예적의
        self.assertTrue(self.compare('옛날 옛적에 호랑이가 살았답니다.', '옛날 예적의 호랑이가 살았답니다.', 'ko')[0])

    def test_contraction_passes(self):   # Whisper writes 나오지요 as 나오죠: same words
        self.assertTrue(self.compare('이 혹에서 나오지요.', '이 혹에서 나오죠.', 'ko')[0])

    def test_numbers_written_as_digits_pass(self):   # Whisper often writes Korean numbers as digits
        self.assertTrue(self.compare('아이가 두 명 있었어요.', '아이가 2명 있었어요.', 'ko')[0])
        self.assertTrue(self.compare('나무꾼은 삼 년 동안 살았어요.', '나무꾼은 3년 동안 살았어요.', 'ko')[0])

    def test_dropped_negation_fails(self):
        self.assertFalse(self.compare('떡 하나 주면 안 잡아먹지', '떡 하나 주면 잡아먹지', 'ko')[0])
        self.assertFalse(self.compare('살았답니다', '안 살았답니다', 'ko')[0])

    def test_changed_words_fail(self):
        self.assertFalse(self.compare('떡 하나 주면 안 잡아먹지', '떡 두 개 주면 잡아먹지', 'ko')[0])


if __name__ == '__main__':
    unittest.main()
