"""Dub a film into another language: python core/tts/dub.py <film> --lang ja [--max-speed 1.25] [--engine edge|azure]
Reads <film>/lines.json (each line's translation in the field named by --lang) and <film>/events.json (when each line starts; events.mjs
writes it). Writes <film>/voice/<lang>/lines.json — the dubbed lines: the translation, a voice of the same sex as the Korean line
(VOICES; a line may name its own with "voice_<lang>"), the Korean line's pitch — and makes the audio with tts_ko.py into the same folder.
A dubbed line must end GAP seconds before the next line starts (or the film ends). One that runs over is made again faster, up to
--max-speed; if it still runs over, every such line is listed: shorten its translation.
Exit codes: 0 ok, 1 bad input or lines that still run over, 2 network or service problem (from tts_ko.py)."""
import argparse, json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
GAP, FILL = .15, .97   # silence before the next line; aim a little under the slot so a re-made line lands inside it
# Thai female: edge-tts's th-TH-PremwadeeNeural sends no audio for many ordinary lines (คือเรื่อง, โลภมากลาภหาย; 2026-11), so a multilingual
# voice speaks Thai instead. Listen to the Thai dub; with Azure keys (AZURE_SPEECH_KEY) a line can name "voice_th": "th-TH-AcharaNeural".
VOICES = {   # language: (female, male)
    'en': ('en-US-AriaNeural', 'en-US-GuyNeural'), 'ja': ('ja-JP-NanamiNeural', 'ja-JP-KeitaNeural'),
    'zh': ('zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural'), 'th': ('en-US-AvaMultilingualNeural', 'th-TH-NiwatNeural'),
    'vi': ('vi-VN-HoaiMyNeural', 'vi-VN-NamMinhNeural'), 'es': ('es-ES-ElviraNeural', 'es-ES-AlvaroNeural'),
    'fr': ('fr-FR-DeniseNeural', 'fr-FR-HenriNeural'), 'de': ('de-DE-TanjaNeural', 'de-DE-ChristophNeural'),
}
KO_SEX = {'ko-KR-SunHiNeural': 0, 'ko-KR-JiMinNeural': 0, 'ko-KR-SeoHyeonNeural': 0, 'ko-KR-SoonBokNeural': 0, 'ko-KR-YuJinNeural': 0,
          'ko-KR-InJoonNeural': 1, 'ko-KR-HyunsuNeural': 1, 'ko-KR-HyunsuMultilingualNeural': 1, 'ko-KR-BongJinNeural': 1, 'ko-KR-GookMinNeural': 1}


def slots(ev, dur):
    """{line id: seconds it may last}: until the next voice line starts, or the film ends, minus GAP"""
    v = sorted((e for e in ev if e['type'] == 'voice'), key=lambda e: e['t'])
    return {e['id']: (v[i + 1]['t'] if i + 1 < len(v) else dur) - e['t'] - GAP for i, e in enumerate(v)}


def next_rate(d, slot, rate, max_speed):
    """The rate (whole percent) to make a line again with: d seconds long at rate %, allowed slot seconds"""
    cap = round((max_speed - 1) * 100)
    if d <= slot: return rate
    if slot <= 0: return max(rate, cap)   # two lines start (almost) together: as fast as allowed, and it will still be reported
    need = math.ceil((d * (1 + rate / 100) / (slot * FILL) - 1) * 100)
    return max(rate, min(need, cap))


def dubbed_lines(lines, lang):
    if lang not in VOICES: sys.exit(f'dub.py: no voices for "{lang}" (known: {", ".join(VOICES)})')
    out = []
    for L in lines:
        text = (L.get(lang) or '').strip()
        if not text: sys.exit(f'dub.py: line "{L["id"]}" has no "{lang}"')
        voice = L.get(f'voice_{lang}')
        if not voice:
            ko = L.get('voice', 'ko-KR-SunHiNeural')
            if ko not in KO_SEX: sys.exit(f'dub.py: line "{L["id"]}": voice "{ko}" is not in KO_SEX; give the line a "voice_{lang}"')
            voice = VOICES[lang][KO_SEX[ko]]
        D = {'id': L['id'], 'text': text, 'voice': voice, 'rate': '+0%'}
        if L.get('pitch'): D['pitch'] = L['pitch']
        out.append(D)
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('film'); ap.add_argument('--lang', required=True)
    ap.add_argument('--max-speed', type=float, default=1.25); ap.add_argument('--engine', choices=['edge', 'azure'])
    a = ap.parse_args()
    ep = os.path.join(a.film, 'events.json')
    if not os.path.exists(ep): sys.exit(f'dub.py: {ep} is missing; run node core/render/events.mjs {a.film} first')
    EV = json.load(open(ep, encoding='utf-8')); S = slots(EV['ev'], EV['dur'])
    lines = dubbed_lines(json.load(open(os.path.join(a.film, 'lines.json'), encoding='utf-8')), a.lang)
    if missing := [L['id'] for L in lines if L['id'] not in S]: sys.exit(f'dub.py: no voice event for {", ".join(missing)} in {ep}')
    out = os.path.join(a.film, 'voice', a.lang); os.makedirs(out, exist_ok=True); lp = os.path.join(out, 'lines.json')
    for attempt in range(3):
        with open(lp, 'w', encoding='utf-8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(L, ensure_ascii=False) for L in lines) + '\n]\n')
        r = subprocess.run([sys.executable, os.path.join(HERE, 'tts_ko.py'), lp, out] + (['--engine', a.engine] if a.engine else []))
        if r.returncode: sys.exit(r.returncode)
        dur = json.load(open(os.path.join(out, 'dur.json'), encoding='utf-8'))
        over = [L for L in lines if dur[L['id']] > S[L['id']]]
        if not over: print(f'dub.py: {len(lines)} {a.lang} lines fit'); return
        if attempt == 2: break   # no try left: report the lines at the rate they were made with
        changed = False
        for L in over:
            r0 = int(L['rate'].rstrip('%')); r1 = next_rate(dur[L['id']], S[L['id']], r0, a.max_speed)
            if r1 != r0: L['rate'] = f'{r1:+d}%'; changed = True
        if not changed: break
    for L in over: print(f'dub.py: "{L["id"]}" runs {dur[L["id"]]:.2f}s at {L["rate"]}, its slot is {S[L["id"]]:.2f}s — shorten: {L["text"]}', file=sys.stderr)
    sys.exit(1)


if __name__ == '__main__': main()
