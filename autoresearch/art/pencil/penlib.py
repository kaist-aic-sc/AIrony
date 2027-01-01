# 연필 한 자루를 실물처럼 그리는 도구. 1 단위 = 연필 굵기(모서리에서 모서리)
import bpy, math, numpy as np, os
from mathutils import Vector, Matrix
R=.5
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]

# ---------- 단면: 모서리를 굴린 육각형. 평평한 면이 +z(보는 쪽)를 향한다
def hexprof(r=R, k=.16, n=6):
    P=[]; N=[]; V=[(r*math.cos(math.radians(60*i)),r*math.sin(math.radians(60*i))) for i in range(6)]; ap=r*math.cos(math.pi/6); rr=r*k; d=rr/math.cos(math.pi/6)
    for i,(x,y) in enumerate(V):
        a0=math.radians(60*i-30); c=(x*(1-d/r),y*(1-d/r))
        for j in range(n+1):
            a=a0+math.radians(60)*j/n; P.append((c[0]+rr*math.cos(a),c[1]+rr*math.sin(a))); N.append((math.cos(a),math.sin(a)))
    # 평평한 면에도 점을 몇 개 더 둔다
    Q=[];M=[];F=[]
    m=len(P)
    for i in range(m):
        Q.append(P[i]);M.append(N[i])
        if i%(n+1)==n:
            a=P[i];b=P[(i+1)%m]
            for j in range(1,6): u=j/6; Q.append((a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u)); M.append(N[i])
    return np.array(Q),np.array(M)
HP,HN=hexprof()
def hexr(a):  # 각도 a 에서 육각형 겉까지의 거리(모서리 굴림은 점들로 잰다)
    ang=np.arctan2(HP[:,1],HP[:,0]); r=np.hypot(HP[:,0],HP[:,1]); o=np.argsort(ang); an,rr=ang[o],r[o]; an=np.concatenate([an-2*np.pi,an,an+2*np.pi]); rr=np.concatenate([rr]*3)
    return np.interp((a+np.pi)%(2*np.pi)-np.pi,an,rr)

# ---------- 길: 점들을 같은 간격으로 다시 나눈다
def resample(P,step=.05):
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(8,int(d[-1]/step)); s=np.linspace(0,d[-1],n+1); return np.stack([np.interp(s,d,P[:,k]) for k in range(3)],1),s
def bez(p,n=400):
    p=[np.asarray(q,float) for q in p]; t=np.linspace(0,1,n+1)[:,None]; return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
def frames(P,up):
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; U=np.broadcast_to(np.asarray(up,float),P.shape); U=U-(U*T).sum(1)[:,None]*T; U/=np.linalg.norm(U,axis=1)[:,None]; return T,U,np.cross(T,U)   # 축, 위(보는 쪽), 옆

def mesh(name,V,F,mat,smooth=True,attrs=None,N=None):
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',np.asarray(V,np.float32).ravel()); F=np.asarray(F,np.int32); k=F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),smooth))
    for a,v in (attrs or {}).items():
        v=np.asarray(v,np.float32); t='FLOAT_VECTOR' if v.ndim==2 else 'FLOAT'; at=me.attributes.new(a,t,'POINT'); at.data.foreach_set('vector' if v.ndim==2 else 'value',v.ravel())
    if N is not None: me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    o=bpy.data.objects.new(name,me); me.materials.append(mat); bpy.context.scene.collection.objects.link(o); return o
def grid(nu,nv,wrap=True):
    F=[]; m=nv if wrap else nv-1
    j=np.arange(nu-1)[:,None]; i=np.arange(m)[None,:]; a=j*nv+i; b=j*nv+(i+1)%nv; return np.stack([a,a+nv,b+nv,b],-1).reshape(-1,4)

