# 첫 화면의 움직임: 지우개가 '문제'를 문질러 지우고, 연필이 한 바퀴 돌아 심으로 다시 쓰고, 또 돌아 지우개를 댄다
# 한쪽 끝은 늘 종이에 닿아 있다. 닿은 끝을 축으로 돈다(걸어가는 고리처럼)
# python anim.py sheet [간격]   → 선으로만 그린 미리보기
import sys, math, numpy as np
sys.path.insert(0,'.')
from word import strokes
K=4.57; EL=52; e_=math.radians(EL); SE,CE=math.sin(e_),math.cos(e_); LEN=28.5
sm=lambda t:(lambda u:u*u*(3-2*u))(min(1,max(0,t))); sm5=lambda t:(lambda u:u**3*(u*(6*u-15)+10))(min(1,max(0,t)))
def cr(s,u):  # graphite.cpp 와 같은 곡선
    n=len(s)-1; q=u*n; i=min(n-1,int(q)); t=q-i; g=lambda k: np.array(s[max(0,min(n,k))],float); a,b,d,e=g(i-1),g(i),g(i+1),g(i+2)
    if i==0: a=2*b-d
    if i==n-1: e=2*d-b
    return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t**3)
S=strokes(); SL=[sum(np.hypot(*(cr(s,(i+1)/200)-cr(s,i/200))) for i in range(200)) for s in S]; TOT=sum(l+.35 for l in SL)
M0=np.r_[0,np.cumsum([l+.35 for l in SL])]/TOT   # graphite.cpp 가 적어 둔 '써지는 때'에서 획마다의 시작
def plan(): # 획은 길이만큼, 획 사이는 떨어진 거리만큼 시간을 쓴다
    o=[]; t=0.
    for k,(s,l) in enumerate(zip(S,SL)):
        d=.13+l; o.append((t,t+d,'s',k)); t+=d
        if k<len(S)-1: g=.10+.62*float(np.hypot(*(cr(S[k+1],0)-cr(s,1)))); o.append((t,t+g,'g',k)); t+=g
    return [(a/t,b/t,c,k) for a,b,c,k in o]
PL=plan()
def pen_at(p,m=False): # 써진 정도 p(0~1) → 심의 자리(글씨 단위), 들린 높이, 글씨 그림의 '써지는 때'
    for a,b,c,k in PL:
        if p<=b or b==PL[-1][1]:
            u=min(1,max(0,(p-a)/(b-a)))
            if c=='s': v=u*.55+.45*u*u*(3-2*u); return cr(S[k],v),0.,M0[k]+SL[k]/TOT*v
            v=u*u*(3-2*u); A,B=cr(S[k],1),cr(S[k+1],0); return A*(1-v)+B*v,min(.95,.35+.55*float(np.hypot(*(B-A))))*math.sin(math.pi*u),M0[k]+SL[k]/TOT
# 지우는 길(글씨 단위). Z0 은 멈춘 그림에서 이미 지워진 자리, Z1 은 거기서 이어 오른쪽 끝까지
Z0=[(.0,.02),(.12,.36),(.02,.1),(.18,.37),(.08,.0),(.22,.35),(.15,.05),(.219,.295)]
def zigzag():
    o=[(.219,.295),(.10,.62),(.17,.98)]; n=9
    for i in range(n): x=.27+(i+.6)*(1.33/n); o.append((x+(.05 if i%2 else -.05),.0 if i%2==0 else 1.0))
    return o+[(1.57,.42)]
