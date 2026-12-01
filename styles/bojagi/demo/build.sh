#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" bojagi-spring <langs>
# WORKERS (default 4): render workers; use fewer when other renders run at the same time.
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
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/bojagi-spring.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/bojagi-spring.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/bojagi-spring.mp4" 24 0
# the poster: the greedy neighbour just turned baby in his own robe, crying; the thumbnail: the same moment with no words on it
node core/render/still.mjs "$HERE" 23.6 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_23.6.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 23.8 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_23.8.jpg" "$HERE" --focus 0.47 --title "젊어지는 샘물" --sub "욕심쟁이는 아기가 되었대요" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
