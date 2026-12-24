#!/usr/bin/env bash
# 사이트의 그림을 처음부터 다시 그린다. 외부 모델이나 사진은 쓰지 않고 이 폴더의 코드로만 그린다.
#   bash render.sh <robot|topics|crowd|mentor> <출력 폴더> [표본 배율. 기본 1, 빠르게 확인할 때는 0.1]
# 준비물: g++ (OpenMP), python3 와 numpy, pillow (다른 파이썬을 쓰려면 PY=<경로>)
# 4코어에서 배율 1이면 robot 은 15분쯤, 나머지는 몇 분 걸린다.
set -euo pipefail
WHAT=$1; mkdir -p "$2"; OUT=$(cd "$2" && pwd); K=${3:-1}; PY=${PY:-python3}; ART=$(cd "$(dirname "$0")" && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; cd "$W"
n() { awk -v a="$1" -v k="$K" 'BEGIN{n=int(a*k+.5); print n<2?2:n}'; }
cc() { g++ -Ofast -march=native -fopenmp "$ART/$1.cpp" -o "$1"; }
pgm() { for f in "$@"; do "$PY" -c "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2])" "$ART/$f.png" "$f.pgm"; done; }

case $WHAT in
robot)  # 로봇: 0 시치미 떼는 얼굴, 1 웃는 얼굴(마지막 구역), 2 들켜서 민망한 얼굴(고친 뒤). 코는 따로 그려 화면에서 늘인다
  cc robot; pgm tx
  r() { ./robot "$1" "$2" "$3" "$4.ppm" tx.pgm "${5:-.045}" >/dev/null; }
  # 컴퓨터 화면: 노란 벽 앞에 선 온몸(다리는 세로로 긴 창에서만 보인다). 고개를 숙여 코가 아랫줄의 틀린 말을 향한다. 들킨 얼굴은 바뀌는 곳만 그린다
  export TAY=-1.02 SHX=-.04 FOV=.46541615 SHY=-.1838882 PART=0 PIT=.27
  EMPTY=1 r 0 160x327 "$(n 200)" we .02; r 0 1120x2288 "$(n 36)" w0; ALPHA=1 r 0 1120x2288 4 m0; CROP=.33,.13,.76,.33 r 2 1120x2288 "$(n 40)" w1
  FOV=.262 SHY=0 SHX=-.472941 ALPHA=1 PART=3 NL=6.15 NT=.17 AP=.004 CROP=.25,.28,1,1 r 0 2040x1288 "$(n 32)" ns
  # 마지막 구역: 코가 짧고 왼쪽을 본다
  unset PIT
  export MIRROR=1 SHX=.04 FOV=.27176398 SHY=.00976398 PART=2 NL=.12
  EMPTY=1 r 1 160x191 "$(n 200)" web .02; r 1 1120x1336 "$(n 36)" wb; ALPHA=1 r 1 1120x1336 4 mb
  # 휴대폰: 바탕이 투명하고 왼쪽을 본다
  export ALPHA=1 TAY=-.5 SHX=-.02 FOV=.22455556 SHY=.00955556
  for s in 0 2; do PART=0 r $s 540x564 "$(n 48)" p$s; done; r 1 540x564 "$(n 48)" pb
  FOV=.215 SHY=0 SHX=.388 PART=3 NL=4.8 AP=.004 CROP=0,.1,.75,.5 r 0 900x540 "$(n 40)" np
  "$PY" "$ART/robot.py" "$OUT" ;;
topics)  # 주제 구역 여섯 장: 4 가면, 3 연필, 1 2+2=5, 8·9·10 은 각각의 해결
  cc topics; pgm g5n g4n p3 p9
  for s in 4 3 1 8 9 10; do
    g=g5n; case $s in 10) g=g4n;; 3|9) g=p$s;; esac; case $s in 4|8|9) x=.34;; 3) x=.41;; 1) x=.38;; 10) x=.36;; esac
    SHX=$x ./topics $s 1400x840 "$(n 48)" b$s.ppm $g.pgm .05; SHX=$x EMPTY=1 ./topics $s 160x96 "$(n 300)" e$s.ppm $g.pgm .02
  done
  "$PY" "$ART/topics.py" 1400x840 4 3 1 8 9 10; cp ./*.webp "$OUT/" ;;
crowd)  # 40명. 탁자 11개를 넓은 화면은 6+5, 좁은 화면은 3+3+3+2 로 놓는다
  cc crowd
  FOV=.0605 TAY=.5 DX=3.72 DZ=3.6 ./crowd 6,5 2000x640 "$(n 40)" wide.ppm .045; FOV=.108 TAY=.35 DX=3.75 DZ=3.8 ME=7 ./crowd 3,3,3,2 900x985 "$(n 36)" tall.ppm .045
  "$PY" "$ART/crowd.py" "$OUT" ;;
mentor)  # 일정표의 멘토와 팀
  cc crowd
  export WHT=1 EL=.42 FOV=.0243 TAY=.76 TAX=.62
  MENTOR=1 ME=-1 MX=2.62 MZ=-.4 MA=-2.2 ./crowd 1 1040x500 "$(n 70)" men.ppm .045
  ./crowd 0 104x50 "$(n 400)" floor.ppm .02
  "$PY" "$ART/mentor.py" "$OUT" ;;
*) echo "robot, topics, crowd, mentor 가운데 하나를 고르세요"; exit 1 ;;
esac
ls -la "$OUT"
