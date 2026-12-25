import { gl2, prog, fit, paper, sdf, ptr, clamp, ease, room } from '../lib.js';
// 글자 가루는 둘레와 글자 속을 오가고, 바깥 가루는 제자리에서 자석의 결만 옅게 보여 준다. 길이는 모두 CSS px, y 는 위로.
export default { id: 'filings', still: 4, tone: '다크', name: '철가루', idea: '철가루가 자석에 끌려 글자로 모이는 화면',
  named: 1, tip: '<span class="mo">커서를 움직여 보세요.</span><span class="to">화면을 문질러 보세요.</span>', css: `background:#0c0d0f;color:#e8e9ea`, cls: 'lb',
  sub: `touch-action:pan-y pinch-zoom;.ln{font-weight:900;letter-spacing:-.06em}@media(hover:none){.mo{display:none}}@media(hover:hover){.to{display:none}}@media(min-width:601px){.tip{top:72px}}@media(min-width:720px){.tip{top:26px;left:calc(var(--g) + 96px)}}`,
  make(c, el) {
    const gl = gl2(c, { antialias: true }), at0 = room(el), tx = el.querySelector('.hero .t'); let n, key, V, was = 0, live = 0, hold = 0;
    // q: 제자리, 흩어진 자리 / e: 글자가 당기는 쪽, 차례, 밝기(음수면 바깥 가루) / s: 글자에 붙은 정도
    const P = prog(gl, `#version 300 es
in vec2 p;layout(location=1) in vec4 q;layout(location=2) in vec4 e;uniform vec2 res,mg,ax;uniform vec4 sz;uniform float G,R,on;out float l,v;
void main(){float A=step(0.,e.w),s=clamp((G*1.4-e.z)/.4,0.,1.);s*=s*(2.-s)*A;float o=mix(1.,s,A);
vec2 x=mix(q.zw,q.xy,o),a=x-mg-ax,b=x-mg+ax;float da=dot(a,a),db=dot(b,b),na=exp(-da/R),nb=exp(-db/R),nr=max(na,nb)*on;
vec2 F=normalize(a/(da+9.)-b/(db+9.)+1e-6),T=e.xy*o+F*(.5+.8*nr),d=normalize(q.xy-q.zw+1e-4);T=normalize(T+d*(dot(d,T)<0.?-5.:5.)*s*(1.-s));
T=normalize(T+vec2(-T.y,T.x)*(fract(e.z*57.)-.5)*1.6);x-=(a*na+b*nb)*on*.5;vec2 N=vec2(-T.y,T.x);float k=dot(T,vec2(.57,.82)),sp=k*k*k*k*k*k;
l=mix(abs(e.w)*(.5+.8*sp+1.6*nr),(.84+.62*sp)*(1.-.36*fract(e.z*37.)),s);vec2 z=mix(sz.zw,sz.xy,s)*(.5+.95*fract(e.z*91.));
v=p.y*clamp(dot(N,vec2(-.6,.8))*8.,-2.,2.);gl_Position=vec4((x+T*(p.x+p.y*(fract(e.z*23.)-.5)*.8)*z.x+N*p.y*z.y)/res*2.-1.,0,1);}`, `#version 300 es
precision highp float;in float l,v;out vec4 C;void main(){C=vec4(mix(vec3(.047,.051,.059),vec3(.98,.985,1.),l*mix(.54,1.1,smoothstep(-.3,.3,v))),1);}`);
    const va = gl.createVertexArray(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, 0, 0, -.5, 0, .5, .5, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16 - 16); gl.vertexAttribDivisor(i, 1); }
    const build = r => {
      const W = c.clientWidth, H = c.clientHeight, tl = tx.offsetLeft, tt = tx.offsetTop, tr = tl + tx.offsetWidth, tb = tt + tx.offsetHeight, k = Math.min(1, Math.sqrt(1.1e5 / W / H)), w = Math.round(W * k), h = Math.round(H * k); let B, f, em, hw;
      const S = sdf(paper(w, h, x => {
        x.font = '850 200px Archivo,sans-serif'; let X = 0;
        const L = [...'AIrony'].map(s => { const m = x.measureText(s), a = X; X += m.width + (s === 'A' ? 15 : 8); return [s, a, m]; }), tw = X - 8, up = L[0][2].actualBoundingBoxAscent, dn = L[5][2].actualBoundingBoxDescent;
        // 글 위와 글 오른쪽 가운데 글자가 더 커지는 쪽에 놓는다. 세로 화면에서는 길쭉하게 늘여 자리를 채운다. g 는 style.css 의 --g
        const m = r.tall ? .6 : .84, box = (x, y, w, h) => ({ x, y, w, h, f: Math.min(w / tw, h * m / (up + dn)) }), g = Math.max(20, W * .032), a = box(g, r.y, W - g * 2, tt - r.y), b = box(tr + g, r.y, W - tr - g * 2, H - r.y); B = r.tall || a.f > b.f ? a : b;
        f = B.f; em = f * 200; const sy = Math.max(1, Math.min(B.h * m, B.w * (r.tall ? .5 : .3)) / (up + dn) / f); hw = (up + dn) * f * sy; x.scale(k, k); x.translate(B.x + (B.w - tw * f) / 2, B.y + B.h / 2 + (up - dn) * f * sy / 2); x.scale(f, f * sy);
        // I 는 위아래에 가로획을 붙인다. 없으면 소문자 l 로 읽힌다
        for (const [s, a] of L) x.fillText(s, a, 0); for (const Y of [-up, -up * .2]) x.fillRect(L[1][1], Y, L[1][2].width, up * .2);
      }));
      const at = (x, y) => { x = clamp(x * k - .5, 0, w - 1.01); y = clamp(y * k - .5, 0, h - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * w + i; return ((S[o] * (1 - u) + S[o + 1] * u) * (1 - v) + (S[o + w] * (1 - u) + S[o + w + 1] * u) * v) * H; };
      let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, out = [], ink = [], ga = .145 * em ** .545, gb = Math.max(8, em * .037), far = Math.max(108, em * .66), top = H - B.y, low = top - B.h;
      const grid = (g, fn) => { let j = 0; for (let y = -g; y < H + g; y += g * .87, j++) for (let x = (j % 2) * g / 2 - g; x < W + g; x += g) { const X = x + (rnd() - .5) * g * .7, Y = y + (rnd() - .5) * g * .7; fn(X, Y, at(X, Y)); } };
      const pull = (x, y, d, k) => { const e = em * .16 + Math.abs(d) * .5; k *= -.8 / e; return [(at(x + e, y) - at(x - e, y)) * k, (at(x, y + e) - at(x, y - e)) * k]; };
      // 바깥 가루의 밝기. 글자에서 멀수록, 글과 메뉴에 가까울수록 0 으로 잦아든다
      const glow = (x, y, d) => .42 * Math.exp(-((d / far) ** 1.6)) * clamp((Math.hypot(Math.max(tl - x, 0, x - tr), Math.max(tt - H + y, 0, H - y - tb)) + 6) / 80) * clamp((H - y - r.y * .5) / 70);
      grid(gb, (x, y, d) => { const b = d < 3 + ga * 1.7 ? 0 : glow(x, y, d); if (b > .03 && rnd() < .35 + b / .42) out.push(x, y, x, y, ...pull(x, y, d, Math.exp(-d / far * 4)), rnd(), -b); });
      grid(ga, (x, y, d) => { if (d > -ga * .5) return; const X = x + (rnd() - .5) * B.w * .22, Y = y + ((rnd() < .5 + (y - (top + low) / 2) / hw * .9 ? top : low) - y) * rnd() ** 1.3; ink.push(x, y, X, Y, ...pull(x, y, d, Math.exp(-(((d / ga + .5) / 2.35) ** 2))), rnd(), glow(X, Y, Math.max(0, at(X, Y)))); });
      n = (out.length + ink.length) / 8; gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out.concat(ink)), gl.STATIC_DRAW);
      V = { W, H, x: B.x + B.w / 2, y: (top + low) / 2, w: B.w * .36, h: r.h * .24, p: Math.min(H * .15, W * .22), m: Math.min(W, H), sz: [ga * 4.7, ga * .84, gb * 1.4, .95 + gb * .047] };
    };
    return { draw(t, dt) { const r = at0(); fit(c); const k = [c.width, c.height, r.y, tx.offsetLeft, tx.offsetTop, tx.offsetWidth].join(); if (k !== key) { key = k; build(r); }
      // 커서나 손가락이 움직이기 시작하면 자석이 그리로 옮겨 간다
      if (!ptr.on) was = live = 0; else { const p = ptr.x + ptr.y * 7; if (was && p !== was) live = 1; was = p; } hold += (live - hold) * (1 - Math.exp(-dt * 7));
      // 14초에 한 번 흩어졌다 모인다. G 가 1 이면 다 모인 것
      const { W, H } = V, mix = (a, b) => a + (b - a) * hold, u = (t + 1.7) % 14, G = .52 + .48 * (u < 7 ? ease(u / 2.5) : 1 - ease((u - 13.2) / .8)), a = t * .5, p = mix(V.p, V.m * .1);
      P.use(); gl.viewport(0, 0, c.width, c.height); gl.clearColor(.047, .051, .059, 1); gl.clear(16384);
      P.set({ res: [W, H], mg: [mix(V.x + V.w * Math.sin(t * .4), (ptr.sx * .5 + .5) * W), mix(V.y + V.h * Math.sin(t * .63 + .6), H - (.5 - ptr.sy * .5) * innerHeight)], ax: [Math.cos(a) * p, Math.sin(a) * p], sz: V.sz, G, R: (V.m * .13) ** 2, on: mix(.3, 1) });
      gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } };
  } };
