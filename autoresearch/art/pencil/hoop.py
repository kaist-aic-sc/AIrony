# 종이에 세운 휘어진 연필. 자리는 화면에서 본 단위(연필 굵기 = 1): 글씨 상자의 왼쪽 위가 (0,0), 아래가 -
# T, E 는 심과 지우개의 자리, zt, ze 는 종이에서 뜬 높이, dt, de 는 그 끝에서 연필이 선 방향, len 은 연필 길이
import sys, json; sys.path.insert(0,'.'); from penlib import *; import time
from scipy.optimize import brentq
A=dict(el=52,px=900,smp=48,E=(1.1,-1.5),T=(7.05,-4.75),zt=0,ze=0,dt=(.34,.0,1),de=(-.06,0,1),len=28.5,kt=1.0,az=-122,ea=58,out='out/h.png',box=(-2.8,17,8.2,-6.6),kp=2700,world=.85,ks=4.2,L=2.3,h=.92,crumbs=(),pen=1)
def path(g):
    e=math.radians(g.el); se,ce=math.sin(e),math.cos(e); W=lambda p,z=0: np.array([p[0],(p[1]-z*ce)/se,z]); T=W(g.T,g.zt); E=W(g.E,g.ze); u=lambda v: np.asarray(v,float)/np.linalg.norm(v); dt,de=u(g.dt),u(g.de)
    f=lambda k: np.linalg.norm(np.diff(bez([T,T+dt*k*g.kt,E+de*k,E],160),axis=0),axis=1).sum()-g.len; k=brentq(f,.5,60); return bez([T,T+dt*k*g.kt,E+de*k,E]),(0,-ce,se)
def crumb(rs,x,y,s,mat,g):
    # 지우개 가루 하나: 살짝 굽은 짧은 말이. 화면 자리 (x,y) 에 놓는다
    e=math.radians(g.el); n=rs.randint(5,8); L=s*rs.uniform(.7,1.5); a=rs.uniform(0,6.28); k=rs.uniform(-1.6,1.6); t=np.linspace(-.5,.5,18); r0=s*rs.uniform(.17,.27); th=a+k*t; dx=np.cumsum(np.cos(th))*L/18; dy=np.cumsum(np.sin(th))*L/18; z=r0*1.02+.35*r0*np.sin(t*5+rs.uniform(0,6))**2
    P=np.stack([x+dx-dx.mean(),y/math.sin(e)+dy-dy.mean(),z],1); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; U=np.array([0,0,1.])-T*T[:,2:]; U/=np.linalg.norm(U,axis=1)[:,None]; W=np.cross(T,U); an=np.linspace(0,2*np.pi,14,endpoint=False); pr=np.sqrt(np.clip(1-(2*t)**6,0,1))*(1+.22*rs.rand(18)-.11); R2=r0*pr[:,None]*(1+.16*np.sin(3*an+rs.uniform(0,6))[None]+.10*rs.rand(18,14))
    V=P[:,None]+U[:,None]*(R2*np.cos(an))[...,None]+W[:,None]*(R2*np.sin(an))[...,None]; mesh('crumb',V.reshape(-1,3),grid(18,14),mat[rs.randint(len(mat))])
def crumbmats():
    o=[]
    for c in ('#d9768a','#b8697b','#8d6470','#6e5d64'): m=Mat('cr'); m.set(Base_Color=lin(c),Roughness=.9,Specular_IOR_Level=.2); o.append(m.m)
    return o
if __name__=='__main__':
    for kv in sys.argv[1:]: k,v=kv.split('=',1); A[k]=eval(v) if k!='out' else v
    g=type('G',(),A); reset(); P,up=path(g); x0,x1,y1,y0=g.box; cx,cy=(x0+x1)/2,(y0+y1)/2; w,h=x1-x0,y1-y0
    sc=stage(w,h,g.px,g.el,(cx,cy/math.sin(math.radians(g.el)),0),g.smp,(g.az,g.ea),g.kp,g.ks,22,g.world); 
    if g.crumbs:
        rs=np.random.RandomState(8); M=crumbmats()
        for x,y,s in g.crumbs: crumb(rs,x,y,s,M,g)
    if g.pen: pencil(P,up,'out/ai.png',L=g.L,h=g.h)
    t=time.time(); render(g.out); print('초',round(time.time()-t,1))
