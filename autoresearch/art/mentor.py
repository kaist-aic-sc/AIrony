# 바닥을 정확한 흰색(#fff)으로 맞추고 webp 로 저장한다: mentor.py <출력 폴더>   (men.ppm.f32, men.ppm.a32, floor.ppm.f32 가 있는 폴더에서 돌린다)
import sys,numpy as np
from PIL import Image
OBJ=.84   # 인형은 바닥만큼 밝히지 않는다. 그래야 노랑과 파랑이 페이지 색에 가깝다
W,H=1040,500; lin=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4); enc=lambda x: np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
ss=lambda t: (lambda u: u*u*(3-2*u))(np.clip(t,0,1))
a=np.fromfile('men.ppm.f32',np.float32).reshape(H,W,3); m=np.fromfile('men.ppm.a32',np.float32).reshape(H,W); e=np.fromfile('floor.ppm.f32',np.float32).reshape(50,104,3)
e=np.stack([np.asarray(Image.fromarray(e[...,k]).resize((W,H),Image.BICUBIC)) for k in range(3)],-1)
y=lin(a)/lin(e)                                                    # 빈 바닥으로 나누면 바닥은 1, 그림자는 1보다 작다
yy,xx=np.mgrid[0:H,0:W]; f=ss(xx/70)*ss((W-1-xx)/150)*ss(yy/50)*ss((H-1-yy)/34)   # 가장자리로 갈수록 그림자를 지운다
s=np.clip(1-y,0,1).max(-1); s=s*ss((s-.02)/.10)                    # 옅은 얼룩은 지우고 그림자만 남긴다
k=np.where(m>.5,1,f)[...,None]; sh=1-(1-np.clip(y,0,1))*(s/np.maximum(np.clip(1-y,0,1).max(-1),1e-6))[...,None]
y=np.where((m>.003)[...,None],np.clip(lin(a)*OBJ,0,1)*m[...,None]+(1-m[...,None])*(1-(1-np.clip(y,0,1))*f[...,None]),1-(1-sh)*f[...,None])
o=(np.clip(enc(y),0,1)*255+.5).astype('uint8'); o[(o.min(-1)>251)&(m<.003)]=255
im=Image.fromarray(o); im.save(f'{sys.argv[1]}/mentor.webp',quality=86,method=6); import os; print(os.path.getsize(f'{sys.argv[1]}/mentor.webp')//1024,'KB',[im.getpixel(p) for p in ((2,2),(W-3,2),(2,H-3),(W-3,H-3))])
