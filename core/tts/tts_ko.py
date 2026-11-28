"""Korean voice lines: edge-tts (default, free, online) or Azure Speech (official REST API, same voice names).
    python core/tts/tts_ko.py lines.json out_dir [--engine edge|azure] [--voice ko-KR-SunHiNeural] [--rate +0%] [--pitch +0Hz] [--dry-run]
lines.json = [{"id":..., "text":..., "voice":"ko-KR-InJoonNeural", "rate":"-10%", "pitch":"-2Hz", "say":"...", "style":"...", "file":"..."}, ...]
  "say"   (optional) = the text actually spoken (numbers written out as read); subtitles still use "text".
  "style" (optional) = Azure only: <mstts:express-as style="...">, ignored by edge-tts.
  "who"   (optional) = the speaker's name; not used here, kept for the page's subtitles.
  "file"  (optional) = the user's own recording for this line (a path relative to lines.json, or absolute); it is used as it is (resampled, trimmed), no speech service is called.
  Also takes a "speed" multiplier (1.1 → +10%). Voices: python -m edge_tts --list-voices (edge has three ko-KR voices; Azure has more).
--engine default: azure when both AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are set, else edge.
Output: out_dir/<id>.wav (24 kHz mono, leading/trailing silence trimmed) and out_dir/dur.json. Downloads are cached in out_dir/.cache/.
Proxies: HTTPS_PROXY / HTTP_PROXY are honoured.
Exit codes: 0 ok, 1 bad input or configuration, 2 network or service problem.
"""
import sys, io, json, os, re, asyncio, hashlib, subprocess, argparse, html, urllib.request, urllib.error
import numpy as np, soundfile as sf
SR = 24000


def rate_of(L, default):
    r = L.get('rate')
    if r is None and 'speed' in L: r = float(L['speed'])
    if isinstance(r, (int, float)): r = f'{round((float(r) - 1) * 100):+d}%'   # a number means a speed multiplier
    return r or default


async def synth(text, voice, rate, pitch, path):
    """Download to path: write path.part first and rename only on success, so if path exists it is always complete (no interruption, Ctrl-C included, leaves half a file)"""
    import edge_tts
    part = path + '.part'
    last = None
    try:
        for attempt in range(4):   # retry on network hiccups, and on "no audio": besides a wrong voice name it also comes now and then
            try:                   # for a good line (seen with the Thai and Vietnamese voices), and a retry gets the audio
                await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=PROXY).save(part)
                if os.path.getsize(part) == 0: raise OSError('the service returned an empty file')
                os.replace(part, path); return
            except Exception as e:
                last = e
                if attempt < 3: await asyncio.sleep(1.5 * (attempt + 1))
        raise last
    finally:
        if os.path.exists(part): os.remove(part)   # clean up on failure and on Ctrl-C


PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or os.environ.get('HTTP_PROXY') or os.environ.get('http_proxy') or None
HELP = ("  1) 인터넷 연결을 확인하세요 (edge-tts 는 마이크로소프트 온라인 서비스입니다).\n"
        "  2) Azure 키가 있으면 AZURE_SPEECH_KEY, AZURE_SPEECH_REGION 을 설정하세요 (공식 API, 같은 목소리).\n"
        "  3) 내 녹음을 쓰려면 그 줄에 \"file\": \"녹음.wav\" 를 넣으세요.")


class ConfigError(Exception): pass


