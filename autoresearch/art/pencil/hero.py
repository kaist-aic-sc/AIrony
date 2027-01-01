# 첫 화면의 연필을 굽는다:  python hero.py <폴더> <1단위 픽셀> <샘플> <할 일...>
#   body:<w|t>          지우개를 대고 멈춘 연필. 그림자는 없다      shade:<w|t>:<E|T>  지울 때(E)와 쓸 때(T)의 그림자만
#   turn:<w|t>:<k/n>    반 바퀴 도는 24장. n 으로 나눈 k 번째 몫만 굽는다      crumbs  지우개 가루      lay  아래 LAY 로 셈한 값을 적는다
#   w 는 넓은 화면, t 는 세로로 긴 화면이다. 길이의 단위는 연필 굵기, 화면에서 닿은 끝이 (0,0), 위가 +
import sys, os, math, time; sys.path.insert(0,'.'); from penlib import *; import penlib
from PIL import Image
EL=52; e_=math.radians(EL); SE,CE=math.sin(e_),math.cos(e_); VW=np.array([0,-CE,SE]); UPV=np.array([0,SE,CE]); RX=np.array([1.,0,0]); Re,ER=R*.965,.2
AL=28.; NT=24; HY=.84   # 연필이 보는 쪽으로 기운 각도, 도는 장면의 수, 한 장의 반높이
# lam 화면에서 기운 각도, L 길이, body 와 shade 는 그림의 왼, 오른, 위, 아래. 바꾸면 render.sh 의 play 단계가 적어 주는 값을 home.css 의 .w 와 play.js 의 LAY 에 옮긴다
LAY=dict(w=dict(lam=38.,L=12.5,body=(-1.6,10.2,8.3,-1.6),shade=(-2,17.5,6.8,-2.6)),t=dict(lam=65.,L=11.,body=(-1.6,6.2,10.5,-1.6),shade=(-2,13,8.7,-2.6)))
KEY=dict(key=(-122,62),kp=2700,ks=4.2,kd=22,world=.85)
unit=lambda v: v/np.linalg.norm(v)
def axis(lam,al): l,a=math.radians(lam),math.radians(al); return math.cos(a)*(math.cos(l)*RX+math.sin(l)*UPV)+math.sin(a)*VW
def ground(x,y,z=0): return np.array([x,(y-z*CE)/SE,z])   # 화면 (x,y), 높이 z 인 점
def place(lam,al,end,L): # 닿은 끝(T 심, E 지우개)을 (0,0) 에 놓은 연필의 (심 끝, 지우개 끝). 지우개는 아래쪽 모서리가 닿는 만큼 축이 뜬다
    d=axis(lam,al); b=math.asin(d[2]); z=.02 if end=='T' else ER+(Re-ER)*math.cos(b)-ER*math.sin(b)-.03; p=ground(0,0)+np.array([0,0,z]); q=p+d*L; return (p,q) if end=='T' else (q,p)
def lay():
    o=[]
    for n,g in LAY.items():
        m={e:sum(place(g['lam'],AL,e,g['L']))/2 for e in 'TE'}; p=lambda e: f'[{m[e]@RX:.3f}, {m[e]@UPV:.3f}]'; o.append(f"{n}: {{ a: {g['lam']:g}, L: {g['L']:g}, T: {p('T')}, E: {p('E')}, h: {(m['T']+m['E'])[2]/2:.2f} }}")
        for k,s in (('body','.p'),('shade','.s, .q')): x0,x1,y1,y0=g[k]; print(f'home.css {n}  {s:7} --l:{x0:g};--b:{y0:g};--n:{x1-x0:g};--o:{-x0/(x1-x0)*100:.3f}% {y1/(y1-y0)*100:.3f}%')
        print(f'home.css {n}  .t      너비 {g["L"]+.9:g}')
    print('play.js  const LAY = { '+', '.join(o)+' };')
def roll(up,ax,deg): a=math.radians(deg); ax=unit(ax); up=np.asarray(up,float); return up*math.cos(a)+np.cross(ax,up)*math.sin(a)+ax*(ax@up)*(1-math.cos(a))
def scene(box,px,smp,tgt,rollcam=0): # tgt 는 카메라와 빛이 보는 점
    x0,x1,y1,y0=box; c=ground((x0+x1)/2,(y0+y1)/2) if not rollcam else tgt; reset(); sc=stage(x1-x0,y1-y0,px,EL,tuple(c),smp,KEY['key'],KEY['kp'],KEY['ks'],KEY['kd'],KEY['world']); lo=bpy.data.objects['k']; lo.location=lo.location+Vector(tgt)-Vector(c)
    if rollcam: a=math.radians(rollcam); r=RX*math.cos(a)+UPV*math.sin(a); u=-RX*math.sin(a)+UPV*math.cos(a); sc.camera.matrix_world=Matrix.Translation(Vector(c)+Vector(VW)*60)@Matrix((Vector(r),Vector(u),Vector(VW))).transposed().to_4x4()
    return sc
