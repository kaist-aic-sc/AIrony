import { gl2, prog, quad, fit, texFloat, sdf, paper, nameText, clamp, seg, room, VS, HEAD, NOISE, ptr } from '../lib.js';
// 흘러내리는 방울: [글자 폭에서의 자리, 길이, 굵기, 늦게 시작하는 정도, 시작 굵기(1 은 곧은 획, .9 보다 작으면 둥근 바닥)]. 글자 발끝마다 하나씩, 길이를 엇갈리게 둔다.
const DR = [[.043, .42, 1, .3, .98], [.176, .15, .9, .7, .98], [.283, .78, 1, 0, .8], [.38, .27, .85, .6, 1], [.552, .55, 1.05, .25, .72], [.694, 1, 1.05, .1, 1], [.79, .33, .85, .5, 1], [.876, .68, 1, .35, .8]];
// 글자 속을 풍선처럼 부풀린다(포아송 방정식). 거리장과 달리 가운데에 주름이 없어서 반사가 매끈하다. 가장 두꺼운 두께 R 과, 점마다 [거리(안쪽이 양수), 기울기 x, y] 를 담은 배열을 돌려준다.
function puff(S, w, h) {
  const n = w * h, q = new Float32Array(n), g = new Float32Array(n), d = new Float32Array(n), o = new Float32Array(n * 4), ix = []; let m = 0, R = 0;
  for (let i = w; i < n - w; i++) if (S[i] < 0) { let k = 4; for (const j of [1, -1, w, -w]) if (S[i + j] >= 0) { const a = Math.max(.15, S[i] / (S[i] - S[i + j])); k += (1 - a) / a; } g[i] = 1.9 / k; ix.push(i); m = Math.min(m, S[i]); }
  for (const i of ix) q[i] = S[i] * (2 * m - S[i]) * h * h;
  const go = i => { q[i] += (q[i - 1] + q[i + 1] + q[i - w] + q[i + w] + 2) * g[i] - 1.9 * q[i]; }; for (let k = 0; k < 24; k++) { for (let j = 0; j < ix.length; j++) go(ix[j]); for (let j = ix.length; j--;) go(ix[j]); }
  for (const i of ix) R = Math.max(R, q[i] * 1.02 / h / h); R = Math.sqrt(R);
  for (let i = 0; i < n; i++) d[i] = S[i] < 0 ? R - Math.sqrt(R * R - q[i] / h / h) : -S[i] * .8;
  // 고르게 펴기: 처음엔 전부, 다음부터는 잔떨림이 보이는 바깥쪽만
  for (let k = 0; k < 4; k++) for (let i = w + 1; i < n - w - 1; i++) if (!k || S[i] > 0) d[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - w] + d[i + w]) * 2 + d[i - w - 1] + d[i - w + 1] + d[i + w - 1] + d[i + w + 1]) / 16;
  for (let i = 0; i < n; i++) { o[i * 4] = d[i]; o[i * 4 + 1] = (d[i + 1] - d[i - 1]) * h / 2 || 0; o[i * 4 + 2] = (d[i + w] - d[i - w]) * h / 2 || 0; }
  return [R, o];
}
export default { id: 'chrome', eye: .36, tone: '다크', name: '녹는 글자', idea: '녹았다가 다시 굳는 금속 글자', still: 3.4,
  named: 1, css: `background:#08090a;color:#e9ecee`, cls: 'rb',
  sub: ``,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), tx = el.querySelector('.hero .t'); let X, key, L;
    const P = prog(gl, VS, HEAD + `uniform sampler2D X;uniform vec2 S,m,E[8];uniform vec3 K[8];uniform vec4 B,D[8];uniform float t,melt,R;${NOISE}
// x 는 거리(안쪽이 양수), yz 는 기울기. 둘을 같이 섞으므로 한 점에서 한 번만 계산하면 된다
vec3 sm(vec3 a,vec3 b,float k){float h=max(k-abs(a.x-b.x),0.)/k;vec3 r=a.x>b.x?mix(a,b,.5*h):mix(b,a,.5*h);r.x=max(a.x,b.x)+h*h*k*.25;return r;}
vec3 ball(vec2 v,float r,float g){float y=sqrt(R*R-r*r+dot(v,v));return vec3(R-y,vec2(0,r*g)/y-v/y);}
vec3 F(vec2 p){int j=0;for(int i=1;i<8;i++)if(abs(p.x-D[i].x)<abs(p.x-D[j].x))j=i;vec4 e=D[j];float W=K[j].x;
// 방울은 획 안에서 획과 같은 굵기(W)로 시작해 가는 실(n)로 좁아지고, 끝에 둥근 방울(e.w)이 맺힌다
float n=e.w*mix(1.,.36,smoothstep(0.,7.,(e.y-e.z)/e.w)),u=max(e.y-p.y,0.)/W*.55,c=1./(1.+u*u*u*u),b=max(p.y-e.z,0.)/e.w*.3,z=clamp(1.-b,0.,1.),r=mix(n,e.w,z*z*(3.-2.*z));
vec3 a=ball(p-vec2(e.x,clamp(p.y,e.z,e.y+K[j].z)),mix(r,W,c)-W*.16*clamp((p.y-e.y)/max(K[j].z,W)*2.5-1.5,0.,1.),(W-r)/W*2.2*u*u*u*c*c-(1.-n/e.w)*1.8*z*(1.-z)*(1.-c)*step(.001,b));
if(E[j].y>0.)a=sm(a,ball(p-vec2(e.x,E[j].x),E[j].y,0.),R*.2);return sm(texture(X,vec2(p.x*B.w/B.z,p.y)).xyz,a,K[j].y);}
float sh(vec2 p){float m=9.;for(int i=0;i<8;i++){vec4 e=D[i];vec2 v=p-vec2(e.x,clamp(p.y,e.z,e.y));m=min(m,dot(v,v));}return max(texture(X,vec2(p.x*B.w/B.z,p.y)).x,R*.4-sqrt(m));}
vec3 env(vec3 r){float x=r.x+.05*sin(r.y*5.+t*.3),y=r.y+.05*sin(r.x*4.-t*.25),w=(y+.54)*8.;
vec3 c=mix(vec3(.44,.46,.49),vec3(.95,.97,1.),smoothstep(-.12,.65,y));
c=mix(c,vec3(.05,.055,.065),smoothstep(-.13,-.28,y)*smoothstep(-.42,-.32,y));
c=mix(c,vec3(.62,.64,.67),smoothstep(-.36,-.44,y)*smoothstep(-1.,-.5,y));
c=mix(c,mix(vec3(.85,.20,.04),vec3(1.05,.52,.22),smoothstep(-.8,1.1,w)),exp(-w*w)*.95);
c+=vec3(1.05)*smoothstep(-.18,-.30,x)*smoothstep(-.78,-.62,x)*smoothstep(-.05,.1,y);
c=mix(c,vec3(.08,.085,.1),smoothstep(.36,.46,x)*smoothstep(.72,.62,x)*.85);
return c+vec3(.9)*smoothstep(.76,.80,x)*smoothstep(.95,.9,x);}
void main(){vec2 p=(uv*S-B.xy)/B.w,o=(p-vec2(B.z/B.w*.5,.5))*vec2(.9,1.1);vec3 f=F(p);float px=S.y/B.w*fwidth(uv.y);
vec3 col=mix(vec3(.020,.022,.027),vec3(.085,.09,.10),exp(-dot(o,o)*1.2))*(1.-.7*smoothstep(-.10,.03,sh(p+vec2(-.03,.06))));
float a=clamp(f.x/max(length(f.yz),.3)/px+.5,0.,1.);if(a>0.){float d=max(f.x,0.);vec3 N=normalize(vec3(-(R-d)*f.yz,sqrt(d*(2.*R-d))+1e-4));
N=normalize(N+vec3((.02+vec2(.05,.025)*melt)*vec2(sin(p.y*11.+t*.6+2.*sin(p.x*7.)),sin(p.x*12.-t*.5)),0));
vec3 V=normalize(vec3((uv-.5-m*.12)*vec2(S.x/S.y,1.)*.5,-1.6)),e=env(reflect(V,N));col=mix(col,mix(e,vec3(.92,.95,1.),.55*pow(1.-max(N.z,0.),4.)),a);}
C=vec4(pow(max(col+(h(gl_FragCoord.xy)-.5)*.012,0.),vec3(.8)),1);}`);
    // 글자 자리: 세로 화면은 빈 자리 위쪽에 폭 가득, 가로 화면은 글 위와 글 왼쪽 가운데 더 크게 들어가는 쪽. A 는 글꼴의 가로세로 비, fl 은 방울이 멈출 높이
    const lay = (W, H) => { const r = at0(), T = tx.offsetTop, l = tx.offsetLeft, g = r.tall ? 12 : W * .032, A = 3.395, top = r.y + H * .025; let w = W - 2 * g, h = Math.max(w / A, Math.min(r.h * .31, w / 2.2)), y = r.y + (r.h - h) * .2;
      if (!r.tall) { const a = Math.min(w, (T - top) * 3.2), b = Math.min(l - 2 * g, (H - top) * .7 * A); w = Math.max(a, b); h = a > b ? Math.min(w / A, (T - top) * .8) : w / A; y = top; }
      const p = h * .14; return { x: (r.side ? (W - w) / 2 : g) - p, y: y - p, w: w + 2 * p, h: h + 2 * p, p, iw: w, ih: h, H, tall: r.tall, fl: x => r.tall ? r.y + r.h - 24 : x > l - W * .06 ? T - 26 : H - 34 }; };
    const build = () => { L = lay(c.clientWidth, c.clientHeight); if (X) gl.deleteTexture(X); const s = Math.sqrt((L.tall ? 16e4 : 26e4) / L.w / L.h), w = Math.round(L.w * s), h = Math.round(L.h * s), Z = sdf(paper(w, h, x => nameText(x, '400 $px "Bagel Fat One"', L.p * s, L.p * s, L.iw * s, L.ih * s, { wide: 1.5, th: .25, gap: 0, round: true }))), [R, o] = puff(Z, w, h);
      X = texFloat(gl, w, h, null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, o); L.R = R;
      // 방울은 발끝에서 획이 가장 두꺼운 곳을 찾아 거기서 시작한다
      L.d = DR.map(([px, len, fat, late, a], j) => { let i = Math.round((L.p + px * L.iw) * s), y = 0; const at = i => Z[y * w + i]; while (y < h && at(i) >= 0) y++; if (y === h) return { x: 9, y: 0, l: 0, W: .01, k: .01, u: 0, r: .01, late, f: 0, drop: 99 };
        const up = () => { while (at(i + w) < at(i)) y++; }; up(); let m = i, n = i; if (a > .9) { while (at(m) < 0) m--; while (at(n) < 0) n++; i = m + n >> 1; up(); } // 획의 가운데를 찾아 다시 올라간다
        const W = Math.min(-at(i) * a * 1.02, R * .97), r = R * fat * .5, Y = (y + .5) / h;
        const f = (L.y + L.h - L.fl(L.x + i / s)) / L.h, l = Math.max(0, Y - f - r) * Math.min(1, len * (L.tall ? 1 : 1.2)); // drop: 끝에서 작은 방울이 떨어져 나가는 때. 떨어질 자리가 좁으면 없다
        return { x: (m + n + 1) / 2 / h, y: Y, l, W, k: R * (a < .9 ? .26 : a < 1 ? .16 : .06), u: a < 1 ? 0 : W * 2.5, r, late, f, drop: l > W * 2 && (Y - l - f) * L.h > 70 ? 6.3 + j * 5 % 8 * .4 : 99 }; }); };
    // 13초에 한 번 녹았다 굳는다. 열자마자 빈 자리가 휑하지 않게 반쯤 흘러내린 때부터 시작한다
    return { draw(t) { fit(c, 1.75, 1.7e6); const r = at0(), k = [c.width, c.height, r.y, r.h, tx.offsetTop, tx.offsetLeft].join(); if (k !== key) { key = k; build(); }
      const T = (t + 3.4) % 13, melt = seg(T, 1.3, 5) * (1 - seg(T, 9.6, 12.6)); P.use(); gl.viewport(0, 0, c.width, c.height); P.tex({ X });
      // l: 지금 흘러내린 길이, v: 작은 방울이 떨어져 나간 뒤 흐른 초, q: 그 방울의 높이
      L.d.forEach((d, i) => { const l = d.l * seg(T, 1.3 + d.late * 2.2, 5.4 + d.late * 2.2) * (1 - seg(T, 10 - d.late * .8, 12.5 - d.late * .7)) + 1e-4, v = Math.max(0, T - d.drop), q = d.y - d.l - v * v * 420 / L.h, b = d.W * .85;
        P.set({ [`D[${i}]`]: [d.x, d.y, d.y - l, (b + (d.r - b) * seg(l, 0, d.W * 5)) * (1 - .28 * Math.exp(-v * 2.5) * clamp(v * 6))], [`K[${i}]`]: [d.W * (.86 + .14 * clamp(l / d.W * 3)), d.k, d.u], [`E[${i}]`]: [q, d.r * .8 * clamp(v * 7) * clamp((q - d.f) * L.h / 60)] }); });
      P.set({ S: [c.clientWidth, L.H], B: [L.x, L.H - L.y - L.h, L.w, L.h], t, melt, R: L.R, m: [ptr.sx, ptr.sy] }); Q(); } };
  } };
