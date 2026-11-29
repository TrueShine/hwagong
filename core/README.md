# core/ 명령 모음

모든 명령은 라이브러리 루트(`$LIB`)에서 실행한다. Python은 `$LIB/.venv/bin/python`을 쓴다. `<P>`는 `index.html`이 있는 프로젝트 폴더의 절대경로다.

## 설치

| 명령 | 하는 일 |
|---|---|
| `sh plugin/skills/hwagong/scripts/setup.sh` | 라이브러리를 찾거나 받고, `LIB=<경로>`를 출력한다. `HWAGONG_HOME`이 있으면 그 폴더를 그대로 쓴다 |
| `… setup.sh deps [voice] [music]` | 기본 패키지와 렌더용 브라우저를 깔고, 원하면 음성·음악 단계를 더한다. 이미 깔려 있으면 건너뛴다 |

## 페이지 약속

| 전역 값 | 필수 | 뜻 |
|---|---|---|
| `window.READY = true` | 예 | 폰트·이미지가 준비됨 |
| `window.render(t)` | 예 | t초의 프레임을 그림. 같은 t면 같은 그림 |
| `window.DUR` | 영상·사건·글자 검사 | 길이(초) |
| `window.EV` | 아니오 | `[{t, type, …}]` 효과음·큐 사건 |
| `window.TEXTS(t)` | 글자 검사 | `[{id, text, x0, y0, x1, y1}]` t초에 보이는 글자 전부. 지나가는 간판처럼 다 읽을 필요 없는 글자는 `pass: true` |

배치는 `core/layout.js`의 `fit(P)`: 1080×1920 설계 좌표를 실제 캔버스로 옮기는 `{k, at(x, y), len(v), box(x0, y0, x1, y1)}`. 설계 화면 전체가 들어가는 가장 큰 배율로 가운데 놓아(16:9면 가운데 세로 기둥) 540×960에서도 같은 페이지가 그대로 그려지고, 설계에서 안전 영역 안이던 상자는 어느 세로 화면에서도 안전 영역 안이다.

## 그림

| 명령 | 하는 일 |
|---|---|
| `node core/render/still.mjs <P> <t…> [--range a:b:간격] [--prefix t_] [--out 폴더]` | 정지 화면 JPEG (기본 `<P>/stills/`) |
| `node core/render/video.mjs <P> [--fps 24] [--workers 3] [--out <P>/out/video.mp4]` | 모든 프레임을 영상으로. 작업자는 최대 6 |
| `node core/render/events.mjs <P> [--out 파일]` | `{dur, ev}`를 `<P>/events.json`으로 |
| `node core/render/readcheck.mjs <P> [--tol 4] [--grace 0.5]` | 화면 글자가 읽을 시간만큼 머무는지 (한글 4.5자/초 + 1.5초), 세로 화면이면 쇼츠 UI(아래 20%, 아래쪽 절반의 오른쪽 12%)에 걸치지 않는지, 동시에 뜬 글자 상자끼리 `--tol` px 넘게 겹치지 않는지 검사(배치 문제는 합쳐 `--grace`초 이상일 때만). `pass: true`는 셋 다 빠짐 |
| `.venv/bin/python core/render/sheet.py out.jpg 이미지… [--cols 4] [--w 480]` | 밀착 인화지 |
| `python core/gallery.py [--out site] [--check-links]` | 같은 등록부로 데모 갤러리(GitHub Pages)를 만듦. 영상은 릴리스 파일을 페이지 안에서 바로 재생하고, 언어를 고르면 더빙판으로 바뀜. main에 올리면 `.github/workflows/pages.yml`이 다시 만들어 게시 |
| `.venv/bin/python core/styles_index.py [--check]` | 갈래 등록부(`styles/*/style.json`)로 README 맨 위 대표 그림 표와 `styles/README.md` 목록을 다시 만듦. `--check`는 고치지 않고 어긋나면 1 |
| `.venv/bin/python core/newstyle.py <폴더> --ko … --en … --group … --version v0.10` | 새 갈래 폴더(바로 렌더되는 시안, 열 절 `STYLE.md`, `?lang=` 데모, 언어 반복 `build.sh`, `--lang` `mix.py`). 채울 곳은 `TODO(newstyle)` |
| `.venv/bin/python core/render/srt.py cues.json out.srt [--min 1.8] [--lang en --lines lines.json]` | `[{t0, t1, text}]` → 자막 파일. 겹치면 다음 자막 시작에서 자르고, 화면에 1.8초보다 짧게 남는 자막이 있으면 쓰지 않고 1로 끝남. `--lang <코드>`(en, ja, zh, th, vi, es, fr, de …)면 같은 시각에 `lines.json` 줄의 그 필드를 쓰고, 빠진 줄이 있으면 1로 끝남 |
| `.venv/bin/python core/render/batch.py <P>…` | 여러 편의 `build.sh`를 차례로 실행. 실패해도 다음 편으로 넘어감, 출력은 `<P>/out/build.log`, 하나라도 실패하면 1로 끝나고 실패한 편만 다시 돌리는 명령을 출력 |
| `.venv/bin/python core/render/fontcheck.py <P>` | `lines.json`의 자막 글자가 `fonts/batang.woff2`에, `titles.txt`의 글자가 모든 `fonts/*.woff2`에, 줄마다 `<코드>` 번역이 `fonts/sub-<코드>.woff2`에 있는지 검사. 0 통과 / 1 빠진 글자 있음 |
| `.venv/bin/python core/render/fontget.py <P> --lang ja --family "Zen Old Mincho:wght@700"` | 그 언어 번역에 쓰인 글자만 잘라 Google Fonts에서 `fonts/sub-<코드>.woff2`로 받고 `fonts/OFL.txt`에 저작권 줄을 더함 |
| `sh core/render/dub.sh <P> <이름> ja zh …` | 더빙판: 언어마다 `dub.py` → `asr_check` → `?lang=` 렌더 → `mix.py --lang` → 합치기, `<P>/out/<이름>.<코드>.mp4`. 목소리 검사에 걸린 언어도 렌더하고 마지막에 1로 끝남 |
| `.venv/bin/python core/render/thumb.py frame.jpg out_dir --title … [--sub …] [--seal …] --font brush.woff2 [--sub-font batang.woff2]` | 썸네일 `thumb_16x9.jpg`(1280×720)와 `thumb_9x16.jpg`(1080×1920). 제목은 크기를 맞추고 필요하면 두 줄. 글자가 폰트에 없으면 1로 끝남 |
| `sh core/render/mux.sh video.mp4 mix.wav out.mp4 [fps=24] [grain=2]` | 합치기, −14 LUFS 맞추기, true peak −1 dBTP 이하, 측정값 출력. 실패하면 0이 아닌 값으로 끝남 |