def shoot(sc,obs,kind,out): # 연필만(body), 또는 그림자만(shade)
    paper=bpy.data.objects['paper']
    if kind=='body': paper.is_shadow_catcher=False; paper.visible_camera=False; sc.cycles.adaptive_threshold=.012
    else:
        sc.cycles.adaptive_threshold=.02
        for o in obs: o.visible_camera=False
    x=os.path.abspath(out)[:-4]+'.exr'; f=sc.render.image_settings; f.file_format='OPEN_EXR'; f.color_mode='RGBA'; f.color_depth='16'; sc.render.filepath=x; bpy.ops.render.render(write_still=True); a=load_exr(x); os.remove(x); A=np.clip(a[...,3],0,1)
    if kind=='body': c=enc(tone(a[...,:3]/np.maximum(A,1e-4)[...,None],1.2,.4,ds=0)); o=np.dstack([c,A])
    else: s=np.clip((A-.015)/.985,0,1); o=np.dstack([np.zeros_like(a[...,:3]),s])
    Image.fromarray((o.clip(0,1)*255+.5).astype('uint8'),'RGBA').save(out)
# 칠의 윤기. 모서리를 따라 빛줄기가 서고, 보는 쪽 면은 길이를 따라 조금 밝아진다. 쇠테에는 영향이 없게 칠에만 넣는다
GLINT=((30,.5),(-30,.12)); FACE=.05   # (면의 법선에서 잰 각도, 세기)
def gloss(m,a): # a 는 연필의 축
    n0=unit(VW-(VW@a)*a); sd=unit(np.cross(a,n0)); sd=sd if sd@UPV>0 else -sd; t=m.node_tree; b=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'][0]; M=Mat.__new__(Mat); M.m=m; M.t=t; M.b=b
    N=M.n('ShaderNodeNewGeometry').outputs['Normal']; sx=M.n('ShaderNodeSeparateXYZ'); M.l(M.attr('uvs',True),sx.inputs[0]); cc=M.n('ShaderNodeCombineXYZ'); M.l(sx.outputs[0],cc.inputs[0]); nz=M.math('ADD',.55,M.math('MULTIPLY',.9,M.noise(cc.outputs[0],.28,2)))
    def toward(v): x=M.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); M.l(N,x.inputs[0]); x.inputs[1].default_value=tuple(v); return x.outputs['Value']
    tot=None
    for deg,pw in GLINT: r=math.radians(deg); e=M.math('MULTIPLY',M.step(toward(n0*math.cos(r)+sd*math.sin(r)),math.cos(math.radians(25)),math.cos(math.radians(7))),pw); e=M.math('MULTIPLY',e,nz); tot=e if tot is None else M.math('ADD',tot,e)
    f=M.math('MULTIPLY',M.step(toward(n0),math.cos(math.radians(24)),math.cos(math.radians(6))),M.math('MULTIPLY',FACE,M.step(M.noise(cc.outputs[0],.17,1),.38,.66))); tot=M.math('ADD',tot,f)
    im=[n for n in t.nodes if n.type=='TEX_IMAGE']   # 글자에는 윤기가 덜하고, 깎은 자리에는 없다
    if im: g=M.math('MAXIMUM',*[M.step(i.outputs[0],.35,.65) for i in im]); keep=M.math('SUBTRACT',1,M.math('MULTIPLY',g,.86))
    else: keep=M.math('SUBTRACT',1,M.step(M.attr('wood'),-.02,-.006))
    b.inputs['Emission Color'].default_value=lin('#fff3d0'); M.l(M.math('MULTIPLY',tot,keep),b.inputs['Emission Strength'])
def draw(T,E,up,a): # a 는 윤기를 맞출 축. 'AI' 는 마주 보는 두 면에 서로 반대로 찍는다. 반 바퀴 돌면서 몸통도 반 바퀴 구르니 글자가 늘 바로 선다
    L=float(np.linalg.norm(np.asarray(E)-T)); M=dict(body=lacquer('out/ai.png',L/2,2.3,.92,flip='both'),tip=lacquer(cone=True),alu=alu(),rub=rubber(.7)); gloss(M['body'],a); gloss(M['tip'],a); return pencil(np.linspace(T,E,40),up,'out/ai.png',L=2.3,h=.92,flip='both',mats=M)[0]