# ---------- 재질
class Mat:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.t=s.m.node_tree; s.t.nodes.clear(); s.o=s.n('ShaderNodeOutputMaterial'); s.b=s.n('ShaderNodeBsdfPrincipled'); s.t.links.new(s.b.outputs[0],s.o.inputs[0])
    def n(s,t,**k):
        x=s.t.nodes.new(t)
        for a,v in k.items():
            if a.startswith('_'): x.inputs[a[1:].replace('_',' ')].default_value=v
            else: setattr(x,a,v)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def set(s,**k):
        for a,v in k.items(): s.b.inputs[a.replace('_',' ')].default_value=v
        return s
    def math(s,op,a,b=None,c=None):
        x=s.n('ShaderNodeMath',operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: s.l(v,x.inputs[i])
        return x.outputs[0]
    def attr(s,n,vec=False): x=s.n('ShaderNodeAttribute',attribute_name=n); return x.outputs['Vector' if vec else 'Fac']
    def step(s,v,a,b): x=s.n('ShaderNodeMapRange'); x.clamp=True; s.l(v,x.inputs[0]); x.inputs[1].default_value=a; x.inputs[2].default_value=b; return x.outputs[0]
    def mix(s,f,a,b):
        x=s.n('ShaderNodeMix',data_type='RGBA'); I=[i for i in x.inputs if i.enabled]; s.l(f,x.inputs[0]) if not isinstance(f,(int,float)) else setattr(x.inputs[0],'default_value',f)
        for i,v in ((6,a),(7,b)):
            if isinstance(v,(list,tuple)): x.inputs[i].default_value=v
            else: s.l(v,x.inputs[i])
        return x.outputs[2]
    def noise(s,vec,scale,detail=2,rough=.5): x=s.n('ShaderNodeTexNoise'); s.l(vec,x.inputs['Vector']); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough; return x.outputs['Fac' if 'Fac' in x.outputs else 0]
    def scale(s,vec,sc): x=s.n('ShaderNodeMapping'); s.l(vec,x.inputs[0]); x.inputs['Scale'].default_value=sc; return x.outputs[0]
    def bump(s,h,st,dist=.02): x=s.n('ShaderNodeBump'); x.inputs['Strength'].default_value=st; x.inputs['Distance'].default_value=dist; s.l(h,x.inputs['Height']); s.l(x.outputs[0],s.b.inputs['Normal'])

GL=(1.25,1.3,.9,.18,.12,.5,1.3,1.1,.25,.2,.7); GA=0   # 쇠에 비치는 밝고 어두운 띠와, 그 띠가 놓이는 방향(0 가로, 1 세로. 가로로 누운 연필은 1 이라야 쇠테에 보인다)
VIEW='Khronos PBR Neutral'
YEL=os.environ.get('YEL','#ffb800'); PINK='#ee7f93'; WOOD='#e6b67c'; INKC='#17171a'
def lacquer(img=None,s0=0,L=1,h=.5,col=YEL,ink=INKC,cone=False,lead0=0,foil=False,flip=True):
    # 칠한 몸통. cone 이면 깎은 자리의 나무와 심까지 한 재질로 그린다
    m=Mat('lacquer'); m.set(Roughness=.38,Coat_Weight=.4,Coat_Roughness=.16,Coat_IOR=1.45,Specular_IOR_Level=.4); c=lin(col); base=None
    uv=m.attr('uvs',True)   # (축을 따라간 길이, 면을 가로지른 자리, 각도)
    nz=m.noise(uv,1.1,3); base=m.mix(m.step(nz,.3,.75),[x*.965 for x in c[:3]]+[1],[min(1,x*1.02) for x in c[:3]]+[1])
    if img and flip=='both':   # 앞면은 심에서 지우개 쪽으로, 뒷면은 지우개에서 심 쪽으로 읽힌다. 반 바퀴 돌면서 몸통도 반 바퀴 구르면 글자가 늘 바로 선다
        sx=m.n('ShaderNodeSeparateXYZ'); m.l(uv,sx.inputs[0]); im=bpy.data.images.load(os.path.abspath(img)); im.colorspace_settings.name='Non-Color'; u=m.math('DIVIDE',m.math('SUBTRACT',sx.outputs[0],s0-L/2),L); gs=[]
        for front in (1,0):
            v=m.math('ADD',m.math('DIVIDE',m.math('SUBTRACT',sx.outputs[1],0 if front else 40),h),.5); cb=m.n('ShaderNodeCombineXYZ'); m.l(u if front else m.math('SUBTRACT',1,u),cb.inputs[0]); m.l(m.math('SUBTRACT',1,v) if front else v,cb.inputs[1]); t=m.n('ShaderNodeTexImage',extension='CLIP',interpolation='Cubic'); t.image=im; m.l(cb.outputs[0],t.inputs[0]); gs.append(m.step(t.outputs[0],.35,.65))
        g=m.math('MAXIMUM',*gs); base=m.mix(g,base,lin(ink)); m.l(m.math('ADD',.38,m.math('MULTIPLY',g,.3)),m.b.inputs['Roughness']); m.l(m.math('MULTIPLY',m.math('SUBTRACT',1,g),.4),m.b.inputs['Coat Weight']); m.l(m.math('SUBTRACT',.4,m.math('MULTIPLY',g,.25)),m.b.inputs['Specular IOR Level'])
    elif img:
        sx=m.n('ShaderNodeSeparateXYZ'); m.l(uv,sx.inputs[0]); u=m.math('SUBTRACT',1,m.math('DIVIDE',m.math('SUBTRACT',sx.outputs[0],s0-L/2),L)) if flip else m.math('DIVIDE',m.math('SUBTRACT',sx.outputs[0],s0-L/2),L); v=m.math('ADD',m.math('DIVIDE',sx.outputs[1],h),.5); cb=m.n('ShaderNodeCombineXYZ'); m.l(u,cb.inputs[0]); m.l(v,cb.inputs[1])
        t=m.n('ShaderNodeTexImage',extension='CLIP',interpolation='Cubic'); t.image=bpy.data.images.load(os.path.abspath(img)); t.image.colorspace_settings.name='Non-Color'; m.l(cb.outputs[0],t.inputs[0])
        g=m.step(t.outputs[0],.35,.65); base=m.mix(g,base,lin(ink)); m.l(m.math('ADD',.38,m.math('MULTIPLY',g,.3)),m.b.inputs['Roughness']); m.l(m.math('MULTIPLY',m.math('SUBTRACT',1,g),.4),m.b.inputs['Coat Weight']); m.l(m.math('SUBTRACT',.4,m.math('MULTIPLY',g,.25)),m.b.inputs['Specular IOR Level'])
        if foil: m.l(g,m.b.inputs['Metallic'])
    if cone:
        w=m.attr('wood'); ld=m.attr('lead'); gv=m.scale(uv,(1.2,1,1)); an=m.n('ShaderNodeSeparateXYZ'); m.l(uv,an.inputs[0]); cc=m.n('ShaderNodeCombineXYZ'); m.l(m.math('MULTIPLY',an.outputs[0],.55),cc.inputs[0]); m.l(m.math('MULTIPLY',m.math('COSINE',an.outputs[2]),5),cc.inputs[1]); m.l(m.math('MULTIPLY',m.math('SINE',an.outputs[2]),5),cc.inputs[2])
        g1=m.noise(cc.outputs[0],2.2,5,.62); g2=m.noise(cc.outputs[0],9,3,.6); woodc=m.mix(m.step(g1,.34,.7),lin('#efc793'),lin('#d39a5c')); woodc=m.mix(m.math('MULTIPLY',m.step(g2,.52,.75),.35),woodc,lin('#a8713c'))
        prim=m.step(w,-.012,-.004); wd=m.step(w,.004,.012); ledge=m.step(ld,-.004,.004)
        base=m.mix(prim,base,lin('#fff1cf')); base=m.mix(wd,base,woodc); base=m.mix(ledge,base,lin('#232327'))
        r=m.math('ADD',m.math('MULTIPLY',wd,.36),.32); r=m.math('SUBTRACT',r,m.math('MULTIPLY',ledge,.3)); m.l(r,m.b.inputs['Roughness']); m.l(m.math('MULTIPLY',m.math('SUBTRACT',1,wd),.55),m.b.inputs['Coat Weight']); m.l(m.math('MULTIPLY',ledge,.35),m.b.inputs['Metallic'])
        m.bump(m.math('MULTIPLY',g1,wd),.25,.02)
    m.l(base,m.b.inputs['Base Color']); return m.m
def alu():
    m=Mat('alu'); m.set(Metallic=1,Roughness=.27,Base_Color=lin('#d9dbde')); g=m.attr('uvs',True); m.l(m.math('ADD',.2,m.math('MULTIPLY',m.noise(m.scale(g,(6,1,1)),3,3),.18)),m.b.inputs['Roughness']); return m.m
def rubber(dirty=0):
    m=Mat('rubber'); m.set(Roughness=.82,Specular_IOR_Level=.25,Subsurface_Weight=.35,Subsurface_Scale=.08); m.b.inputs['Subsurface Radius'].default_value=(1,.35,.3); u=m.attr('uvs',True); n=m.noise(u,7,5,.65); c=m.mix(m.step(n,.3,.7),lin('#ea7389'),lin('#f28fa0'))
    d=m.math('MULTIPLY',m.math('MULTIPLY',m.attr('worn'),m.step(m.noise(u,3.2,5,.7),.36,.62)),dirty); c=m.mix(d,c,lin('#5a4a50')); m.l(c,m.b.inputs['Base Color']); m.bump(m.noise(u,26,4,.7),.18,.02); return m.m

# ---------- 연필 한 자루. P 는 심 끝에서 지우개 끝까지의 길
CONE,LEADL=2.35,.72; FER,ERA=1.5,1.3
def pencil(P,up=(0,0,1),img=None,s0=None,L=3,h=.56,cone=CONE,fer=FER,era=ERA,dirty=.7,worn=.12,col=YEL,mats=None,foil=False,ink=INKC,tipr=.035,step=.04,er=.2,flip=True):
    P,s=resample(P,step); T,U,W=frames(P,up); tot=s[-1]; M=mats or dict(body=lacquer(img,tot/2 if s0 is None else s0,L,h,col,ink,False,0,foil,flip),tip=lacquer(col=col,cone=True),alu=alu(),rub=rubber(dirty)); obs=[]
    at=lambda q: [np.stack([np.interp(q,s,A[:,k]) for k in range(3)],-1) for A in (P,T,U,W)]
    # 몸통
    b0,b1=cone*1.08,tot-era-fer*.62; q=np.linspace(b0,b1,max(4,int((b1-b0)/step))); p,t,u,w=at(q); n=len(HP); V=p[:,None]+w[:,None]*HP[None,:,:1]+u[:,None]*HP[None,:,1:]; N=w[:,None]*HN[None,:,:1]+u[:,None]*HN[None,:,1:]
    topf=(HN[:,1]>.05); ta,ap=(math.tan(math.radians(28)),R*math.cos(math.pi/6)) if flip=='both' else (0,0); sk=np.where(topf,(ap-HP[:,1])*ta,-(ap+HP[:,1])*ta)   # 비스듬한 카메라에서 글자가 옆면으로 넘어가도 곧게 보이게 민다
    uvs=np.stack([q[:,None]+sk[None],np.where(topf,HP[:,0],40-HP[:,0] if flip=='both' else 9.)[None].repeat(len(q),0),np.arctan2(HP[:,1],HP[:,0])[None].repeat(len(q),0)],-1)
    obs.append(mesh('body',V.reshape(-1,3),grid(len(q),n),M['body'],attrs=dict(uvs=uvs.reshape(-1,3)),N=N.reshape(-1,3)))
    # 깎은 자리
    A=360; an=np.linspace(0,2*np.pi,A,endpoint=False); q=np.r_[np.linspace(0,.05,8)[:-1],np.linspace(.05,cone*1.12,170)]; hr=hexr(an); k=(R*1.02-tipr)/cone
    rc=np.where(q<tipr*1.2,np.sqrt(np.clip((tipr*1.2)**2-(tipr*1.2-q)**2,0,None))*.85,tipr*1.02+k*(q-tipr*1.2)); rr=np.minimum(rc[:,None],hr[None]); p,t,u,w=at(q)
    V=p[:,None]+w[:,None]*(rr*np.cos(an))[...,None]+u[:,None]*(rr*np.sin(an))[...,None]; wood=(hr[None]-rc[:,None]); lead=LEADL-q[:,None]+.022*np.sin(an*7)+.016*np.sin(an*3+1)
    uvs=np.stack([np.repeat(q[:,None],A,1),rr*np.cos(an),np.repeat(an[None],len(q),0)],-1); obs.append(mesh('tip',V.reshape(-1,3),grid(len(q),A),M['tip'],attrs=dict(uvs=uvs.reshape(-1,3),wood=wood.ravel(),lead=np.broadcast_to(lead,wood.shape).ravel())))
    # 쇠테와 지우개: 축을 따라 둥글게 돌린 꼴
    def lathe(prof,mat,name,mod=None,close=False):
        pr=np.array(prof); q=pr[:,0]; r=pr[:,1]; p,t,u,w=at(np.clip(q,0,tot)); p=p+t*(q-np.clip(q,0,tot))[:,None]; an=np.linspace(0,2*np.pi,128,endpoint=False); r2=np.repeat(r[:,None],128,1)
        if mod is not None: r2=mod(q,an,r2)
        V=p[:,None]+w[:,None]*(r2*np.cos(an))[...,None]+u[:,None]*(r2*np.sin(an))[...,None]; uvs=np.stack([np.repeat(q[:,None],128,1),np.cos(an)[None]*r2,np.sin(an)[None]*r2],-1); wn=np.clip((q-(tot-era*.55))/(era*.5),0,1)
        obs.append(mesh(name,V.reshape(-1,3),grid(len(q),128),mat,attrs=dict(uvs=uvs.reshape(-1,3),worn=np.repeat(wn[:,None],128,1).ravel()))); return obs[-1]
    f0,f1=tot-era-fer,tot-era; Rf=R*1.045; pr=[(f0,Rf*.93),(f0-.0,Rf*.985),(f0+.025,Rf)]
    x=lambda a: f0+fer*a
    def ridge(c,wd=.032,h=.028): return [(x(c)-wd*1.5,Rf),(x(c)-wd,Rf+h*.55),(x(c)-wd*.45,Rf+h*.95),(x(c),Rf+h),(x(c)+wd*.45,Rf+h*.95),(x(c)+wd,Rf+h*.55),(x(c)+wd*1.5,Rf)]
    for c in (.16,.26,.36): pr+=ridge(c)
    pr+=[(x(.44),Rf),(x(.62),Rf)]
    for c in (.72,.82): pr+=ridge(c)
    pr+=[(x(.93),Rf),(f1-.02,Rf),(f1,Rf*.985),(f1+.0,Rf*.94)]
    def dent(q,an,r): # 지우개를 물린 자국
        m=np.exp(-((q[:,None]-x(.53))/.055)**2)*np.clip(np.cos(an*12)*1.6-.6,0,1)[None]; return r-m*.035
    lathe([(a,b) for a,b in sorted(set(pr),key=lambda z:(z[0]))] if False else pr,M['alu'],'ferrule',dent)
    Re=R*.965; c=er; e=[(f1-.05,Re)]+[(f1+(era-c)*i/8,Re*(1+.012*math.sin(i/8*math.pi))) for i in range(9)]+[(tot-c+c*math.sin(i/14*math.pi/2),Re-c+c*math.cos(i/14*math.pi/2)) for i in range(1,15)]+[(tot,(Re-c)*(1-i/8)) for i in range(1,9)]
    def wear(q,an,r): return r
    o=lathe(e,M['rub'],'eraser',wear)
    return obs,tot

# ---------- 무대
def stage(w,h,px,el=90,target=(0,0,0),samples=96,key=(-60,48),kp=1500,ks=9,kd=22,world=.75,catch=True,persp=None,bg=None):
    # 화면 가운데가 target, 화면 너비가 w 단위. el 은 종이에서 잰 카메라 높이(90 이면 바로 위). key 는 (방위각, 높이): 방위각 0 은 화면 위쪽, -90 은 왼쪽
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.015; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=8; sc.cycles.diffuse_bounces=4; sc.cycles.glossy_bounces=4; sc.cycles.sample_clamp_indirect=6; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
    sc.render.film_transparent=catch; sc.render.resolution_x=px; sc.render.resolution_y=round(px*h/w); sc.render.resolution_percentage=100; sc.view_settings.view_transform=VIEW; sc.view_settings.look='None'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; sc.render.use_persistent_data=True
    wd=bpy.data.worlds.new('w'); sc.world=wd; nt=wd.node_tree; bgn=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); out=nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bgn.outputs[0],out.inputs[0])
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); rp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2],rp.inputs[0]); rp.color_ramp.elements[0].color=(.55,.54,.52,1); rp.color_ramp.elements[1].color=(1,1,1,1); rp.color_ramp.elements[0].position=.0; bgn.inputs[1].default_value=world
    # 쇠와 칠에 비치는 것만 따로: 밝은 판 사이에 어두운 띠를 두어 쇠테가 쇠처럼 보이게 한다(밝기와 그림자는 그대로)
    g2=nt.nodes.new('ShaderNodeValToRGB'); cr=g2.color_ramp; cr.interpolation='EASE'; cr.elements[0].position=0; cr.elements[0].color=(GL[0],)*3+(1,); cr.elements[1].position=1; cr.elements[1].color=(GL[-1],)*3+(1,)
    for i,v in enumerate(GL[1:-1],1): e_=cr.elements.new(i/(len(GL)-1)); e_.color=(v,v,v,1)
    mr=nt.nodes.new('ShaderNodeMapRange'); nt.links.new(sp.outputs[GA],mr.inputs[0]); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; nt.links.new(mr.outputs[0],g2.inputs[0]); lp=nt.nodes.new('ShaderNodeLightPath'); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(lp.outputs['Is Glossy Ray'],mx.inputs[0]); nt.links.new(rp.outputs[0],mx.inputs[6]); nt.links.new(g2.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],bgn.inputs[0])
    e=math.radians(el); tv=Vector(target); d=Vector((0,-math.cos(e),math.sin(e))); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
    if persp: cam.type='PERSP'; cam.sensor_width=36; cam.lens=persp; dist=w/2/math.tan(math.atan(18/persp)); co.location=tv+d*dist
    else: cam.type='ORTHO'; cam.ortho_scale=max(w,h) if w>=h else h; cam.sensor_fit='AUTO'; co.location=tv+d*60
    cam.clip_end=500; upv=Vector((0,math.sin(e),math.cos(e))); right=Vector((1,0,0)); co.matrix_world=Matrix.Translation(co.location)@Matrix((right,upv,d)).transposed().to_4x4()
    az,ea=map(math.radians,key); ld=Vector((math.sin(az)*math.cos(ea),math.cos(az)*math.cos(ea),math.sin(ea))); L=bpy.data.lights.new('k','AREA'); L.shape='DISK'; L.size=ks; L.energy=kp; lo=bpy.data.objects.new('k',L); sc.collection.objects.link(lo); L.size=ks*kd/22; L.energy=kp*(kd/22)**2; lo.location=tv+ld*kd; lo.rotation_euler=ld.to_track_quat('Z','Y').to_euler()
    if catch:
        pm=Mat('paper'); pm.set(Base_Color=lin('#f4f2ec'),Roughness=1,Specular_IOR_Level=0); g=mesh('paper',[(-200,-200,0),(200,-200,0),(200,200,0),(-200,200,0)],[[0,1,2,3]],pm.m,False); g.is_shadow_catcher=True; g.visible_glossy=False
    return sc
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def tone(c,ex=1.,mix=.5,s=.72,ds=.05):
    # 밝은 데서 노랑이 레몬색이나 흰색으로 튀지 않게, 채널마다 누른 값과 색조를 지킨 값을 섞는다
    c=np.clip(c*ex,0,None); d=1-s; k=lambda x: np.where(x<s,x,1-d*d/(x+d-s)); pk=c.max(-1,keepdims=True); np_=k(pk); r=c*np_/np.maximum(pk,1e-6); g=1-1/(ds*np.maximum(pk-np_,0)+1); r=r*(1-g)+np_*g; return k(c)*mix+r*(1-mix)