Z1=zigzag()
def along(P,u): # 꺾은선을 따라 u(0~1). 꺾이는 곳에서 느려진다
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; d/=d[-1]; i=max(0,min(len(P)-2,int(np.searchsorted(d,u,side='right')-1))); t=(u-d[i])/(d[i+1]-d[i]); t=t*t*(3-2*t)*.7+t*.3; return P[i]*(1-t)+P[i+1]*t
NE,NA,NW,NB,NR=34,13,52,12,14; N=NE+NA+NW+NB+NR   # 지우기, 돌기, 쓰기, 돌기, 첫 자리 문지르기 (초당 24장, 모두 5.2초)
def go_in(f,n,k=5): return (f*f/(2*k) if f<k else f-k/2)/(n-k/2)     # 처음 k 장에 걸쳐 천천히 움직이기 시작한다
def settle(f,n): return 1-(1-f/n)**1.7                                 # 마지막은 점점 느려지며 멈춘다
G=lambda p: np.array([p[0]*K,-p[1]*K/SE])     # 글씨 단위 → 종이 위 자리
T0,E0=np.array([7.0,-4.72/SE]),np.array([1.0,-1.35/SE])   # 멈춘 자리
KD_=dict(dt=(.34,0,1),de=(-.06,0,1))
hd=lambda v: math.degrees(math.atan2(v[1],v[0])); H_ET=hd(T0-E0); D0=float(np.hypot(*(T0-E0)))   # 지우개에서 본 심의 쪽
off=lambda h,d: np.array([d*math.cos(math.radians(h)),d*math.sin(math.radians(h))])
def smoothpath(f,u,w=.06): return sum(f(min(1,max(0,u-w*k/4)))*(5-k) for k in range(5))/15.   # 뒤늦게 따라오는 끝
SPE=lambda x: 7.37-.40*max(0,x-1.)   # 두 끝의 간격: 오른쪽으로 갈수록 좁혀 화면을 넘지 않게
def erase(u):
    f=lambda v: G(along(Z1,v)); e=f(u); s=smoothpath(f,u,.10); lift=sm(u/.13); h=H_ET*(1-.35*sm(u*1.3)); d=SPE(s[0]); t=s*np.array([1,.45])+np.array([0,-1.0])*(1-0)+off(h,d); t=T0*(1-lift)+t*lift
    v=(e-f(max(0,u-.02))); return dict(E=e,T=t,zt=3.6*lift,ze=0.,lt=(.34-.1*lift,0.),le=(-.06+v[0]*-.02,v[1]*-.035))
def write(p):
    f=lambda v: G(pen_at(v)[0]); t=f(p); z=pen_at(p)[1]; s=smoothpath(f,p,.09); lift=sm(p/.10); h=-(24+4*p); d=SPE(s[0])-.2; e=s*np.array([1,.35])+np.array([0,-1.2])+off(h,d); return dict(T=t,E=e,zt=z,ze=4.2*lift,lt=(-.13,.05),le=(.30,0.),_e=e)
def turn(a,b,u,plant,way): # plant 끝을 축으로 다른 끝이 돈다. way 1 은 뒤쪽, -1 은 보는 사람 쪽
    o={}; k=sm(u); P=a[plant]*(1-k)+b[plant]*k; free='T' if plant=='E' else 'E'; va,vb=a[free]-a[plant],b[free]-b[plant]; ha,hb=hd(va),hd(vb); hb=ha+(((hb-ha)*way)%360)*way; h=ha+(hb-ha)*k; d=np.hypot(*va)*(1-k)+np.hypot(*vb)*k; zf='zt' if free=='T' else 'ze'; zp='ze' if free=='T' else 'zt'
    o[plant]=P; o[free]=P+off(h,d); o[zf]=a[zf]*(1-k**1.5)+b[zf]*k+.9*math.sin(math.pi*k); o[zp]=0.; r=lambda v,q:(v[0]*math.cos(q)-v[1]*math.sin(q),v[0]*math.sin(q)+v[1]*math.cos(q))
    for n in ('lt','le'): qa=math.radians(h-ha); qb=math.radians(h-hb); va_,vb_=r(a[n],qa),r(b[n],qb); o[n]=(va_[0]*(1-k)+vb_[0]*k,va_[1]*(1-k)+vb_[1]*k)
    return o
KEY=dict(T=T0,E=E0,zt=0.,ze=0.,lt=(.34,0.),le=(-.06,0.))
def rub(u): # 심은 그대로 딛고 지우개만 '문'의 첫머리를 문지른다. 마지막이 멈춘 그림이다
    f=lambda v: G(along(Z0,v)); e=f(u); v=(f(min(1,u+.01))-f(max(0,u-.03)))*(1-u); return dict(KEY,E=E0 if u>=1 else e,le=(-.06+v[0]*-.02,v[1]*-.03))
