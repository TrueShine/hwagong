#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" cheongja-kkachi <langs>
set -e
HERE=$(dirname "$(realpath "$0")")
LIB=${LIB:-$(cd "$HERE/../../.." && pwd)}
export LIB
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers ${WORKERS:-4} --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/cheongja-kkachi.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/cheongja-kkachi.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/cheongja-kkachi.mp4" 24 0
# the poster: the second strike of the bell (rings and two 뎅); the thumbnails: the first strike with no words on it (?clean=1)
node core/render/still.mjs "$HERE" 21.45 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_21.45.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 19.3 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_19.3.jpg" "$HERE" --focus 0.5 --title "은혜 갚은 까치" --sub "종이 세 번 울리면" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
