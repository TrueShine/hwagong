#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" chochung-seasons <langs>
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
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/chochung-seasons.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/chochung-seasons.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/chochung-seasons.mp4" 24 0
# the poster: the mantis close up with the dragonfly; the thumbnails (?clean=1, no words): 9:16 the summer garden whole, 16:9 the mantis close up at 17.5 with the title band on the right, so the dragonfly on the left is not cut by the band
node core/render/still.mjs "$HERE" 16.8 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_16.8.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 13.0 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_13.0.jpg" "$HERE" --focus 0.42 --title "풀벌레의 사계절" --sub "봄 여름 가을 겨울" --font "$HERE/fonts/batang.woff2" --sub-font "$HERE/fonts/batang.woff2"
node core/render/still.mjs "$HERE" 17.5 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_17.5.jpg" "$HERE/out/t16" --focus 0.3 --band right --title "풀벌레의 사계절" --sub "봄 여름 가을 겨울" --font "$HERE/fonts/batang.woff2" --sub-font "$HERE/fonts/batang.woff2" && cp "$HERE/out/t16/thumb_16x9.jpg" "$HERE/thumb_16x9.jpg"
