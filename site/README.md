# AIrony 홍보 사이트

빌드 없이 파일을 그대로 올리는 사이트입니다. 저장소 맨 위에서 `python3 -m http.server 8000`을 실행하고 http://localhost:8000/site/ 을 열면 볼 수 있습니다.

## 정해지면 고칠 곳

`config.js`만 고치면 됩니다. 비워 둔 값은 화면에 "추후 공개"로 나오거나 숨겨집니다.

| 값 | 화면에서 바뀌는 곳 |
| --- | --- |
| `applyUrl`, `applyOpens`, `applyCloses` | 신청 버튼과 안내 문장. 시작과 마감 시각에 맞춰 저절로 바뀝니다. |
| `place` | 참가 안내의 장소 |
| `prize` | 심사 기준의 시상 내역 |
| `sponsors` | 맨 아래 후원사 이름 |
| `notifyUrl` | 접수 전에만 나오는 "신청 시작 알림 받기" 버튼 |
| `contact` | 자주 묻는 질문의 문의처 |

이 저장소는 공개되어 있습니다. 아직 알리면 안 되는 내용은 주석으로도 적지 마세요.

## 첫 화면의 문제를 바꿀 때

`index.html`에서 `<div class="play">`를 찾으면 문장이 칸마다 하나씩 있습니다. `data-hit`이 붙은 단추가 정답입니다.

- `class="bad"`는 틀린 말, `class="fix"`는 고친 말입니다. 틀린 말은 그 위 `class="got"`에도 있으니 같이 바꾸세요.
- 고른 뒤에 파란 줄에 나오는 글은 `pick.js` 앞부분에 모여 있습니다.
- 휴대폰에서는 문장을 두 줄로 놓습니다. 첫 줄 두 칸의 너비는 `style.css`의 `grid-template-columns:.61fr 1fr`이 정하니, 글자 수가 달라지면 이 비율도 바꾸세요.
- 로봇의 코는 고르기 전에 반쯤, 정답을 고르면 끝까지 자랍니다. 거짓말과 상관없는 문장으로 바꾸면 그림과 맞지 않습니다.
- 공유 미리보기 그림 `og.png`에도 같은 문장이 있습니다. `node autoresearch/art/og.mjs site`로 다시 만듭니다. playwright가 필요합니다.

## 글을 고친 뒤

글꼴 파일에는 이 페이지에 쓰인 글자만 들어 있습니다. 새 글자를 써도 제대로 보이지만, 큰 글꼴 파일을 더 받느라 조금 느려집니다. 저장소 맨 위에서 아래를 실행하면 다시 빨라집니다.

```
pip install fonttools brotli
python3 autoresearch/fonts.py site
```

## 주소를 바꿀 때

공유 미리보기와 캘린더에는 전체 주소가 들어갑니다. 지금은 `https://airony.kaist.ac.kr/site/`입니다. 주소가 바뀌면 `index.html`과 `airony.ics`에서 `airony.kaist.ac.kr/site/`와 `airony.kaist.ac.kr%2Fsite%2F`를 모두 찾아 바꾸세요.

## 고친 뒤 검사

`autoresearch/program.md`에 자동 검사를 돌리는 방법과 지금까지 실험한 기록이 있습니다.
