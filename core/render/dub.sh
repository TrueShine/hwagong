#!/bin/sh
# Dubbed versions of a finished film: sh core/render/dub.sh <film> <name> ja zh th …  →  <film>/out/<name>.<lang>.mp4 for each language.
# Needs the Korean build done first (events.json, voice/), every line's "<lang>" in lines.json, a page that reads ?lang= (TECHNIQUE.md §7)
# and fonts/sub-<lang>.woff2 (core/render/fontget.py). Per language: dub.py (voices fitted to each line's slot) → asr_check → video with
# ?lang=<lang> → mix.py --lang → mux. A language whose voices fail asr_check is still rendered (listen to it); the script then exits 1.
# Environment: SIZE (1080x1920), FPS (24), WORKERS (4), LIB (this library).
set -e
[ $# -ge 3 ] || { echo "usage: sh core/render/dub.sh <film> <name> <lang>..." >&2; exit 2; }
F=$(cd "$1" && pwd); N=$2; shift 2
LIB=${LIB:-$(cd "$(dirname "$0")/../.." && pwd)}; cd "$LIB"
SIZE=${SIZE:-1080x1920}; FPS=${FPS:-24}; WORKERS=${WORKERS:-4}; BAD=
.venv/bin/python core/render/fontcheck.py "$F"
for L in "$@"; do
  echo "== $L"
  .venv/bin/python core/tts/dub.py "$F" --lang "$L"
  .venv/bin/python core/tts/asr_check.py "$F/voice/$L/lines.json" "$F/voice/$L" --lang "$L" || BAD="$BAD $L"
  node core/render/video.mjs "$F" --fps "$FPS" --workers "$WORKERS" --size "$SIZE" --q "lang=$L" --out "$F/out/video.$L.mp4"
  .venv/bin/python "$F/mix.py" --lang "$L"
  sh core/render/mux.sh "$F/out/video.$L.mp4" "$F/out/mix.$L.wav" "$F/out/$N.$L.mp4" "$FPS" 0
done
[ -z "$BAD" ] || { echo "dub.sh: voices to listen to (asr_check found differences):$BAD" >&2; exit 1; }
