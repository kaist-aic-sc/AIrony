import { gl2, prog, quad, fit, texCanvas, paper, nameText, clamp, room, VS, HEAD, NOISE } from '../lib.js';
// 같은 글자를 위에서 아래로 스캔한다. 내려갈수록 종이가 더 흔들려서 맨 윗줄은 멀쩡하고 아랫줄은 깨진다.
const WD = ['extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded'], D = 4.6;
export default { id: 'scan', eye: .26, tone: '다크', name: '스캔 오류', idea: '스캔할 때마다 글자가 다르게 깨지는 화면', still: 1.6,
  named: 1, css: `background:#0a0b0a;color:#f0f2ec`, cls: 'lb',
  sub: `.ln{font-weight:900;letter-spacing:-.05em}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), tx = el.querySelector('.hero .t'); let X, key, L;
    const P = prog(gl, VS, HEAD + `uniform sampler2D X;uniform vec2 S,E;uniform vec4 B,A;uniform float f,ps,N;${NOISE}
const float TAU=6.2832;
// 지나간 줄(q)마다 그 순간의 흔들림이 기록된다. k 는 몇 번째 스캔인지
vec2 slip(float q,float v,float k,float i){float e=smoothstep(.12,.95,q),m=mod(k,3.),a=h(vec2(k,3.)),b=h(vec2(k,8.)),c=h(vec2(k,5.));e*=e;
float w=sin(TAU*(q*(1.4+a)+b)),z=q*(9.+4.*b)+a*7.,j=mix(h(vec2(floor(z),k)),h(vec2(floor(z)+1.,k)),smoothstep(.4,.6,fract(z)))*2.-1.,s=sin(TAU*(q*(7.+3.*a)+c));
return e*vec2(m<.5?w*.8+s*.2:m<1.5?j*.75+w*.25:s*.45+w*.55,sin(TAU*v)/TAU*(h(vec2(k,i+20.))*1.8-.9));}
void main(){vec2 p=vec2(uv.x,1.-uv.y)*S;float q=(p.y-A.x)/(A.y-A.x),g=f-(q*.74+.05),nw=step(0.,g),k=mod(ps-1.+nw,48.);g+=1.-nw;
float lit=(1.-smoothstep(.93,1.,q))*smoothstep(E.x-70.,E.x+60.,p.x),y=(p.y-B.y)/A.z,i=clamp(floor(y),0.,N-1.),v=(y-i)*A.z/B.w;vec2 s=slip(q,v,k,i);v+=s.y;
// 밀린 줄이 화면 밖으로 나가지 않게 가장자리에서 눌러 준다
float x=s.x*A.w,M=E.y,l=x<0.?-M*(1.-exp(x/M)):x,r=B.z+(x>0.?M*(1.-exp(-x/M)):x),u=(p.x-B.x-l)/(r-l);
float cb=(.012+.05*abs(s.x)+.06*exp(-g*30.))*A.w/B.z;vec3 ink=vec3(0);for(float j=-1.;j<1.1;j+=.3333)ink+=max(1.-1.5*abs(j+vec3(.6,0,-.6)),0.)*texture(X,vec2(u-j*cb,1.-v)).r*.5;
ink*=step(0.,v)*step(v,1.);
float d=(q-(f-.05)/.74)*(A.y-A.x)/A.w,on=smoothstep(.0,.05,f)*(1.-smoothstep(.70,.79,f))*lit;
vec3 col=vec3(.030,.033,.030)+ink*vec3(.93,.95,.90)*(1.-mix(.08,.5,q)*smoothstep(.4,1.,g)+on*.4*exp(-abs(d)*1.4))*(.95+.05*n(vec2(3.,p.y*2.)));
col*=1.+.9*exp(-g*16.)*lit;
col+=on*(vec3(.80,1.,.86)*(exp(-abs(d)*30.)*1.6+exp(-abs(d)*2.)*.4*(.4+ink.g))+vec3(.3,1.,.6)*exp(-abs(d-.05)*66.)*.5);
C=vec4(pow(clamp(col+(h(gl_FragCoord.xy)-.5)*.018,0.,1.),vec3(.92)),1);}`);
    // 글자 놓을 자리: 세로 화면과 가로 화면은 글 위(너무 납작해지면 글 오른쪽)에 두 줄. 글이 폭을 다 쓰는 낮은 화면은 글 위에 한 줄
    // 넓은 화면은 글이 아래에 한 줄로 깔려 늘 글 위에 둔다. 낮은 창에서는 두 줄이 납작해지지 않게 폭을 줄여 가운데에 놓고(z), 많이 줄여야 하면 한 줄로 크게 쓴다
    const lay = (W, H) => { const r = at0(), g = tx.offsetLeft + parseFloat(getComputedStyle(tx).paddingLeft), T = tx.offsetTop, z = r.side && (T - r.y - 48) * 3.43, flat = !r.tall && (z ? z < W * .8 : tx.offsetWidth > W * .6), n = flat ? 1 : 2, y = r.y + (r.tall ? 26 : flat ? 12 : 22), line = b => (b - y) / (n + (n - 1) * .04);
      const up = r.tall || flat || z || (W - 2 * g) / line(T - 26) < 6.4, b = up ? T - (flat ? 12 : 26) : H - 26, l = up ? g : g * 2.5 + tx.offsetWidth, w = Math.min(W - g - l, flat ? line(b) * 5 : z || W), x = z ? (W - w) / 2 : l, h = Math.min(line(b), w / (r.tall ? 1.72 : 2.1));
      return { x, w, h, n, y: y + (b - y - h * n) * (h < line(b) ? .16 : 0), st: h + (b - y - h * n) / Math.max(1, n - 1) * (h < line(b) ? .66 : 1), top: r.y, bot: up ? T - 6 : H, l: up ? -99 : x, m: g * (up ? .8 : .4) }; };
    return { draw(t) { fit(c, 2, 2.6e6); const W = c.clientWidth, H = c.clientHeight, r = at0(), k = [c.width, W, H, r.y, r.h, tx.offsetTop].join();
      if (k !== key) { key = k; L = lay(W, H); if (X) gl.deleteTexture(X); const d = c.width / W * 1.4, w = Math.round(L.w * d), h = Math.round(L.h * d); X = texCanvas(gl, paper(w, h, x => nameText(x, `900 ${WD[clamp(Math.round((L.w / L.h - 2.8) / .4), 0, 5)]} $px Archivo`, 3, 3, w - 6, h - 6))); }
      const a = (t + 1.6) / D, ps = Math.floor(a); P.use(); gl.viewport(0, 0, c.width, c.height); P.tex({ X }); P.set({ S: [W, H], E: [L.l, L.m], B: [L.x, L.y, L.w, L.h], A: [L.top, L.bot, L.st, L.h * .42], f: a - ps, ps: ps % 48, N: L.n }); Q(); } };
  } };