def turn(i,lam,LEN,U,smp,out): # 카메라를 연필과 함께 돌려 늘 가로로 눕혀 담는다. 느리게 도는 처음과 끝은 촘촘하게 나눈다
    HX=LEN/2+.45; k=.5-.5*math.cos(math.pi*i/(NT-1)); ps=180*k; l=math.radians(lam+ps); a=math.radians(AL*math.cos(math.radians(ps))); d=math.cos(a)*(math.cos(l)*RX+math.sin(l)*UPV)+math.sin(a)*VW; mid=lambda end: sum(place(lam,AL,end,LEN))[2]/2
    c=np.array([0,0,mid('T')*(1-k)+mid('E')*k+3.2*math.sin(math.pi*k)]); sc=scene((-HX,HX,HY,-HY),round(2*HX*U),smp,c,lam+ps); shoot(sc,draw(c-d*LEN/2,c+d*LEN/2,roll(VW,d,ps),axis(lam,AL)),'body',out)
# 지우개 가루. 왼쪽과 위아래 자리, 크기. 지우개가 닿은 곳이 (0,0)
CRUMBS=[(-.98,-.30,.27),(-.64,-.74,.23),(-.16,-.95,.29),(.24,-1.16,.16),(.60,-.84,.24),(1.02,-.48,.21),(1.46,-.26,.24),(-1.42,-.66,.19),(-1.26,.20,.17),(.92,-1.22,.16),(1.94,-.42,.17),(-1.98,-.18,.14),(-.72,-1.42,.14),(2.55,-.16,.13),(-.30,-1.60,.12)]; CBOX=(-3.2,3.6,1.4,-2.2)
def crumb(rs,x,y,s,mat):   # 살짝 말린 짧은 부스러기 하나
    n=22; t=np.linspace(-.5,.5,n); Ln=s*rs.uniform(1.0,1.9); a=rs.uniform(0,6.28); k=rs.uniform(-2.6,2.6); r0=s*rs.uniform(.13,.21); th=a+k*t; dx=np.cumsum(np.cos(th))*Ln/n; dy=np.cumsum(np.sin(th))*Ln/n; z=r0*1.02+.5*r0*np.sin(t*5+rs.uniform(0,6))**2
    P=np.stack([x+dx-dx.mean(),y/SE+dy-dy.mean(),z],1); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; U=np.array([0,0,1.])-T*T[:,2:]; U/=np.linalg.norm(U,axis=1)[:,None]; W=np.cross(T,U); an=np.linspace(0,2*np.pi,16,endpoint=False); q=np.convolve(rs.rand(n+4),np.ones(5)/5,'valid')
    pr=np.sqrt(np.clip(1-np.abs(2*t)**3.2,0,1))*(.78+.44*q); R2=r0*pr[:,None]*(1+.13*np.sin(2*an+6*t[:,None]+rs.uniform(0,6))+.05*rs.rand(n,16)); V=P[:,None]+U[:,None]*(R2*np.cos(an))[...,None]+W[:,None]*(R2*np.sin(an))[...,None]; mesh('crumb',V.reshape(-1,3),grid(n,16),mat)
def crumbs(px,smp,out):
    x0,x1,y1,y0=CBOX; reset(); stage(x1-x0,y1-y0,px,EL,tuple(ground((x0+x1)/2,(y0+y1)/2)),smp,KEY['key'],KEY['kp'],KEY['ks'],KEY['kd'],KEY['world']); rs=np.random.RandomState(5); M=[]
    for c in ('#dc8292','#c8788a','#a76f7c','#7b636b'): m=Mat('cr'); m.set(Base_Color=lin(c),Roughness=.9,Specular_IOR_Level=.2); M.append(m.m)
    for (x,y,s),i in zip(CRUMBS,(0,2,0,1,3,0,1,2,0,3,1,0,2,0,1)): crumb(rs,x,y,s,M[i])
    render(out)
penlib.GA=1; penlib.HP,penlib.HN=hexprof(k=.22)   # 몸통의 면마다 밝기를 다르게, 모서리는 조금 더 둥글게
if __name__=='__main__':
    D,U,smp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); os.makedirs(D,exist_ok=True)
    for job in sys.argv[4:]:
        k,n,r=(job+'::').split(':')[:3]; t=time.time()
        if k=='lay': lay(); continue
        if k=='crumbs': crumbs(round((CBOX[1]-CBOX[0])*U),smp,f'{D}/crumbs.png'); print(job,round(time.time()-t),'초',flush=True); continue
        g=LAY[n]; lam,L=g['lam'],g['L']
        if k=='turn':
            a,b=map(int,r.split('/'))
            for i in range(a,NT,b):
                o=f'{D}/{n}{i:02d}.png'
                if not os.path.exists(o): turn(i,lam,L,U,smp,o); print(n,i,round(time.time()-t),'초',flush=True)
            continue
        end=r or 'E'; T,E=place(lam,AL,end,L); box=g[k]; shoot(scene(box,round((box[1]-box[0])*U),smp,(T+E)/2),draw(T,E,VW if end=='T' else roll(VW,E-T,180),axis(lam,AL)),k,f'{D}/{k}-{n}{"-"+r if r else ""}.png'); print(job,round(time.time()-t),'초',flush=True)
