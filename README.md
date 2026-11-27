# 화공 (hwagong)

**한국화 스타일의 짧은 영상을 코드로 만드는 Claude Code 스킬.** 주제를 말하면 에이전트가 기획하고, 붓으로 그리고, 국악으로 작곡하고, 한국어로 내레이션해서 유튜브 쇼츠 한 편을 만듭니다. AI 이미지·영상 생성 없이, 모든 장면을 코드로 그립니다.

![민화 데모 포스터](styles/minhwa/poster.jpg)

▶ 데모 영상: 민화 「해님 달님」(66초) [minhwa-haenim-dalnim.mp4](https://github.com/TrueShine/hwagong/releases/download/v0.1.0/minhwa-haenim-dalnim.mp4) · 풍속화 「혹부리 영감」(54초) [pungsokhwa-hokburi.mp4](https://github.com/TrueShine/hwagong/releases/download/v0.2.0/pungsokhwa-hokburi.mp4)

## 설치

Claude Code에서:

```
/plugin marketplace add TrueShine/hwagong
/plugin install hwagong@hwagong
```

처음 쓸 때 스킬이 라이브러리를 `~/hwagong`에 받고 필요한 패키지를 깝니다(몇 분 걸립니다). 미리 있어야 하는 것은 **Node 20+**, **ffmpeg 7+**, **Python 3.11+**(또는 uv)입니다.

## 이렇게 부탁하세요

- "화공으로 해님 달님 옛이야기 쇼츠 1분 반짜리 만들어줘"
- "민화 스타일로 우리 동네 떡집 홍보 쇼츠 30초 만들어줘. 가게 이름은 ○○떡방"
- "민화풍으로 제주 돌하르방 소개하는 가로 영상 1분"
- "풍속화로 혹부리 영감 같은 웃긴 옛이야기 1분"

## 갈래

| 갈래 | 상태 |
|---|---|
| 민화: 오방색, 먹선, 익살스러운 호랑이와 까치 | ✓ v0.1 |
| 풍속화: 먹선 인물과 옅은 담채, 전기수와 도깨비 | ✓ v0.2 |
| 진경산수: 먹 농담의 한국 산하 | 준비 중 |

## 목소리

기본은 무료 edge-tts(마이크로소프트 온라인 음성, 한국어 목소리 3종)입니다. **수익화할 영상은** `AZURE_SPEECH_KEY`와 `AZURE_SPEECH_REGION`을 설정해 같은 목소리를 마이크로소프트 공식 API(Azure Speech, 월 무료 한도 있음)로 만드는 것을 권합니다. 직접 녹음한 목소리가 있으면 그것을 가장 먼저 씁니다.

## 만들어지는 것

영상(`.mp4`, 세로 1080×1920, −14 LUFS), 썸네일, 자막(`.srt`), 기획서, 쓴 소재의 출처 목록(`CREDITS`), 다시 만드는 스크립트(`build.sh`), 그리고 업로드용 제목·설명·해시태그(`YOUTUBE.md`).

만든 영상은 여러분의 것입니다. 화공의 표시나 크레딧을 넣지 않아도 됩니다.

## 라이선스

MIT. 렌더·소리 도구 일부는 다른 MIT 프로젝트의 코드를 고쳐 쓴 것이며, 출처와 원 고지는 [`NOTICE`](NOTICE)에 있습니다.