def enc(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def load_exr(p):
    im=bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name='Non-Color'; w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h,w,4)[::-1]
def develop(a,out,ex=1.2,mix=.4,sh=.85,cut=.02,ds=0,**k):
    # a: 곱해진 선형 값. sh 는 그림자 세기, cut 은 멀리 옅게 퍼진 그림자를 덜어 내는 양
    from PIL import Image
    A=np.clip(a[...,3],0,1); c=a[...,:3]/np.maximum(A,1e-4)[...,None]; body=np.clip((c.max(-1)-.02)/.03,0,1)*np.clip((A-.5)/.3,0,1); body=np.maximum(body,np.clip((A-.97)/.02,0,1)); S=np.clip((A-cut)/(1-cut),0,1)*sh; A2=A*body+S*(1-body); o=np.dstack([enc(tone(c,ex,mix,ds=ds,**k)),A2]); Image.fromarray((o*255+.5).astype('uint8'),'RGBA').save(out)
def render(path,**k):
    sc=bpy.context.scene; f=sc.render.image_settings; f.file_format='OPEN_EXR'; f.color_mode='RGBA'; f.color_depth='16'; x=os.path.abspath(path)[:-4]+'.exr'; sc.render.filepath=x; bpy.ops.render.render(write_still=True); a=load_exr(x); develop(a,path,**k); return a
