import { gl2, prog, quad, fit, texFloat, sdf, paper, fillText, VS, HEAD, seg, ptr } from '../lib.js';
// 앞에서 보면 '문제', 옆으로 돌리면 '해답'. 두 글자를 직각으로 뚫어 겹친 덩어리.
export default { id: 'solid', still: 5.5, tone: '화이트', name: '돌아가는 글자', idea: '앞에서 보면 ‘문제’, 옆에서 보면 ‘해답’인 입체 글자', light: 1,
  html: `<h1>AIrony</h1><p>AI가 만든 문제를<br>AI로 해결하는 해커톤</p>`, css: `background:#dcdad5;color:#0b1a4a`, cls: 'split',
  sub: `h1{font:800 clamp(38px,4.6vw,76px)/.9 Archivo;font-stretch:100%;letter-spacing:-.045em}p{font-weight:500;font-size:clamp(16px,1.35vw,20px)}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl), n = 256, m = 16, tx = s => texFloat(gl, n, n, sdf(paper(n, n, x => fillText(x, s, '400 $px "Gasoek One"', m, m, n - m * 2, n - m * 2))));
    const X = { a: tx('문'), b: tx('해'), c: tx('제'), d: tx('답') };
    const P = prog(gl, VS, HEAD + `uniform sampler2D a,b,c,d;uniform float ar,A1,A2,tall;uniform vec2 m,res;
const float S=.88;
float g(sampler2D s,vec2 p){vec2 u=p/(2.*S)*(1.-32./256.)+.5;vec2 k=clamp(u,.01,.99);return texture(s,k).r*2.*S/(1.-32./256.)+length(u-k)*2.*S;}
vec2 ro2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sx(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float one(vec3 p,sampler2D f,sampler2D s,float an){p.xz=ro2(p.xz,an);float o=max(max(abs(p.x),abs(p.y)),abs(p.z))-S-.1;if(o>.25)return o;float hy=abs(p.y)-S+.03;return sx(min(g(f,p.xy),max(abs(p.x-.1)-.045,hy)),min(g(s,vec2(p.z,p.y)),max(abs(p.z-.1)-.045,hy)),.02);}
float map(vec3 p){vec3 q=p,r=p;if(tall>.5){q.y-=1.03;r.y+=1.03;}else{q.x+=1.12;r.x-=1.12;}return min(one(q,a,b,A1),one(r,c,d,A2));}
float fl(){return tall>.5?-1.93:-.9;}
void main(){vec2 u=(uv*2.-1.)*vec2(ar,1.);float z0=tall>.5?max(1.55/ar*.94,3.15):1.28;if(tall<.5)z0=max(1.28,2.75/ar);u*=z0;
float el=.13-m.y*.05,az=m.x*.12;vec3 f=normalize(vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el))),r=normalize(cross(vec3(0,1,0),f)),w=cross(f,r);
vec3 ro=f*12.+(r*u.x+w*u.y)*.8+vec3(0,tall>.5?-.42:.12,0),rd=normalize(-f*12.+(r*u.x+w*u.y)*.2);
float z=8.,D=1.;bool hit=false;for(int i=0;i<90;i++){D=map(ro+rd*z);if(D<.0015){hit=true;break;}z+=D*.8;if(z>17.)break;}
float zf=(fl()-ro.y)/rd.y;bool gr=rd.y<0.&&zf>0.&&(!hit||zf<z);vec3 L=normalize(vec3(-.62,.95,.62));vec3 bg=vec3(.735,.72,.69);vec3 col=bg;
if(hit||gr){if(gr)z=zf;vec3 p=ro+rd*z,N=vec3(0,1,0);if(!gr){vec2 k=vec2(.0025,-.0025);N=normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}
float sh=1.,s=.02;for(int j=0;j<40;j++){float q=map(p+N*.006+L*s);sh=min(sh,14.*q/s);s+=clamp(q*.8,.015,.12);if(sh<.005||s>4.)break;}sh=clamp(sh,0.,1.);
float ao=0.,k=1.;for(int j=1;j<=5;j++){float t=.05*float(j*j)*.5;ao+=(t-min(map(p+N*t),gr?9.:p.y-fl()+9.))*k;k*=.6;}ao=clamp(1.-1.5*ao,0.,1.);
float df=max(dot(N,L),0.)*sh;
if(gr){float fade=smoothstep(8.5,2.5,length(p.xz-vec2(0,-.5)));col=bg*mix(1.,(.42+.58*sh)*(.45+.55*ao),fade);}
else{vec3 al=vec3(.012,.06,.42);float ri=pow(1.-max(dot(N,-rd),0.),4.);vec3 H=normalize(L-rd);col=al*(df*2.6+.55*ao*(.6+.4*N.y))+pow(max(dot(N,H),0.),40.)*sh*.16+ri*.12*ao+max(N.y,0.)*.05*ao;}}
col=pow(col,vec3(.4545));C=vec4(col,1);}`);
    return { draw(t) { fit(c, 1.6, 1.25e6); const T = t % 10, H = Math.PI / 2, go = d => (seg(T, 2 + d, 4.2 + d) - seg(T, 7 + d, 9.2 + d)) * H; P.use(); gl.viewport(0, 0, c.width, c.height); P.tex(X); P.set({ ar: c.width / c.height, A1: go(0), A2: go(.35), tall: c.height > c.width ? 1 : 0, m: [ptr.sx, ptr.sy], res: [c.width, c.height] }); Q(); } };
  } };
