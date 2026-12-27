# 가로로 놓은 연필 그림에서 심 쪽, 몸통, 지우개 쪽을 잘라 길이를 마음대로 늘일 수 있는 그림(border-image)으로 만든다
# slice.py <bar.png> <1단위 픽셀> <출력.png>   그림(20×4 단위) 속 연필은 x 1.5 ~ 17.5, 가운데는 위에서 1.8
import sys, numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)/255; u=float(sys.argv[2]); h,w=a.shape[:2]
p=a.copy(); p[...,:3]*=p[...,3:]                      # 곱해진 값으로 섞는다
L,R=1.5+2.75,17.5-3.25                                # 심 쪽 조각의 오른쪽 끝, 지우개 쪽 조각의 왼쪽 끝
m=p[:,round((L+1.2)*u):round((R-1.2)*u)].mean(1,keepdims=True)   # 몸통 한 줄(평균)
l=p[:,:round(L*u)].copy(); r=p[:,round(R*u):].copy(); f=lambda n:(lambda t:t*t*(3-2*t))(np.linspace(0,1,n))[None,:,None]
n=round(.7*u); l[:,-n:]=l[:,-n:]*(1-f(n))+m*f(n); r[:,:n]=m*(1-f(n))+r[:,:n]*f(n)
# 쇠테 밑의 그림자가 몸통 밑보다 짙게 구워진다(쇠가 튕기는 빛을 빼고 굽기 때문). 몸통 쪽 그림자에 맞춘다
xs=R+np.arange(r.shape[1])/u; k=1-np.clip((xs-17.0)/.75,0,1); k=(k*k*(3-2*k)*np.clip((xs-R)/.6,0,1))[None,:]; ma=m[:,0,3].copy(); bd=np.where(ma>.5)[0]; y0,y1=bd.min()-3,bd.max()+3; mid=(y0+y1)//2; ma[y0:mid]=ma[y0]; ma[mid:y1+1]=ma[y1]   # 몸통 그림자만(칠한 자리는 바로 바깥 값으로)
sh=np.clip((.6-r[...,3])/.2,0,1); r[...,3]=r[...,3]+(np.minimum(ma[:,None],r[...,3])-r[...,3])*k*.88*sh
o=np.concatenate([l,np.repeat(m,8,1),r],1); al=np.clip(o[...,3:],1e-6,1); o[...,:3]=o[...,:3]/al
y=np.arange(h)/h; e=np.clip(np.minimum(y,1-y)/.09,0,1)[:,None]; e=e*e*(3-2*e); x=np.arange(o.shape[1]); ex=np.clip(np.minimum(x,o.shape[1]-1-x)/(.5*u),0,1)[None]; ex=ex*ex*(3-2*ex)
A=o[...,3]; body=np.clip((A-.8)/.15,0,1); A=A*(body+(1-body)*e*ex); o[...,3]=A
Image.fromarray((np.clip(o,0,1)*255+.5).astype('uint8'),'RGBA').save(sys.argv[3]); print(o.shape,'왼쪽',l.shape[1],'오른쪽',r.shape[1],'단위',u,'높이/단위',h/u)
