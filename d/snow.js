import { gl2, prog, quad, fit, fbo, texCanvas, paper, VS, HEAD, NOISE, ptr, seg, room } from '../lib.js';
// 첫눈 위에 눌린 글자. 눈이 내려 덮이고, 다시 꾹 찍힌다. 손가락이나 커서가 지나가면 자국이 남는다.
export default { id: 'snow', still: 0, tone: '화이트', name: '첫눈', idea: '눈에 찍힌 글자가 다시 눈으로 덮이는 화면', light: 1,
  named: 1, tip: '눈 위에 그림을 그려 보세요.', css: `background:#dfe6f2;color:#16233f`, cls: 'lb',
  sub: `.ln{font:800 clamp(29px,4.2vw,66px)/1.18 Hahmlet;letter-spacing:-.045em}@media(max-width:349px){.go p{letter-spacing:-.03em}}@media(min-width:601px){.tip{top:84px}}@media(min-width:701px){.tip{top:38px;left:calc(var(--g) + 88px);transform:translateY(-50%)}}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), tx = el.querySelector('.hero .t');
    // 바뀌지 않는 눈밭: r 높낮이, g 굵은 결, b 고운 결, a 눈이 먼저 쌓이는 자리
    const K = prog(gl, VS, HEAD + `uniform float ar,box;${NOISE}
void main(){vec2 q=uv*vec2(ar,1.);C=vec4(n(q*1.4+2.)*.10+n(q*3.1+5.)*.028+fb(q*7.)*.004,fb(q*7.6/box),fb(q*46.),n(q*4.6/box)*.6+n(q*11./box)*.4);}`);
    // r 눌린 깊이, g 가장자리로 밀려난 눈, b 그 둘을 더한 높이
    const S = prog(gl, VS, HEAD + `uniform sampler2D B,M,N;uniform float ar,dt,st,rim,fall,on,dep;uniform vec2 a,b;
void main(){vec2 o=texture(B,uv).rg,m=texture(M,uv).rg;vec4 z=texture(N,uv);o=max(o-dt*fall*(.62+.5*z.a+.3*z.b),0.);
vec2 q=uv*vec2(ar,1.),e=q-a,f=b-a;float d=length(e-f*clamp(dot(e,f)/max(dot(f,f),1e-6),0.,1.)),w=.02*(1.+.3*z.g);
float pr=max(on*smoothstep(w,w*.5,d),st*smoothstep(.16+z.g*.16,.74+z.g*.16,m.r)),ri=max(on*smoothstep(w*2.,w*1.1,d),rim*smoothstep(.12,.5,m.g));
o.r=max(o.r,pr*(.88+.12*z.b));o.g=max(o.g,ri*smoothstep(.42,.72,z.g))*(1.-smoothstep(.0,.5,o.r));
C=vec4(o,z.r-o.r*dep+o.g*dep*.12+z.b*.0011*(1.+3.*o.g+4.*o.r),1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B;uniform float ar,t,dep,gust;uniform vec2 px;${NOISE}
float H(vec2 u){return texture(B,u).b;}
void main(){vec2 q=uv*vec2(ar,1.),e=px*1.5;vec4 o=texture(B,uv);float z=o.b;vec3 N=normalize(vec3(H(uv-vec2(e.x,0))-H(uv+vec2(e.x,0)),H(uv-vec2(0,e.y))-H(uv+vec2(0,e.y)),2.*e.y));
const vec3 L=vec3(-.767,.492,.413);float df=max(dot(N,L),0.),op=0.,j=h(gl_FragCoord.xy*.7317);vec2 l=vec2(-.842/ar,.54)*dep*(.15+.85*o.r),lw=vec2(.54/ar,.842)*dep*o.r*(fract(j*7.3)-.5)*.5;
vec3 col=vec3(.95,.965,.985)*(vec3(.53,.625,.765)*(.6+.4*N.z)+vec3(1.08,.95,.78)*df*.88);
// 눌린 자리: 빛이 드는 쪽 벽 아래가 가장 어둡고, 맞은편 벽은 빛을 받는다
for(int i=0;i<6;i++)op+=texture(B,uv+(l+lw)*(float(i)+j)*.17).r;op/=6.;
float wl=1.-clamp((texture(B,uv-l*.06).r*.45+texture(B,uv-l*.15).r*.33+texture(B,uv-l*.3).r*.22)/max(o.r,.15),0.,1.);
float dp=smoothstep(.1,1.,o.r);vec3 pit=mix(mix(vec3(.5,.6,.78),vec3(.075,.13,.275),dp),mix(vec3(.66,.75,.89),vec3(.17,.275,.485),dp),op)*(.62+.92*df);pit=mix(pit,vec3(1.,.985,.965)*(.8+.22*df),wl*sqrt(wl));
col=mix(col,pit,smoothstep(.02,.3,o.r));float sh=1.-o.r;
vec2 g=floor(gl_FragCoord.xy/1.5)*.7317;float s=h(g),tw=pow(max(0.,sin(s*400.+t*1.3)),24.);col+=step(.997,h(g+9.))*tw*sh*1.1;
for(int i=0;i<4;i++){float k=1.+float(i)*.75,sz=.0095/k*(1.+.35*gust);vec2 p=q*k*3.2+vec2(sin(t*.35+k*3.)*.25+t*.09*k,t*(.34+.07*k));p.x+=sin(p.y*1.7+k)*.2;vec2 id=floor(p),f=fract(p)-.5;vec2 o=(vec2(h(id+k),h(id+k+5.))-.5)*.7;float d=length(f-o)/(k*3.2);sz*=.02+smoothstep(0.,.12,h(id+k*2.)-.5+.5*gust);float fl=smoothstep(sz,sz*.25,d);col=mix(col,vec3(1.04),fl*.95);}
col*=1.-.12*length(uv-vec2(.35,.6));C=vec4(pow(clamp(col,0.,1.),vec3(.93)),1);}`);
    const pen = (x, f) => { if ('letterSpacing' in x) x.letterSpacing = '-.03em'; x.font = `800 ${f}px Hahmlet`; return x; }; let N, A, B, M, box, key, r0, lx = -9, ly = -9, sky = 0;
    // 글자 크기 1일 때의 너비. 자간을 못 쓰는 브라우저에서는 조금 넓게 나온다
    const m0 = pen(document.createElement('canvas').getContext('2d'), 100).measureText('AIrony'), wd = (m0.actualBoundingBoxLeft + m0.actualBoundingBoxRight) / 100;
    // 글자 자리: 세로 화면은 빈 자리 가운데, 가로 화면은 글 위와 글 오른쪽 가운데 글자가 더 크게 들어가는 쪽
    const lay = r => { const w = c.clientWidth, g = Math.max(20, w * .032), put = (x, y, W, H) => { const f = Math.min(W / wd, H * .9 / .985); return { f, x: x + (W - f * wd) / 2, y: y + (H - f * .985) / 2 + f * .765 }; };
      if (r.tall) return put(g, r.y, w - 2 * g, r.h);
      const x = tx.offsetLeft + tx.offsetWidth + 32, a = put(g, r.y, w - 2 * g, tx.offsetTop - r.y), b = put(x, r.y, w - g - x, r.h - 20); return a.f > b.f * 1.25 ? a : b; };
    const build = r => { const w = c.width, h = c.height, z = w / c.clientWidth, p = lay(r), f = p.f * z; if (A) { N.free(); A.free(); B.free(); gl.deleteTexture(M); } N = fbo(gl, w, h); A = fbo(gl, w, h); B = fbo(gl, w, h); box = f * .765 / h;
      K.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, N.f); gl.viewport(0, 0, w, h); K.set({ ar: w / h, box }); Q(); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.clearColor(0, 0, 0, 1); gl.clear(16384);
      M = texCanvas(gl, paper(w, h, x => { pen(x, f).globalCompositeOperation = 'lighter'; x.shadowOffsetX = w; for (const [col, b] of [['#f00', .014], ['#0f0', .05]]) { x.shadowColor = col; x.shadowBlur = f * b * 2; x.fillText('AIrony', p.x * z - w, p.y * z); } })); };
    return { warm: 1, draw(t, dt) { const r = at0(), q = r === r0 ? key : tx.offsetTop + '/' + tx.offsetWidth; r0 = r; if (fit(c, 1.5, 1.5e6) || q !== key) { key = q; build(r); }
      const ar = c.width / c.height, T = (t + 1.2) % 16, st = T < 13 ? .4 * seg(T, 0, .4) + .6 * seg(T, .3, 1.1) : 0, rim = T < 13 ? seg(T, .3, 1.1) * (r.tall ? .55 : 1) : 0, fall = .5 * seg(T, 13, 13.8), gust = seg(T, 11.4, 13.4) * (1 - seg(T, 14.5, 16)), dep = Math.max(.03, box * (r.tall ? .44 : .3)), x = (ptr.x * .5 + .5) * ar, y = 1 - (.5 - ptr.y * .5) * innerHeight / c.clientHeight, len = Math.hypot(x - lx, y - ly), on = ptr.on && len > .0008 && len < .4 ? 1 : 0, px = [1 / c.width, 1 / c.height];
      S.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, B.w, B.h); S.tex({ B: A.t, M, N: N.t }); S.set({ ar, dt, st, rim, fall, dep, on, a: [lx, ly], b: [x, y] }); Q(); [A, B] = [B, A]; if (ptr.on) { lx = x; ly = y; } else lx = -9;
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); D.tex({ B: A.t }); D.set({ ar, t: sky += dt * (1 + .8 * gust), dep, gust, px }); Q(); } };
  } };
