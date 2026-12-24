# 바탕을 정확한 한 가지 색으로 고르고 webp 로 저장한다: topics.py 크기 장면...   (render.sh 가 부른다)
import sys, numpy as np
from PIL import Image
def blur(a,s):
    r=int(3*s); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    for ax in (0,1): a=np.apply_along_axis(lambda v: np.convolve(np.pad(v,r,mode='reflect',reflect_type='odd'),k,'valid'),ax,a)
    return a.astype(np.float32)
W,N=map(int,sys.argv[1].split('x')); names={4:'mask',3:'pens',1:'five',8:'fix-mask',9:'fix-pens',10:'fix-five'}
lin=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4); enc=lambda x: np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def load(f,w,h): return np.fromfile(f,np.float32).reshape(h,w,3)
for s in map(int,sys.argv[2:]):
    a=load(f'b{s}.ppm.f32',W,N); e=load(f'e{s}.ppm.f32',160,96)
    e=np.stack([np.asarray(Image.fromarray(blur(e[...,k],3)).resize((W,N),Image.BICUBIC)) for k in range(3)],-1)
    T=np.array([0xff,0xd6,0x0a] if s<8 else [0x0b,0x57,0xd0],np.float32)/255; k=0 if s<8 else 2
    la,le,lt=lin(a),lin(e),lin(T)
    gain=(lt[k]/le[...,k])[...,None]            # 밝기 얼룩만 없애는 한 값
    x=la*gain; bg=le*gain; d=np.clip(1-np.abs(enc(x)-enc(bg)).max(-1)/.30,0,1)[...,None]  # 바탕에 가까울수록 색까지 맞춘다
    x=x+(lt-bg)*d*(x.sum(-1,keepdims=True)/bg.sum(-1,keepdims=True)).clip(0,1)
    y=enc(np.clip(x,0,1)); w=np.clip(1-(np.abs(y-T).max(-1)-.008)/.014,0,1)[...,None]; y=y*(1-w)+T*w   # 미세한 차이는 정확한 색으로
    im=Image.fromarray((np.clip(y,0,1)*255+.5).astype('uint8')); im.save(f'c{s}.png'); im.save(names[s]+'.webp',quality=88,method=6); print(s,names[s],[tuple(im.getpixel(p)) for p in((3,3),(W-4,3),(3,N-4),(W-4,N-4))])
