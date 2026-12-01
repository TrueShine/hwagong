#!/bin/sh
# Rebuilds the demo film from scratch: voice, picture, sound, subtitles, master. Dubbed versions: sh core/render/dub.sh "$HERE" munin-gimsatgat <langs>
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
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/munin-gimsatgat.srt"
for L in en ja zh th vi es fr de; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/munin-gimsatgat.$L.srt" --lang $L --lines "$HERE/lines.json"; done
node core/render/readcheck.mjs "$HERE" --size 1080x1920
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/munin-gimsatgat.mp4" 24 0
# the poster: the reply at the gate (the host red over the wall); the thumbnails (?clean=1, no words): 9:16 the poet under his hat on empty paper,
# 16:9 the poet whole before the shut gate with the title on the right (the 3.2 s frame cut to 16:9 kept only his hat)
node core/render/still.mjs "$HERE" 25.4 --size 1080x1920 --out "$HERE/out" && mv "$HERE/out/t_25.4.jpg" "$HERE/poster.jpg" && cp "$HERE/poster.jpg" "$HERE/../poster.jpg"
node core/render/still.mjs "$HERE" 3.2 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_3.2.jpg" "$HERE" --focus 0.427 --title "김삿갓" --sub "인심은 바늘구멍" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2"
node core/render/still.mjs "$HERE" 16.2 --q clean=1 --prefix c_ --size 1080x1920 --out "$HERE/out" && .venv/bin/python core/render/thumb.py "$HERE/out/c_16.2.jpg" "$HERE/out/thumb" --focus 0.55 --band right --title "김삿갓" --sub "인심은 바늘구멍" --font "$HERE/fonts/title.woff2" --sub-font "$HERE/fonts/batang.woff2" && mv "$HERE/out/thumb/thumb_16x9.jpg" "$HERE/thumb_16x9.jpg"
