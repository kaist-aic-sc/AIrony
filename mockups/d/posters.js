import { gl2, prog, quad, fit, texCanvas, paper, fillText, clamp, room, VS, HEAD, NOISE } from '../lib.js';
// 벽에 겹쳐 붙인 포스터 석 장. 위 장을 두 번에 뜯어내면 아래 장이 나오고, 가장자리에는 뜯긴 조각이 남는다.
export default { id: 'posters', eye: .305, tone: '흑백 혼합', name: '찢어진 포스터', idea: '포스터가 찢어지면서 다음 포스터가 나오는 화면', still: 1.5,
  named: 1, css: `background:#111;color:#fff`, cls: 'bar',
  sub: `.t{padding-top:calc(var(--u,7.2px)*2.5)}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), bar = el.querySelector('.hero .t'), HOLD = 3, RIP = 1.15; let X = [], key, shown;
    const LIB = NOISE + `uniform vec2 sz,c0,ax;uniform float j;
vec4 T(sampler2D s,vec2 q){return texture(s,(q+c0)/sz);}
vec3 core(vec2 q){return vec3(.93,.915,.88)*(.8+.34*fb(q*60.));}
`;
    // 1. 종이 구김을 입힌다
    const W = prog(gl, VS, HEAD + `uniform sampler2D a;` + LIB + `
float ln(vec2 q,float s){float v=n(q+fb(q*.7+s)*1.8+s)+(fb(q*2.6+s)-.5)*.22;return pow(max(0.,1.-abs(2.*v-1.)),18.);}
float hg(vec2 q){return fb(q*vec2(3.,2.2)+j*5.)*.024+ln(q*vec2(2.9,1.5),j*3.)*.0036+ln(vec2(q.x*2.+q.y*1.2,q.y*3.-q.x)*1.2,j*7.+4.)*.003+fb(q*19.+j)*.0018;}
void main(){vec2 q=uv*sz-c0,e=vec2(.004,0);vec2 g=(vec2(hg(q+e),hg(q+e.yx))-hg(q))/e.x;
float l=dot(g,vec2(.62,-.78));vec3 k=T(a,q+g*.003).rgb;k*=.97+clamp(l*1.5,-.3,.14);k+=max(l,0.)*.12*(1.-k);k*=.965+.07*n(q*420.)*n(q*150.+3.);C=vec4(k,0.);}`);
    // 2. 앞 장이 뜯기고 남은 조각과 글 띠의 뜯긴 윗단을 붙인다. 알파에는 조각까지의 거리를 적는다(.3 이 가장자리, 띠 안쪽은 .6 을 더해 구분)
    const S = prog(gl, VS, HEAD + `uniform sampler2D a;uniform vec3 cr,pb;uniform float mn;` + LIB + `
float left(vec2 q){float J=(fb(q*5.+j*9.)-.5)*.13+(fb(q*25.+j)-.5)*.03;
float tr=q.y-ax.y+mix(-.02*mn,cr.x,smoothstep(-ax.x*.3,ax.x,q.x)),bl=-q.y-ax.y+mix(-.02,cr.y,smoothstep(ax.x*.4,-ax.x,q.x));return max(max(tr,bl),abs(q.x)-ax.x+cr.z)+J;}
float band(vec2 q){return max(-q.y-ax.y,mn>.5?q.y-ax.y:-1.)+.012+(fb(vec2(q.x*4.,sign(q.y)))-.5)*.02+(fb(q*30.)-.5)*.012;}
vec3 lay(vec3 k,vec3 p,float v,float w,float sh,float dk,vec2 q){k*=1.-dk*smoothstep(-.03,.004,sh)*step(v,0.);return mix(k,mix(core(q),p,smoothstep(w,w+.004,v)),smoothstep(0.,.003,v));}
void main(){vec2 q=uv*sz-c0,o=vec2(-.008,.012);vec3 k=T(a,q).rgb;float v=left(q),b1=band(q),w=.012+.022*fb(q*8.+j);
k=lay(k,pb*(.8+.4*fb(q*6.+j))*(1.+.3*smoothstep(.02,.0,v-w)),v,w,left(q+o),.5,q);
k=lay(k,vec3(.0627),b1,.003+.012*fb(q*11.),band(q+vec2(0,sign(q.y)*.012)),.34,q);
float m=clamp(.3+v*1.8,0.,.5);C=vec4(k,b1>.003?.6+m*.8:m);}`);
    // 3. 뜯기는 장면. a = 지금 장, b = 다음 장
    const P = prog(gl, VS, HEAD + `uniform sampler2D a,b;uniform vec2 f;uniform float mx;` + LIB + `
const vec2 D0=normalize(vec2(-.42,-1.)),D1=normalize(vec2(-1.,-.45));const float R=.05,PI=3.1416;
vec4 M(sampler2D s,vec2 q){return T(s,q*vec2(mx,1.));}
// 두 조각을 가르는 찢긴 선. 양수면 먼저 뜯기는 쪽
float rip(vec2 q,float f){vec2 p=vec2(ax.x*.12,ax.y),d=normalize(vec2(-ax.x*.35,-2.*ax.y));return dot(q-p,vec2(-d.y,d.x))+(fb(q*3.6+j*9.)-.5)*.2+(f-.5)*.04;}
// 종이 끝까지 거리. 밖이면 음수
float on(vec2 p,float g){vec2 o=ax-abs(p);float f=fb(p*22.+j),m=texelFetch(b,ivec2(clamp((p*vec2(mx,1.)+c0)/sz,0.,.999)*vec2(textureSize(b,0))),0).a;return min(min(min(o.x,o.y-f*.035),g*rip(p,f)),(.3-(m>.55?(m-.6)/.8:m))/1.8);}
// 말려 올라간 조각. s = 접힌 선에서 잰 거리
vec3 flap(vec3 c,vec2 q,vec2 d,float s,float g){if(s<-R-.35)return c;float u=max(s,-R),z=sqrt(max(0.,1.-min(u,0.)*min(u,0.)/(R*R)));
if(s>-R){vec2 p=q-d*(s+(s<0.?R*(PI-asin(-s/R)):PI*R+s/.72));float v=on(p,g);if(v>0.){vec3 k=vec3(.88,.857,.822)*(.93+.14*fb(p*7.+j))*(.94+.1*dot(M(a,p).rgb,vec3(.33)));
k*=mix(.5,1.,z)*(1.-.16*exp(-max(s,0.)*9.))*(1.+.1*(n(vec2(dot(p,vec2(-d.y,d.x))*16.,dot(p,d)*2.4))-.5));return mix(k,vec3(.97,.955,.92)*mix(.6,1.,z),smoothstep(.02,.0,v)*.7);}}
if(s<0.&&s>-R){vec2 y=q-d*(s+R*asin(-s/R));if(on(y,g)>0.)c=M(a,y).rgb*mix(.35,1.,z);}
return c*(1.-.45*smoothstep(-.11,.01,on(q-d*(s+PI*R+u/.72),g))*pow(smoothstep(-R-.35,-R,s),3.));}
void main(){vec2 q=(uv*sz-c0)*vec2(mx,1.);float e=rip(q,fb(q*22.+j)),b0=dot(q,vec2(-D0.y,D0.x))-.1,b1=dot(q,vec2(-D1.y,D1.x))+.1,s0=dot(q,D0)-f.x+b0*b0*.22,s1=dot(q,D1)-f.y+b1*b1*.22;bool r=e>0.;vec4 y=M(b,q);vec3 k=y.rgb;
if((r?s0:s1)>0.){k=M(a,q).rgb;if(!r&&s0<0.){float w=(.014+.03*fb(q*8.))*smoothstep(0.,.05,-s0);k=mix(k,core(q),smoothstep(-w-.004,-w,e));}}
else if(r)k*=1.-.5*exp(-e*28.)*smoothstep(0.,.05,-s0)*smoothstep(-.03,.12,s1);
k=flap(k,q,D1,s1,-1.);k=flap(k,q,D0,s0,1.);C=vec4(y.a>.55?y.rgb:k,1);}`);
    const P0 = '#f0ede6', K0 = '#101010';
    const ink = (x, s) => { const m = x.measureText(s); return [m.actualBoundingBoxLeft, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]; };
    // 이름 한 줄. I 위아래에 가로획을 그려 소문자 l 로 보이지 않게 한다. 좁은 폭을 모르는 브라우저에서는 보통 폭으로 그려진다
    const name = (x, X, Y, w, ky) => { x.save(); for (const f of ['', 'extra-condensed ']) x.font = `900 ${f}400px Archivo`; const A = ink(x, 'A'), I = ink(x, 'I'), R = ink(x, 'rony'), wi = x.measureText('I').width, iw = wi * 1.35, k = w / (A[1] + iw + R[1] + 34), q = A[1] + 14, h = I[2];
      x.translate(X, Y); x.scale(k, k * ky); x.fillText('A', A[0], 0); x.fillRect(q, -h, iw, 54); x.fillRect(q, -54, iw, 54); x.fillText('I', q + (iw - wi) / 2, 0); x.fillText('rony', q + iw + 20 + R[0], 0); x.restore(); return k * 400; };
    // 이름은 자리가 길면 줄을, 납작하면 칸을 늘려 되풀이한다. 돌려주는 값은 글자 위아래에 남는 높이
    const title = (x, B) => { const m = B.w > B.h * 5 ? 2 : 1, g = B.w * .035, w = (B.w - g * (m - 1)) / m, em = name(x, 0, -9999, w, 1), H = n => .922 + (n - 1) * .79, n = clamp(Math.ceil((B.h / em / 1.42 - .922) / .79 + 1), 1, 4), k = clamp(B.h / em / H(n), .8, 1.24), e = em * k, y = B.y + (B.h - e * H(n)) / 2 + e * .703;
      for (let i = 0; i < n * m; i++) name(x, B.x + (i % m) * (w + g), y + e * .79 * Math.floor(i / m), w, k); return [y - e * .55, B.y + B.h - y - e * .79 * (n - 1)]; };
    // 큰 글자 한 낱말. 납작한 자리에서는 되풀이한다. 가로로도 세로로도 k 배 넘게 늘이지 않는다
    const BIG = '400 $px "Black Han Sans"', rat = (x, s, f) => { x.font = f.replace('$', 400); const m = ink(x, s); return m[1] / (m[2] + m[3]); };
    const word = (x, B, s, k = 1.3) => { const r = rat(x, s, BIG), n = Math.max(1, Math.round(B.w / B.h / r / k)), g = B.w * .04, W = (B.w - g * (n - 1)) / n, w = Math.min(W, B.h * r * k), h = Math.min(B.h, W / r * k), y = B.y + (B.h - h) / 2, X = B.x + (B.w - w * n - g * (n - 1)) / 2;
      for (let i = 0; i < n; i++) fillText(x, s, BIG, X + i * (w + g), y, w, h); return [y - B.y, B.h - h - y + B.y]; };
    const date = (x, B) => { const f = '900 extra-condensed $px Archivo', a = '2. 2.', b = '– 2. 4.', g = B.h * .09, h = (B.h - g) / 2; x.font = f.replace('$', 400); fillText(x, a, f, B.x, B.y, B.w * ink(x, a)[1] / ink(x, b)[1], h); fillText(x, b, f, B.x, B.y + h + g, B.w, h); };
    // 세로로 긴 자리: 이름은 석 장 모두 같은 자리에 찍는다. 그래서 어느 장이 보여도, 뜯기는 동안에도 이름이 남는다. 이름과 큰 글자는 같은 비율로 늘인다
    const page = s => (x, B) => { if (B.h < B.w * .8) return s ? word(x, B, s) : title(x, B); const em = name(x, 0, -9999, B.w, 1), nh = em * .925, wh = B.w / rat(x, '문제', BIG) * 1.16, g = em * .07, k = clamp((B.h - g) / (nh + wh), .6, 1.62), y = B.y + (B.h - g - (nh + wh) * k) / 2;
      name(x, B.x, y + em * .703 * k, B.w, k); const V = { x: B.x, y: y + nh * k + g, w: B.w, h: wh * k }; if (s) fillText(x, s, BIG, V.x, V.y, V.w, V.h); else date(x, V); return [y - B.y, y - B.y]; };
    const art = [[P0, K0, page()], [K0, '#f3f0e9', page('문제')], ['#d62b14', '#fff3ea', page('해답')]], rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
    return { draw(t) {
      fit(c, 1.75, 2e6); const w = c.width, h = c.height, CW = c.clientWidth, CH = c.clientHeight, r = at0(), y1 = bar.offsetTop, k = [w, h, r.y, y1].join(), ah = Math.max(40, y1 - r.y), U = Math.sqrt(CW * ah), geo = { sz: [CW / U, CH / U], c0: [CW / 2 / U, (CH - r.y - ah / 2) / U], ax: [CW / 2 / U, ah / 2 / U] };
      const run = (p, x, o) => { p.use(); gl.viewport(0, 0, w, h); p.tex(x); p.set({ ...geo, ...o }); Q(); }, keep = x => { gl.bindTexture(gl.TEXTURE_2D, x); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, w, h, 0); };
      // 자리가 낮고 넓으면 글자 폭을 줄여 가운데 둔다. 폭을 다 채우면 글자가 종이 위아래로 잘린다
      if (k !== key) { key = k; X.forEach(x => gl.deleteTexture(x)); const d = w / CW, g = parseFloat(getComputedStyle(bar).paddingLeft), v = Math.min(g, ah * .09), bw = (CW - 2 * g) * d, bh = (ah - 2 * v) * d, W1 = r.side ? Math.min(bw, bh * 3.77) : bw, B = { x: g * d + (bw - W1) / 2, y: (r.y + v) * d, w: W1, h: bh }, gap = [], dep = (v, s) => v > .075 ? v - .04 : s ? -.02 : .008;
        X = art.map(([b, f, fn]) => texCanvas(gl, paper(w, h, x => { const [p, q] = fn(x, B); gap.push([(p / d - r.y) / U, q / d / U + v / U]); }, b, f)));
        X.forEach((x, i) => { run(W, { a: x }, { j: i }); keep(x); });
        // 조각은 글자 위아래에 남는 높이 안에서만 크게 남긴다
        for (const i of [2, 0, 1]) { run(S, { a: X[i] }, { j: i + 1, mn: r.y > 0 ? 1 : 0, pb: rgb(art[(i + 2) % 3][0]), cr: [dep(gap[i][0], r.y), dep(gap[i][1], 1), -.05] }); keep(X[i]); }
        shown = null; }
      const D = HOLD + RIP, i = Math.floor(t / D), u = Math.max(0, t - i * D - HOLD) / RIP, id = k + i + '/' + u; if (id === shown) return; shown = id;
      // 접힌 선은 뜯기 시작하는 모서리에서 화면 반대쪽 모서리 밖까지 간다
      const [ax, ay] = geo.ax, low = -geo.c0[1], go = (d, X, a, b) => { const p = X * d[0] + ay * d[1] - .02, v = (u - a) / (b - a); return p + (-ax * d[0] + low * d[1] + .3 - p) * clamp(v) ** 1.7 + Math.min(v, 0); };
      run(P, { a: X[i % 3], b: X[(i + 1) % 3] }, { j: i % 3 + 11, mx: i % 2 ? -1 : 1, f: u ? [go([-.387, -.922], ax, 0, .68), go([-.912, -.41], ax * .12 + .06, .4, 1)] : [-9, -9] });
    } };
  } };
