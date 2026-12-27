# 첫 화면 연필의 그림자를 가장자리로 갈수록 자연스럽게 푼다. 멈춘 그림과 움직이는 장면이 같은 함수를 쓴다
#   그림자는 검정이고 연필은 색이 있으니, 이웃한 연필 속살의 밝기와 견주면 가장자리 화소마다 연필이 덮은 몫(A)을 알 수 있다
import numpy as np
from scipy.ndimage import maximum_filter
s=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
SET=dict(c=(4.6,-2.4),r=(12.2,7.4),d0=.30,k=.88)   # 가운데, 반지름(연필 굵기 단위), 옅어지기 시작하는 곳, 그림자의 세기
def shade(a,box,**o):
    p={**SET,**o}; x0,x1,y1,y0=box; h,w=a.shape[:2]; X=x0+(np.arange(w)+.5)/w*(x1-x0); Y=y1-(np.arange(h)+.5)/h*(y1-y0); (cx,cy),(rx,ry)=p['c'],p['r']
    d=np.sqrt(((X[None]-cx)/rx)**2+((Y[:,None]-cy)/ry)**2); f=(1-s((d-p['d0'])/(1-p['d0'])))*p['k']*s((X-x0)/.8)[None]*s((x1-X)/1.2)[None]*(s((y1-Y)/.8)*s((Y-y0)/.8))[:,None]
    al=a[...,3]; mx=a[...,:3].max(2); n=max(5,round(w/200))|1; m=maximum_filter(np.where(al>.985,mx,0),n); A=np.where(m>0,al*np.clip(mx/np.maximum(m*.92,1e-3),0,1),0); A=np.where(al>.985,al,A); A=np.where(A<.02,0,A)
    sh=np.where(al-A<.006,0,al-A); al2=A+sh*f; q=a.copy(); q[...,3]=al2; q[...,:3]=np.where((al2>.002)[...,None],np.clip(a[...,:3]*(al/np.maximum(al2,1e-4))[...,None],0,1),0); return q
