# 손글씨 획. 한 글자는 1×1 칸(왼쪽 위가 0,0). hand.py <글> <픽셀/칸> <굵기> <출력.png> [자간] [씨앗]
import subprocess, numpy as np, sys, os, random
from PIL import Image
G={
'2':[[(.07,.27),(.19,.07),(.44,.0),(.70,.08),(.76,.29),(.62,.54),(.34,.78),(.03,.975)],[(.03,.975),(.42,.965),(.87,.945)]],
'월':[[(.29,-.03),(.12,.005),(.055,.105),(.12,.21),(.29,.245),(.45,.20),(.505,.095),(.44,.0),(.27,-.035)],[(-.03,.36),(.32,.345),(.66,.33)],[(.315,.355),(.305,.49)],[(.69,.445),(.90,.43)],[(.925,-.06),(.94,.235),(.92,.525)],[(.21,.67),(.54,.66),(.885,.645),(.875,.82),(.55,.83),(.225,.84),(.215,1.015),(.55,1.015),(.93,.995)]],
'일':[[(.29,.0),(.11,.05),(.05,.19),(.13,.345),(.30,.385),(.46,.33),(.51,.18),(.44,.05),(.27,-.005)],[(.90,-.05),(.915,.22),(.895,.50)],[(.19,.60),(.53,.585),(.875,.57),(.865,.765),(.54,.775),(.205,.785),(.195,.98),(.54,.98),(.93,.96)]],
'공':[[(.16,.055),(.48,.035),(.81,.02),(.80,.15),(.76,.285)],[(.48,.20),(.475,.44)],[(-.04,.475),(.48,.46),(1.05,.445)],[(.50,.585),(.29,.625),(.21,.77),(.29,.925),(.50,.975),(.71,.925),(.79,.77),(.71,.63),(.48,.58)]],
'개':[[(.03,.155),(.24,.14),(.46,.125),(.41,.40),(.27,.65),(.03,.87)],[(.67,.02),(.655,.5),(.67,.94)],[(.675,.475),(.94,.46)],[(.97,-.03),(.985,.5),(.97,1.02)]],
}
W={'2': 0.62, '월': 0.72, '일': 0.7, '공': 0.68, '개': 0.68}
def word(t,gap=.16,seed=1):
    r=random.Random(seed); x=0; o=[]
    for c in t:
        if c==' ': x+=.22; continue
        w=W[c]; a=r.uniform(-.018,.018); dy=r.uniform(-.018,.018); k=r.uniform(.98,1.02)
        for s in G[c]: o.append([((px*w*k+x)+a*(py-.5),(py-.5)*k+.5+dy) for px,py in s])
        x+=w+gap
    return o,x-gap
def draw(S,w,h,Z,pw,out,m=.14,seed=5,env=None,dark=70):
    open(out+'.txt','w').write('\n'.join(f"{len(s)} "+' '.join(f'{x+m:.4f} {y+m:.4f}' for x,y in s) for s in S)); X,Y=int((w+2*m)*Z),int((h+2*m)*Z)
    e=dict(os.environ,PASS='26',LINE=str(.246*pw),KD=str(.02*600*.032/(Z*.246*pw)),PRESS='.95'); e.update(env or {}); subprocess.run(['./graphite',out+'.txt',str(X),str(Y),str(Z),str(pw),str(seed),out+'.f32'],check=True,capture_output=True,env=e)
    d=np.fromfile(out+'.f32',np.float32).reshape(2,Y,X); a=d[0]; os.remove(out+'.f32'); os.remove(out+'.txt'); col=np.array([30,30,34],np.float32)+np.clip(a-.75,0,1)[...,None]*dark; im=np.dstack([np.broadcast_to(col,(Y,X,3)),a*255]).clip(0,255).astype('uint8'); im=Image.fromarray(im,'RGBA'); im.save(out); return im,d[1]
if __name__=='__main__':
    t,Z,pw,out=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; S,w=word(t,float(sys.argv[5]) if len(sys.argv)>5 else .16,int(sys.argv[6]) if len(sys.argv)>6 else 1); im,_=draw(S,w,1.02,Z,pw,out); print(t,im.size,round(w,3))
