#!/usr/bin/env bash
# 홈페이지의 그림을 다시 그린다. 글자나 날짜, 색을 바꿨을 때만 쓴다.
#   bash autoresearch/art/pencil/render.sh <작업 폴더> <단계...>
#
#   init    맨 처음 한 번. 글꼴을 받고, 흑연 글씨 프로그램을 만들고, 연필에 찍을 'AI' 를 그린다
#   hand    손글씨: 첫 화면의 '문제', 날짜 2 3 4, 목록 사이의 줄, '한 팀' 묶음표 (1분)
#   pencil  Blender 로 굽는 연필: 첫 화면의 멈춘 연필과 그림자, 지우개 가루, 심사 배점의 연필, 마흔 자루 (4코어에서 10분)
#           하나만 구우려면 pencil:bar 처럼 적는다. 이름은 body-w body-t shade-w shade-t crumbs bar crowdw crowdt
#   theme   주제 구역의 그림: 연필로 칠한 자리에 드러난 '2월 2일 공개'와 그 옆의 연필, 그림자. 넓은 화면용(w)과 세로로 긴 화면용(t) (2분)
#   turn    첫 화면의 연필이 반 바퀴 도는 24장씩 두 벌 (4코어에서 6분). 끊겨도 다시 돌리면 남은 것만 굽는다.
#           색이나 각도, 길이를 바꿨으면 작업 폴더의 fr/ 를 먼저 지운다
#   pack    구운 그림을 저장소 맨 위의 img/ 에 넣는다. 다른 폴더에 넣어 보려면 OUT=<폴더>
#           pack:bar 처럼 하나만 할 수도 있다. 이름은 위의 것과 full n2 n3 n4 rule team rub-w rub-t turn-w turn-t
#   mask    멈춘 첫 화면에서 글씨가 지워진 모양. play.js 의 지우는 길(RUB)이나 '문제'의 획을 고쳤을 때 (1분 안쪽, playwright 가 필요하다).
#           그림 파일이 아니라 home.css 의 --gone 에 바로 적는다
#   logo    이름 AIrony 의 그림 글자를 화면에 적는다. index.html 에 옮겨 적는다
#   play    연필의 각도와 길이, '문제'의 획을 고쳤을 때 play.js 와 home.css 에 옮겨 적을 값을 화면에 적는다
#
# 예) 날짜 3 의 모양을 고친 뒤:  bash autoresearch/art/pencil/render.sh ~/pencil-work init hand pack:n3
#     마지막에 나오는 width, height, --w 를 index.html 의 그 숫자에 옮겨 적는다. 다른 숫자가 필요하면 word.py 의 N 에 획을 더하고,
#     이 파일의 hand 줄과 pack.py 의 n2 n3 n4 줄에도 이름을 더한다
#
# 준비물: g++ (OpenMP), npm, 파이썬 3.13 과  pip install bpy==5.3.1 scipy pillow fonttools brotli
#         다른 파이썬을 쓰려면 PY=<경로>. 그래픽 카드는 없어도 된다. 'CUEW' 로 시작하는 경고는 무시한다
#
# 무엇이 어디에 있나
#   penlib.py   연필 한 자루(육각 몸통, 깎은 자리, 쇠테, 지우개)와 조명, 카메라. 단위는 연필 굵기
#   hero.py     첫 화면의 연필과 가루. 연필의 각도와 길이는 LAY     flat.py, scenes.py  종이에 눕힌 연필
#   word.py     '문제'와 날짜 숫자의 획          hand.py     획을 흑연 글씨로 그리기. 주제 구역의 글자는 G 와 W 에 있다   graphite.cpp  획을 흑연 가루로 칠한다
#   theme.py    칠한 자리와 그 안의 글씨, 옆의 연필. 글과 칠하는 자리는 맨 위의 V 에 적혀 있다      mask.mjs  지워진 모양 꺼내기
#   저장소 맨 위의 draw.js 는 본문의 그림을 움직인다. 숫자의 획(N)은 word.py, 칠하는 자리(LAY)는 theme.py, 마흔 자루를 나누는 자리(cut)는 scenes.py 와
#   같은 값이라 한쪽을 고치면 다른 쪽도 고친다. 'python theme.py css' 가 home.css 와 draw.js 에 옮겨 적을 값을 화면에 적는다
#   slice.py    가로 연필을 셋으로 잘라 길이를 바꿀 수 있게   pack.py  avif, webp 로 담기
#   mkfont.py   글꼴 파일(-ko)을 만든다. 글을 고친 뒤에는 이것 말고 autoresearch/fonts.py 를 돌린다
#   mklogo.py   이름의 그림 글자                 og.mjs     공유 미리보기 그림. 첫 화면을 바꾼 뒤에 돌린다
#   휘어진 연필(시안 목록의 34번)을 굽던 도구는 이 폴더의 git 기록에 있다
set -euo pipefail
[ $# -ge 2 ] || { sed -n '2,24p' "$0"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mkdir -p "$1" && cd "$1" && pwd); shift; PY=${PY:-python3}
[ -z "${OUT:-}" ] || { OUT=$(mkdir -p "$OUT" && cd "$OUT" && pwd); export OUT; }   # 만들지 못하면 여기서 멈춘다
export PYTHONDONTWRITEBYTECODE=1; cd "$W"; mkdir -p out fin fr fonts
run() { "$PY" "$HERE/$@" 2>&1 | { grep -v -E 'CUEW|^Fra:|Saved: |^ Time|^$' || true; }; }
has() { [ -s "$1" ] || { echo "$1 이 없습니다. 먼저 $2 단계를 돌리세요."; exit 1; }; }

bake() {
  has out/ai.png init
  case $1 in
  body-w)  run hero.py fin 130 64 body:w;;
  body-t)  run hero.py fin 112 64 body:t;;
  shade-?) run hero.py fin 44 72 "shade:${1#*-}:E" "shade:${1#*-}:T";;
  crumbs)  run hero.py fin 110 64 crumbs;;
  bar)     run scenes.py bar 150 40 fin/bar.png;;
  crowd?)  run scenes.py "$1" 45 32 "fin/$1.png";;
  *)       echo "모르는 이름: $1"; exit 1;;
  esac
  echo "$1 끝"
}

