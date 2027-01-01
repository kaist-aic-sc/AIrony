# 주제 구역의 그림: AI 연필로 종이를 칠하자 눌러쓴 글씨가 하얗게 드러난다. 겹은 셋이다: 칠한 자국(rub), 연필(pen), 연필의 그림자(shade)
#   python theme.py <w|t> <rub|pen|shade> <1u 픽셀> <샘플> <출력.png>      w 는 한 줄(넓은 화면), t 는 두 줄(세로로 긴 화면). 샘플은 연필과 그림자에만 쓴다
#   python theme.py css      아래 V 로 셈한 자리를 적는다. home.css 의 .rub 와 draw.js 의 LAY 에 옮긴다
import sys; sys.path.insert(0,'.'); from hand import *
import math
from PIL import ImageDraw
from scipy.ndimage import distance_transform_edt as edt
# 자리는 연필 굵기(u) 단위, 글씨 왼쪽 위가 (0,0), 위가 +.  box 그림이 차지하는 자리(왼 오른 위 아래), H 글씨 높이
# 나머지는 글씨 높이 단위이고 아래가 +.  text 글(왼쪽, 위, 씨앗), rows 칠하는 줄(왼쪽 오른쪽 위 아래, 성긴 끝의 길이, 기울기), cut 칠한 자국만 잘라 낸 자리, end 심이 멈춘 자리
# d 연필 방향(종이 위 가로, 세로, 높이), L 연필 길이, pen 과 shade 는 심 끝에서 잰 그림의 자리(u. 왼 오른 위 아래)
V=dict(
 w=dict(box=(-3.6,41.6,7.6,-7.3),H=4.1,text=[('2월 2일 공개',0,0,1)],rows=[(-.38,6.16,-.36,1.36,.58,.42)],cut=(-.84,6.75,-.60,1.63),end=(6.24,.56),d=(.80,.33,.50),L=14.5,pen=(-1,12.8,9.4,-1),shade=(-2.4,19,8.4,-2.8)),
 t=dict(box=(-2.8,18.6,2.2,-16.2),H=3.3,text=[('2월 2일',0,0,1),('공개',.02,1.36,4)],rows=[(1.75,3.55,-.36,1.28,0,.34),(-.36,2.42,-.36,2.70,.48,.2)],cut=(-.77,3.90,-.62,2.92),end=(2.53,1.90),d=(.64,-.96,.42),L=11.2,pen=(-1,7.4,1,-6.2),shade=(-2.4,11,2.4,-9)))
def cr(P,n=60):
    P=np.asarray(P,float); a=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]; t=np.linspace(0,1,n,endpoint=False)[:,None]
    for i in range(1,len(a)-2): p0,p1,p2,p3=a[i-1:i+3]; o.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    return np.vstack(o+[P[-1:]])
