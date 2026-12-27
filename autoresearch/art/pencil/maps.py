# 글씨가 지워지는 때(E), 써지는 때(T), 지우고 남는 자국(G)을 작은 그림 하나에 담는다. 멈춘 그림(word.png)도 같은 셈으로 만든다
import sys; sys.path.insert(0,'.'); import numpy as np
from PIL import Image, ImageFilter
from anim import *
Z,m=600,.14; full=Image.open('out/wb.png').convert('RGBA'); W,H=full.size; A=np.asarray(full).astype(np.float32); T=np.load('wb.png_t.npy'); rs=np.random.RandomState(3)
nz=lambda k: np.asarray(Image.fromarray((rs.rand(H//k+2,W//k+2)*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
n1=nz(14)*.65+nz(34)*.35; G=np.clip(.03+.16*(nz(60)-.25)+.05*(nz(9)-.5),.0,.16)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); R0=65.
E=np.full((H,W),9.,np.float32); D=np.full((H,W),9.,np.float32)
def sweep(P,n,a,b,R0=65.):
    global E
    for i in range(n+1):
        u=i/n; x,y=along(P,u); cx,cy=(x+m)*Z,(y+m)*Z; r=int(R0*1.4); x0,x1,y0,y1=max(0,int(cx-r)),min(W,int(cx+r)),max(0,int(cy-r)),min(H,int(cy+r)); d=np.hypot(xx[y0:y1,x0:x1]-cx,yy[y0:y1,x0:x1]-cy)/R0+(n1[y0:y1,x0:x1]-.5)*.42
        s=E[y0:y1,x0:x1]; k=(d<1)&(s>8); s[k]=a+(b-a)*u
sweep(Z0,700,-1.,0.,56.); sweep(Z1,2600,0.,1.,78.); left=(E>8)&(A[...,3]>40); print('지우개가 닿지 않은 글씨',round(100*left.sum()/(A[...,3]>40).sum(),2),'%'); from scipy.ndimage import distance_transform_edt as edt; ix=edt(E>8,return_indices=True)[1]; E=E[ix[0],ix[1]]
# 멈춘 그림: 가장자리를 살짝 부드럽게
K=np.asarray(Image.fromarray(((E<0)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(8))).astype(np.float32)/255; K=np.clip((K-.5)*1.25+.5,0,1); o=A.copy(); o[...,3]*=1-K*(1-G); Image.fromarray(o.astype('uint8'),'RGBA').save('fin/word.png'); full.save('fin/full.png')
# 작은 그림(1/4). 자리마다 가장 이른 값을 대표로
q=4; h,w=H//q,W//q; blk=lambda a,f: f(a[:h*q,:w*q].reshape(h,q,w,q),axis=(1,3)); e=blk(E,np.median); t=blk(np.where(T>1.5,1.,T),np.min); g=blk(G,np.mean)
# 획이 없는 곳의 '써지는 때'는 가까운 획의 값으로 채운다(가장자리가 늦게 나타나지 않게)
has=blk((T<1.5).astype(np.float32),np.max)>0; ix=edt(~has,return_indices=True)[1]; t=t[ix[0],ix[1]]
im=np.dstack([np.clip((e+1)/2,0,1),np.clip(t,0,1),np.clip(g/.2,0,1)]); Image.fromarray((im*255+.5).astype('uint8'),'RGB').save('fin/map.png'); print(im.shape)
