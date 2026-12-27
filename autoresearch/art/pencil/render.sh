#!/usr/bin/env bash
# pencil/ 의 그림을 다시 그린다. 글자나 날짜, 색을 바꿨을 때만 쓴다.
#   bash autoresearch/art/pencil/render.sh <작업 폴더> <단계...>
#
#   init    맨 처음 한 번. 글꼴을 받고, 흑연 글씨 프로그램을 만들고, 연필에 찍을 'AI' 를 그린다
#   hand    손글씨: 첫 화면의 '문제', 목록 사이의 줄, '한 팀' 묶음표 (1분)
#   pencil  Blender 로 굽는 연필: 첫 화면, 지우개 가루, 날짜 2 3 4, 가로 연필, 마흔 자루 (4코어에서 10분)
#           하나만 구우려면 pencil:d3 처럼 적는다. 이름은 hoop crumbs d2 d3 d4 bar crowdw crowdt
#   topic   주제 예시 셋: 연필을 굽고, 지우개가 지나간 손글씨 위에 얹는다 (4코어에서 6분). 하나만 하려면 topic:1
#   motion  첫 화면이 움직이는 125장 (4코어에서 45분). 끊겨도 다시 돌리면 남은 것만 굽는다
#   pack    구운 그림을 pencil/img/ 에 넣는다. motion 을 구웠으면 play.bin 도 만든다
#           pack:d3 처럼 하나만 할 수도 있다. 다른 폴더에 넣어 보려면 OUT=<폴더>
#   logo    이름 AIrony 의 그림 글자를 화면에 적는다. index.html 과 icon.svg 에 옮겨 적는다
#
# 예) 날짜 3 의 모양을 고친 뒤:  bash autoresearch/art/pencil/render.sh ~/pencil-work init pencil:d3 pack:d3
#
# 준비물: g++ (OpenMP), npm, 파이썬 3.13 과  pip install bpy==5.3.1 scipy pillow fonttools brotli
#         다른 파이썬을 쓰려면 PY=<경로>. 그래픽 카드는 없어도 된다. 'CUEW' 로 시작하는 경고는 무시한다
#
# 무엇이 어디에 있나
#   penlib.py   연필 한 자루(육각 몸통, 깎은 자리, 쇠테, 지우개)와 조명, 카메라. 단위는 연필 굵기
#   hoop.py     첫 화면의 휘어진 연필과 가루       flat.py, scenes.py  종이에 눕힌 연필. 숫자 모양은 scenes.py 의 d2 d3 d4
#   hand.py     글자마다의 획. 새 글자를 쓰려면 G 와 W 에 더한다   graphite.cpp  획을 흑연 가루로 칠한다
#   topics.py   주제 예시의 연필과 가루            topic2d.py  주제 예시의 문장(TX)과 지우개가 지나간 길(RUB)
#   word.py     첫 화면 '문제' 의 획             maps.py    글씨가 지워지고 써지는 때를 적은 그림(map.webp)
#   anim.py     움직임. 장면마다 연필의 자세      shoot.py   장면 굽기      bin.py  장면을 play.bin 하나로 묶기
#   slice.py    가로 연필을 셋으로 잘라 길이를 바꿀 수 있게   shade.py  그림자를 가장자리에서 풀기   pack.py  avif, webp 로 담기
#   mkfont.py   글꼴 파일(-ko)을 만든다. 글을 고친 뒤에는 이것 말고 autoresearch/fonts.py 를 돌린다
#   mklogo.py   이름의 그림 글자                 og.mjs     공유 미리보기 그림
set -euo pipefail
[ $# -ge 2 ] || { sed -n '2,20p' "$0"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mkdir -p "$1" && cd "$1" && pwd); shift; PY=${PY:-python3}; cd "$W"; mkdir -p out fin fr fonts
run() { "$PY" "$HERE/$@" 2>&1 | grep -v -E 'CUEW|^Fra:|^Saved|^ Time|^$' || true; }
has() { [ -s "$1" ] || { echo "$1 이 없습니다. 먼저 $2 단계를 돌리세요."; exit 1; }; }

bake() {
  has out/ai.png init; local at=('T=(7.0,-4.72)' 'E=(1.0,-1.35)' ea=62)
  case $1 in
  hoop)   run hoop.py px=2200 smp=44 "${at[@]}" out=fin/hoop.png;;
  crumbs) run hoop.py px=1100 smp=40 "${at[@]}" pen=0 'box=(-2.2,3.8,0,-4.2)' out=fin/crumbs.png \
          'crumbs=[(-.42,-1.95,.32),(.16,-2.2,.24),(.62,-1.98,.38),(1.55,-2.12,.27),(2.12,-1.72,.33),(1.86,-2.62,.2),(-.72,-1.28,.2),(.92,-2.78,.24),(2.62,-1.18,.18),(.28,-3.02,.16),(1.22,-2.42,.17),(2.48,-2.3,.15)]';;
  bar)    run scenes.py bar 150 40 fin/bar.png;;
  crowd?) run scenes.py "$1" 45 32 "fin/$1.png";;
  *)      run scenes.py "$1" 66 40 "fin/$1.png";;
  esac
  echo "$1 끝"
}

topic() { has out/ai.png init; run topics.py "$1" 56 40 "fin/tp$1.png"; run topic2d.py "$1" "fin/tp$1.png" "fin/t$1.png"; }

for s in "$@"; do case $s in
init)
  g++ -O3 -march=native -fopenmp "$HERE/graphite.cpp" -o graphite
  [ -s archivo.woff2 ] || { npm pack @fontsource-variable/archivo@5.3.1 --silent >/dev/null; tar -xzOf fontsource-variable-archivo-*.tgz package/files/archivo-latin-standard-normal.woff2 > archivo.woff2; }
  "$PY" -c "from fontTools.ttLib import TTFont; from fontTools.varLib import instancer; f = instancer.instantiateVariableFont(TTFont('archivo.woff2'), {'wght': 900, 'wdth': 100}); f.flavor = None; f.save('fonts/a900.ttf')"
  run imprint.py;;
hand)
  has graphite init; PASS=26 LINE=.032 KD=.02 PRESS=.95 run word.py 600 .13 out/wb.png; run maps.py; run rule.py;;
pencil)   for n in hoop crumbs d2 d3 d4 bar crowdw crowdt; do bake $n; done;;
pencil:*) bake "${s#*:}";;
topic)    for n in 1 2 3; do topic $n; done;;
topic:*)  topic "${s#*:}";;
motion)   has out/ai.png init; for k in 0 2 1 3; do run shoot.py fr 1456 20 14 $k/4; done;;
pack)     run pack.py; if [ -s fr/124.png ]; then run bin.py; fi;;
pack:*)   run pack.py "${s#*:}";;
logo)     has fonts/a900.ttf init; run mklogo.py;;
*) echo "모르는 단계: $s"; exit 1;;
esac; done
