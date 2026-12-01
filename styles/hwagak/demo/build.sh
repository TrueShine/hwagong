#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" hwagak-bead <langs>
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
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/hwagak-bead.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/hwagak-bead.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/hwagak-bead.mp4" 24 0
# the poster: the cat has just said "yes!" and the bead hops out of its mouth; the thumbnail (no words): the cat with the bead back at the
# neighbour's house for 9:16; 16:9 from 29.3, when the camera pulls back, with the band on the left over panels 6 and 5 so panel 4
# (the dog, the cat and the bead) shows whole on the right
node core/render/still.mjs "$HERE" 15.4 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_15.4.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 11.7 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_11.7.jpg" "$HERE" --focus 0.5 --band left --title "개와 고양이와 구슬" --sub "강 건너 되찾은 구슬" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
node core/render/still.mjs "$HERE" 29.3 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_29.3.jpg" "$HERE/out/t16" --focus 0.395 --band left --title "개와 고양이와 구슬" --sub "강 건너 되찾은 구슬" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2" && cp "$HERE/out/t16/thumb_16x9.jpg" "$HERE/thumb_16x9.jpg"
