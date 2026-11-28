#!/bin/sh
# Dubbed versions of a finished film: sh core/render/dub.sh <film> <name> ja zh th …  →  <film>/out/<name>.<lang>.mp4 for each language.
# Needs the Korean build done first (events.json, voice/), every line's "<lang>" in lines.json, a page that reads ?lang= (TECHNIQUE.md §7)
# and fonts/sub-<lang>.woff2 (core/render/fontget.py). Per language: dub.py (voices fitted to each line's slot) → asr_check → video with
# ?lang=<lang> → mix.py --lang → mux. A language whose voices fail asr_check is still rendered (listen to it); one whose lines don't fit
# or whose font is missing is skipped, and the others go on. At the end the problems are listed and the exit code is 1.
# Environment: SIZE (1080x1920), FPS (24), WORKERS (4), LIB (this library).
set -e
[ $# -ge 3 ] || { echo "usage: sh core/render/dub.sh <film> <name> <lang>..." >&2; exit 2; }
F=$(cd "$1" && pwd); N=$2; shift 2
LIB=${LIB:-$(cd "$(dirname "$0")/../.." && pwd)}; cd "$LIB"
SIZE=${SIZE:-1080x1920}; FPS=${FPS:-24}; WORKERS=${WORKERS:-4}; BAD= SKIP=
.venv/bin/python core/render/fontcheck.py "$F" || BAD="$BAD fonts(see fontcheck above)"
for L in "$@"; do
  echo "== $L"
  [ -f "$F/fonts/sub-$L.woff2" ] || { SKIP="$SKIP $L(no fonts/sub-$L.woff2: core/render/fontget.py)"; continue; }
  .venv/bin/python core/tts/dub.py "$F" --lang "$L" || { SKIP="$SKIP $L(lines don't fit or no voice: see dub.py above)"; continue; }
  .venv/bin/python core/tts/asr_check.py "$F/voice/$L/lines.json" "$F/voice/$L" --lang "$L" || BAD="$BAD $L(asr_check)"
  node core/render/video.mjs "$F" --fps "$FPS" --workers "$WORKERS" --size "$SIZE" --q "lang=$L" --out "$F/out/video.$L.mp4" \
    && .venv/bin/python "$F/mix.py" --lang "$L" \
    && sh core/render/mux.sh "$F/out/video.$L.mp4" "$F/out/mix.$L.wav" "$F/out/$N.$L.mp4" "$FPS" 0 \
    || SKIP="$SKIP $L(render, mix or mux failed: see above; a subtitle too long to fit is the usual cause)"
done
[ -z "$SKIP" ] || echo "dub.sh: not made:$SKIP" >&2
[ -z "$BAD" ] || echo "dub.sh: made, listen to them:$BAD" >&2
[ -z "$SKIP$BAD" ] || exit 1
