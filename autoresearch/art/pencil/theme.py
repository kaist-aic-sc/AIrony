# 주제 구역의 그림: AI 연필로 종이를 칠하자 눌러쓴 글씨가 하얗게 드러난다. 자리는 연필 굵기(u) 단위, 글씨 왼쪽 위가 (0,0)
#   python theme.py <w|t> <1u 픽셀> <샘플> <출력.png>      w 는 한 줄(넓은 화면), t 는 두 줄(세로로 긴 화면)
import sys; sys.path.insert(0,'.'); from hand import *
import math
from PIL import ImageDraw
from scipy.ndimage import distance_transform_edt as edt
# 이름: 상자(왼 오른 위 아래), 글씨 높이, 글(왼쪽, 위. 글씨 높이 단위), 칠하는 줄(왼쪽 오른쪽 위 아래, 마지막은 성긴 끝의 길이), 심 자리, 연필 방향, 연필 길이
V=dict(
 w=dict(box=(-3.6,41.6,7.6,-7.3),H=4.1,text=[('2월 2일 공개',0,0,1)],rows=[(-.38,6.16,-.36,1.36,.58,.42)],end=(6.24,.56),d=(.80,.33,.50),L=14.5),
 t=dict(box=(-2.8,18.6,2.2,-16.2),H=3.3,text=[('2월 2일',0,0,1),('공개',.02,1.36,4)],rows=[(1.75,3.55,-.36,1.28,0,.34),(-.36,2.42,-.36,2.70,.48,.2)],end=(2.53,1.90),d=(.64,-.96,.42),L=11.2))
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
    a=np.fromfile('out/h.f32',np.float32).reshape(2,Y,X)[0]; col=np.array([30,30,34],np.float32)+np.clip(a-.75,0,1)[...,None]*70; im=Image.fromarray(np.dstack([np.broadcast_to(col,(Y,X,3)),a*255]).clip(0,255).astype('uint8'),'RGBA'); im.save(out); return im
def bake(v,u,smp,out):
    import penlib as h, time; c=V[v]; x0,x1,y1,y0=c['box']; se,ce=math.sin(math.radians(52)),math.cos(math.radians(52)); w,hh=x1-x0,y1-y0; Image.open('out/ai.png').rotate(180).save('out/ai180.png')
    d=np.array(c['d'],float); d/=np.linalg.norm(d); T=np.array([c['end'][0]*c['H'],-c['end'][1]*c['H']/se,0.]); P=np.stack([T+d*c['L']*q for q in np.linspace(0,1,200)]); h.reset(); h.stage(w,hh,round(w*u),52,((x0+x1)/2,(y0+y1)/2/se,0),smp,(-122,60),2700,4.2,22,.85); h.pencil(P,(0,-ce,se),'out/ai180.png',L=2.3,h=.92); t=time.time(); h.render(out); print(v,'연필',round(time.time()-t,1),'초')
if __name__=='__main__':
    v,u,smp,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; b=out[:-4]; a=rub(v,u,b+'-rub.png')
    if smp: bake(v,u,smp,b+'-pen.png')
    p=Image.open(b+'-pen.png').convert('RGBA'); a=a if a.size==p.size else a.resize(p.size,Image.LANCZOS); o=Image.alpha_composite(a,p); o.save(out); print(v,o.size)
    g=Image.new('RGBA',o.size,(244,243,239,255)); g.alpha_composite(o); g.convert('RGB').save(b+'-look.png')
