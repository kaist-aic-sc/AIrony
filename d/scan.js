import { gl2, prog, quad, fit, texCanvas, paper, fillText, VS, HEAD, NOISE, ptr } from '../lib.js';
export default { id: 'scan', tone: '다크', name: '스캔 오류', idea: '스캔할 때마다 글자가 다르게 깨지는 화면',
  html: `<h1 class="hid">AIrony</h1><p class="big">AI가 만든 문제를<br>AI로 해결하는 해커톤</p>`, css: `background:#0a0b0a;color:#f0f2ec`, cls: 'lb', bar: 1,
  sub: `.big{font:900 clamp(22px,2.2vw,34px)/1.2 "Gothic A1";letter-spacing:-.05em}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl); let X, key;
    const P = prog(gl, VS, HEAD + `uniform sampler2D X;uniform float t,ar,y0,ps,mx;${NOISE}
// 지나간 줄(y)마다 그 순간의 손떨림이 기록된다
vec2 slip(float y,float k){float s=fb(vec2(y*2.4+k*17.,k*3.)),q=n(vec2(y*7.+k*11.,4.)),am=.35+.65*h(vec2(k,2.));float hold=smoothstep(.56,.62,q)*(1.-smoothstep(.72,.8,q));return vec2((s-.5)*.75*am+.05*sin(y*38.+k)*smoothstep(.5,.75,n(vec2(y*3.+k*5.,8.))),(fb(vec2(y*3.+k*7.,9.))-.5)*.3*am+hold*(fract(y*2.)-.5)*.0);}
float T(vec2 u){return texture(X,vec2(u.x,clamp(u.y,.002,.998))).r;}
float pic(vec2 u,float k){vec2 s=slip(u.y,k);float b=0.;for(int i=0;i<5;i++){float o=(float(i)-2.)*.0009;b+=T(u+vec2(s.x/ar*1.1+o*(1.+abs(s.x)*8.),s.y));}return b/5.;}
void main(){float new=step(y0,uv.y),k=ps-1.+new;float d=uv.y-y0;float v=pic(uv,k);float r=pic(uv+vec2(.0016,0),k),b=pic(uv-vec2(.0016,0),k);
float ln=.94+.06*n(vec2(3.,uv.y*900.)),g=h(floor(gl_FragCoord.xy*.7)+k);vec3 pa=vec3(.035,.04,.037)+.02*fb(uv*vec2(ar,1.)*6.);vec3 col=mix(pa,vec3(.93,.95,.90),vec3(r,v,b))*ln;col+=(g-.5)*.05;col*=mix(.55,1.,new)+.0;
col*=1.+.9*exp(-max(d,0.)*9.)*new;float l=exp(-abs(d)*260.),gl0=exp(-abs(d)*22.);col+=vec3(.80,1.,.86)*(l*1.5+gl0*.34*(.5+v))+vec3(.3,1.,.6)*exp(-abs(d+.004)*600.)*.6;
C=vec4(pow(clamp(col,0.,1.),vec3(.92)),1);}`);
    return { draw(t) { fit(c, 2, 2.6e6); const w = c.width, h = c.height, k = w + 'x' + h; if (k !== key) { key = k; if (X) gl.deleteTexture(X); X = texCanvas(gl, paper(w, h, x => { const q = h > w, n = q ? 5 : 2, H = h * (q ? .7 : .8) / n; for (let i = 0; i < n; i++) fillText(x, 'AIrony', '900 $px Archivo', w * .03, h * .12 + i * H + H * .05, w * .94, H * .88); })); }
      const D = 4.6, u = (t + 2) / D, ps = Math.floor(u), f = u - ps; P.use(); gl.viewport(0, 0, w, h); P.tex({ X }); P.set({ t, ar: w / h, y0: 1.06 - f * 1.12, ps: ps % 50, mx: ptr.sx }); Q(); } };
  } };
