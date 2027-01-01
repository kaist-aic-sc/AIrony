# 종이에 눕힌 연필: 참가자 마흔 자루(crowdw, crowdt)와 심사 배점의 연필(bar). python scenes.py <이름> <1단위 픽셀> <샘플> <출력.png>
import sys; sys.path.insert(0,'.'); from flat import *
# ---------- 마흔 자루: 네 자루씩 열 묶음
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
    if n=='crowdw': w,h=60,18.4; setup(w,h,round(w*u),smp,kd=200); crowd(w,h,[(1.5,[4]*10)],1.24,.7556,15.2)
    elif n=='crowdt': w,h=26.6,20.4; setup(w,h,round(w*u),smp,kd=200); crowd(w,h,[(11.4,[4]*5),(1.4,[4]*5)],1.1,.6925,7.9)
    elif n=='bar': import penlib; penlib.GA=1; w,h=20,4; setup(w,h,round(w*u),smp,kd=200); bar(w,h,1.5,17.5,2.2)
    t=time.time(); render(out); print(n,'초',round(time.time()-t,1))
if __name__=='__main__': main()
