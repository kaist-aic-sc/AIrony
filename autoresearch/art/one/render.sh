#!/usr/bin/env bash
# one/ 의 그림을 다시 그린다. 글자나 색을 바꿨을 때만 쓴다.
#   bash autoresearch/art/one/render.sh <출력 폴더> <그림...> [-k 표본 배율]
# 그림: lock-w lock-t(첫 화면 글자) en-w en-t(맨 아래 영어 글자) n30 n20(심사 배점) d2 d3 d4(일정의 날짜) p40 p34(참가 인원) team-w team-t(40명)
#       mask-w mask2-w pens-w pens2-w five-w five2-w 와 끝이 -t 인 휴대폰용 여섯 장(주제)
# 준비물: g++ (OpenMP), python3 와 numpy, pillow, fonttools, brotli (다른 파이썬을 쓰려면 PY=<경로>)
# 4코어에서 한 장에 1~5분 걸린다. 빠르게 자리만 볼 때는 -k 0.1
set -euo pipefail
OUT=$(mkdir -p "$1" && cd "$1" && pwd); shift; K=1; L=(); while [ $# -gt 0 ]; do if [ "$1" = -k ]; then K=$2; shift; else L+=("$1"); fi; shift; done
PY=${PY:-python3}; HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; cd "$W"
RED=ff4b2b; BLUE=2f55ff; PINK=ff8dba
n() { awk -v a="$1" -v k="$K" 'BEGIN{n=int(a*k+.5); print n<2?2:n}'; }
cc() { [ -x "$1" ] || g++ -Ofast -march=native -fopenmp "$HERE/$1.cpp" -o "$1"; }
pgm() { "$PY" -c "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2])" "$1" "$2"; }
font() { [ -f big.otf ] || "$PY" -c "import sys; from fontTools.ttLib import TTFont; f = TTFont(sys.argv[1]); f.flavor = None; f.save('big.otf')" "$HERE/../../../one/fonts/bold-ko.woff2"; }

# 색종이 위의 글자. letters <틀> <가로> <표본> <띠 색 셋> <출력>
letters() {
  cc lock; for k in ai tx; do pgm "$1-$k.png" "$1-$k.pgm"; done
  read -r PX C1 C2 PAD WW R < <("$PY" -c "import json; j=json.load(open('$1.json')); print(j['z']*2, j['c1'], j['c2'], j['pad'], j['W'], j['h']/j['w'])")
  H=$(awk -v w="$2" -v r="$R" 'BEGIN{print int(w*r+.5)}'); E=$(awk -v r="$R" 'BEGIN{print int(100*r+.5)}'); export BANDS=$4 LS=${LS:-.35} ENV=.5 INK=ffffff
  ./lock "$1-ai.pgm" "$1-tx.pgm" "$PX" "$2" "$H" "$(n "$3")" "$C1" "$C2" "$PAD" "$WW" v.f32; EMPTY=1 ./lock "$1-ai.pgm" "$1-tx.pgm" "$PX" 100 "$E" 1500 "$C1" "$C2" "$PAD" "$WW" v.f32.e
  "$PY" "$HERE/lock_out.py" "$1.json" v.f32 "$2" "$H" "$OUT/$5.png" 0
}
sun() { export HT=.11 HA=.42 LS=.35 LX=8 LY=9 LZ=10 RA=.02 RT=.012; unset DIST LE; }
num() { export HT=.11 HA=.16 LS=.12 LX=3 LY=3.4 LZ=3.8 RA=.012 RT=.012 DIST=8 LE=2; }

# 주제 그림. topic <이름> <w|t>
topic() {
  cc topics; local s e v=$1$2 L1="SUN=4.4,4.6,4.4,1" c=$RED G=x.pgm; case $1 in *2) c=$BLUE;; esac
  case $v in
  maskw) s=4; e="$L1 SHX=.4 SHY=.28 FOVK=1.34";;                          maskt) s=4; e="$L1 SHX=.06 SHY=.06 FOVK=1.1";;
  mask2w) s=8; e="$L1 SHX=.44 SHY=.3 FOVK=1.34 PHONE=-.2,-.02,.1";;       mask2t) s=8; e="$L1 SHX=.06 SHY=.06 FOVK=1.1 PHONE=-.2,-.02,.1";;
  pensw) s=3; e="SUN=4.6,5.4,-3,1 SHX=.24 SHY=.32 FOVK=1.32";;             penst) s=3; e="SUN=4.6,5.4,-3,1 SHX=.1 SHY=.2373 FOVK=1.2272";; # 연필 끝까지 담느라 위로 180px 더 길다
  pens2w) s=9; e="SUN=4.6,5,-3,1 SHX=.34 SHY=.34 FOVK=1.26";;             pens2t) s=9; e="SUN=4.6,5,-3,1 SHX=.06 SHY=.06 FOVK=1.1";;
  fivew) s=1; e="ACC=ffffff SUN=5,5,-3.4,1 SHX=.32 SHY=.27 FOVK=1.2";;    fivet) s=1; e="ACC=ffffff SUN=5,5,-3.4,1 SHX=0 SHY=0 FOVK=1.04";;
  five2w) s=10; e="ACC=$PINK SUN=2.6,4.4,7,1 SHX=.23 SHY=.19 FOVK=1.28";;   five2t) s=10; e="ACC=$PINK SUN=2.6,4.4,7,1 SHX=0 SHY=0 FOVK=1.06";;
  esac
  case $s in 3|9) pgm "$HERE/../p$s.png" x.pgm;; 1) font; "$PY" "$HERE/digits.py" big.otf x.pgm 2+2 =5;; *) font; "$PY" "$HERE/digits.py" big.otf x.pgm 4;; esac
  local z=1440x1200 b=96x80; [ "$2" = t ] && z=1080x1000; [ $v = penst ] && { z=1080x1180; b=88x96; }
  env BGC=$c ACC=$c $e ./topics $s $z "$(n 36)" r.ppm $G .035; env EMPTY=1 BGC=$c ACC=$c $e ./topics $s $b 260 e.ppm $G .02
  "$PY" "$HERE/fin.py" r.ppm e.ppm $z $b $c "$OUT/$1-$2.png"
}

