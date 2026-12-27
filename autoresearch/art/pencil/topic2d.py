# 주제 예시: 손글씨를 지운 자국과 함께 그리고, 구운 연필을 얹는다. python topic2d.py <1|2|3> <구운 연필.png> <출력.png>
import sys; sys.path.insert(0,'.'); from hand import *; from topics import BX,H
from PIL import ImageFilter
TX={1:('엄마, 나야',4,[]),2:('제가 직접 썼습니다',5,[]),3:('2+2=5',6,[('4',4.12,7)])}
# 지우는 길: 글씨 높이 단위. (점들, 지우개 반지름)
RUB={1:([(2.34,.12),(2.44,.80),(2.54,.10),(2.62,.86),(2.72,.05),(2.80,.58)],.14),
     2:([(1.96,.05),(2.08,.95),(2.22,.0),(2.38,1.0),(2.52,.0),(2.64,1.02),(2.78,.05),(2.92,.95),(3.02,.05),(3.12,.60)],.15),
     3:([(3.08,.02),(3.54,.0),(3.10,.17),(3.60,.17),(3.12,.34),(3.36,.44)],.13)}
def along(P,n=1500):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; s=np.linspace(0,d[-1],n); return np.stack([np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1])],1)
def rubbed(im,Z,m,P,R,seed=3):
    W_,H_=im.size; rs=np.random.RandomState(seed); nz=lambda k: np.asarray(Image.fromarray((rs.rand(H_//k+2,W_//k+2)*255).astype('uint8')).resize((W_,H_),Image.BICUBIC)).astype(np.float32)/255
    k=Z/600; n1=nz(max(3,round(14*k)))*.65+nz(max(4,round(34*k)))*.35; G_=np.clip(.42+.20*(nz(round(60*k))-.5)+.12*(nz(max(3,round(9*k)))-.5),.28,.58); yy,xx=np.mgrid[0:H_,0:W_].astype(np.float32); D=np.full((H_,W_),9.,np.float32); R0=R*Z
    for x,y in along(P): 
        cx,cy=(x+m)*Z,(y+m)*Z; r=int(R0*1.4); a,b,c,d=max(0,int(cx-r)),min(W_,int(cx+r)),max(0,int(cy-r)),min(H_,int(cy+r)); q=np.hypot(xx[c:d,a:b]-cx,yy[c:d,a:b]-cy)/R0; D[c:d,a:b]=np.minimum(D[c:d,a:b],q)
    K=np.clip((1.02+(n1-.5)*.42-D)/.16,0,1); K=K*K*(3-2*K); A=np.asarray(im).astype(np.float32); A[...,3]*=1-K*(1-G_)
    # 문지른 자리에 흑연이 옅게 번진다
    hz=np.asarray(Image.fromarray((K*255).astype('uint8')).filter(ImageFilter.GaussianBlur(R0*.35))).astype(np.float32)/255*(.055+.05*(nz(round(60*k))-.5)); a=A[...,3]/255; o=a+hz*(1-a); A[...,3]=o*255; return Image.fromarray(A.clip(0,255).astype('uint8'),'RGBA')
def text(n,u,m=.3):
    t,s,extra=TX[n]; Z=round(u*H); S_,w=word(t,.16,s)
    for c,x,sd in extra: Q,_=word(c,.16,sd); S_=S_+[[(a+x,b) for a,b in q] for q in Q]; w=max(w,x+W[c])
    im,_=draw(S_,w,1.02,Z,.115,f'out/_t{n}.png',m=m); P,R=RUB[n]; return rubbed(im,Z,m,P,R,n),Z,m
if __name__=='__main__':
    n=int(sys.argv[1]); p=Image.open(sys.argv[2]).convert('RGBA'); x0,x1,y1,y0=BX; u=p.width/(x1-x0); t,Z,m=text(n,u); c=Image.new('RGBA',p.size,(30,30,34,0)); c.paste(t,(round(-x0*u-m*Z),round(y1*u-m*Z))); o=Image.alpha_composite(c,p); o.save(sys.argv[3]); print(n,o.size,'글씨 높이',Z)
