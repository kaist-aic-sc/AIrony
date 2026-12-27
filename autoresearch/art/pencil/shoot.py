# 움직임의 장면을 굽는다. 연필(크게)과 그림자(작게)를 따로 구워 합친다
# python shoot.py <폴더> <픽셀 너비> <연필 샘플> <그림자 샘플> <장면 번호들 0-9,12 또는 k/n(나눠 맡기)>
import sys, os, time, numpy as np
sys.path.insert(0,'.')
from penlib import *; import penlib; from anim import *; from PIL import Image
D,PX,S1,S2,F=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; os.makedirs(D,exist_ok=True)
BOX=(-2.2,16.,6.7,-6.9); LT=((-2.8+17)/2,(8.2-6.6)/2/SE,0)
def frames_(s):
    if '/' in s: k,n=map(int,s.split('/')); return [f for f in range(N) if f%n==k]
    o=[]
    for a in s.split(','): b=a.split('-'); o+=range(int(b[0]),int(b[-1])+1)
    return o
def shot(f,name,save=True):
    x0,x1,y1,y0=BOX; w,h=x1-x0,y1-y0; tgt=((x0+x1)/2,(y0+y1)/2/SE,0); P,up=curve(pose(f)) if f>=0 else curve(KEY); r=[]
    for k,(px,smp) in enumerate(((PX,S1),(PX//2,S2))):
        reset(); sc=stage(w,h,px,EL,tgt,smp,(-122,62),2700,4.2,22,.85); obs,_=pencil(P,up,'out/ai.png',L=2.3,h=.92); paper=bpy.data.objects['paper']; lo=bpy.data.objects['k']; lo.location=Vector(LT)+(lo.location-Vector(tgt))   # 빛은 멈춘 그림과 같은 자리에
        if k==0: paper.is_shadow_catcher=False; paper.visible_camera=False; sc.cycles.adaptive_threshold=.02
        else:
            sc.cycles.adaptive_threshold=.03
            for o in obs: o.visible_camera=False
        x=os.path.abspath(f'{D}/_{name}{k}.exr'); im=sc.render.image_settings; im.file_format='OPEN_EXR'; im.color_mode='RGBA'; im.color_depth='16'; sc.render.filepath=x; bpy.ops.render.render(write_still=True); r.append(load_exr(x)); os.remove(x)
    a,b=r; A=np.clip(a[...,3],0,1); c=enc(tone(a[...,:3]/np.maximum(A,1e-4)[...,None],1.2,.4,ds=0)); s=np.clip((np.clip(b[...,3],0,1)-.02)/.98,0,1)*.85
    s=np.asarray(Image.fromarray(s.astype(np.float32),'F').resize((a.shape[1],a.shape[0]),Image.BICUBIC)).clip(0,1); al=A+s*(1-A); rgb=c*(A/np.maximum(al,1e-5))[...,None]; im=Image.fromarray((np.dstack([rgb,al]).clip(0,1)*255+.5).astype('uint8'),'RGBA'); im.save(f'{D}/{name}.png'); return im
if __name__=='__main__':
    for f in frames_(F):
        n=f'{f:03d}'
        if os.path.exists(f'{D}/{n}.png'): continue
        t=time.time(); shot(f,n); print(n,'초',round(time.time()-t,1),flush=True)