for s in "$@"; do case $s in
init)
  g++ -O3 -march=native -fopenmp "$HERE/graphite.cpp" -o graphite
  [ -s archivo.woff2 ] || { npm pack @fontsource-variable/archivo@5.3.1 --silent >/dev/null; tar -xzOf fontsource-variable-archivo-*.tgz package/files/archivo-latin-standard-normal.woff2 > archivo.woff2; }
  "$PY" -c "from fontTools.ttLib import TTFont; from fontTools.varLib import instancer; f = instancer.instantiateVariableFont(TTFont('archivo.woff2'), {'wght': 900, 'wdth': 100}); f.flavor = None; f.save('fonts/a900.ttf')"
  run imprint.py;;
hand)
  has graphite init; run word.py full 600 fin/full.png; for n in n2 n3 n4; do run word.py $n 580 fin/$n.png; done; run rule.py;;
pencil)   for n in body-w body-t shade-w shade-t crumbs bar crowdw crowdt; do bake $n; done;;
pencil:*) bake "${s#*:}";;
theme)
  has out/ai.png init; has graphite init; run theme.py w rub 51.402 0 fin/rub-w.png; run theme.py t rub 65.73 0 fin/rub-t.png
  for n in w t; do run theme.py $n pen 76 72 fin/rub-$n-pen.png; run theme.py $n shade 34 72 fin/rub-$n-shade.png; done;;
turn)     has out/ai.png init; for n in w t; do job=(); for k in 0 1 2; do run hero.py fr 80 40 turn:$n:$k/3 & job+=($!); done; for j in "${job[@]}"; do wait "$j"; done; done;;
pack)     run pack.py;;
pack:*)   run pack.py "${s#*:}";;
mask)     node "$HERE/mask.mjs" fin/mask.png; run pack.py mask;;
logo)     has fonts/a900.ttf init; run mklogo.py;;
play)     run hero.py fin 1 1 lay; run word.py play;;
*) echo "모르는 단계: $s"; exit 1;;
esac; done
