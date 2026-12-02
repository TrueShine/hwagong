# 기술 지침: 영상을 코드로 만드는 법

화공의 영상은 전부 코드로 만든다. AI 이미지·영상 생성이나 스톡 영상은 쓰지 않는다. 명령과 옵션은 [`core/README.md`](core/README.md)에 모아 두었다.

```
timeline.js  ── 모든 시각의 출처
   ├─ 그림   index.html 의 render(t) ── 헤드리스 크롬이 프레임마다 촬영 ──► out/video.mp4
   ├─ 음성   lines.json ── tts_ko.py ── asr_check.py 로 검증 ──► voice/*.wav, words.json
   ├─ 음악   score.py: 국악기 합성 (pluck.py, gugak.py) ──► 악기별 트랙
   ├─ 효과음 window.EV 의 사건 시각마다 sfx.py / gugak.py
   └─ 자막   cues.json ── srt.py ──► <이름>.srt, <이름>.<언어>.srt  (+ 화면에 직접 그린 자막)
mix.py (음악 낮추기, 압축, 균형) ──► out/mix.wav ── mux.sh (−14 LUFS 두 번 측정) ──► <이름>.mp4
```

## 1. 설치

시스템 도구는 사용자가 설치한다: **Node 20+**, **ffmpeg 7+와 ffprobe**, **Python 3.11+** 또는 [uv](https://docs.astral.sh/uv/). 나머지는 라이브러리 루트에서 단계별로 깐다. 갈래 조회에는 설치가 필요 없고, 제작에는 사용할 단계만 설치한다.

| 명령 | 깔리는 것 |
|---|---|
| `sh plugin/skills/hwagong/scripts/setup.sh deps` | Node 패키지, 렌더용 헤드리스 크롬, Python `.venv`(numpy, scipy, soundfile, soxr, pillow, fonttools) |
| `… deps voice` | edge-tts, faster-whisper (처음 검증할 때 Whisper small 모델 약 480MB를 받는다) |
| `… deps music` | numba (`pluck.py`의 가야금·거문고) |

갈래가 따로 요구하는 패키지가 있으면 그 `STYLE.md`에 적혀 있다. 그런 것은 라이브러리의 `.venv`가 아니라 프로젝트 폴더 안에 깐다.

## 2. 그림은 시간의 함수

프로젝트 폴더의 `index.html`이 다음을 내놓는다.

```js
window.DUR = 62.5;                  // 영상 길이(초)
window.render = t => { … };         // t초의 프레임을 그린다. 같은 t면 언제나 같은 그림
window.READY = true;                // 폰트와 이미지가 준비되면
window.EV = [{ t, type, … }];       // 선택: 효과음·큐 사건, events.mjs 가 events.json 으로 꺼낸다
window.TEXTS = t => [{ id, text, x0, y0, x1, y1 }];   // 선택: t초에 화면에 있는 글자, readcheck 용
```

**지켜야 할 것**
- **결정적으로 그린다.** `Date.now()`를 쓰지 않는다. `Math.random()`은 쓰지 말고 `core/lib.js`의 `mulberry(seed)`를 쓴다. 이전 프레임의 상태를 들고 다니지 않는다. 어느 프레임이든 혼자, 아무 순서로 그릴 수 있어야 여러 작업자가 나눠 찍을 수 있다.
- **경로:** 페이지 안에서 라이브러리 파일은 절대 URL로 부른다(`/core/brush.js`, `/core/lib.js`, `/styles/minhwa/motifs.js`). 프로젝트 자신의 파일은 상대 경로로 부른다(`fonts/…`, `timeline.js`).
- **화면 크기:** 기본은 세로 1080×1920이다. 렌더 도구에 `--size`를 주고, 페이지는 `innerWidth`×`innerHeight`로 배치한다.
- **움직임의 박자:** 인물과 동물은 갈래가 정한 속도(민화는 12fps)로 끊어 움직이고, 카메라와 빛은 24fps로 부드럽게 움직인다. 카메라가 끊기면 화면이 버벅이는 것처럼 보인다.
- **좌표 변환은 하나로.** 카메라를 따라가는 효과는 모두 '세계 → 화면' 함수 하나를 거친다. 화면 좌표를 손으로 적지 않는다.

**촬영 명령** (라이브러리 루트에서, 프로젝트는 절대경로)

```sh
node core/render/still.mjs "$P" 0.5 12.0 30.0 --size 1080x1920          # 확인용 정지 화면
node core/render/still.mjs "$P" --range 0:62:2 --size 1080x1920         # 2초 간격 전체
node core/render/video.mjs "$P" --fps 24 --workers 4 --size 1080x1920   # 전체 → $P/out/video.mp4
```

## 3. 붓과 한지: `core/brush.js`

```js
import { createPainter, shade, ell } from '/core/brush.js';
const P = createPainter(g, { W, H, seed: 42, paper: '#EADBBB', ink: '#211B15' });
P.begin();                                             // 한지 깔기
P.shape(points, '#2E5C8A', { seed: 3 });               // 안료 결이 있는 색면 + 끊어 그린 먹 윤곽
P.brush(points, 18, '#211B15', { seed: 4, dry: .4 });  // 붓 획 (dry: 끝부분의 비백)
P.title('옛날 옛적에', W / 2, 300, 170);                 // 붓글씨 제목
P.seal(x, y, 90, '민화');                               // 낙관
P.subtitle('떡 하나 주면 안 잡아먹지~', { who: '호랑이' });   // 한지 자막 띠
P.finish();                                            // 한지 결을 맨 위에 곱하기
```

- `shape`의 점들은 곡선으로 이어진다. 네모(문, 창, 상자)처럼 모서리가 있어야 하는 모양과 이미 촘촘한 점 목록에는 `{ raw: true }`를 준다. 안 주면 네모가 둥글게 된다.
- `P.wash(points, color, { alpha, blur, raw, reveal })`는 윤곽 없이 가장자리가 번지는 반투명 담채다. 풍속화처럼 선과 색을 따로 그리는 갈래에 쓴다.
- `shape(points, null)`은 색 없이 먹선만 그린다. '먹선만 남은 장면에 색이 번져 드는' 전환에 쓴다.
- 모든 그리기는 호출 시점의 `g.globalAlpha`를 곱한다. 물체 하나를 서서히 나타나게 하려면 그 앞뒤로 값을 낮췄다 되돌린다.
- `{ reveal }`(0~1): `brush`는 획이 앞에서부터 그어지고, `shape`는 먹선이 먼저(0~0.6) 그어진 뒤 색이 차오른다(0.4~1).
- **폰트 이름:** `createPainter`는 제목·낙관에 `'Brush'`, 자막에 `'Batang'`이라는 이름을 쓴다(`titleFont`, `bodyFont`로 바꿀 수 있다). 페이지에서 이 이름으로 불러 둔다:
  ```js
  await Promise.all([new FontFace('Brush', 'url(fonts/brush.woff2)'), new FontFace('Batang', 'url(fonts/batang.woff2)', { weight: '700' })]
    .map(f => f.load().then(x => document.fonts.add(x))));
  ```
- 같은 물체는 언제나 같은 `seed`로 그린다. seed가 프레임마다 바뀌면 붓 자국이 들끓는다.
- `subtitle`은 2줄을 넘거나(세로 화면에서) 가림 영역에 걸치면 오류를 낸다. 문장을 줄이거나 나눈다.
- 갈래 고유의 소재(호랑이, 소나무, 구름 등)는 `styles/<갈래>/motifs.js`에 있다.

## 3a. 시리즈 장치: 채널의 여는 띠와 맺는 카드

한 채널에 여러 편을 올리면 매 편이 같은 얼굴로 시작하고 끝나야 채널로 기억된다. 프로젝트의 `series.json`:

```json
{ "channel": "꽃다리 옛이야기", "seal": "꽃다리",
  "open": { "text": "오늘의 옛이야기", "seconds": 1.5 },
  "close": { "text": "다음 이야기도 들으러 오세요", "seconds": 2.0 } }
```

```js
import { loadSeries, seriesWindows, drawOpen, drawClose } from '/core/series.js';
const S = await loadSeries();                 // 없으면 null
const win = seriesWindows(S, DUR);            // { open: [0, 1.5], close: [DUR - 2, DUR] }
// render(t) 안에서, 장면을 그린 뒤 자막 전에:
if (S && win.open) drawOpen(P, t, S);
if (S && win.close && t >= win.close[0]) drawClose(P, t - win.close[0], S);
```

- **여는 띠는 화면을 덮지 않는다.** 첫 장면 위쪽에 1.5초 동안 채널 이름과 낙관만 작게 찍는다. 쇼츠의 첫 2초는 이야기의 것이다.
- **맺는 카드는 마지막 2초를 덮는다.** 반복 재생과 부딪히므로 이야기가 첫 장면으로 이어지게 만든 영상에서는 `"close": null`로 끈다.
- 채널 이름과 낙관 글자도 `titles.txt`에 넣어 폰트 검사를 받는다. 채널 이름은 사용자의 것이고, 화공 이름은 넣지 않는다.

## 4. 타임라인 하나

구간, 템포, 박, 사건 시각은 `timeline.js` 한 곳에만 둔다. 그림, 악보, 믹스, 자막이 같은 숫자를 읽는다.

```js
export const BPM = 84;                              // 굿거리 느낌의 느린 4박
export const SECS = [{ id: 'open', t: 0, beats: 8 }, { id: 'pass', t: 5.7, beats: 16 }, …];
export const HIT = { roar: ['pass', 9] };           // 구간 + 박
```

그림 쪽 사건 시각과 음악 큐가 어긋나지 않는지 작은 스크립트로 확인한다. 목표는 0ms다.

## 5. 음성

- **사용자 녹음이 먼저다.** 녹음 파일이 있으면 그 줄에 `"file": "녹음.wav"`를 넣는다. 서비스는 부르지 않고 앞뒤 무음만 잘라 쓴다.
- **기본은 edge-tts.** 무료이고 인터넷이 필요하다. 한국어 목소리는 `ko-KR-SunHiNeural`(여), `ko-KR-InJoonNeural`(남), `ko-KR-HyunsuMultilingualNeural`(남) 셋이다. `rate`와 `pitch`로 할머니처럼 느리게, 호랑이처럼 낮게 만든다(예: `"rate": "-12%"`, `"pitch": "-14Hz"`).
- **수익화 영상은 Azure Speech를 권한다.** `AZURE_SPEECH_KEY`와 `AZURE_SPEECH_REGION`을 넣으면 같은 목소리 이름으로 마이크로소프트 공식 API를 부른다. 상업 사용이 가능하고, 한국어 목소리가 더 많고, 감정 스타일(`"style"`)도 쓸 수 있다.
- `lines.json`에서 숫자는 자막(`text`)에는 숫자로, 읽기(`say`)에는 한글로 쓴다. `who`(말하는 이)는 음성 도구가 쓰지 않고 그대로 두는 항목이라, 페이지가 자막 앞에 이름을 붙일 때 읽으면 된다.
- 모든 줄을 `asr_check.py --lang ko`로 검증한다. 한국어는 자모 단위로 비교하므로, Whisper가 소리 나는 대로 적은 정도(옛적에 → 예적의)는 통과한다. 통과하지 못한 줄은 다시 만든다.
- 섞기 전에 음성을 먼저 압축한 다음 RMS로 균형을 맞춘다. 음성은 음악보다 10dB쯤 크게 둔다.

## 6. 국악 소리

```python
import pluck as P, gugak as G          # sys.path 에 $LIB/core/audio 를 넣고
P.pluck('gayageum', 'D4', 1.0, vel=.75, vib=(5.5, .25, .3))   # 가야금, 농현은 vib 와 bend 로
P.pluck('geomungo', 'D3', 1.5)                                # 거문고
G.janggu('deong'|'kung'|'deok'|'giduk'); G.buk(); G.jing(3.0); G.kkwaenggwari(); G.moktak()
G.daegeum('A4', 4.0, slide=[(0, -2), (.4, 0)])                # 대금: 숨소리와 청 울림
G.haegeum('D5', 2.5, slide=[(1.5, 0), (2.2, 2)])              # 해금
```

- 모두 48kHz 모노 float32를 돌려준다. `sfx.add(buf, 소리, 시각, gain, pan)`으로 버퍼에 얹는다.
- 음계는 평조(솔·라·도·레·미)나 계면조를 쓰면 국악답게 들린다.
- 섞은 뒤 저음(20~120Hz)이 나머지보다 크게 튀지 않는지 대역별 에너지를 재 본다.

## 7. 믹스와 마무리

- `sfx.compress`, `sfx.limit`, `sfx.add`로 `out/mix.wav`를 만든다.
- `sh core/render/mux.sh out/video.mp4 out/mix.wav <이름>.mp4 24 0`: 영상과 소리를 합치고, −14 LUFS로 두 번 측정해 맞추고, 측정값을 출력한다. 한지 질감이 이미 있으므로 필름 그레인은 0으로 둔다.
- 자막 파일은 `srt.py cues.json <이름>.srt`(cues = `[{t0, t1, text}]`)로 만든다. 화면 자막은 `P.subtitle`로 페이지에 직접 그린다.
- **번역 자막**(사용자가 해외 시청자를 원할 때): `lines.json`의 줄마다 언어 코드 필드에 그 언어로 자연스럽게 쓴다. 코드는 `en` 영어, `ja` 일본어, `zh` 중국어(간체), `th` 태국어, `vi` 베트남어, `es` 스페인어, `fr` 프랑스어, `de` 독일어. 다른 언어도 ISO 639-1 코드면 같은 방법으로 된다.
  - 직역하지 않는다. 이야기 제목·인물 이름은 그 언어에서 뜻이 통하게(해님 달님 → The Sun and the Moon / お日さまとお月さま), 의성어는 소리 나는 대로(뚝딱 → Ttuk-ttak / トゥクタク), 교훈은 그 언어에 맞는 속담이 있으면 그것으로(욕심부리면 혼난다 → ¡La avaricia rompe el saco!).
  - 한 영상 안에서 같은 것은 같은 말로 부른다(혹을 bosse로 옮겼으면 끝까지 bosse).
  - 그다음 언어마다 `srt.py cues.json <이름>.<코드>.srt --lang <코드> --lines lines.json`이 한국어 자막과 같은 시각으로 만든다. 그 언어가 빠진 줄이 있으면 모두 알리고 1로 끝난다. `build.sh`에서는 `for L in en ja zh; do … --lang $L …; done` 한 줄로.
  - 화면에는 굽지 않고, 유튜브 스튜디오의 자막 메뉴에서 언어를 골라 파일을 올린다(`zh`는 "중국어(간체)"). `YOUTUBE.md`에 언어마다 제목과 설명을 적어 두면 같은 화면에서 제목·설명 번역도 넣을 수 있다.
- **음성 더빙**(사용자가 원할 때): 언어마다 완성 영상 `<이름>.<코드>.mp4`를 하나씩 만든다. 화면 자막과 목소리가 그 언어로 바뀌고, 그림·음악·효과음과 시각은 한국어판 그대로다. 큰 제목과 효과 글자(해님 달님, 뚝딱!)는 그림의 일부로 보고 한국어로 둔다.
  1. 번역 자막처럼 줄마다 `<코드>`를 쓴다. 더빙할 줄은 한국어 줄보다 길어지기 쉬우니 짧게.
  2. 페이지가 `?lang=<코드>`를 읽게 한다: 그 언어의 자막(`LINES[id][LANG]`, 말하는 이 이름은 빼고), 글꼴(`fonts/sub-<코드>.woff2`를 painter의 `bodyFont`로), 목소리 길이(`voice/<코드>/dur.json`). 네 데모의 `index.html` 첫머리가 견본이다. 번역 자막은 글자 수가 아니라 너비로 줄을 바꾸고(`wrapWidth`, 띄어쓰기 없는 태국어·일본어·중국어도 단어 사이에서), 세 줄까지 된다.
  3. `mix.py`가 `--lang <코드>`를 받아 `voice/<코드>/`의 목소리를 섞고 `out/mix.<코드>.wav`로 쓰게 한다(데모의 `mix.py` 첫머리).
  4. 글꼴: `core/render/fontget.py <P> --lang <코드> --family "…"`가 그 언어 글자만 잘라 받고 `fonts/OFL.txt`에 저작권 줄을 더한다. 붓 갈래(민화·풍속화·진경산수)는 `Zen Old Mincho:wght@700`(ja), `Noto Serif SC:wght@700`(zh), `Noto Serif Thai:wght@700`(th), `Noto Serif:wght@700`(라틴 문자 언어), 둥근 갈래(TV 만화)는 `M PLUS Rounded 1c:wght@800`, `Noto Sans SC:wght@800`, `Mitr:wght@500`, `Baloo 2:wght@700`.
  5. 한국어판을 다 만든 뒤 `sh core/render/dub.sh <P> <이름> ja zh th …`. 언어마다 `dub.py`(목소리: 한국어 줄이 여자 목소리면 그 언어의 여자 목소리, 남자면 남자, 높낮이는 한국어 줄 그대로) → `asr_check.py --lang <코드>` → 렌더 → 믹스 → 합치기. 오래 걸리므로 백그라운드로.
  - `dub.py`는 줄마다 다음 줄이 시작하기 전까지만 말하게 한다. 넘치면 빠르게(최대 +25%) 다시 만들고, 그래도 넘치는 줄은 모두 알리고 1로 끝난다. 그 번역을 줄인다(Gold, come out! Ttuk-ttak! → Gold! Ttuk-ttak!).
  - 처음 더빙할 때는 한 언어를 끝까지 만들어 사용자가 들어 보게 한 뒤 나머지를 돌린다. 에이전트는 소리를 들을 수 없다.

## 8. 폰트

OFL 한글 폰트를 쓰는 글자만 잘라 프로젝트 `fonts/`에 넣는다. 렌더할 때 웹폰트를 링크하지 않는다.

```sh
TXT="영상에 나오는 모든 글자"
ENC=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$TXT")
UA='Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/120 Safari/537.36'
curl -sA "$UA" "https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&text=$ENC" | grep -o 'https://[^)]*' | head -1 | xargs curl -sA "$UA" -o fonts/brush.woff2
```

같은 방법으로 자막용 `Gowun+Batang:wght@700`을 `fonts/batang.woff2`로 받는다. 제목·낙관·효과 글자(자막 말고 화면에 나오는 모든 글자)는 프로젝트의 `titles.txt`에 적어 둔다. 그러면 `.venv/bin/python core/render/fontcheck.py <P>`가 빠진 글자를 찾아 준다. 빠진 글자가 있으면 그 글자를 넣어 폰트를 다시 받는다. 폰트 폴더에는 두 폰트의 OFL 라이선스(`OFL.txt`)를 함께 둔다.

## 9. `build.sh` 견본

`LIB`의 마지막 기본값(`"$HOME/hwagong"`)은 준비 단계에서 확인한 실제 라이브러리 절대경로로 바꾼다. 호출자가 넘기는 `LIB`·`HWAGONG_HOME`은 그대로 유지한다. 음성이 없으면 음성·인식·대사 자막 명령을 빼고, 번역 반복문에는 요청한 언어만 넣는다.

음악·효과음도 없는 **완전 무음 영상**을 요청했으면 작곡·믹스·`mux.sh`를 생략하고 `out/video.mp4`를 최종 `<이름>.mp4`로 복사한다. 음량 검사 대신 `ffprobe`로 오디오 스트림이 없는지 확인한다. 내레이션만 없고 음악·효과음은 있는 영상에는 믹스와 음량 검사를 유지한다.

```sh
#!/bin/sh
set -e
LIB=${LIB:-${HWAGONG_HOME:-"$HOME/hwagong"}}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd -P)
cd "$LIB"
.venv/bin/python core/tts/tts_ko.py "$HERE/lines.json" "$HERE/voice"
.venv/bin/python core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang ko
.venv/bin/python core/render/fontcheck.py "$HERE"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
.venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/<이름>.srt"
for L in en ja zh; do .venv/bin/python core/render/srt.py "$HERE/cues.json" "$HERE/<이름>.$L.srt" --lang $L --lines "$HERE/lines.json"; done   # 번역 자막을 만들 언어만
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/<이름>.mp4" 24 0
node core/render/still.mjs "$HERE" 4.8 --size 1080x1920 --out "$HERE/out"      # 자막이 없는 프레임
cp "$HERE/out/t_4.8.jpg" "$HERE/poster.jpg"
.venv/bin/python core/render/thumb.py "$HERE/out/t_4.8.jpg" "$HERE" --title "제목" --sub "한 줄" --seal "낙관" \
  --font "$HERE/fonts/brush.woff2" --sub-font "$HERE/fonts/batang.woff2"
```

여러 편은 `.venv/bin/python core/render/batch.py <편1> <편2> …`가 `build.sh`를 차례로 돌린다. 한 편이 실패해도 다음 편으로 넘어가고, 편마다 출력은 `<편>/out/build.log`에 남으며, 끝에 실패한 편만 다시 돌리는 명령을 보여 준다.

## 10. 확인 루틴

1. 2초 간격 정지 화면을 `sheet.py`로 묶어 처음부터 끝까지 두 번 본다.
2. 넘어짐, 건네기, 부딪힘 같은 핵심 동작은 0.2초 간격으로 확대해 본다.
3. 완성 파일에서 `ffmpeg -af ebur128`(음량), `blackdetect`(빈 프레임), 음성이 있으면 Whisper를 한 번 더 돌린다.
4. 소리와 함께 제 속도로 한 번 본다.

저장소 도구를 수정했으면 `npm test`로 렌더·문서·설치·Python 검사를 돌린다. 설치 검사는 임시 저장소와 가짜 설치 명령으로 실행한다. 실제 음성 합성과 Whisper 검증은 `deps voice`를 설치한 뒤 `HWAGONG_TEST_ONLINE=1 .venv/bin/python -m unittest discover -s tests -p test_voice.py`로 별도 실행한다(서비스 연결과 최초 모델 다운로드 필요). 기본 테스트가 통과해도 이 외부 연동까지 검증한 것은 아니다.

## 11. 새 갈래 더하기 (저장소 개발)

갈래 목록과 순서는 [`docs/ROADMAP-styles.md`](docs/ROADMAP-styles.md)에 있다.

1. `python core/newstyle.py <폴더> --ko 분청사기 --en "Buncheong Ware" --group 도자기·공예 --version v0.10`: 갈래 폴더를 만든다. 바로 렌더되는 시안 페이지, 열 절짜리 `STYLE.md`, `?lang=`을 읽는 데모 페이지, 언어 반복이 든 `build.sh`, `--lang`을 받는 `mix.py`가 들어 있다. 채워야 할 곳은 모두 `TODO(newstyle)`로 표시된다. 갈래는 `style.json`의 `"status": "wip"`(만드는 중)로 시작해 README·목록과 데모 언어 검사에서 빠져 있다. 내놓을 때 이 줄을 지우면, 표시가 하나라도 남았을 때 테스트가 실패한다.
2. **재료부터:** `motifs.js`의 `sample(P)`가 공용 장면(`core/sample-scene.js`: 달밤, 곶감 걸린 초가, 웅크린 호랑이)을 이 갈래의 재료로 그리게 한다. 모든 후보 시안이 같은 장면이라 갈래끼리 나란히 비교된다. 도구가 필요하면 `styles/<폴더>/<재료>.js`에 둔다(`tvtoon/cel.js`, `hanji/paper.js`처럼).
3. `STYLE.md` 열 절, 시안 3장(`frames/`, 그다음 `sheet.py`로 `frames/sheet.jpg`), 데모(번역 자막 8개 언어, 더빙은 `core/render/dub.sh`), `poster.jpg`, 썸네일.
   데모 페이지는 처음부터 `fit(P)`(`core/layout.js`)로 1080×1920 설계 좌표에 글자를 놓고, 화면 글자를 실제 상자와 함께 `window.TEXTS`로 내보내며(`readcheck.mjs`가 시간·쇼츠 UI·겹침을 검사), `?clean=1`이면 자막·제목·글자 없이 그려 `build.sh`의 썸네일 줄이 그 프레임을 쓴다.
4. `style.json`의 `look`·`fits`·`demo`를 채우고 `python core/styles_index.py`: README 맨 위 대표 그림 표와 `styles/README.md` 목록을 등록부에서 다시 만든다. 테스트는 갈래를 `styles/*/style.json`에서 스스로 찾으므로 테스트 목록은 고치지 않는다.
5. 릴리스 뒤 `demo.video`에 영상 링크를 넣고 `styles_index.py`를 다시 돌린다. 로드맵의 상태 칸도 고친다.
