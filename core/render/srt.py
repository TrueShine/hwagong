"""Export subtitles: python core/render/srt.py cues.json out.srt
cues.json = [{"t0": 1.2, "t1": 3.4, "text": "..."}, ...] (written by the film itself: e.g. save the timeline that drives the page's subtitles as JSON unchanged, so the .srt matches the on-screen subtitle intervals;
  what events.mjs exports is {dur, ev} (sound-effect events), not subtitles)
Overlapping adjacent subtitles are cut off automatically at the start of the next one.
Each subtitle must then stay on screen at least --min seconds (default 1.8); otherwise nothing is written and it exits 1.
Another language at the same times: --lang en --lines lines.json — each cue's text is looked up in lines.json and that line's "en" is written.
A cue whose line has no "en" (or isn't in lines.json) is reported; nothing is written and it exits 1."""
import sys, json, os
args = sys.argv[1:]; MIN = 1.8
if '--min' in args: i = args.index('--min'); MIN = float(args[i + 1]); del args[i:i + 2]
def opt(name):
    if name not in args: return None
    i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
LANG, LINES = opt('--lang'), opt('--lines')
if len(args) < 2 or bool(LANG) != bool(LINES): print('usage: python core/render/srt.py cues.json out.srt [--min 1.8] [--lang en --lines lines.json]', file=sys.stderr); sys.exit(2)
def fail():
    if os.path.exists(args[1]): os.remove(args[1])   # never leave an old file that looks current
    sys.exit(1)
cues = sorted(json.load(open(args[0], encoding='utf-8')), key=lambda c: c['t0'])
if LANG:
    tr, clash = {}, set()
    for l in json.load(open(LINES, encoding='utf-8')):
        v = l.get(LANG)
        if l['text'] in tr and v and tr[l['text']] and v != tr[l['text']]: clash.add(l['text']); print(f"srt.py: same line, two \"{LANG}\": {l['text']} → {tr[l['text']]} / {v}", file=sys.stderr)
        tr[l['text']] = tr.get(l['text']) or v   # a repeated line needs the same translation once
    if clash: fail()
    missing = [c['text'] for c in cues if not tr.get(c['text'])]
    for m in missing: print(f"srt.py: no \"{LANG}\" for: {m}" if m in tr else f"srt.py: not in {LINES}: {m}", file=sys.stderr)
    if missing: fail()
    for c in cues: c['text'] = tr[c['text']]
for k in range(len(cues) - 1): cues[k]['t1'] = min(cues[k]['t1'], cues[k + 1]['t0'])
short = [c for c in cues if c['t1'] - c['t0'] < MIN - 1e-6]
for c in short: print(f"srt.py: on screen {c['t1'] - c['t0']:.2f}s < {MIN}s at {c['t0']:.2f}s: {c['text']}", file=sys.stderr)
if short: fail()
def fmt(s):
    ms = int(round(max(0, s) * 1000))   # round the whole value to milliseconds first, then split, so carries aren't lost (1.9996 → 00:00:02,000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
out = '\n'.join(f"{k + 1}\n{fmt(c['t0'])} --> {fmt(c['t1'])}\n{c['text']}\n" for k, c in enumerate(cues))
open(args[1], 'w', encoding='utf-8').write(out); print(args[1], len(cues), 'cues')
