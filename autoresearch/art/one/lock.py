# 첫 화면 글자 틀. 한 줄 글자 크기를 1로 잡고 '큰 AI + 이어지는 줄들'의 자리를 정한다.
#   lock.py wide|tall 배율(한 줄 글자의 픽셀) 출력이름
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
kind, Z, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
F = lambda s: ImageFont.truetype('big.otf', s, layout_engine=ImageFont.Layout.BASIC)
B = 1000; f = F(B)
def run(s, ls):                       # 자간을 준 한 줄의 글자 자리와 먹이 차는 상자
    x = 0; g = []
    for c in s: g.append((c, x)); x += f.getlength(c) + ls * B
    bb = [f.getbbox(c, anchor='ls') for c in s if c != ' ']; xs = [a for c, a in g if c != ' ']
    return g, min(a + b[0] for a, b in zip(xs, bb)) / B, max(a + b[2] for a, b in zip(xs, bb)) / B, min(b[1] for b in bb) / B, max(b[3] for b in bb) / B
LS = -.035
EN = kind.startswith('en'); TALL = kind.endswith('tall')
lines = {'wide': ['가 만든 문제를', '로 해결합니다'], 'tall': ['가 만든', '문제를', '로 해결', '합니다'], 'en-wide': ['Solutions for', '-made Problems'], 'en-tall': ['Solutions', 'for', '-made', 'Problems']}[kind]
R = [run(s, LS) for s in lines]; top = min(r[3] for r in R); bot = max(r[4] for r in R); gh = bot - top   # 한글 한 줄의 높이
o = f.getbbox('o', anchor='ls'); ro = run('rony', -.02); xh = -f.getbbox('n', anchor='ls')[1] / B; rs = gh / xh * .98 if not TALL else max(r[2] - r[1] for r in R) / (ro[2] - ro[1]); dy = f.getbbox('y', anchor='ls')[3] / B * rs
gap2, gapi = (.24 if TALL else .27), .13     # 색이 바뀌는 곳, 같은 색 안
rh = xh * rs; gap2, gapi = (.30, .22) if EN else (gap2, gapi)
ys = [0.]                                       # 줄마다 윗변. 문제 줄, 해결 줄, 이름(rony) 차례이고 이름의 밑선이 큰 AI 의 밑선이다
if TALL: ys.append(ys[-1] + gh + gapi)
c1 = ys[-1] + gh + gap2 / 2; ys.append(ys[-1] + gh + gap2)
if TALL: ys.append(ys[-1] + gh + gapi)
yr = ys[-1] + gh + gap2; c2 = yr - gap2 / 2; HH = ys[-1] + gh if EN else yr + rh
if EN: c1, c2 = 0, c1
# 큰 A 와 I
def glyph_outline_wide():
    s = HH / (-f.getbbox('I', anchor='ls')[1] / B); return s
g = .17
if not TALL:
    s = glyph_outline_wide(); a = f.getbbox('A', anchor='ls'); i = f.getbbox('I', anchor='ls'); aw = (a[2] - a[0]) / B * s; iw = (i[2] - i[0]) / B * s; k = .0485 * HH; AW = aw + k + iw
else:
    aw, iw, k = (2.5, .64, .18) if EN else (2.18, .56, .16); AW = aw + k + iw
tw = max(r[2] - r[1] for r in R); W = AW + g + tw
M = .0
SS = 2; px = Z * SS; pad = .5
w, h = int(round((W + 2 * pad) * px)), int(round((HH + 2 * pad + (.2 if EN else .35)) * px))     # y 의 꼬리와 그림자가 들어갈 자리
ai, tx = Image.new('L', (w, h)), Image.new('L', (w, h)); da, dt = ImageDraw.Draw(ai), ImageDraw.Draw(tx)
X = lambda x: (x + pad) * px
if not TALL:
    ff = F(int(round(s * px))); aa = ff.getbbox('A', anchor='ls'); ii = ff.getbbox('I', anchor='ls')
    da.text((X(0) - aa[0], X(HH)), 'A', font=ff, fill=255, anchor='ls'); da.text((X(aw + k) - ii[0], X(HH)), 'I', font=ff, fill=255, anchor='ls')
else:
    # 좁고 긴 A: 획 두께를 글꼴의 A 와 비슷한 비율로 직접 잡는다
    st, ap, r = (.68, .84, .055) if EN else (.60, .74, .055)
    def poly(d, P, r, fill):
        P = [(X(x), X(y)) for x, y in P]; d.polygon(P, fill=fill)
    H_ = HH; cx = aw / 2
    # 바깥 사다리꼴 - 안쪽 삼각형 - 아래쪽 다리 사이
    P = [(0, H_), (cx - ap / 2, 0), (cx + ap / 2, 0), (aw, H_)]
    poly(da, P, r, 255)
    slope = (cx - ap / 2) / H_          # 왼쪽 변의 기울기(위로 갈수록 안쪽으로)
    xl = lambda y: (H_ - y) * slope + st; xr = lambda y: aw - xl(y)
    yb0, yb1 = H_ * .615, H_ * .615 + st * .92      # 가로획
    ytop = H_ - (cx - st) / slope       # 안쪽 삼각형의 꼭짓점 높이
    poly(da, [(xl(yb0), yb0), (cx, max(ytop, .0)), (xr(yb0), yb0)], r, 0)
    poly(da, [(xl(H_), H_), (xl(yb1), yb1), (xr(yb1), yb1), (xr(H_), H_)], r, 0); da.rectangle([X(xl(H_)), X(H_), X(xr(H_)), h], fill=0)
    da.rectangle([X(aw + k), X(0), X(aw + k + iw), X(HH)], fill=255)
TX = AW + g
def put(s, ls, scale, x0, y_top_ink, top_ink):      # y_top_ink: 먹의 윗변이 올 자리
    ff = F(int(round(scale * px))); gl, l, *_ = run(s, ls); base = y_top_ink - top_ink * scale
    for c, x in gl: dt.text((X(x0) + (x / B - l) * scale * px, X(base)), c, font=ff, fill=255, anchor='ls')
if not EN: put('rony', -.02, rs, TX, yr, -xh)
rr = run('rony', -.02); rw = (rr[2] - rr[1]) * rs
for s, y in zip(lines, ys): put(s, LS, 1, TX, y, top)
json.dump(dict(kind=kind, W=W, H=HH, c1=c1, c2=c2, pad=pad, AW=AW, TX=TX, tw=tw, rw=rw, gh=gh, ys=ys, dy=dy, w=w // SS, h=h // SS, z=Z), open(out + '.json', 'w'))
ai.save(out + '-ai.png'); tx.save(out + '-tx.png'); print(json.dumps({k: (round(v, 3) if isinstance(v, float) else v) for k, v in json.load(open(out + '.json')).items() if k != 'ys'}))
