# 왕 그림을 웹에 올릴 파일로 묶는다: king.py <출력 폴더>   (render.sh 가 부른다)
#   king.webp, king-fix.webp  첫 화면(노란 바탕, 흔드는 손은 뺌)   king-s.webp, king-s-fix.webp  휴대폰(투명)
#   hand.webp, hand-s.webp    흔드는 손 다섯 장을 가로로 이은 띠. 자리(%)는 hand.json 에 적는다
import sys,os,json,numpy as np
from PIL import Image
out=sys.argv[1]; Y=np.array([0xff,0xd6,0x0a],np.float32)/255; OBJ=.72
rd=lambda f,W,H: np.fromfile(f+'.ppm.f32',np.float32).reshape(H,W,3); ra=lambda f,W,H: np.fromfile(f+'.ppm.a32',np.float32).reshape(H,W)
lin=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4); enc=lambda x: np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def blur(a,s):
    r=int(3*s); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    for ax in (0,1): a=np.apply_along_axis(lambda v: np.convolve(np.pad(v,r,mode='reflect',reflect_type='odd'),k,'valid'),ax,a)
    return a.astype(np.float32)
# 다시 그린 네모를 가장자리만 부드럽게 섞어 붙인다
def patch(a,b,box,f=18):
    H,W=a.shape[:2]; x0,y0,x1,y1=[int(np.ceil(v*n)) for v,n in zip(box,(W,H,W,H))]; m=np.zeros((H,W),np.float32); yy,xx=np.mgrid[y0:y1,x0:x1]
    d=np.full(yy.shape,1e9)
    if x0>0: d=np.minimum(d,xx-x0-7)
    if x1<W: d=np.minimum(d,x1-8-xx)
    if y0>0: d=np.minimum(d,yy-y0-7)
    if y1<H: d=np.minimum(d,y1-8-yy)
    m[y0:y1,x0:x1]=np.clip(d/f,0,1); return m
mix=lambda a,b,m: a*(1-m[...,None])+b*m[...,None] if a.ndim==3 else a*(1-m)+b*m
u8=lambda a: (np.clip(a,0,1)*255+.5).astype('uint8')
def gain(W,H):
    e=np.fromfile('we.ppm.f32',np.float32).reshape(96,160,3); e=np.stack([np.asarray(Image.fromarray(blur(e[...,k],3)).resize((W,H),Image.BICUBIC)) for k in range(3)],-1)
    lt=lin(Y); return lt,lin(e),(lt[0]/lin(e)[...,0])[...,None]
ss=lambda t: (lambda u: u*u*(3-2*u))(np.clip(t,0,1))
def soft(a,s): return blur(a.astype(np.float32),s)
def flat(a,m,name):
    # 벽 그림자는 배경의 밝기 비율(S)로 따로 떼어, 오른쪽과 위에서 천천히 사라지게 한 다음 인물 뒤에 다시 깐다
    H,W=a.shape[:2]; lt,le,g=gain(W,H); x=lin(a)*g; bg=le*g; m=np.clip(m,0,1); S=(x.mean(-1)/bg.mean(-1)).clip(0,1.05); w=(m<.004).astype(np.float32)
    w=np.minimum(w,(soft(w,2)>.985)); T=soft(S*w,2.2)/np.maximum(soft(w,2.2),1e-4); big=soft(S*w,14)/np.maximum(soft(w,14),1e-4); k=ss(soft(w,2.2)/.5); T=T*k+big*(1-k); T=T/np.percentile(T[:200,:200],50)
    yy,xx=np.mgrid[0:H,0:W]; f=ss((W-1-xx)/300)*ss(xx/90)*ss(yy/90); s=(1-np.minimum(T,1))*f; s=s*ss((s-.014)/.075); T=1-s; wall=lt[None,None]*T[...,None]
    M=m[...,None]; obj=x-(1-M)*bg*big[...,None]; y=np.where(M>.003,np.clip(obj,0,None)*OBJ+(1-M)*wall,wall)
    y=u8(enc(np.clip(y,0,1))); y[(T>.996)&(m<.003)]=(Y*255+.5).astype('uint8')
    Image.fromarray(y).save(f'{out}/{name}.webp',quality=88,method=6)
def cut(a,al,name,size=None):
    im=Image.fromarray(np.dstack([u8(a),u8(al)]),'RGBA'); im=im.resize((size,size),Image.LANCZOS) if size else im; im.save(f'{out}/{name}.webp',quality=86,method=6)
pos={}
def strip(fs,W,H,name,tone=None,sc=1):
    A=[(rd(f,W,H),ra(f,W,H)) for f in fs]; al=np.max([k[1] for k in A],0); ys,xs=np.where(al>.004); x0,x1,y0,y1=xs.min()-2,xs.max()+3,ys.min()-2,ys.max()+3; x0=max(x0,0)
    w,h=x1-x0,y1-y0; w+=w%2; h+=h%2; S=Image.new('RGBA',(w*len(A),h))
    for i,(a,k) in enumerate(A):
        if tone is not None: a=enc(np.clip(lin(a)*tone,0,1))
        S.paste(Image.fromarray(np.dstack([u8(a),u8(k)])[y0:y0+h,x0:x0+w],'RGBA'),(i*w,0))
    if sc!=1: S=S.resize((round(w*sc)*len(A),round(h*sc)),Image.LANCZOS)
    S.save(f'{out}/{name}.webp',quality=88,method=6); pos[name]={'left%':round(100*x0/W,3),'top%':round(100*y0/H,3),'width%':round(100*w/W,3),'height%':round(100*h/H,3),'px':[int(w),int(h)]}
if os.path.exists('we.ppm.f32'):
    W,H=1120,1288; a,m=rd('w0',W,H),ra('m0',W,H); n,mn=rd('wn',W,H),ra('mn',W,H); b,mb=rd('w1',W,H),ra('m1',W,H); p=patch(a,b,(.56,.30,1,.80)); q=patch(a,n,(0,.33,.27,.70))
    if not os.getenv('KEEP'): a,m=mix(a,n,q),mix(m,mn,q)
    flat(a,m,'king'); a,m=mix(a,b,p),mix(m,mb,p)
    if os.path.exists('wf.ppm.f32'): f=rd('wf',W,H); a=mix(a,f,patch(a,f,(.22,.12,.56,.52))) # 웃는 얼굴
    flat(a,m,'king-fix')
if os.path.exists('vh4.ppm.a32') and not os.getenv('KEEP'): strip([f'vh{i}' for i in range(5)],1120,1288,'hand',gain(1120,1288)[2]*OBJ)
if os.path.exists('pn.ppm.a32') and not os.getenv('KEEP'):
    n,na=rd('pn',540,540),ra('pn',540,540)
    for f,name in (('p0','king-s'),('p1','king-s-fix')): p,pa=rd(f,540,540),ra(f,540,540); m=patch(p,n,(0,.42,.28,.80),8); p,pa=mix(p,n,m),mix(pa,na,m); q=rd('pf',540,540); m=patch(p,q,(.24,.28,.62,.68),8)*(f=='p1'); cut(mix(p,q,m),mix(pa,ra('pf',540,540),m),name)
    strip([f'uh{i}' for i in range(5)],1000,1000,'hand-s',None,.54)
json.dump(pos,open(f'{out}/hand.json','w'),indent=1); print(json.dumps(pos)); print({f:os.path.getsize(f'{out}/{f}')//1024 for f in sorted(os.listdir(out))})
