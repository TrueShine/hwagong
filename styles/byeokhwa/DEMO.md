# 고분벽화 데모 「주몽」 — 만든 방법

예시 하나일 뿐입니다. 이야기·구성·샷·타이밍을 다시 쓰지 마세요. 여기서 배울 것은 기법입니다.

- **영상:** 52초, 세로 1080×1920, 24fps, −14 LUFS. GitHub Release `v0.9.0`의 `byeokhwa-jumong.mp4`
- **다시 만들기:** `sh styles/byeokhwa/demo/build.sh` (자막 9개 언어, 썸네일 두 장까지). 더빙판은 그다음 `sh core/render/dub.sh styles/byeokhwa/demo byeokhwa-jumong en ja zh th vi es fr de`

## 배울 만한 기법
- **그리는 순서:** 회벽(`wall`) → 안료와 붓선(`paint`, `pigment`, `brush`) → 세월(`decay`, 화면에 고정) → 횃불(`torch`) → 자막.
- **날듯이 달리기:** `horse`의 `gait`를 초당 6번 0과 1로 바꿔 두 장의 그림만 번갈아.
- **뒤돌아 쏘기:** 말 위의 사람을 `rider.back`으로 좌우만 뒤집는다.
- **세로로 흐르는 강:** 가로 강(`river`)을 90도 돌려 그려, 세로 화면에서 말이 옆으로 건너게.
- **횃불 옮기기 전환:** 장면 경계 앞뒤 0.5초 동안 횃불 반지름을 줄였다 키운다. 밝기는 바꾸지 않는다(깜빡임 없음).
