# 구운 장면을 묶음 파일로: python bin.py [품질]
import sys, os, json, struct, io; sys.path.insert(0,'.'); import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from anim import *
from pack import small, O
Q=int(sys.argv[1]) if len(sys.argv)>1 else 46; BOX=(-2.2,16.,6.7,-6.9)
from shade import shade
def bleed(im): # 투명한 자리를 가까운 색으로 채운다. 윤곽에서 색이 갑자기 바뀌지 않아 파일이 30% 가까이 작아지고 가장자리도 깨끗하다
    a=np.asarray(im).astype(np.float32)/255; al=a[...,3:]; w=np.clip((al-.01)/.05,0,1); L=[(a[...,:3]*w,w)]
    while min(L[-1][0].shape[:2])>2:
        c,m=L[-1]; h,v=(c.shape[0]+1)//2,(c.shape[1]+1)//2; half=lambda x: np.pad(x,((0,2*h-x.shape[0]),(0,2*v-x.shape[1]),(0,0))).reshape(h,2,v,2,-1).sum((1,3)); C,M=half(c),half(m); L.append((C/np.maximum(M,1),np.minimum(M,1)))
    c,m=L[-1]; f=c/np.maximum(m,1e-6)
    for c,m in L[-2::-1]: f=c+(1-m)*np.dstack([np.asarray(Image.fromarray(f[...,i],'F').resize((c.shape[1],c.shape[0]),Image.BILINEAR)) for i in range(3)])
    return Image.fromarray((np.dstack([np.clip(f,0,1),al])*255+.5).astype('uint8'),'RGBA')
def one(f):
    im=Image.open(f'fr/{f:03d}.png').convert('RGBA'); a=shade(np.asarray(im).astype(np.float32)/255,BOX); im=Image.fromarray((a*255+.5).astype('uint8'),'RGBA'); o=[]
    for w,q in ((1240,Q),(940,Q-10)): b=io.BytesIO(); bleed(small(im,w)).save(b,'AVIF',quality=q,speed=5); o.append(b.getvalue())
    return o
have=[f for f in range(N) if os.path.exists(f'fr/{f:03d}.png')]; near=lambda f: min(have,key=lambda k:abs(k-f)); R=dict(zip(have,ProcessPoolExecutor(os.cpu_count()).map(one,have)))
hx0,hx1=-.12*K,1.72*K   # 손을 대는 자리(글씨 단위 -0.12 ~ 1.72)
ex=[(float(pose(f)['E'][0])-hx0)/(hx1-hx0) for f in range(NE)]; ex=list(np.maximum.accumulate(ex).round(4))
for i,n in enumerate(('play','play-s')):
    D=[R[near(f)][i] for f in range(N)]; at=[0]
    for d in D: at.append(at[-1]+len(d))
    H=json.dumps(dict(fps=24,erase=NE,state=[[k,round(float(v),4)] for k,v in map(state,range(N))],x=ex,at=at),separators=(',',':')).encode(); open(O+n+'.bin','wb').write(struct.pack('<I',len(H))+H+b''.join(D)); print(n,len(D),'장',round(os.path.getsize(O+n+'.bin')/1024),'KB','한 장',at[-1]//N,'B')
