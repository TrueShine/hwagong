#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" sut-samnyeon <langs>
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
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/sut-samnyeon.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/sut-samnyeon.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/sut-samnyeon.mp4" 24 0
# the poster: the old man rolling down with the smeared trail of his turns behind him and 데굴데굴 over it; the thumbnail: the pull-back,
# no words, the whole hill and its trail with him laughing at the foot (16:9: band on the right, over the trail, crop low enough to hold him)
node core/render/still.mjs "$HERE" 23.6 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_23.6.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 26.8 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_26.8.jpg" "$HERE" --focus 0.66 --band right --title "삼년고개" --sub "열 번 넘어지면 삼십 년" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