def noise(W,H,k,rs): return np.asarray(Image.fromarray((rs.rand(H//k+3,W//k+3)*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
def groove(text,x0,y0,X,Y,Z,pw,seed=3):
    # 눌러쓴 자국의 가장자리까지 거리(안쪽은 -). 손으로 쓴 것처럼 굵기가 조금씩 다르다
    im=Image.new('L',(X*2,Y*2),0); dr=ImageDraw.Draw(im); r=random.Random(seed)
    for t,x,y,sd in text:
        for s in word(t,.16,sd)[0]:
            q=(cr(s)+(x-x0,y-y0))*Z*2; n=len(q); a,b,c=r.uniform(0,6),r.uniform(0,6),r.uniform(.94,1.06); u=np.linspace(0,1,n); w=pw*Z*2*c*(1+.055*np.sin(u*5+a)+.03*np.sin(u*13+b)); w*=1-.16*np.clip(1-u*n/40,0,1)-.10*np.clip(1-(1-u)*n/40,0,1)
            for (cx,cy),k in zip(q,w): dr.ellipse((cx-k,cy-k,cx+k,cy+k),fill=255)
    m=np.asarray(im.resize((X,Y),Image.LANCZOS))>127; return ((edt(~m)-edt(m))/Z).astype(np.float32)
def zigzag(x0,x1,t,b,loose=0,step=.056,seed=1,jit=.07,sh=.42,end=None):
    # 손으로 칠한 지그재그. 위아래 끝이 들쭉날쭉하고, 오른쪽 끝은 loose 만큼 성기게 푼다
    r=random.Random(seed); P=[]; x=x0; k=0; slow=0; h=b-t
    while x<x1:
        slow=slow*.8+r.uniform(-jit,jit)*.6; y=(t if k%2 else b)+slow+r.uniform(-jit,jit); xx=x+(sh if k%2 else -sh)*h*.5+r.uniform(-.02,.02)
        if P: a=P[-1]; P.append(((a[0]+xx)/2+r.uniform(-.012,.012),(a[1]+y)/2))
        P.append((xx,y)); f=max(0,1-(x1-x)/loose) if loose else 0; x+=step*(1+2.3*f)*r.uniform(.7,1.3); k+=1
    if end:   # 마지막 획은 다른 획과 같은 기울기로 위에서 내려오다가 연필 심이 있는 곳에서 멈춘다
        if k%2==0: P=P[:-2]
        a=(end[0]+sh*(end[1]-t),t); q=P[-1]; P+=[((a[0]+q[0])/2,(a[1]+q[1])/2),a,((a[0]+end[0])/2+.012,(a[1]+end[1])/2),end]
    return P
def rub(v,u,out,pw=.118,hpw=.17,PASS=10,LINE=.075,KD=.0078,PRESS=.8,seed=5):
    c=V[v]; H=c['H']; x0,x1,y1,y0=[a/H for a in c['box']]; x0,y0,x1,y1=x0,-y1,x1,-y0; Z=u*H; X,Y=round((x1-x0)*Z),round((y1-y0)*Z); rs=np.random.RandomState(seed); d=groove(c['text'],x0,y0,X,Y,Z,pw/2)
    k=Z/200; e=d+(noise(X,Y,max(2,round(5*k)),rs)*.6+noise(X,Y,max(3,round(16*k)),rs)*.4-.5)*.016; M=np.clip(e/.012+.5,0,1); edge=np.exp(-((e-.022)/.026)**2)*.75   # 자국의 가장자리에는 흑연이 더 묻는다
    (M*(1+edge)+(1-M)*.02).astype(np.float32).tofile('out/mask.f32'); S=[]
    n=len(c['rows'])
    for i,(a,b,t,q,l,sh) in enumerate(c['rows']): S+=[zigzag(a,b,t,q,l,.055,1+i*7,.07,sh,c['end'] if i==n-1 else None),zigzag(a+.2,b-.08-l*.45,t+.12,q-.1,0,.08,2+i*7,.07,sh*.8)]
    open('out/h.txt','w').write('\n'.join(f"{len(s)} "+' '.join(f'{x-x0:.4f} {y-y0:.4f}' for x,y in s) for s in S))
    subprocess.run(['./graphite','out/h.txt',str(X),str(Y),str(Z),str(hpw),str(seed),'out/h.f32'],check=True,capture_output=True,env=dict(os.environ,MASK='out/mask.f32',PASS=str(PASS),LINE=str(LINE),KD=str(KD*200/Z),PRESS=str(PRESS),GRAIN=os.environ.get('GRAIN','1')))
    a=np.fromfile('out/h.f32',np.float32).reshape(2,Y,X)[0]; col=np.array([30,30,34],np.float32)+np.clip(a-.75,0,1)[...,None]*70; im=Image.fromarray(np.dstack([np.broadcast_to(col,(Y,X,3)),a*255]).clip(0,255).astype('uint8'),'RGBA')
    l,r,t,b=c['cut']; im.crop(tuple(round(q*Z) for q in (l-x0,t-y0,r-x0,b-y0))).save(out)
def pencil(v,kind,u,smp,out): # 첫 화면의 연필과 같은 재질, 같은 빛. 심 끝이 (0,0)
    from hero import scene,shoot,draw,VW; c=V[v]; d=np.array(c['d'],float); d/=np.linalg.norm(d); T=np.array([0,0,.02]); E=T+d*c['L']; box=c[kind]; shoot(scene(box,round((box[1]-box[0])*u),smp,(T+E)/2),draw(T,E,VW,d),'body' if kind=='pen' else 'shade',out)
def css():
    for v,c in V.items():
        (x0,x1,y1,y0),H,(l,r,t,b),(ex,ey)=c['box'],c['H'],c['cut'],c['end']; X,Y=ex*H-x0,ey*H+y1; f=lambda *a: ' '.join(f'{q:.3f}'.rstrip('0').rstrip('.') for q in a)
        print(f'home.css {v}  .rub     너비 {f(x1-x0)}  높이 {f(y1-y0)}  글씨 높이 {f(H)}  글씨 왼쪽 위 {f(-x0,y1)}'); print(f'home.css {v}  .rub .g  왼쪽 {f(l*H-x0)}  위 {f(t*H+y1)}  너비 {f((r-l)*H)}')
        for k,s in (('pen','.p'),('shade','.s')): a,e,g,h=c[k]; print(f'home.css {v}  .rub {s}  왼쪽 {f(X+a)}  위 {f(Y-g)}  너비 {f(e-a)}  축 {f(-a/(e-a)*100)}% {f(g/(g-h)*100)}%')
        print(f'draw.js  {v}  H {f(H)}  cut {f(l,t,r-l,b-t)}  end {f(ex,ey)}')
if __name__=='__main__':
    if sys.argv[1:]==['css']: css(); sys.exit()
    v,k,u,smp,out=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
    if k=='rub': rub(v,u,out)
    else: pencil(v,k,u,smp,out)
    print(v,k,Image.open(out).size)
