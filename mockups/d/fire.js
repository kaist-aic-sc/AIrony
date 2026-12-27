import { gl2, prog, quad, fit, fbo, texCanvas, paper, VS, HEAD, NOISE, ptr, room, seg } from '../lib.js';
// 양쪽에서 번져 온 불이 글자 위에서 만난다. 이전 프레임을 위로 흘려보내는 방식.
// bx: 글자 상자(왼쪽, 밑줄, 너비, 높이). 불이 번진 정도 front 는 글자 양 끝에서 가운데로 잰다.
const F = `uniform vec4 bx;uniform float ar,k,t,life,sc;
float front(vec2 u){float s=(u.x-bx.x)/bx.z,e=(fb(vec2(s*5.,(u.y-bx.y)/(bx.z*ar)*6.)+3.)-.5)*.34;return k-min(s,1.-s)*1.02+e;}`;
export default { id: 'fire', eye: .72, still: 4.8, tone: '다크', name: '맞불', idea: '양쪽에서 번진 불이 글자에서 만나는 화면',
  named: 1, cls: 'lb', css: `background:#060403;color:#ece6da;font-family:Hahmlet,serif`,
  sub: `.ln{font:800 var(--line,28px)/1.18 Hahmlet;letter-spacing:-.04em}@media(max-width:349px){.go p{letter-spacing:-.03em}}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el);
    const S = prog(gl, VS, HEAD + `uniform sampler2D B,M,G;uniform float dt,lean,top,fuel;uniform vec2 px,mo;${NOISE}${F}
void main(){vec2 q=vec2(uv.x*ar,uv.y)*sc;float e=.07;vec2 w=q*5.6-vec2(0,t*1.7);float a=fb(w),b1=fb(w+vec2(e,0)),b2=fb(w+vec2(0,e));vec2 cu=vec2(b2-a,-(b1-a))/e;
float s=(uv.x-bx.x)/bx.z;float r0=texture(B,uv).r;vec2 v=vec2(cu.x*.18,.24+.3*min(r0,1.2)+cu.y*.11);v.x+=(n(vec2(t*.6,q.y*2.))-.5)*.12+lean*clamp((.5-s)*4.,-1.,1.);vec2 b=uv-v*dt/vec2(ar*sc,sc);
vec4 o=(texture(B,b)*6.+texture(B,b+vec2(px.x,0))+texture(B,b-vec2(px.x,0))+texture(B,b+vec2(0,px.y))+texture(B,b-vec2(0,px.y)))/10.;
float heat=o.r*exp(-dt*(1.15+9.*smoothstep(top-.09,top,uv.y)))-dt*(.1+.5*n(q*11.-vec2(0,t*2.8)));
float m=texture(M,uv).r,g=texture(G,uv).r,fr=front(uv),on=smoothstep(0.,.04,fr),hot=on*(1.-smoothstep(.12,.5,fr));
float tg=smoothstep(.26,.66,n(q*vec2(9.,5.)+vec2(0,-t*1.8))+.25*hot)*.62+.38;
float src=smoothstep(.04,.34,g-texture(G,uv+vec2(0,.07/sc)).r)*(hot*.75+on*fuel)*tg;
float d=length((uv-mo)*vec2(ar,1.)*sc);src+=.5*exp(-d*d*900.)*m;heat=max(heat,0.)+src*dt*8.;C=vec4(min(heat,1.4),0,0,1);}`);
    const L = prog(gl, VS, HEAD + `uniform sampler2D B;uniform vec2 px;
void main(){float s=0.,w=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 o=vec2(x,y);float g=exp(-dot(o,o)*.16);s+=g*min(texture(B,uv+o*px).r,1.2);w+=g;}C=vec4(s/w,0,0,1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B,M,G,L;${NOISE}${F}
vec3 bb(float x){x=clamp(x,0.,1.6);return vec3(2.6*smoothstep(.02,.72,x),1.35*pow(smoothstep(.08,1.4,x),1.5),.7*pow(smoothstep(.6,1.6,x),2.2));}
void main(){vec2 q=vec2(uv.x*ar,uv.y)*sc;float r=texture(B,uv).r,m=texture(M,uv).r;vec2 g=texture(G,uv).rg;float lt=texture(L,uv).r,fr=front(uv),on=smoothstep(-.02,.1,fr)*life,gr=fb(vec2(uv.x-bx.x,(uv.y-bx.y)/ar)/bx.z*70.);
vec3 col=vec3(.02,.014,.011)+vec3(.5,.12,.02)*lt*.5;
float tp=smoothstep(-.05,.11,fr)*(.86+.14*smoothstep(.42,.9,g.g))*life*mix(.55+.9*gr,1.,life),nr=smoothstep(.06,.46,g.r)*mix(1.,.6,tp*tp),nk=smoothstep(.02,.4,g.g);
col=col*(1.-min(r*.8,.8))+bb(r*(1.-.5*nr-.1*nk))*(1.-.7*nr)*(1.-.35*nk);
col+=vec3(.9,.24,.03)*g.r*(1.-m)*on*.75;
float bv=g.g-texture(G,uv+vec2(0,.05*bx.w)).g;
vec3 let=(vec3(.5,.48,.455)*(.8+.4*gr)+vec3(1.,.4,.1)*lt*1.3)*(1.+1.1*bv)*max(1.-tp*mix(vec3(2.6,4.2,5.6),vec3(1.6),life),0.)+vec3(4.,2.4,1.4)*pow(vec3(tp),vec3(1.3,2.1,5.))*(.9+.2*gr);
col=mix(col,let,m);
for(int i=0;i<2;i++){float z=1.+float(i)*.7;vec2 s=q*vec2(15.,11.)*z-vec2(sin(t*.7+q.y*6.+z)*.4,t*(1.7-.4*z));vec2 id=floor(s);float hh=h(id+z);vec2 o=fract(s)-vec2(.2+.6*h(id+3.),.2+.6*h(id*1.7+9.));o.x+=sin(t*3.+hh*40.)*.08;o/=vec2(15.,7.)*z;
col+=step(.86,hh)*smoothstep(.0028,.0005,length(o))*smoothstep(.01,.25,lt)*(1.-m)*vec3(4.,1.7,.4)*(.6+.4*sin(t*7.+hh*90.));}
col=1.-exp(-col*1.35);col+=(h(gl_FragCoord.xy+fract(t))-.5)*.02;C=vec4(max(col,0.),1);}`);
    const tx = el.querySelector('.hero .t'), pen = (x, f) => { if ('letterSpacing' in x) x.letterSpacing = '-.035em'; x.font = `800 ${f}px Hahmlet`; return x; }; let A, B, M, G, Lt, W, H, box, sc, top, r0, key;
    // 글자 크기 1일 때의 너비. 자간을 못 쓰는 브라우저에서는 조금 넓게 나온다
    const m0 = pen(document.createElement('canvas').getContext('2d'), 100).measureText('AIrony'), wd = (m0.actualBoundingBoxLeft + m0.actualBoundingBoxRight) / 100;
    // 글자 자리: 세로 화면은 빈 자리 맨 아래(글 바로 위), 가로 화면은 글 위와 글 오른쪽 가운데 글자가 더 크게 들어가는 쪽
    const lay = r => { const w = c.clientWidth, g = Math.max(20, w * .032), fitW = (x, y, W) => ({ x, y, f: Math.min(W / wd, (y - r.y) * (r.tall ? .6 : .66) / .765) });
      if (r.tall) return fitW(g, r.y + r.h - Math.max(16, r.h * .045) - (w - 2 * g) / wd * .22, w - 2 * g);
      if (r.side) { const T = tx.offsetTop, f = Math.min((w - 2 * g) / wd, (T - r.y) * .715); return { f, x: (w - f * wd) / 2, y: T - f * .24 }; }
      const x = tx.offsetLeft + tx.offsetWidth + 28, a = fitW(g, tx.offsetTop - Math.max(16, r.h * .055), w - 2 * g), b = fitW(x, r.y + r.h - Math.max(20, r.h * .09) - (w - g - x) / wd * .22, w - g - x); return a.f > b.f * 1.25 ? a : b; };
    const build = r => { const w = c.width, h = c.height, z = w / c.clientWidth; if (A) { A.free(); B.free(); Lt.free(); gl.deleteTexture(M); gl.deleteTexture(G); } const s = Math.min(1, 1000 / Math.max(w, h)); W = Math.round(w * s); H = Math.round(h * s); A = fbo(gl, W, H); B = fbo(gl, W, H); Lt = fbo(gl, Math.ceil(W / 10), Math.ceil(H / 10));
      const p = lay(r), f = p.f * z, mk = (k, fn) => paper(Math.round(w * k), Math.round(h * k), x => fn(pen(x, f * k), p.x * z * k, p.y * z * k));
      M = texCanvas(gl, mk(1, (x, X, Y) => x.fillText('AIrony', X, Y)));
      G = texCanvas(gl, mk(.25, (x, X, Y) => { x.globalCompositeOperation = 'lighter'; x.shadowOffsetX = w; for (const [col, b] of [['#f00', .11], ['#0f0', .025]]) { x.shadowColor = col; x.shadowBlur = f * b * .5; x.fillText('AIrony', X - w, Y); } }));
      box = [p.x * z / w, 1 - p.y * z / h, wd * f / w, .765 * f / h]; sc = h / z / ((p.y - .765 * p.f - r.y) * (r.tall ? 2.5 : 3)); top = 1 - r.y * z / h; };
    const at = t => { const T = t % 14; return { k: Math.min(.13 * T + .3 * Math.max(0, T - 3.8) ** 2, 1.6), life: seg(T, 0, .6) * (1 - seg(T, 12, 13.8)), fuel: (r0.tall ? .85 : .72) * seg(T, 0, 1) * (1 - seg(T, 12, 13.3)), lean: .1 * (1 - seg(T, 3.2, 4.4)) }; };
    const sim = (t, dt, u) => { S.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, W, H); S.tex({ B: A.t, M, G }); S.set({ t, ar: c.width / c.height, sc, bx: box, top, dt, px: [1 / W, 1 / H], mo: ptr.on ? [ptr.x * .5 + .5, 1 - (.5 - ptr.y * .5) * innerHeight / c.clientHeight] : [9, 9], ...u }); Q(); [A, B] = [B, A]; };
    return { warm: 1, draw(t, dt) { const r = at0(), q = r === r0 ? key : tx.offsetTop + '/' + tx.offsetWidth; r0 = r; t = (t + 2.6) % 280; if (fit(c, 1.75) || q !== key) { key = q; build(r); for (let i = 46; i--;) sim(t - i / 20, 1 / 20, at(t - i / 20)); } const u = at(t), n = dt > .02 ? 2 : 1;
      for (let i = n; i--;) sim(t - dt * i / n, dt / n, u);
      L.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, Lt.f); gl.viewport(0, 0, Lt.w, Lt.h); L.tex({ B: A.t }); L.set({ px: [1 / Lt.w, 1 / Lt.h] }); Q();
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); D.tex({ B: A.t, M, G, L: Lt.t }); D.set({ t, ar: c.width / c.height, sc, bx: box, k: u.k, life: u.life }); Q(); } };
  } };
