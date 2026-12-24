# 가장자리를 배경색(검정)으로 녹이고 webp 로 저장한다: crowd.py <출력 폴더>   (render.sh 가 부른다)
import sys,numpy as np
from PIL import Image
for f,W,H,n in (('wide.ppm.f32',2000,640,'team'),('tall.ppm.f32',900,985,'team-s')):
    a=np.fromfile(f,np.float32).reshape(H,W,3); y=np.arange(H)/H; x=np.arange(W)/W
    s=lambda t: np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
    k=np.minimum(s(y/.04),s((1-y)/.13))[:,None]*np.minimum(s(x/.02),s((1-x)/.02))[None,:]
    im=(np.clip(a*k[...,None],0,1)*255+.5).astype('uint8'); im[im.max(-1)<5]=0
    Image.fromarray(im).save(f'{sys.argv[1]}/{n}.webp',quality=86,method=6)
