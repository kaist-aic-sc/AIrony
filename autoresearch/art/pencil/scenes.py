# 홈페이지에 쓰는 연필 그림들. python scenes.py <이름> <1단위 픽셀> <샘플> <출력.png>
import sys; sys.path.insert(0,'.'); from flat import *
AI='out/ai.png'
def arclen(P): return np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.asarray(P,float),axis=0),axis=1))]
def put(P,z=None,s0=None,**k):
    D=W2(P,z); l=arclen(D); k.setdefault('img',AI); im=k.pop('img'); return pencil(D,UP,im,L=2.3,h=.92,s0=l[np.argmin(np.hypot(*(np.asarray(P)-np.array(s0)).T))] if s0 is not None else l[-1]/2,**k)
def at_mid(P,i0,i1): # 점 i0 와 i1 사이 한가운데가 길 전체에서 몇 할 자리인가
    l=arclen(P); return (l[i0]+l[i1])/2/l[-1]
def nearest(P,p): P=np.asarray(P); return arclen(P)[np.argmin(np.hypot(*(P-np.array(p)).T))]/arclen(P)[-1]
def fine(P,n=12): # 점 사이를 잘게 나눈다(글자 자리를 재기 위해)
    P=np.asarray(P,float); return np.vstack([np.linspace(a,b,n,endpoint=False) for a,b in zip(P[:-1],P[1:])]+[P[-1:]])
def d2(): # 둥근 머리에서 빗금으로 꺾이지 않고 이어지게, 빗금이 원에 닿는 자리를 구한다
    c=np.array([2.9,6.75]); r=2.75; f=np.array([-.45,.0]); v=f-c; d=np.hypot(*v); a=math.degrees(math.atan2(v[1],v[0])+math.acos(r/d)); a=(a+180)%360-180
    k=ell(*c,r,r,165,a,70); return fine(np.vstack([np.array(k)[:-1],round_path([k[-1],f,(6.3,.0)],[.8])])),None,(2.55,3.0)
def d3():
    b=ell(2.85,2.85,3.0,2.85,66,-152,90); P=np.vstack([round_path([(-.35,9.5),(5.5,9.5),(2.79,6.02),b[0]],[.8,.55])[:-1],b]); return fine(P),None,(4.0,7.55)
def d4():
    P=fine(round_path([(5.0,-.35),(5.0,11.15),(-.35,2.75),(8.75,2.75)],[.75,.8]),120); d=arclen(P); X=d-(d[-1]-(8.75-5.0)); return P,LAY+.98*np.exp(-(X/1.7)**2),(2.35,6.75)
SH=dict(d2=(d2,8.6,12.6,1.1,1.4),d3=(d3,8.2,12.6,1.1,1.4),d4=(d4,10.8,12.6,.9,1.4))
# ---------- 마흔 자루: 네 자루 묶음 일곱, 세 자루 묶음 넷
def crowd(w,h,rows,pitch,gap,L0,seed=4):
    random.seed(seed); mats=dict(body=lacquer(None),tip=lacquer(cone=True),alu=alu(),rub=rubber(.6)); Ls=[1,.955,.88,.82,.77,.9]
    for y0,G,*o in rows:
        gap=o[0] if o else gap
        tot=sum(G)*pitch+(len(G)-1)*gap; x=(w-tot)/2+pitch/2
        for g in G:
            for j in range(g):
                L=L0*random.choice(Ls)+random.uniform(-.25,.25); a=random.uniform(-.01,.01); y=y0+random.uniform(-.09,.09); pencil(W2([(x+a*L,y+L),(x,y)]),UP,None,mats=mats,step=.12); x+=pitch
            x+=gap
# ---------- 가로로 놓은 한 자루. 심이 왼쪽
def bar(w,h,x0,x1,y,img=None): pencil(W2([(x0,y),(x1,y)]),UP,img,L=2.3,h=.92,step=.06,er=.3)
def main():
    n,u,smp,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
    if n in SH:
        f,w,h,x,y=SH[n]; setup(w,h,round(w*u),smp); P,z,s0=f(); put(np.asarray(P)+np.array([x,y]),z,np.array(s0)+np.array([x,y]))
    elif n=='crowdw': w,h=60,18.4; setup(w,h,round(w*u),smp,kd=200); crowd(w,h,[(1.5,[4,3,4,4,3,4,4,3,4,3,4])],1.24,.68,15.2)
    elif n=='crowdt': w,h=26.6,20.4; setup(w,h,round(w*u),smp,kd=200); crowd(w,h,[(11.4,[4,3,3,4,3,3],.594),(1.4,[4,4,4,4,4],.6925)],1.1,0,7.9)
    elif n=='bar': import penlib; penlib.GA=1; w,h=20,4; setup(w,h,round(w*u),smp,kd=200); bar(w,h,1.5,17.5,2.2)
    t=time.time(); render(out); print(n,'초',round(time.time()-t,1))
if __name__=='__main__': main()
