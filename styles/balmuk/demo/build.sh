#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" balmuk-imugi <langs>
set -e
HERE=$(dirname "$(realpath "$0")")
LIB=${LIB:-$(cd "$HERE/../../.." && pwd)}
export LIB
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers ${WORKERS:-2} --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/balmuk-imugi.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/balmuk-imugi.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/balmuk-imugi.mp4" 24 0
# the poster: the dragon in the clouds with the pearl in its mouth and the title (no subtitle by then); the thumbnail: the same dragon a moment
# before, with no words on it (the 16:9 crop sits high so the head and the pearl are under the band)
node core/render/still.mjs "$HERE" 32.8 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_32.8.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 31.0 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_31.0.jpg" "$HERE" --focus 0.27 --title "용이 된 이무기" --sub "천 년을 기다린 승천" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
