# 로봇 그림을 웹에 올릴 파일로 묶는다: robot.py <출력 폴더>   (render.sh 가 부른다)
#   robot.webp, robot-s.webp          첫 화면(코는 뺌). -s 는 휴대폰용이고 바탕이 투명하며 왼쪽을 본다
#   robot-fix.webp, robot-s-fix.webp  들켜서 민망한 얼굴. 위 그림에 얹는 조각이다
#   robot-bye.webp, robot-s-bye.webp  마지막 구역. 코가 짧고 왼쪽을 본다
#   nose.webp, nose-s.webp            늘어나는 코. 눕혀서 담고, 자리(%)와 기울기는 nose.json 에 적는다
import sys,os,json,math,numpy as np
from PIL import Image,ImageFilter
out=sys.argv[1]; os.makedirs(out,exist_ok=True); Y=np.array([0xff,0xd6,0x0a],np.float32)/255; OBJ=.72
rd=lambda f,W,H: np.fromfile(f+'.ppm.f32',np.float32).reshape(H,W,3); ra=lambda f,W,H: np.fromfile(f+'.ppm.a32',np.float32).reshape(H,W)
lin=lambda s: np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4); enc=lambda x: np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
np.seterr(invalid='ignore')
def blur(a,s):
    r=int(3*s); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    for ax in (0,1): a=np.apply_along_axis(lambda v: np.convolve(np.pad(v,r,mode='reflect',reflect_type='odd'),k,'valid'),ax,a)
    return a.astype(np.float32)
# 다시 그린 네모를 가장자리만 부드럽게 섞어 붙인다
def patch(a,b,box,f=18):
    H,W=a.shape[:2]; x0,y0,x1,y1=[int(np.ceil(v*n)) for v,n in zip(box,(W,H,W,H))]; m=np.zeros((H,W),np.float32); yy,xx=np.mgrid[y0:y1,x0:x1]
    d=np.minimum(np.minimum(xx-x0-7,x1-8-xx),np.minimum(yy-y0-7,y1-8-yy)); m[y0:y1,x0:x1]=np.clip(d/f,0,1); return a*(1-m[...,None])+b*m[...,None]
u8=lambda a: (np.clip(a,0,1)*255+.5).astype('uint8'); ss=lambda t: (lambda u: u*u*(3-2*u))(np.clip(t,0,1)); soft=lambda a,s: blur(a.astype(np.float32),s)
def gain(W,H,f='we'):
    e=np.fromfile(f+'.ppm.f32',np.float32).reshape(-1,160,3); e=np.stack([np.asarray(Image.fromarray(blur(e[...,k],3)).resize((W,H),Image.BICUBIC)) for k in range(3)],-1)
    lt=lin(Y); return lt,lin(e),(lt[0]/lin(e)[...,0])[...,None]
def flat(a,m,name,wall='we',mir=False):
    # 벽 그림자는 배경의 밝기 비율(S)로 따로 떼어, 가장자리로 갈수록 천천히 사라지게 한 다음 로봇 뒤에 다시 깐다
    H,W=a.shape[:2]; lt,le,g=gain(W,H,wall); x=lin(a)*g; bg=le*g; m=np.clip(m,0,1); S=(x.mean(-1)/bg.mean(-1)).clip(0,1.05); w=(m<.004).astype(np.float32)
    w=np.minimum(w,(soft(w,2)>.985)); T=soft(S*w,2.2)/np.maximum(soft(w,2.2),1e-4); big=(soft(S*w,14)+.02*soft(S*w,60)/np.maximum(soft(w,60),1e-4))/(soft(w,14)+.02); # 손과 어깨 사이의 작은 틈은 둘레의 벽 색으로 채운다
    k=ss(soft(w,2.2)/.5); T=T*k+big*(1-k); c=T[:200,-200:] if mir else T[:200,:200]; T=T/np.percentile(c,50)
    yy,xx=np.mgrid[0:H,0:W]; X=W-1-xx if mir else xx; f=ss((W-1-X)/300)*ss(X/90)*ss(yy/90); s=(1-np.minimum(T,1))*f; s=s*ss((s-.014)/.075); T=1-s; back=lt[None,None]*T[...,None]
    M=m[...,None]; obj=x-(1-M)*bg*big[...,None]; y=np.where(M>.003,np.clip(obj,0,None)*OBJ+(1-M)*back,back)
    y=u8(enc(np.clip(y,0,1))); y[(T>.996)&(m<.003)]=(Y*255+.5).astype('uint8')
    if name: Image.fromarray(y).save(f'{out}/{name}.webp',quality=88,method=6)
    return y/255
def cut(a,al,name): Image.fromarray(np.dstack([u8(a),u8(al)]),'RGBA').save(f'{out}/{name}.webp',quality=86,method=6)
# 카메라에 비친 자리(그림의 비율). robot.cpp 의 머리 자리와 같은 값을 쓴다
def spot(L,W,H,fov,tay,shx,mir=False,pit=-.1):
    x,y,z=0,-.13,1.02+L; c,s=math.cos(pit),math.sin(pit); y,z=c*y-s*z,s*y+c*z; c,s=math.cos(.78),math.sin(.78); x,z=c*x+s*z,-s*x+c*z; d=(x-.3,y+.3-.2,z+.1-13)
    f=(0,tay-.2,-13); n=math.hypot(*f); f=[v/n for v in f]; q=sum(a*b for a,b in zip(d,f)); X=d[0]/q; V=(d[1]*-f[2]+d[2]*f[1])/q
    if mir: X=-X
    return (X/(fov*W/H)+1+shx)/2*W,(1-V/fov)/2*H
