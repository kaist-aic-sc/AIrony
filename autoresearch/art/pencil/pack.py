# 구운 그림을 사이트에 쓰는 파일로 만든다. 그림마다 큰 것과 작은 것(-s), 휴대폰용 하나는 중간 것(-m)도, 형식은 avif 와 webp
import sys, os, re, base64, numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); F='fin/'; O=os.environ.get('OUT') or HERE+'/../../../img'; O=os.path.normpath(O)+'/'; only=sys.argv[1:]; done=[]
def fade(im,m): # 그림자가 가장자리에서 끊기지 않게 바깥쪽을 천천히 없앤다. m 은 왼, 위, 오른, 아래의 폭(비율)
    a=np.asarray(im).astype(np.float32)/255; h,w=a.shape[:2]; s=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1)); x=(np.arange(w)+.5)/w; y=(np.arange(h)+.5)/h; l,t,r,b=m; f=s(np.minimum(x/l,(1-x)/r))[None]*s(np.minimum(y/t,(1-y)/b))[:,None]; al=a[...,3]; body=np.clip((al-.86)/.1,0,1); a[...,3]=al*(body+(1-body)*f); a[...,:3]*=(al>.004)[...,None]; return Image.fromarray((a*255+.5).astype('uint8'),'RGBA')
def small(im,w): # 투명한 가장자리가 어두워지지 않게 곱해서 줄인다
    if w>=im.width: return im
    a=np.asarray(im).astype(np.float32)/255; a[...,:3]*=a[...,3:]; h=round(im.height*w/im.width); c=np.dstack([np.asarray(Image.fromarray(a[...,k],'F').resize((w,h),Image.LANCZOS)) for k in range(4)]); al=np.clip(c[...,3:],1e-5,1); c=np.dstack([np.clip(c[...,:3]/al,0,1),np.clip(c[...,3:],0,1)]); return Image.fromarray((c*255+.5).astype('uint8'),'RGBA')
