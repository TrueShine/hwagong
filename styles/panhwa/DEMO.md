# 목판화 데모 「흥부와 놀부」 — 만든 방법

예시 하나일 뿐입니다. 이야기·구성·샷·타이밍을 다시 쓰지 마세요. 여기서 배울 것은 기법입니다.

- **영상:** 50초, 세로 1080×1920, 24fps, −14 LUFS. GitHub Release `v0.7.0`의 `panhwa-heungbu.mp4`
- **다시 만들기:** `sh styles/panhwa/demo/build.sh` (자막 9개 언어, 썸네일 두 장까지). 더빙판은 그다음 `sh core/render/dub.sh styles/panhwa/demo panhwa-heungbu en ja zh th vi es fr de`

## 배울 만한 기법
- **세 가지만:** 먹(`ink`, `line`), 종이(`clear`, `gouge`), 별색(`spot`). 별색은 언제나 같은 방향으로 어긋난다.
- **낮과 밤:** 낮은 종이가 넓고 산·땅이 먹 선(`hills`, `ground`), 밤은 먹 판에 칼자국(`solid: true`). 검은 놀부는 늘 종이 앞에.
- **초당 8장:** 걸음·톱질·입은 `step8(t)`로 끊는다. 카메라는 고정하거나 판을 바꿔 찍는다.
- **같은 판 두 번:** `sawScene(t, { greedy })` 하나로 흥부와 놀부의 박 타기를 같은 구도·같은 장단으로. 결과만 `treasure` / `burst`·`dokkaebi`·`splat`.
- **판 바꿔 찍기로 시간 흐르기:** 초가는 그대로, 박의 크기만 판마다 키운다(`grow`).
- **롤러 전환:** `roll(t, t0)`이 새 장면을 먼저 그리고, 롤러 오른쪽만 옛 장면으로 덮은 뒤 먹 롤러를 그린다.
