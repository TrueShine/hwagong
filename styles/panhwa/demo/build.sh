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
node core/render/readcheck.mjs "$HERE" --size 1080x1920
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/panhwa-heungbu.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/panhwa-heungbu.$L.srt" --lang $L --lines "$HERE/lines.json"; done
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/panhwa-heungbu.mp4" 24 0
node core/render/still.mjs "$HERE" 37.5 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_37.5.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 35.0 --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/t_35.0.jpg" "$HERE" --focus 0.5 --title "흥부와 놀부" --sub "슬근슬근 톱질하세!" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/sub.woff2"
