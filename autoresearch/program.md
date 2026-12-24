# 홍보 사이트 자동 개선 (autoresearch)

사이트를 한 번에 한 가지씩 바꿔 보고, 정해 둔 방법으로 비교해서, 나아졌을 때만 남긴다.
시도한 것은 버린 것까지 모두 `results.tsv`에 적는다. 방식은 karpathy/autoresearch에서 가져왔다.

## 파일

| 파일 | 하는 일 | 고쳐도 되나 |
| --- | --- | --- |
| `site/` | 홍보 사이트. 실험은 이 폴더만 바꾼다. | 예 |
| `content.js` (저장소 맨 위) | 행사 사실의 원본. | 사실이 바뀔 때만 |
| `autoresearch/evaluate.mjs` | 통과와 탈락을 정하는 자동 검사. | 아니요 |
| `autoresearch/shots.mjs` | 심사용 그림을 항상 같은 조건으로 찍는다. | 아니요 |
| `autoresearch/judge.md` | 심사 질문과 판정 규칙. | 아니요 |
| `autoresearch/judge.workflow.js` | 심사위원을 부르는 Claude Code 워크플로. | 아니요 |
| `autoresearch/blind.mjs` | 두 사이트를 이름 없이 섞어 담고, 심사 결과를 센다. | 아니요 |
| `autoresearch/results.tsv` | 실험 기록. 뒤에 덧붙이기만 한다. | 추가만 |
| `autoresearch/fonts.py` | 글을 고친 뒤 글꼴 파일을 다시 만든다. | 예 |
| `autoresearch/art/` | 그림과 공유 미리보기를 다시 그린다. | 예 |

검사와 심사 기준을 실험 도중에 바꾸면 앞뒤 결과를 비교할 수 없다. 바꿔야 한다면 지금 사이트부터 다시 잰다.

## 한 번의 실험

1. 지금 사이트에서 가장 약한 곳을 하나 고르고, 무엇이 왜 나아질지 한 문장으로 적는다.
2. 사이트를 복사해 그 한 가지만 바꾼다. 두 가지를 같이 바꾸지 않는다. 실험의 절반은 빼는 쪽으로 한다.
3. 자동 검사를 돌린다. 하나라도 걸리면 고치거나 버린다.
4. 새로 쓴 문장이 있으면 `content.js`에 근거가 있는지 한 문장씩 확인한다.
   첫 화면의 문장이나 그림을 바꿨으면, 처음 보는 심사위원 8명에게 그 화면만 보여 주고 행사와 무슨 상관인지 묻는다. 뜬금없다는 답이 나오면 버린다.
   (6라운드까지는 이 질문이 없어서 행사와 이어지지 않는 세종대왕과 훈민정음이 남았다. 뜬금없다는 의견을 받고 7라운드에서 바꿨다.)
   휴대폰 첫 화면을 바꿨으면 `fit.mjs`로 주소창이 있을 때도 문장이 끝까지 보이는지 잰다. 심사용 그림은 높이가 844px라서 실제로 보이는 화면보다 길다.
5. `judge.md`대로 지금 사이트와 견준다. 심사위원은 어느 쪽이 새것인지 모른다.
6. 남길지 버릴지 정하고 `results.tsv`에 한 줄 적는다.

세 번 남길 때마다 맨 처음 사이트와도 견줘서, 조금씩 엉뚱한 곳으로 가지 않았는지 본다.
다섯 번 이어서 버리면 작은 수정은 멈추고 다른 방향을 찾는다.

## 지킬 것

- 장소, 신청 기간, 시상은 공개하기로 정해질 때까지 사이트에도, 주석에도, 기록에도 적지 않는다.
- `content.js`에 없는 사실(참가비, 식사, 준비물, 선발 방법 등)을 지어내지 않는다.
- 문장은 짧고 쉽게 쓴다. 시안의 콘셉트에 맞춘 비유는 넣지 않는다.
- 사람이 한 말은 AI 심사 결과보다 앞선다.
- 심사 결과는 AI 심사위원의 의견이다. 실제 학생이 좋아한다거나 신청이 늘어난다는 뜻이 아니다.

## 돌리는 법

```
npm i playwright axe-core lighthouse && npx playwright install chromium    # 저장소 밖 폴더에서. 그 폴더를 AR_TOOLS로 알려 준다
AR_TOOLS=<그 폴더> node autoresearch/evaluate.mjs site
AR_TOOLS=<그 폴더> node autoresearch/fit.mjs site    # 휴대폰 첫 화면에 문장이 다 들어오는지
AR_TOOLS=<그 폴더> node autoresearch/blind.mjs make <작업 폴더> <새 사이트> site    # 심사할 그림과 글을 만들고 args 를 출력한다
node autoresearch/blind.mjs tally <작업 폴더> <심사 결과.json>
```

심사는 Claude Code에 "`autoresearch/judge.workflow.js` 워크플로를 이 args로 돌려 줘"라고 하면 된다.
최종본은 만드는 동안 쓰지 않은 다른 모델로도 한 번 더 심사한다.
