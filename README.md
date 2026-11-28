# 화공 (hwagong)

**한국화 스타일의 짧은 영상을 코드로 만드는 Claude Code 스킬.** 주제를 말하면 에이전트가 기획하고, 붓으로 그리고, 국악으로 작곡하고, 한국어로 내레이션해서 유튜브 쇼츠 한 편을 만듭니다. AI 이미지·영상 생성 없이, 모든 장면을 코드로 그립니다.

<table>
<tr><th>민화</th><th>풍속화</th><th>진경산수</th><th>90년대 TV 만화</th><th>한지 오리기</th></tr>
<tr>
<td><img src="styles/minhwa/poster.jpg" width="260" alt="민화 데모 「해님 달님」"></td>
<td><img src="styles/pungsokhwa/poster.jpg" width="260" alt="풍속화 데모 「혹부리 영감」"></td>
<td><img src="styles/jingyeong/poster.jpg" width="260" alt="진경산수 데모 「선녀와 나무꾼」"></td>
<td><img src="styles/tvtoon/poster.jpg" width="260" alt="90년대 TV 만화 데모 「도깨비 방망이」"></td>
<td><img src="styles/hanji/poster.jpg" width="260" alt="한지 오리기 데모 「호랑이와 곶감」"></td>
</tr>
<tr>
<td>▶ <a href="https://github.com/TrueShine/hwagong/releases/download/v0.1.0/minhwa-haenim-dalnim.mp4">「해님 달님」</a> 66초</td>
<td>▶ <a href="https://github.com/TrueShine/hwagong/releases/download/v0.2.0/pungsokhwa-hokburi.mp4">「혹부리 영감」</a> 54초</td>
<td>▶ <a href="https://github.com/TrueShine/hwagong/releases/download/v0.3.0/jingyeong-seonnyeo.mp4">「선녀와 나무꾼」</a> 62초</td>
<td>▶ <a href="https://github.com/TrueShine/hwagong/releases/download/v0.4.1/tvtoon-dokkaebi.mp4">「도깨비 방망이」</a> 48초</td>
<td>▶ <a href="https://github.com/TrueShine/hwagong/releases/download/v0.6.0/hanji-gotgam.mp4">「호랑이와 곶감」</a> 50초</td>
</tr>
</table>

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
- "진경산수로 우리 고장 산과 계곡 소개하는 쇼츠 40초"
- "90년대 TV 만화풍으로 금도끼 은도끼 쇼츠 만들어줘"
- "한지 오리기로 해와 달이 된 오누이 종이 인형극 1분"
- "민화로 옛이야기 쇼츠 5편: 해와 달, 토끼와 거북, 콩쥐팥쥐, 흥부놀부, 금도끼 은도끼. 영어·일본어·베트남어 자막도"

## 갈래 비교

어떤 갈래로 만들지 고를 때 이 표를 보세요. 요청할 때 갈래 이름을 말하지 않으면, 화공이 주제에 맞는 갈래를 권합니다.

| | 민화 | 풍속화 | 진경산수 | 90년대 TV 만화 | 한지 오리기 |
|---|---|---|---|---|---|
| **한 줄로** | 색과 상징, 익살 | 사람과 몸짓, 해학 | 산과 물, 고요 | 추억의 만화영화, 경쾌함 | 종이 인형극, 아늑함 |
| **선** | 끊어 그은 먹 윤곽선, 굵기가 흔들림 | 굵고 마른 선(서민) / 가늘고 고른 선(여인·양반), 윤곽을 닫지 않음 | 위에서 아래로 내리긋는 수직 붓질(바위), 점 찍기(흙산) | 굵기가 일정한 검은 셀 선 | 선 없음. 칼로 오린 들쭉날쭉한 가장자리, 칼 틈 |
| **색** | 오방색을 평평하게, 진하게 | 옅은 담채, 대부분 흰옷과 살색 | 먹의 농담과 옅은 청록, 원색은 거의 없음 | 또렷한 셀 색 + 그림자 한 단계, 수채 배경 | 짙은 남색 무대에 따뜻한 색 한지, 뒤에서 오는 빛 |
| **화면** | 원근 없는 장식적 구도, 해·달·구름·물결 | 넓은 여백에 사람만 | 운무로 나눈 층, 세로 두루마리 | 옛 브라운관 주사선과 비네트, 큰 효과 글자 | 겹겹이 세운 종이와 그 사이의 그림자, 창호지 그림자 |
| **주인공** | 호랑이, 까치, 할머니 같은 상징적 인물 | 장꾼, 양반, 여인, 도깨비 | 산·폭포·강, 그 속의 작은 사람 | 큰 눈의 익살스러운 인물과 도깨비 | 할핀으로 관절을 꽂은 종이 인형 |
| **움직임** | 스티커처럼 뚝뚝(12fps), 먹선 → 색 채움으로 등장 | 필순대로 그어지는 인물, 같은 구도 반복 | 산은 가만히, 물·구름·카메라가 흐름 | 투코마(12fps), 튀어나오기, 화면 흔들기, 아이리스 | 관절에서만 도는 인형, 미끄러지는 등장, 겹마다 다른 속도의 시차 |
| **소리** | 가야금·장구, 익살 효과음 | 판소리 북 장단과 추임새, 해금 | 거문고·대금, 폭포·산새·바람 | 빠른 장구·꽹과리·가야금, 만화 효과음 | 가야금 한 대와 대금, 겨울바람, 종이 스치는 소리 |
| **안내자** | 까치와 호랑이 | 이야기꾼 전기수 | 없음(나그네·내레이터) | 꼬마 도깨비 '방울'과 까치 '깍깍이' | 없음(할머니 같은 내레이터) |
| **어울리는 영상** | 옛이야기, 밝은 가게 홍보, 아이 대상 설명 | 해학적인 옛이야기, 장터·직업·사람 이야기 | 지역·여행 소개, 전설, 잔잔한 내레이션 | 아이들 옛이야기, 추억 콘텐츠, 경쾌한 홍보 | 밤 이야기, 잠자리 동화, 따뜻한 계절 인사 |
| **규칙 문서** | [`STYLE.md`](styles/minhwa/STYLE.md) | [`STYLE.md`](styles/pungsokhwa/STYLE.md) | [`STYLE.md`](styles/jingyeong/STYLE.md) | [`STYLE.md`](styles/tvtoon/STYLE.md) | [`STYLE.md`](styles/hanji/STYLE.md) |
| **버전** | v0.1 | v0.2 | v0.3 | v0.4 | v0.6 |

