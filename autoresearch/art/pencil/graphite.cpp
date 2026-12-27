// 흑연 글씨. 획(점들)을 여러 번 덧그어 종이 결에 묻힌다. 출력: 진하기(0~1)와 써지는 때(0~1)
// graphite <획.txt> <가로> <세로> <픽셀/단위> <굵기> <씨앗> <out.f32>
#include <cstdio>
#include <cmath>
#include <vector>
#include <cstdlib>
#include <algorithm>
using namespace std; typedef float F; struct P{F x,y;};
static unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static F vn(F x,F y,int s){int i=floor(x),j=floor(y);F u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);auto r=[&](int a,int b){return (hs(a,b,s)&0xffffff)/16777215.f;};return (r(i,j)*(1-u)+r(i+1,j)*u)*(1-v)+(r(i,j+1)*(1-u)+r(i+1,j+1)*u)*v;}
static F fb(F x,F y,int s,int o){F a=.5,t=0,n=0;for(int i=0;i<o;i++){t+=a*vn(x,y,s+i);n+=a;x=x*2.03f+7.1f;y=y*2.03f+3.7f;a*=.55f;}return t/n;}
int main(int c,char**v){int W=atoi(v[2]),H=atoi(v[3]);F Z=atof(v[4]),PW=atof(v[5]);int sd=atoi(v[6]);
 vector<vector<P>> S;{FILE*f=fopen(v[1],"r");int n;while(fscanf(f,"%d",&n)==1){vector<P> s(n);for(auto&p:s)if(fscanf(f,"%f %f",&p.x,&p.y)!=2)return 1;S.push_back(s);}fclose(f);}
 // 부드러운 곡선(캣멀롬)으로 잇는다
 auto cr=[&](vector<P>&s,F u){int n=s.size()-1;F q=u*n;int i=min(n-1,(int)q);F t=q-i;auto g=[&](int k){return s[max(0,min(n,k))];};P a=g(i-1),b=g(i),d=g(i+1),e=g(i+2);if(i==0)a={2*b.x-d.x,2*b.y-d.y};if(i==n-1)e={2*d.x-b.x,2*d.y-b.y};F t2=t*t,t3=t2*t;auto h=[&](F A,F B,F C,F D){return .5f*(2*B+(C-A)*t+(2*A-5*B+4*C-D)*t2+(3*B-A-3*C+D)*t3);};return P{h(a.x,b.x,d.x,e.x),h(a.y,b.y,d.y,e.y)};};
 vector<F> G(W*H),D(W*H,0),T(W*H,2);
 F gs=getenv("GRAIN")?atof(getenv("GRAIN")):1.f;
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){F X=x/gs,Y=y/gs;F a=fb(X*.36f,Y*.36f,11,2),b=fb(X*.13f+a*1.2f,Y*.15f,31,3),d=fb(X*.05f,Y*.05f,51,2);G[y*W+x]=a*.52f+b*.36f+d*.12f;}
 vector<F> M;if(getenv("MASK")){M.resize(W*H);FILE*f=fopen(getenv("MASK"),"rb");if(!f||fread(M.data(),4,W*H,f)!=(size_t)W*H)return 1;fclose(f);} // 자리마다 흑연이 묻는 정도(눌러쓴 자국에는 묻지 않는다)
 vector<F> len;F tot=0;for(auto&s:S){F l=0;P o=cr(s,0);for(int i=1;i<=200;i++){P p=cr(s,i/200.f);l+=hypot(p.x-o.x,p.y-o.y);o=p;}len.push_back(l);tot+=l+.35f;}
 int NP=getenv("PASS")?atoi(getenv("PASS")):15;F LW=getenv("LINE")?atof(getenv("LINE")):.17f,PRESS=getenv("PRESS")?atof(getenv("PRESS")):1.f,KD=getenv("KD")?atof(getenv("KD")):.008f;
 F t0=0;for(size_t k=0;k<S.size();k++){F L=len[k],t1=t0+L/tot;
  for(int q=0;q<NP;q++){ // 한 획을 여러 번 덧긋는다. 가운데가 진하고 가장자리는 선이 삐져나온다
   F r1=(hs(k,q,sd)&0xffff)/65535.f,r2=(hs(k,q,sd+1)&0xffff)/65535.f,r3=(hs(k,q,sd+2)&0xffff)/65535.f,r4=(hs(k,q,sd+3)&0xffff)/65535.f;
   F off=((q+.5f)/NP*2-1)*(PW*.5f-LW*.42f)+(r1-.5f)*PW*.09f,sl=(r2-.5f)*PW*.22f;F a0=-(r3)*.05f*min(1.f,1/L),a1=1+(r4-.2f)*.05f*min(1.f,1/L);F pr=PRESS*(.62f+.5f*r2)*(1-.32f*pow(fabs(off)/(PW*.5f),3));F lw=LW*(.8f+.45f*r3);
   int N=max(8,(int)(L*Z*1.1f));
   for(int i=0;i<=N;i++){F u=a0+(a1-a0)*i/N;F uc=max(0.f,min(1.f,u));P p=cr(S[k],uc),p2=cr(S[k],min(1.f,uc+.01f)),p1=cr(S[k],max(0.f,uc-.01f));F dx=p2.x-p1.x,dy=p2.y-p1.y,l=hypot(dx,dy)+1e-6f;dx/=l;dy/=l;p.x+=dx*(u-uc)*L;p.y+=dy*(u-uc)*L;
     F wb=(vn(u*L*1.7f+q*13.1f,k*7.3f,sd+5)-.5f)*PW*.13f+(vn(u*L*6+q*3.1f,k*2.3f,sd+6)-.5f)*PW*.03f;F of=off+sl*(u-.5f)+wb;
     F cx=(p.x-dy*of)*Z,cy=(p.y+dx*of)*Z,rad=lw*.5f*Z,P0=pr*(.78f+.44f*vn(u*L*3.1f,q*5.7f+k,sd+9));F e=min(1.f,min((u-a0),(a1-u))*L/.10f+.35f);P0*=e;F tm=t0+(t1-t0)*uc+q*.0011f;
     int x0=max(0,(int)(cx-rad-1)),x1=min(W-1,(int)(cx+rad+1)),y0=max(0,(int)(cy-rad-1)),y1=min(H-1,(int)(cy+rad+1));
     for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){F d2=((x-cx)*(x-cx)+(y-cy)*(y-cy))/(rad*rad);if(d2>=1)continue;F s=P0*(1-d2*d2);F g=G[y*W+x];F th=.72f-.52f*s;F dep=max(0.f,min(1.f,(g-th)/.16f))*s;int o=y*W+x;if(!M.empty())dep*=M[o];D[o]+=dep*KD;if(dep>.02f&&tm<T[o])T[o]=tm;}
   }}
  t0=t1+.35f/tot;}
 FILE*f=fopen(v[7],"wb");for(int i=0;i<W*H;i++){F a=1-exp(-D[i]*2.1f);fwrite(&a,4,1,f);}fwrite(T.data(),4,W*H,f);fclose(f);printf("길이 %.2f\n",tot);}
