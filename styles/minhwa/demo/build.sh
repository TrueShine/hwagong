#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master.
set -e
HERE=$(dirname "$(realpath "$0")")
LIB=${LIB:-$(cd "$HERE/../../.." && pwd)}
export LIB
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/minhwa-haenim-dalnim.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/minhwa-haenim-dalnim.$L.srt" --lang $L --lines "$HERE/lines.json"; done
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/minhwa-haenim-dalnim.mp4" 24 0
node core/render/still.mjs "$HERE" 2.0 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_2.0.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 4.8 --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/t_4.8.jpg" "$HERE" --title "해님 달님" --sub "떡 하나 주면 안 잡아먹지~" --seal "민화" --font "$HERE/fonts/brush.woff2" --sub-font "$HERE/fonts/batang.woff2"
