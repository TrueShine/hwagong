#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master.
# WORKERS (default 4): render workers; use fewer when other renders run at the same time. Dubbed versions: sh core/render/dub.sh "$HERE" ilwol-dangun <langs>
set -e
HERE=$(dirname "$(realpath "$0")")
LIB=${LIB:-$(cd "$HERE/../../.." && pwd)}
export LIB
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/ilwol-dangun.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/ilwol-dangun.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/ilwol-dangun.mp4" 24 0
# the poster: the first king before the whole royal screen; the thumbnails: the panels half turned, half bear and half woman (no words)
node core/render/still.mjs "$HERE" 31.5 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_31.5.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 22.6 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_22.6.jpg" "$HERE" --focus 0.36 --title "단군신화" --sub "곰이 사람이 된 백 날" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
