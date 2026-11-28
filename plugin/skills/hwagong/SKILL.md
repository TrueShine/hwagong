---
name: hwagong
description: 한국화(민화·풍속화·진경산수), 90년대 TV 만화, 한지 오리기(종이 인형극), 목판화, 나전칠기, 고분벽화 스타일의 짧은 영상을 코드로 기획·작화·작곡·믹싱해 만든다. 사용자가 한국화, 민화, 풍속화, 진경산수, 한지, 붓그림, 옛날 TV 만화영화, 종이 오리기·그림자극, 판화, 자개, 고분벽화 느낌의 영상·쇼츠·애니메이션·옛이야기·홍보 영상·설명 영상을 원할 때, 화공으로 만들어 달라고 할 때, 어떤 갈래가 있는지 물을 때, 아무 말 없이 이 스킬을 시작했을 때 쓴다. Korean painting films (minhwa folk painting, genre painting, true-view landscape, 90s TV cartoon, hanji paper cut, woodcut print, najeon lacquer, Goguryeo tomb mural) for YouTube Shorts or 16:9. 이미 가진 영상 파일을 자르거나 편집·변환하는 데에는 쓰지 않는다.
---

# 화공 (hwagong)

갈래 규칙, 안내 문서, 렌더·음성·소리 도구는 hwagong 라이브러리에 있다. 이 스킬은 라이브러리를 준비하고 그쪽 안내로 넘긴다.

1. **라이브러리 준비.** `sh "<이 스킬 폴더>/scripts/setup.sh"`를 실행한다. 처음이면 `~/hwagong`에 받고, 다음부터는 업데이트한다(`HWAGONG_HOME`이 있으면 그 폴더를 그대로 쓴다). 마지막 줄 `LIB=<경로>`를 기억한다.
2. **패키지 설치는 일찍.** `sh "<이 스킬 폴더>/scripts/setup.sh" deps voice music`을 곧바로, 가능하면 백그라운드로 시작한다. 처음에는 몇 분 걸린다. 빠진 시스템 도구(Node, ffmpeg, Python)는 질문할 때 함께 알리고, 직접 설치하지 않는다.
3. **라이브러리 안내를 따른다.** `$LIB/AGENTS.md`를 읽고 그대로 진행한다.

스킬로 쓸 때 달라지는 점:

| | |
|---|---|
| 프로젝트 폴더 | 사용자가 스킬을 시작한 폴더 아래 `<이름>/` (영문 소문자·숫자·하이픈, 경로에 `#`·`?` 금지). 안내 문서의 '프로젝트 폴더'는 모두 이 폴더다 |
| 도구 실행 | `$LIB`에서, 프로젝트는 절대경로로: `cd "$LIB" && node core/render/still.mjs "<프로젝트>" 1.5 3 --size 1080x1920` |
| 페이지 속 라이브러리 파일 | 절대 URL: `/core/brush.js`, `/core/lib.js`, `/styles/minhwa/motifs.js` (프로젝트 자체는 `/@film/`으로 열림) |
| 스크립트와 `build.sh` | 맨 위에 `LIB=<경로>`를 두고 `$LIB/…`로 부른다. `../..`는 쓰지 않는다 |

납품물은 `$LIB/DIRECTOR.md`의 납품 목록대로 프로젝트 폴더에 두고, 어디에 있는지 사용자에게 알린다.