pos=json.load(open(f'{out}/nose.json')) if os.path.exists(f'{out}/nose.json') else {}; only=set(sys.argv[2:]); do=lambda n,f: (not only or n in only) and os.path.exists(f+'.ppm.f32')  # 이름을 더 적으면 그것만 다시 묶는다
def rimless(a,k,e=4):
    # 가장자리에 비친 회색 테를 바로 안쪽 색으로 덮는다. 파란 칸 위에서는 이 테가 하얗게 드러난다
    m=np.asarray(Image.fromarray(((k>.995)*255).astype('uint8')).filter(ImageFilter.MinFilter(2*e+1)))>0; w=soft(m,e*.8); f=np.stack([soft(a[...,i]*m,e*.8) for i in range(3)],-1)/np.maximum(w,1e-5)[...,None]
    return np.where((m|(w<1e-4))[...,None],a,f)
def nose(f,W,H,BW,BH,cam,name,mir=False,tone=None,pit=-.1,rim=True):
    # 축이 가로가 되게 돌려 담는다. 왼쪽을 보는 것은 뒤집어 담고 화면에서 다시 뒤집는다
    a,k=rd(f,W,H),ra(f,W,H); r=spot(0,BW,BH,*cam,mir,pit); t=spot(3,BW,BH,*cam,mir,pit); off=W-BW if mir else 0
    if tone is not None: a=enc(np.clip(lin(a)*tone,0,1))
    if not rim: a=rimless(a,k)
    im=Image.fromarray(np.dstack([u8(a),u8(k)]),'RGBA'); cx,cy=r[0]+off,r[1]
    if mir: im=im.transpose(Image.FLIP_LEFT_RIGHT); cx=W-cx; dx=r[0]-t[0]
    else: dx=t[0]-r[0]
    ang=math.degrees(math.atan2(t[1]-r[1],dx)); im=im.crop((0,0,im.width+240,im.height)); im=im.rotate(ang,Image.BICUBIC,center=(cx,cy)); al=np.asarray(im)[...,3]; ys,xs=np.where(al>8); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min()-1,ys.max()+2
    im=im.crop((x0,y0,x1,y1)); im.save(f'{out}/{name}.webp',quality=90,method=6); w,h=x1-x0,y1-y0; col=lambda x: int((np.asarray(im)[:,x,3]>127).sum())
    pos[name]={'px':[int(w),int(h)],'left%':round(100*(r[0]-(cx-x0))/BW,3),'top%':round(100*(r[1]-(cy-y0))/BH,3),'width%':round(100*w/BW,3),'height%':round(100*h/BH,3),'기울기':round(-ang if mir else ang,2),'축x%':round(100*(cx-x0)/w,2),'축y%':round(100*(cy-y0)/h,2),'굵기 뿌리/끝':[col(int(cx-x0)+12),col(w-col(w-40)//2)]}
def change(a,b,al,name,W,H,thr=.02):
    # 표정이 달라진 곳만 따로 담아 원래 그림 위에 얹는다. 가장자리는 서서히 투명해진다
    d=np.abs(b-a).max(-1)>thr; d=soft(d,1.2)>.35; m=np.clip(soft(soft(d,5)>.02,3)*1.15,0,1); ys,xs=np.where(m>.01); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(np.dstack([u8(b),u8(m*al)])[y0:y1,x0:x1],'RGBA').save(f'{out}/{name}.webp',quality=88,method=6)
    pos[name]={'px':[int(x1-x0),int(y1-y0)],'left%':round(100*x0/W,3),'top%':round(100*y0/H,3),'width%':round(100*(x1-x0)/W,3)}
W,H,UP=1120,1288,48 # 로봇 상자의 크기. 그림은 위로 48줄, 아래로 다리까지 더 길게 그린다
if do('robot','w0'):
    T=2288; a,m=rd('w0',W,T),ra('m0',W,T); b=patch(a,rd('w1',W,T),(.33,.13,.76,.33)); a,b=flat(a,m,'robot'),flat(b,m,None); change(a[UP:UP+H],b[UP:UP+H],1,'robot-fix',W,H); pos['robot']={'위 여백%':round(100*UP/H,3)}
if do('nose','ns'): nose('ns',2040,H,W,H,(.262,-1.02,-.04),'nose',tone=gain(W,H)[2].mean()*OBJ,pit=.27,rim=False)
if do('robot-s','p2'): w,u=540,24; a,b,k=rd('p0',w,w+u),rd('p2',w,w+u),ra('p0',w,w+u); cut(a,k,'robot-s'); change(a[u:],b[u:],k[u:],'robot-s-fix',w,w); pos['robot-s']={'위 여백%':round(100*u/w,3)}
if do('nose-s','np'): nose('np',900,540,540,540,(.215,-.5,-.02),'nose-s',mir=True)
if do('bye','wb'): flat(rd('wb',W,H+UP),ra('mb',W,H+UP),'robot-bye','web',True)
if do('bye-s','pb'): cut(rd('pb',540,564),ra('pb',540,564),'robot-s-bye')
json.dump(pos,open(f'{out}/nose.json','w'),ensure_ascii=False,indent=1); print(json.dumps(pos,ensure_ascii=False)); print({f:os.path.getsize(f'{out}/{f}')//1024 for f in sorted(os.listdir(out))})
