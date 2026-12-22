// 손 하나를 거리장으로. e=0 이면 손가락 다섯, e=1 이면 여섯.
export const HAND = `
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float fin(vec3 p,vec3 o,float an,float L,float r,float cu){vec3 u=vec3(sin(an),cos(an),0.);vec3 a=o,b=a+u*L*.46+vec3(0,0,cu*L*.1),d=b+u*L*.3*cos(cu)+vec3(0,0,L*.3*sin(cu)),f=d+u*L*.22*cos(cu*1.9)+vec3(0,0,L*.22*sin(cu*1.9));
float x=cap(p,a,b,r*1.1,r*.96);x=sm(x,cap(p,b,d,r*1.04,r*.9),.03);x=sm(x,cap(p,d,f,r*.95,r*.76),.025);
vec3 z=vec3(0,0,r*1.02);x+=.003*exp(-pow(length((p-b-z)*vec3(.5,3.,1.))/r*2.,2.))+.003*exp(-pow(length((p-d-z)*vec3(.5,3.,1.))/r*2.,2.));return x;}
float map(vec3 p,float e,float br,float cl){
 vec3 q=p-vec3(0,-.1,0);q.x/=1.+.12*q.y;float d=length(max(abs(q)-vec3(.27+.05*e,.3,.035),0.))-.12;
 d=sm(d,cap(p,vec3(.02,-.45,-.02),vec3(.05,-3.4,-.1),.235,.33),.2);
 d=sm(d,length((p-vec3(-.23,-.2,.1))*vec3(1,.75,1))-.17,.16);d=sm(d,length((p-vec3(.25,-.3,.07))*vec3(1.2,.6,1))-.13,.14);
 float s=mix(.245,.2,e),x0=-.37-.04*e;
 d=sm(d,fin(p,vec3(x0,.3,0),-.2-.05*e+br,.72,.088,.32+br+cl),.09);
 d=sm(d,fin(p,vec3(x0+s,.35,0),-.06-.05*e,.83,.092,.22-br+cl),.09);
 d=sm(d,fin(p,vec3(x0+s*2.,.34,0),.07-.03*e,.78,.09,.28+br+cl),.09);
 d=sm(d,fin(p,vec3(x0+s*3.,.27,0),mix(.24,.17,e)-br,mix(.6,.71,e),mix(.078,.086,e),.36+cl),.09);
 if(e>.01)d=sm(d,fin(p,vec3(x0+s*3.+.19*e,.27-.1*e,0),.3-br,.6*e,.078*min(1.,e*2.),.4+cl),.09);
 vec3 a=vec3(-.27,-.3,.06),b=vec3(-.55,-.02,.17),f=vec3(-.7,.22,.2),g=vec3(-.77,.4,.17);
 float h=sm(cap(p,a,b,.14,.112),cap(p,b,f,.112,.095),.05);h=sm(h,cap(p,f,g,.098,.078),.04);d=sm(d,h,.12);
 if(p.z>0.){float c1=abs(length(p.xy-vec2(-.46,-.42))-.42),c2=abs(p.y-.13-.35*p.x*p.x-.1*p.x),c3=abs(p.y-.0+.32*p.x);float in1=smoothstep(.45,.3,abs(p.x));d+=.011*in1*(exp(-c1*c1*2600.)+exp(-c2*c2*2600.)*smoothstep(-.25,-.1,p.x)+.8*exp(-c3*c3*2600.)*smoothstep(.3,.15,p.x));}
 return d;}
mat3 rot(float y,float x){return mat3(cos(y),0,-sin(y),0,1,0,sin(y),0,cos(y))*mat3(1,0,0,0,cos(x),sin(x),0,-sin(x),cos(x));}
// 반환: x 밝기, y 맞았는지
vec2 shade(vec2 u,mat3 r,float e,float br,float cl){vec3 ro=r*vec3(u*.62,3.),rd=r*normalize(vec3(u*.2,-1.6));float z=1.6,d;for(int i=0;i<60;i++){d=map(ro+rd*z,e,br,cl);if(d<.002||z>5.)break;z+=d*.85;}
 if(d>.01)return vec2(0);vec3 p=ro+rd*z;vec2 k=vec2(.004,-.004);vec3 n=normalize(k.xyy*map(p+k.xyy,e,br,cl)+k.yyx*map(p+k.yyx,e,br,cl)+k.yxy*map(p+k.yxy,e,br,cl)+k.xxx*map(p+k.xxx,e,br,cl));
 vec3 L=r*normalize(vec3(-.75,.62,.55));float df=max(dot(n,L),0.),sh=1.,w=.03;for(int j=0;j<18;j++){float s=map(p+n*.01+L*w,e,br,cl);sh=min(sh,9.*s/w);w+=clamp(s,.03,.16);if(sh<.01||w>1.5)break;}
 float ao=clamp(map(p+n*.12,e,br,cl)/.12,0.,1.),ri=pow(1.-max(dot(n,-rd),0.),2.6);
 return vec2((df*mix(.12,1.,clamp(sh,0.,1.))*.92+ao*.09+ri*.48*max(dot(n,r*vec3(.9,.1,-.1)),0.))*mix(.6,1.,ao),1);}
`;