def synth_azure(text, voice, rate, pitch, style, path):
    """Azure Speech REST: SSML in, 24 kHz 16-bit mono RIFF out. Written to path.part first, then renamed."""
    key, region = os.environ['AZURE_SPEECH_KEY'], os.environ['AZURE_SPEECH_REGION']
    lang = '-'.join(voice.split('-')[:2])
    body = html.escape(text)
    if style: body = f'<mstts:express-as style="{html.escape(style)}">{body}</mstts:express-as>'
    ssml = (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="{lang}">'
            f'<voice name="{html.escape(voice)}"><prosody rate="{rate}" pitch="{pitch}">{body}</prosody></voice></speak>')
    req = urllib.request.Request(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1', data=ssml.encode('utf-8'), method='POST',
                                 headers={'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml',
                                          'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm', 'User-Agent': 'hwagong-tts'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: data = r.read()
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403, 404): raise ConfigError(f'Azure answered HTTP {e.code}: check AZURE_SPEECH_KEY, AZURE_SPEECH_REGION and the voice name {voice!r}')
        raise
    if not data: raise OSError('Azure returned an empty file')
    part = path + '.part'
    with open(part, 'wb') as f: f.write(data)
    os.replace(part, path)


def to_wav(mp3):
    """Decode to 24 kHz mono; returns None if the file is damaged (the caller deletes the cache entry and downloads again)"""
    try:
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', str(SR), '-ac', '1', '-f', 'wav', '-'], capture_output=True, check=True)
    except FileNotFoundError: sys.exit('tts_ko.py: ffmpeg is needed to decode the audio (install it and make sure it is on PATH)')
    except subprocess.CalledProcessError: return None
    try: a, sr = sf.read(io.BytesIO(r.stdout), dtype='float32')
    except Exception: return None
    return (a, sr) if len(a) else None


def plausible(decoded):
    """A cached mp3 must decode to something like a sentence: at least 0.15 s and not silent (a half file often "decodes successfully" but leaves only a short stretch of silence)"""
    if decoded is None: return False
    a, sr = decoded; return len(a) >= 0.15 * sr and float(np.abs(a).max()) > 1e-3


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('lines'); ap.add_argument('out_dir')
    azure_ready = bool(os.environ.get('AZURE_SPEECH_KEY') and os.environ.get('AZURE_SPEECH_REGION'))
    ap.add_argument('--engine', choices=['edge', 'azure'], default='azure' if azure_ready else 'edge')
    ap.add_argument('--voice', default='ko-KR-SunHiNeural'); ap.add_argument('--rate', default='+0%'); ap.add_argument('--pitch', default='+0Hz')
    ap.add_argument('--dry-run', action='store_true', help='print the engine and the number of lines, then stop')
    a = ap.parse_args()
    lines = json.load(open(a.lines, encoding='utf-8'))
    base = os.path.dirname(os.path.abspath(a.lines))
    for L in lines:   # a recording is found next to lines.json, wherever the tool is run from
        if 'file' in L: L['file'] = os.path.join(base, os.path.expanduser(L['file']))
    if a.dry_run: print(f'engine={a.engine}'); print(f'lines={len(lines)}'); return
    if a.engine == 'azure' and not azure_ready: sys.exit('tts_ko.py: --engine azure needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION')
    for L in lines:
        r, p = rate_of(L, a.rate), L.get('pitch', a.pitch)
        if not re.fullmatch(r'[+-]\d+%', r): sys.exit(f"tts_ko.py: line '{L['id']}': rate must look like '+10%' or '-5%' (or a speed number like 1.1), got {r!r}")
        if not re.fullmatch(r'[+-]\d+Hz', p): sys.exit(f"tts_ko.py: line '{L['id']}': pitch must look like '-2Hz' or '+0Hz', got {p!r}")
        if 'file' in L and not os.path.isfile(L['file']): sys.exit(f"tts_ko.py: line '{L['id']}': recording not found: {L['file']}")
    if a.engine == 'edge' and any('file' not in L for L in lines):
        try: import edge_tts  # noqa: F401
        except ImportError: sys.exit('tts_ko.py: edge-tts is missing: install the voice tier: sh plugin/skills/hwagong/scripts/setup.sh deps voice')
    os.makedirs(os.path.join(a.out_dir, '.cache'), exist_ok=True); dur = {}
    for n in os.listdir(os.path.join(a.out_dir, '.cache')):
        if n.endswith('.part'): os.remove(os.path.join(a.out_dir, '.cache', n))   # partial file left by an interrupted previous run
    for L in lines:
        voice, rate, pitch, say, style = L.get('voice', a.voice), rate_of(L, a.rate), L.get('pitch', a.pitch), L.get('say', L['text']), L.get('style')
        if 'file' in L:
            decoded = to_wav(L['file'])
            if decoded is None: sys.exit(f"tts_ko.py: line '{L['id']}': could not decode the recording {L['file']}")
        else:
            key = hashlib.sha1(json.dumps([a.engine, voice, rate, pitch, style if a.engine == 'azure' else None, say], ensure_ascii=False).encode('utf-8')).hexdigest()[:16]
            cached = os.path.join(a.out_dir, '.cache', key + ('.wav' if a.engine == 'azure' else '.mp3'))
            decoded = to_wav(cached) if os.path.exists(cached) else None
            if not plausible(decoded): decoded = None
            if decoded is None and os.path.exists(cached): os.remove(cached); print(f"tts_ko.py: cached audio for line '{L['id']}' was damaged; fetching it again", file=sys.stderr)
            if decoded is None:
                try:
                    if a.engine == 'azure': synth_azure(say, voice, rate, pitch, style, cached)
                    else: asyncio.run(synth(say, voice, rate, pitch, cached))
                except ConfigError as e: sys.exit(f"tts_ko.py: line '{L['id']}': {e}")
                except Exception as e:
                    if type(e).__name__ == 'NoAudioReceived':
                        sys.exit(f"tts_ko.py: no audio came back for line '{L['id']}'. Is the voice name '{voice}' valid (python -m edge_tts --list-voices) and the text speakable?")
                    if isinstance(e, ValueError): sys.exit(f"tts_ko.py: line '{L['id']}': {e}  (voices: python -m edge_tts --list-voices)")
                    print(f"tts_ko.py: 음성 서비스에 연결하지 못했습니다 (줄 '{L['id']}', {a.engine}): {type(e).__name__}: {str(e)[:200]}\n{HELP}", file=sys.stderr)
                    sys.exit(2)
                decoded = to_wav(cached)
                if decoded is None: sys.exit(f"tts_ko.py: the audio returned for line '{L['id']}' could not be decoded (ffmpeg); try again")
        y, sr = decoded
        nz = np.where(np.abs(y) > (np.abs(y).max() if len(y) else 0) * .02)[0]
        if len(nz): y = y[max(0, nz[0] - int(.03 * sr)): nz[-1] + int(.10 * sr)]   # trim silence; keep a slightly longer tail
        else: print('warning: line', L['id'], 'is silent', file=sys.stderr)
        sf.write(os.path.join(a.out_dir, f"{L['id']}.wav"), y, sr); dur[L['id']] = round(len(y) / sr, 3)
        print(L['id'], dur[L['id']], L['text'])
    json.dump(dur, open(os.path.join(a.out_dir, 'dur.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
