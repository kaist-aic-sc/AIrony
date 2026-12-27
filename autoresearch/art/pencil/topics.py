# 주제 예시 세 줄: AI 연필이 쓴 거짓말을 그 연필의 지우개가 지운다. 자리는 연필 굵기(u) 단위, 글씨 왼쪽 위가 (0,0)
# python topics.py <1|2|3> <1u 픽셀> <샘플> <출력.png>
import sys; sys.path.insert(0,'.'); from hoop import *
se,ce=math.sin(math.radians(52)),math.cos(math.radians(52))
H=4.1   # 글씨 높이
BX=(-1.6,34.0,8.2,-6.2)   # 왼, 오른, 위, 아래
g0=lambda **k: type('G',(),{**A,**k})()
def lean(E,d,L): d=np.asarray(d,float); d/=np.linalg.norm(d); e=np.array([E[0],E[1]/se,0.]); return np.stack([e+d*L*(1-t) for t in np.linspace(0,1,200)]),(0,-ce,se)
SC={
 1:(lambda: lean((2.80*H,-.58*H),(.80,.12,.60),17.5),[(10.0,-.7,.24),(13.2,-3.9,.28),(11.6,-4.2,.2),(10.0,-3.2,.22),(14.0,-3.2,.17)]),
 2:(lambda: path(g0(T=(7.27*H,-.50*H),E=(3.12*H,-.60*H),len=31.,dt=(.26,0,1),de=(.10,0,1),kt=.92)),[(11.0,-.6,.26),(13.4,-4.3,.28),(11.8,-4.3,.2),(9.8,-3.3,.22),(14.2,-3.6,.17),(8.7,-4.2,.18)]),
 3:(lambda: path(g0(T=(4.60*H,-1.06*H),E=(3.36*H,-.44*H),len=20.,dt=(.46,0,1),de=(-.10,0,1),kt=1.0)),[(12.6,-.5,.24),(15.0,-3.5,.28),(13.8,-3.1,.2),(12.2,-2.3,.2)]),
}
if __name__=='__main__':
    n,u,smp,out=int(sys.argv[1]),float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; x0,x1,y1,y0=BX; w,h=x1-x0,y1-y0; reset(); P,up=SC[n][0]()
    sc=stage(w,h,round(w*u),52,((x0+x1)/2,(y0+y1)/2/se,0),smp,(-122,60),2700,4.2,22,.85); rs=np.random.RandomState(8+n); M=crumbmats()
    for x,y,s in SC[n][1]: crumb(rs,x,y,s,M,g0())
    pencil(P,up,'out/ai.png',L=2.3,h=.92); t=time.time(); render(out); print(n,'초',round(time.time()-t,1))