<details>
<summary>갈래별 시안 3장씩 보기</summary>

**민화**: 여는 장면 · 고갯길의 호랑이 · 까치호랑이 안내자

![민화 시안](styles/minhwa/frames/sheet.jpg)

**풍속화**: 김홍도풍 장터 · 신윤복풍 길 · 산속 밤의 도깨비

![풍속화 시안](styles/pungsokhwa/frames/sheet.jpg)

**진경산수**: 비 갠 뒤 바위산 · 강마을의 아침 · 폭포 아래 선녀

![진경산수 시안](styles/jingyeong/frames/sheet.jpg)

**90년대 TV 만화**: 안내자 방울과 깍깍이 · 나무꾼의 숲 · 도깨비 잔치

![90년대 TV 만화 시안](styles/tvtoon/frames/sheet.jpg)

**한지 오리기**: 눈 내리는 마을 · 창호지의 그림자 · 새벽에 달아나는 호랑이

![한지 오리기 시안](styles/hanji/frames/sheet.jpg)

</details>

## 목소리

기본은 무료 edge-tts(마이크로소프트 온라인 음성, 한국어 목소리 3종)입니다. **수익화할 영상은** `AZURE_SPEECH_KEY`와 `AZURE_SPEECH_REGION`을 설정해 같은 목소리를 마이크로소프트 공식 API(Azure Speech, 월 무료 한도 있음)로 만드는 것을 권합니다. 직접 녹음한 목소리가 있으면 그것을 가장 먼저 씁니다.

## 만들어지는 것

영상(`.mp4`, 세로 1080×1920, −14 LUFS), 썸네일(가로 1280×720과 세로 쇼츠용, 큰 제목 글자), 자막(`.srt`, 원하면 번역 자막도: 영어·일본어·중국어·태국어·베트남어·스페인어·프랑스어·독일어 등), 원하면 그 언어로 더빙한 영상(`.ja.mp4` 처럼 언어마다 하나, 목소리와 화면 자막이 그 언어), 기획서, 쓴 소재의 출처 목록(`CREDITS`), 다시 만드는 스크립트(`build.sh`), 그리고 업로드용 제목·설명·해시태그(`YOUTUBE.md`).

**여러 편 한 번에:** 이야기 목록을 주면 1편을 먼저 끝까지 만들어 보여 드리고, 확인 뒤 나머지 편을 이어서 기획하고 한 번에 렌더합니다.

**채널 시리즈 장치:** `~/.config/hwagong/series.json`에 채널 이름과 낙관을 적어 두면, 매 편 첫 장면 위쪽에 채널 띠가 1.5초 찍히고 마지막에 맺는 카드가 붙습니다.

만든 영상은 여러분의 것입니다. 화공의 표시나 크레딧을 넣지 않아도 됩니다.

## 라이선스

MIT. 렌더·소리 도구 일부는 다른 MIT 프로젝트의 코드를 고쳐 쓴 것이며, 출처와 원 고지는 [`NOTICE`](NOTICE)에 있습니다.
