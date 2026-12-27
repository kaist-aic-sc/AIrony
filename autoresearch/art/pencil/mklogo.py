# 이름 'AIrony' 를 그림 글자(SVG 길)로 만든다. I 는 위아래에 가로획을 붙여 소문자 l 로 읽히지 않게 한다(mockups/lib.js 의 nameText 와 같은 꼴)
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont('fonts/a900.ttf'); gs=f.getGlyphSet(); cm=f.getBestCmap(); kern={}
def b(c): p=BoundsPen(gs); gs[cm[ord(c)]].draw(p); return p.bounds
adv=lambda c: gs[cm[ord(c)]].width
wide,th,gap=1.2,.2,.02; I=b('I'); h=I[3]; t=h*th; iw=adv('I')*wide; q=adv('A')+h*gap; r=q+iw+h*gap; tr=float(sys.argv[1]) if len(sys.argv)>1 else 0
sp=SVGPathPen(gs,lambda v: f'{v:.0f}'); x0=b('A')[0]
def put(c,x): gs[cm[ord(c)]].draw(TransformPen(sp,(1,0,0,-1,x-x0,h)))
put('A',0); put('I',q+(iw-adv('I'))/2); x=r
for c in 'rony': put(c,x); x+=adv(c)+tr
y=b('y'); W=x-tr-adv('y')+y[2]-x0; H=h-y[1]; d=sp.getCommands()
for yy in (0,h-t): d+=f'M{q-x0:.0f} {yy:.0f}h{iw:.0f}v{t:.0f}h{-iw:.0f}z'
print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}"><path fill-rule="nonzero" d="{d}"/></svg>')
