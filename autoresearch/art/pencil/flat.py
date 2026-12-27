# 종이에 눕힌 연필들. 화면에서 본 자리(단위 = 연필 굵기)를 그대로 적으면, 비스듬한 카메라에 맞춰 종이 위 자리로 옮긴다
import sys; sys.path.insert(0,'.'); from penlib import *; import time, random
EL=52; se,ce=math.sin(math.radians(EL)),math.cos(math.radians(EL)); UP=(0,-ce,se); LAY=R*math.cos(math.pi/6)
def W2(P,z=None): # 화면 점들 → 종이 위. z 는 높이(없으면 누운 높이)
    P=np.asarray(P,float); z=np.full(len(P),LAY) if z is None else np.broadcast_to(np.asarray(z,float),len(P)); return np.stack([P[:,0],(P[:,1]-(z-LAY)*ce)/se,z],1)
def round_path(P,r,n=14): # 꺾인 선의 모서리를 둥글린다. r 은 모서리마다의 반지름
    P=[np.asarray(p,float) for p in P]; o=[P[0]]; rs=r if hasattr(r,'__len__') else [r]*(len(P)-2)
    for i in range(1,len(P)-1):
        a,b,c=P[i-1],P[i],P[i+1]; u=(a-b)/np.linalg.norm(a-b); v=(c-b)/np.linalg.norm(c-b); th=math.acos(np.clip(u@v,-1,1)); d=min(rs[i-1]/math.tan(th/2),np.linalg.norm(a-b)*.49,np.linalg.norm(c-b)*.49); p,q=b+u*d,b+v*d
        o+=[(1-t)**2*p+2*(1-t)*t*b+t*t*q for t in np.linspace(0,1,n)] if th>2.9 else arc(p,q,b,d*math.tan(th/2),n)
    return np.array(o+[P[-1]])
def arc(p,q,b,r,n):
    m=(p+q)/2; c=b+(m-b)/np.linalg.norm(m-b)*math.hypot(r,np.linalg.norm(p-b)); a0=math.atan2(*(p-c)[::-1]); a1=math.atan2(*(q-c)[::-1]); da=(a1-a0+math.pi)%(2*math.pi)-math.pi; return [c+r*np.array([math.cos(a0+da*t),math.sin(a0+da*t)]) for t in np.linspace(0,1,n)]
def ell(cx,cy,rx,ry,a0,a1,n=60): t=np.radians(np.linspace(a0,a1,n)); return [(cx+rx*math.cos(x),cy+ry*math.sin(x)) for x in t]
def setup(w,h,px,smp,**k): reset(); return stage(w,h,px,EL,(w/2,h/2/se,0),smp,(float(os.environ.get('AZ',-112)),float(os.environ.get('EA',46))),k.get('kp',float(os.environ.get('KP',2900))),float(os.environ.get('KS',5)),k.get('kd',60),float(os.environ.get('WO',.8)))