# 탁자 열한 개에 앉은 40명
team() {
  cc crowd; local z e a; export WHT=1 NOEYES=1 BGC=$PINK C0=ffffff EL=.8
  if [ "$1" = w ]; then z=2880x960; e=100x33; a=6,5; export FOV=.0605 TAY=.5 DX=3.72 DZ=3.6; else z=1080x1250; e=100x116; a=3,3,3,2; export FOV=.1144 TAY=-.2 DX=3.75 DZ=3.8; fi
  ./crowd $a $z "$(n 32)" r.ppm .03; ./crowd 0 $e 200 e.ppm .02; "$PY" "$HERE/team.py" r.ppm e.ppm $z $e "$OUT/team-$1.png" $PINK
}

for j in "${L[@]}"; do case $j in
  lock-w) font; "$PY" "$HERE/lock.py" wide 200 L; (sun; letters L 2880 150 $RED,$BLUE,$PINK lock-w);;
  lock-t) font; "$PY" "$HERE/lock.py" tall 200 L; (sun; letters L 1700 150 $RED,$BLUE,$PINK lock-t);;
  en-w) font; "$PY" "$HERE/lock.py" en-wide 200 L; (sun; letters L 2880 120 $BLUE,$BLUE,$RED en-w);;
  en-t) font; "$PY" "$HERE/lock.py" en-tall 200 L; (sun; letters L 1500 120 $BLUE,$BLUE,$RED en-t);;
  n30|n20) font; "$PY" "$HERE/num.py" "${j#n}" 400 L; (num; letters L 900 160 $RED,$RED,$RED "$j-r"; letters L 900 160 $BLUE,$BLUE,$BLUE "$j-b");;
  d2) font; "$PY" "$HERE/num.py" "2. 2." 400 L; (num; letters L 900 160 $RED,$RED,$RED d2);;
  d3) font; "$PY" "$HERE/num.py" "2. 3." 400 L; (num; letters L 900 160 $BLUE,$BLUE,$BLUE d3);;
  d4) font; "$PY" "$HERE/num.py" "2. 4." 400 L; (num; letters L 900 160 $PINK,$PINK,$PINK d4);;
  p40) font; "$PY" "$HERE/num.py" "40명" 400 L; (num; letters L 1150 160 $PINK,$PINK,$PINK p40);;
  p34) font; "$PY" "$HERE/num.py" "3~4명" 400 L; (num; letters L 1400 160 $PINK,$PINK,$PINK p34);;
  team-*) (team "${j#team-}");;
  *-w|*-t) (topic "${j%-*}" "${j##*-}");;
  *) echo "모르는 그림: $j"; exit 1;;
esac; done; ls -la "$OUT"
