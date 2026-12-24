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
