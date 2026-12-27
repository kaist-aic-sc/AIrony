# 구운 그림을 사이트에 쓰는 파일로 만든다. 그림마다 큰 것과 작은 것(-s), 휴대폰용 하나는 중간 것(-m)도, 형식은 avif 와 webp
import sys, os, numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); F='fin/'; O=os.environ.get('OUT') or HERE+'/../../../img'; O=os.path.normpath(O)+'/'; only=sys.argv[1:]
def fade(im,m): # 그림자가 가장자리에서 끊기지 않게 바깥쪽을 천천히 없앤다. m 은 왼, 위, 오른, 아래의 폭(비율)
    a=np.asarray(im).astype(np.float32)/255; h,w=a.shape[:2]; s=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1)); x=(np.arange(w)+.5)/w; y=(np.arange(h)+.5)/h; l,t,r,b=m; f=s(np.minimum(x/l,(1-x)/r))[None]*s(np.minimum(y/t,(1-y)/b))[:,None]; al=a[...,3]; body=np.clip((al-.86)/.1,0,1); a[...,3]=al*(body+(1-body)*f); a[...,:3]*=(al>.004)[...,None]; return Image.fromarray((a*255+.5).astype('uint8'),'RGBA')
def small(im,w): # 투명한 가장자리가 어두워지지 않게 곱해서 줄인다
    if w>=im.width: return im
    a=np.asarray(im).astype(np.float32)/255; a[...,:3]*=a[...,3:]; h=round(im.height*w/im.width); c=np.dstack([np.asarray(Image.fromarray(a[...,k],'F').resize((w,h),Image.LANCZOS)) for k in range(4)]); al=np.clip(c[...,3:],1e-5,1); c=np.dstack([np.clip(c[...,:3]/al,0,1),np.clip(c[...,3:],0,1)]); return Image.fromarray((c*255+.5).astype('uint8'),'RGBA')
def out(im,name,ws,qa=58,qw=80,ss='4:2:0'):
    for i,w in enumerate(ws):
        k=small(im,w); n=O+name+('','-s','-m')[i]; k.save(n+'.avif',quality=qa,speed=4,subsampling=ss); k.save(n+'.webp',quality=qw,method=6,alpha_quality=90); print(name,k.size,os.path.getsize(n+'.avif')//1024,'/',os.path.getsize(n+'.webp')//1024,'KB')
def warm(im): # 노란 바탕에서 검은 그림자가 탁한 초록빛이 되지 않게, 그림자에 갈색을 섞고 조금 옅게 한다. c 는 화소마다 연필이 덮은 몫(shade.py 와 같은 셈)
    from scipy.ndimage import maximum_filter
    a=np.asarray(im).astype(np.float32)/255; al=a[...,3]; mx=a[...,:3].max(2); m=maximum_filter(np.where(al>.985,mx,0),7); c=np.where(m>0,al*np.clip(mx/np.maximum(m*.92,1e-3),0,1),0); c=np.where(al>.985,al,c); s=(al-c)*.86; o=c+s
    a[...,:3]=(a[...,:3]*al[...,None]+np.array([.25,.115,0],np.float32)*s[...,None])/np.maximum(o,1e-4)[...,None]; a[...,3]=o; return Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'),'RGBA')
def go(n): return (not only or n in only) and os.path.exists(F+n+'.png')
L=lambda n: Image.open(F+n+'.png').convert('RGBA')
if __name__!='__main__': only=['-']
if go('hoop'):
    from shade import shade; im=L('hoop'); out(Image.fromarray((shade(np.asarray(im).astype(np.float32)/255,(-2.8,17,8.2,-6.6))*255+.5).astype('uint8'),'RGBA'),'hoop',(2200,1100))
if go('crumbs'): out(fade(L('crumbs'),(.03,.03,.03,.03)),'crumbs',(760,))
for n in ('d2','d3','d4'):
    if go(n): out(fade(L(n),(.05,.05,.05,.05)),n,(L(n).width,))
if go('bar'): os.system(f'"{sys.executable}" "{HERE}/slice.py" {F}bar.png 150 {F}pen.png'); out(L('pen'),'pen',(L('pen').width,),70,86)
if go('crowdw'): out(warm(L('crowdw')),'crowdw',(2700,1440))
if go('crowdt'): out(warm(L('crowdt')),'crowdt',(1170,))
if go('word'): out(L('word'),'word',(1140,620),62,82)
if go('full'): out(L('full'),'full',(1140,620),62,82); Image.open(F+'map.png').save(O+'map.webp',lossless=True,quality=100,method=6); print('map',os.path.getsize(O+'map.webp')//1024,'KB')
if go('rule'): out(L('rule'),'rule',(2800,),60,80)
if go('rubw'): out(fade(L('rubw'),(1e-6,1e-6,.05,1e-6)),'rubw',(2300,1160),44,62,'4:4:4')
if go('rubt'): out(fade(L('rubt'),(1e-6,1e-6,.05,.04)),'rubt',(1400,740,1040),44,62,'4:4:4')
if go('team'): L('team').save(O+'team.webp',quality=80,method=6,alpha_quality=90)
