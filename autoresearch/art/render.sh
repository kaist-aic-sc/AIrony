#!/usr/bin/env bash
# 사이트의 그림을 처음부터 다시 그린다. 외부 모델이나 사진은 쓰지 않고 이 폴더의 코드로만 그린다.
#   bash render.sh <king|topics|crowd|mentor> <출력 폴더> [표본 배율. 기본 1, 빠르게 확인할 때는 0.1]
# 준비물: g++ (OpenMP), python3 와 numpy, pillow (다른 파이썬을 쓰려면 PY=<경로>)
# 4코어에서 배율 1이면 king 은 15분쯤, 나머지는 몇 분 걸린다.
set -euo pipefail
WHAT=$1; mkdir -p "$2"; OUT=$(cd "$2" && pwd); K=${3:-1}; PY=${PY:-python3}; ART=$(cd "$(dirname "$0")" && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; cd "$W"
n() { awk -v a="$1" -v k="$K" 'BEGIN{n=int(a*k+.5); print n<2?2:n}'; }
cc() { g++ -Ofast -march=native -fopenmp "$ART/$1.cpp" -o "$1"; }
pgm() { for f in "$@"; do "$PY" -c "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2])" "$ART/$f.png" "$f.pgm"; done; }

case $WHAT in
king)  # 세종대왕: 0 노트북, 1 책과 웃는 얼굴
  cc king; pgm tx
  # 컴퓨터 화면: 노란 벽 앞. 바뀌는 곳(책, 얼굴, 손)만 따로 그려 붙인다
  export FOV=.294 TAY=-1.24 SHX=-.168; Z=1120x1288
  ./king 0 $Z "$(n 40)" w0.ppm tx.pgm .045; EMPTY=1 ./king 0 160x96 "$(n 300)" we.ppm tx.pgm .02
  CROP=.56,.30,1,.80 ./king 1 $Z "$(n 40)" w1.ppm tx.pgm .045; CROP=.22,.12,.56,.52 ./king 1 $Z "$(n 44)" wf.ppm tx.pgm .045
  CROP=0,.33,.27,.70 HANDS=1 ./king 0 $Z "$(n 40)" wn.ppm tx.pgm .045
  ALPHA=1 ./king 0 $Z 4 m0.ppm tx.pgm .045; ALPHA=1 CROP=.56,.30,1,.80 ./king 1 $Z 4 m1.ppm tx.pgm .045; ALPHA=1 CROP=0,.33,.27,.70 HANDS=1 ./king 0 $Z 4 mn.ppm tx.pgm .045
  i=0; for a in -.42 -.28 0 .28 .55; do ALPHA=1 HANDS=2 WAVE=$a CROP=0,.33,.31,.70 ./king 0 $Z "$(n 36)" vh$i.ppm tx.pgm .045; i=$((i+1)); done
  # 휴대폰 화면: 바탕이 투명하다
  export FOV=.255 TAY=-.6 SHX=-.13
  for s in 0 1; do ALPHA=1 ./king $s 540x540 "$(n 56)" p$s.ppm tx.pgm .045; done; cp p1.ppm.f32 pf.ppm.f32; cp p1.ppm.a32 pf.ppm.a32
  ALPHA=1 HANDS=1 CROP=0,.42,.28,.80 ./king 0 540x540 "$(n 56)" pn.ppm tx.pgm .045
  i=0; for a in -.55 -.28 0 .28 .55; do ALPHA=1 HANDS=2 WAVE=$a CROP=0,.42,.32,.80 ./king 1 1000x1000 "$(n 30)" uh$i.ppm tx.pgm .045; i=$((i+1)); done
  "$PY" "$ART/king.py" "$OUT" ;;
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
*) echo "king, topics, crowd, mentor 가운데 하나를 고르세요"; exit 1 ;;
esac
ls -la "$OUT"