def pose(f):
    f%=N
    if f<NE: return erase(go_in(f,NE-1)) if f else dict(KEY)
    f-=NE
    if f<NA: 
        a,b=erase(1),write(0); b=dict(b,E=erase(1)['E'],ze=0.,le=(.22,0)); return turn(a,b,(f+1)/(NA+1),'E',-1)
    f-=NA
    if f<NW:
        p=(f+1)/NW; w=write(p); k=1-sm(f/7); w['E']=w['E']*(1-k)+erase(1)['E']*k; return w
    f-=NW
    if f<NB: return turn(write(1),rub(0),(f+1)/(NB+1),'T',1)
    return rub(settle(f-NB+1,NR))
def curve(o,lim=5.12,room=.75):
    P,up=curve0(o); top=(P[:,1]*SE+P[:,2]*CE).max()
    if top<=lim: return P,up
    want=lim+room*(1-math.exp(-(top-lim)/room)); lo,hi=0.,1.6; q=lambda b: dict(o,lt=(o['lt'][0],o['lt'][1]-b),le=(o['le'][0],o['le'][1]-b))
    for _ in range(14):
        m=(lo+hi)/2; P,up=curve0(q(m)); lo,hi=(m,hi) if (P[:,1]*SE+P[:,2]*CE).max()>want else (lo,m)
    return P,up
def curve0(o):
    from penlib import bez; from scipy.optimize import brentq
    n=lambda v: np.array([v[0],v[1],1.])/math.sqrt(v[0]**2+v[1]**2+1); T=np.array([*o['T'],o['zt']]); E=np.array([*o['E'],o['ze']]); dt,de=n(o['lt']),n(o['le'])
    f=lambda k: np.linalg.norm(np.diff(bez([T,T+dt*k,E+de*k,E],160),axis=0),axis=1).sum()-LEN; k=brentq(f,.5,60); return bez([T,T+dt*k,E+de*k,E]),(0,-CE,SE)
def state(f): # ('지우기', -1~1) 또는 ('쓰기', 글씨 그림의 써지는 때). 지우기 0 이 멈춘 그림, -1 은 다 쓴 글씨, 1 은 다 지운 글씨
    f%=N
    if f<NE: return 'e',go_in(f,NE-1)
    f-=NE
    if f<NA: return 'w',0.
    f-=NA
    if f<NW: return 'w',pen_at((f+1)/NW)[2] if f<NW-1 else 1.
    f-=NW
    if f<NB: return 'w',1.
    return 'e',-1+settle(f-NB+1,NR)
if __name__=='__main__' and sys.argv[1]=='sheet':
    from PIL import Image, ImageDraw
    st=int(sys.argv[2]) if len(sys.argv)>2 else 4; fs=list(range(0,N,st)); c=8; u=9.6; w,h=int(20*u),int(17*u); im=Image.new('RGB',(w*c,h*((len(fs)+c-1)//c)),'#f4f3ef'); d=ImageDraw.Draw(im); bb=[9,-9,9,-9]
    for i,f in enumerate(fs):
        ox,oy=(i%c)*w+3.6*u,(i//c)*h+10*u; X=lambda x,y:(ox+x*u,oy-y*u); d.rectangle([(i%c)*w,(i//c)*h,(i%c+1)*w-2,(i//c+1)*h-2],outline='#ddd'); d.line([X(12.3,8),X(12.3,-6)],fill='#cde')
        for s in S: d.line([X(cr(s,t/12)[0]*K,-cr(s,t/12)[1]*K) for t in range(13)],fill='#bbb',width=4)
        o=pose(f); P,_=curve(o); Q=[X(p[0],p[1]*SE+p[2]*CE) for p in P[::8]]; sh=[X(p[0]+.3*p[2],(p[1]+.35*p[2])*SE) for p in P[::8]]; d.line(sh,fill='#d8d6d0',width=6); d.line(Q,fill='#ffb800',width=9,joint='curve'); d.line(Q[:5],fill='#222',width=4); d.line(Q[-5:],fill='#ee7f93',width=9); d.text((ox-3.4*u,oy-9.7*u),f'{f}',fill='#000')
    for f in range(N): P,_=curve(pose(f)); q=P[:,1]*SE+P[:,2]*CE; bb=[min(bb[0],P[:,0].min()),max(bb[1],P[:,0].max()),min(bb[2],q.min()),max(bb[3],q.max())]
    im.save('out/anim.png'); print(N,im.size,'범위 x',np.round(bb[:2],1),'y',np.round(bb[2:],1))