네 페이지 도구 모두 `--size WxH`(짝수, 기본 1920x1080: **세로 쇼츠는 꼭 `--size 1080x1920`**)와 `--q 'k=v'`(페이지의 `location.search`)를 받는다. 페이지 오류나 스크립트 로드 실패가 나면 1로 끝난다.

환경변수: `HWAGONG_ANGLE`(macOS 기본 `metal`, 브라우저 그래픽 백엔드), `HWAGONG_COLOR=bt709`(표준 색 범위로 출력), `RENDER_SLOTS`(동시 렌더 수 제한).

## 그리기 도구

| 파일 | 내용 |
|---|---|
| `core/lib.js` | 시드 난수 `mulberry`, `hash`, `vnoise`, `clamp`, `lerp`, `seg`, 이징(`ss`, `eio`, `eo`, `ei`, `back`, `spring`), `monotone`/`track` 보간, `env` |
| `core/sample-scene.js` | 새 갈래 시안용 공용 장면(달밤·초가·곶감·호랑이) `drawSample(P, st)`: 갈래가 조각마다 자기 채우기 함수를 주면 그 재료로 그려짐 |
| `core/series.js` | `loadSeries(url)`, `seriesWindows(cfg, DUR)`, `drawOpen(P, t, cfg)`, `drawClose(P, tl, cfg)`: 채널의 여는 띠와 맺는 카드 |
| `core/brush.js` | `createPainter`(한지, 붓 획, 먹 윤곽, 색면, 담채 `wash`, 낙관, 제목, 안전한 자막), `shade`, `spline`, `strokePoly`, `ell`, `wrapLines`, `wrapWidth`(번역 자막을 너비로, 단어 사이에서 줄바꿈), `SAFE` |

## 소리

| 명령·모듈 | 하는 일 |
|---|---|
| `.venv/bin/python core/tts/tts_ko.py lines.json 폴더 [--engine edge\|azure] [--voice …] [--rate …] [--pitch …] [--dry-run]` | 줄마다 `<id>.wav`(24kHz 모노, 앞뒤 무음 제거)와 `dur.json`. 줄 항목: `id, text, voice, rate, pitch, say, style, file`. 종료값 0 성공 / 1 입력·설정 오류 / 2 네트워크·서비스 오류 |
| `.venv/bin/python core/tts/asr_check.py lines.json 폴더 --lang ko` | Whisper로 받아 적어 대본과 비교(한국어는 자모 단위, zh·ja·th는 글자, vi·es·fr·de는 단어: 빠지거나 더한 단어는 실패), `words.json`에 단어 시각. 0 통과 / 1 다른 줄 있음 / 2 실행 불가 |
| `.venv/bin/python core/tts/dub.py <P> --lang ja [--max-speed 1.25]` | 더빙 목소리: 줄마다 `<코드>` 번역을 같은 성별의 그 언어 목소리로 `voice/<코드>/`에(줄 목록 `lines.json`, `dur.json` 포함). `events.json`의 시각으로 줄마다 다음 줄 전까지 맞추고, 넘치면 빠르게 다시, 그래도 넘치는 줄은 알리고 1 |
| `core/audio/sfx.py` | 효과음 합성과 믹스 도구: `click`, `whoosh`, `thump`, `ding`, `pop`, `rumble`…, `lp`/`hp`/`bp`, `compress`, `limit`, `add(buf, 소리, 시각, gain, pan)` (48kHz) |
| `core/audio/pluck.py` | 뜯는 현악기 물리 모델: `pluck('gayageum'\|'geomungo'\|…, 음높이, 길이, vel, bend=, vib=)`, `strum` |
| `core/audio/gugak.py` | 국악기: `janggu`, `buk`, `jing`, `kkwaenggwari`, `moktak`, `daegeum`, `haegeum` |