def out(im,name,ws,qa=58,qw=80,ss='4:2:0'):
    for i,w in enumerate(ws):
        k=small(im,w); n=O+name+('','-s','-m')[i]; done.append(name); k.save(n+'.webp',quality=qw,method=6,alpha_quality=90)
        if qa: k.save(n+'.avif',quality=qa,speed=4,subsampling=ss)   # css 에서 부르는 그림은 webp 만 쓴다
        print(name,k.size,os.path.getsize(n+'.avif')//1024 if qa else '-','/',os.path.getsize(n+'.webp')//1024,'KB')
def bleed(im): # 투명한 자리의 색을 둘레의 색으로 채운다. 그래야 압축해도 가장자리에 다른 색이 비치지 않는다
    a=np.asarray(im).astype(np.float32)/255; al=a[...,3:]; w=np.clip((al-.01)/.05,0,1); q=[(a[...,:3]*w,w)]
    while min(q[-1][0].shape[:2])>2:
        c,m=q[-1]; h,v=(c.shape[0]+1)//2,(c.shape[1]+1)//2; half=lambda x: np.pad(x,((0,2*h-x.shape[0]),(0,2*v-x.shape[1]),(0,0))).reshape(h,2,v,2,-1).sum((1,3)); C,K=half(c),half(m); q.append((C/np.maximum(K,1),np.minimum(K,1)))
    c,m=q[-1]; f=c/np.maximum(m,1e-6)
    for c,m in q[-2::-1]: f=c+(1-m)*np.dstack([np.asarray(Image.fromarray(f[...,i],'F').resize((c.shape[1],c.shape[0]),Image.BILINEAR)) for i in range(3)])
    return Image.fromarray((np.dstack([np.clip(f,0,1),al])*255+.5).astype('uint8'),'RGBA')
def save(im,n,qa,qw=82): done.append(n); im.save(O+n+'.avif',quality=qa,speed=4,subsampling='4:2:0'); im.save(O+n+'.webp',quality=qw,method=6,alpha_quality=90); print(n,im.size,os.path.getsize(O+n+'.avif')//1024,'/',os.path.getsize(O+n+'.webp')//1024,'KB')
def strips(k,w,n,q): # 도는 장면 24장을 위에서 아래로 이어 붙인다
    f=[f'fr/{k}{i:02d}.png' for i in range(24)]; no=[x for x in f if not os.path.exists(x)]
    if no: sys.exit('빠진 장면이 있습니다. turn 을 다시 돌리세요: '+' '.join(no))
    a=[bleed(small(Image.open(x).convert('RGBA'),w)) for x in f]; W,H=a[0].size; o=Image.new('RGBA',(W,H*len(a))); [o.paste(x,(0,i*H)) for i,x in enumerate(a)]; save(o,n,q)
def warm(im): # 노란 바탕에서 검은 그림자가 탁한 초록빛이 되지 않게, 그림자에 갈색을 섞고 조금 옅게 한다. c 는 화소마다 연필이 덮은 몫
    from scipy.ndimage import maximum_filter
    a=np.asarray(im).astype(np.float32)/255; al=a[...,3]; mx=a[...,:3].max(2); m=maximum_filter(np.where(al>.985,mx,0),7); c=np.where(m>0,al*np.clip(mx/np.maximum(m*.92,1e-3),0,1),0); c=np.where(al>.985,al,c); s=(al-c)*.86; o=c+s
    a[...,:3]=(a[...,:3]*al[...,None]+np.array([.25,.115,0],np.float32)*s[...,None])/np.maximum(o,1e-4)[...,None]; a[...,3]=o; return Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'),'RGBA')
def want(n): return not only or any(n==o or n.startswith(o+'-') for o in only)   # turn 은 turn-w 와 turn-t, shade-w 는 shade-w-E 와 shade-w-T
def go(n): return want(n) and os.path.exists(F+n+'.png')
L=lambda n: Image.open(F+n+'.png').convert('RGBA')
if __name__!='__main__': only=['-']
for c,ws in (('w',(1180,620)),('t',(780,420))):
    if go('body-'+c): [save(bleed(small(L('body-'+c),w)),'pen-'+c+x,q) for w,q,x in zip(ws,(62,60),('','-s'))]
def cast(n,m): a=np.asarray(fade(L(n),m)).copy(); a[...,3]=(a[...,3]*.84+.5).astype('uint8'); a[...,:3]=0; save(Image.fromarray(a,'RGBA'),n,80,80)   # 그림자는 흐려서 작은 그림 하나로 충분하다
for n in ('shade-w-E','shade-w-T','shade-t-E','shade-t-T'):
    if go(n): cast(n,(.05,.10,.22,.08))
for c,ws in (('w',(1072,720)),('t',(952,646))):   # play.js 는 작은 것 너비의 1.2배(864, 775)보다 크게 보일 때만 큰 것을 받는다
    if want('turn-'+c) and (only or any(os.path.exists(f'fr/{c}{i:02d}.png') for i in range(24))): [strips(c,w,'turn-'+c+x,q) for w,q,x in zip(ws,(50,48),('','-s'))]
if go('crumbs'): save(bleed(fade(L('crumbs'),(.03,.03,.03,.03))),'crumbs',60)
if go('mask'):   # home.css 안에 바로 적는다. OUT 을 정했을 때만 그림으로 남긴다
    m=(O if os.environ.get('OUT') else F)+'mask.webp'; done.append('mask'); L('mask').save(m,quality=75,method=6,alpha_quality=85); print('mask',L('mask').size,os.path.getsize(m),'바이트')
    if not os.environ.get('OUT'):
        css=os.path.normpath(HERE+'/../../../home.css'); t=open(css,encoding='utf8').read(); t,k=re.subn(r'--gone:url\([^)]*\)','--gone:url(data:image/webp;base64,'+base64.b64encode(open(m,'rb').read()).decode()+')',t)
        if k!=1: sys.exit('home.css 에서 --gone 을 찾지 못했습니다')
        open(css,'w',encoding='utf8').write(t)
for n in ('n2','n3','n4'):
    if go(n): im=L(n); w=round(im.width*.72); out(im,n,(w,),60,82); print(f'  index.html 에 옮길 값: width="{w}" height="{round(im.height*w/im.width)}" --w:{w/41.76:.2f}')   # 41.76 = 580(hand 의 픽셀) x .72 / 10(숫자 높이)
if go('bar'): os.system(f'"{sys.executable}" "{HERE}/slice.py" {F}bar.png 150 {F}pen.png'); out(L('pen'),'pen',(L('pen').width,),0,86)
if go('crowdw'): out(warm(L('crowdw')),'crowdw',(2700,1440))
if go('crowdt'): out(warm(L('crowdt')),'crowdt',(1170,))
if go('full'): out(L('full'),'full',(1140,620),62,82)
if go('rule'): out(L('rule'),'rule',(2800,),0,80)
for c,g,ws in (('w',(1600,807),(1049,560)),('t',(1008,533,749),(638,430))):   # 주제 구역: 칠한 자국, 연필, 그림자
    n='rub-'+c
    if go(n): out(L(n),n,g,44,62,'4:4:4')
    if go(n+'-pen'): [save(bleed(small(L(n+'-pen'),w)),n+'-pen'+x,62) for w,x in zip(ws,('','-s'))]
    if go(n+'-shade'): cast(n+'-shade',(.05,.06,.10,.08))
if go('team'): done.append('team'); L('team').save(O+'team.webp',quality=80,method=6,alpha_quality=90)
if __name__=='__main__' and only and not done: sys.exit('모르는 이름이거나 아직 굽지 않은 그림입니다: '+' '.join(only))
