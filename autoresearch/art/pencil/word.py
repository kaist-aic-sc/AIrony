# '문제' 획. 왼쪽 위가 (0,0). 단위는 글씨 높이 1
import subprocess, numpy as np, sys
from PIL import Image
MUN=[[(.17,.01),(.13,.19),(.16,.38)],[(.09,.05),(.5,.02),(.89,.035),(.87,.2),(.83,.39)],[(.12,.365),(.5,.36),(.9,.34)],[(-.03,.59),(.5,.56),(1.03,.54)],[(.54,.56),(.5,.78)],[(.17,.74),(.14,.87),(.18,.975),(.45,.985),(.95,.95)]]
JE=[[(-.02,.11),(.25,.09),(.5,.075)],[(.27,.09),(.23,.36),(.12,.63),(-.04,.87)],[(.21,.45),(.35,.66),(.53,.81)],[(.42,.43),(.66,.41)],[(.69,.02),(.675,.5),(.69,.94)],[(1,-.03),(1.015,.5),(1,1.02)]]
def strokes():
    a=[[(x*.66+.06,y) for x,y in s] for s in MUN]+[[(x*.70+.84,y) for x,y in s] for s in JE]; return a
if __name__=='__main__':
    Z=int(sys.argv[1]); PW=float(sys.argv[2]); out=sys.argv[3]; m=.14; S=strokes(); W,H=1.62+2*m,1.04+2*m
    open(out+'.txt','w').write('\n'.join(f"{len(s)} "+' '.join(f'{x+m:.4f} {y+m:.4f}' for x,y in s) for s in S))
    w,h=int(W*Z),int(H*Z); print(subprocess.run(['./graphite',out+'.txt',str(w),str(h),str(Z),str(PW),'5',out+'.f32'],capture_output=True,text=True))
    d=np.fromfile(out+'.f32',np.float32).reshape(2,h,w); a=d[0]; col=np.array([30,30,34],np.float32)+np.clip(a-.75,0,1)[...,None]*70
    im=np.dstack([np.broadcast_to(col,(h,w,3)),a*255]).clip(0,255).astype('uint8'); Image.fromarray(im,'RGBA').save(out); np.save(''+out.split('/')[-1]+'_t.npy',d[1]); print(w,h,a.max(),a.mean())
