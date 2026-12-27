import { gl2, prog, quad, fit, texFloat, sdf, paper, VS, HEAD, room } from '../lib.js';
// 글자는 글꼴 대신 줄 간격에 맞춰 직접 그린다. 세로획이 줄 몇 개로 딱 떨어져서 줄무늬로도 또렷하다.
// 좌표는 글자 상자의 왼쪽 위가 0, 오른쪽 아래가 1. V(x, 위, 아래) 세로획, H(y, 왼쪽, 오른쪽) 가로획, L ㅈ의 다리, O 동그라미.
// 획 끝의 숫자는 좌표에 맞출 변: 0 왼쪽(위), .5 가운데, 1 오른쪽(아래)
const G = {
  문: (V, H) => { V(.14, 0, .4); V(.86, 0, .4, 1); H(0, .14, .86); H(.4, .14, .86, 1); H(.49, 0, 1); V(.5, .49, .79, .5); V(.14, .71, 1); H(1, .14, .88, 1); },
  제: (V, H, L) => { H(.06, .01, .5); L(.255, .235); H(.42, .5, .68); V(.64, .03, .97); V(1, 0, 1, 1); },
  해: (V, H, L, O) => { H(0, .13, .41); H(.205, 0, .54); O(.27, .705, .255, .295); V(.64, .03, .97); H(.42, .7, .95); V(1, 0, 1, 1); },
  답: (V, H) => { V(0, 0, .45); H(0, 0, .58); H(.45, 0, .6, 1); V(.7, 0, .45); H(.16, .75, 1); V(.14, .54, 1); V(.7, .54, 1); H(.63, .2, .75); H(1, .14, .75, 1); },
};
export default { id: 'lines', tone: '흑백 반반', name: '줄무늬', idea: '선 굵기가 바뀌면서 ‘문제’가 ‘해답’으로 변하는 화면', light: 1, still: 2,
  css: `background:#fff;color:#0a0a0a`, cls: 'bar',
  sub: `h1{font:850 var(--name,52px)/.9 Archivo;font-stretch:110%;letter-spacing:-.05em}.t{padding-top:calc(var(--u,7.2px)*2.5);background:none}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), txt = el.querySelector('.hero .t'); let A, B, key;
    // 검은 줄의 굵기 W 만으로 그린다. 글자와 검은 반쪽은 굵고, 둘이 겹치면 다시 가늘다. 3.3초 멈췄다가 1.3초 동안 왼쪽부터 바뀐다
    const P = prog(gl, VS, HEAD + `uniform sampler2D A,B;uniform float t,p,N,mid,v,tall;uniform vec2 at;
float S(float x){return smoothstep(0.,.3,x);}
void main(){float x=gl_FragCoord.x-mid,i=floor(x/p),f=x-(i+.5)*p;vec2 q=vec2((i+.5)/N+.5,(gl_FragCoord.y-at.x)/at.y);
float m=mod(t,9.2)-q.x,k=S(m-3.3)-S(m-7.9),d=mix(texture(A,q).r,texture(B,q).r,k)*v,b=smoothstep(-.5,.5,d),h=tall>.5?(q.y-.5)*v:-sign(i+.5)*9.;d=max(min(d,h),-max(d,h));
float W=mix(mix(mix(.87,.985,b),mix(.13,.015,b),smoothstep(-.5,.5,d)),.5,.4*sin(k*3.14159))+mix(.03,0.,b)*sin(q.x*9.+q.y*4.-t*.8),r=W*p*.5;
// 글이 놓이는 아래쪽은 여기서 희게 비운다. 글 상자에 바탕색을 깔면 일부 화면에서 그림 위쪽이 지워진다
C=vec4(vec3(1.-.96*clamp(min(r,f+.5)-max(-r,f-.5),0.,1.)*step(0.,q.y)),1);}`);
    // 메뉴와 글 사이에 맞춘다. 세로로 긴 자리에는 두 글자를 위아래로, 넓은 자리에는 양옆으로 놓고 그 사이에서 흑백을 뒤집는다
    const lay = r => { const w = c.width, d = w / c.clientWidth, h = Math.max(24, txt.offsetTop - r.y), tall = r.w / h < 1.25, cw = tall ? r.w : r.w / 2, ch = tall ? h / 2 : h, g = Math.max(20, r.w * .032), bh = Math.min(ch * .84, (cw - 2 * g) * 1.3), bw = Math.min(cw - 2 * g, bh * 2.4);
      // 줄 간격 p(캔버스 픽셀)와 l(CSS px), 가로획 높이 s, 세로획 너비 S, 줄 끝이 뾰족해지는 길이 e. 거리장은 줄 하나에 세 칸
      const p = 2 * Math.round(Math.min(8, Math.max(3, bw / 64)) * d / 2), l = p / d, s = bh * .132, S = Math.round(.145 * Math.sqrt(bw * bh) / l) * l, e = Math.min(2 * l, .42 * s), N = 2 * Math.ceil(r.w / 2 / l), TW = N * 3, TH = Math.round(h * 3 / e), q = x => Math.round(x / l) * l;
      const mk = z => texFloat(gl, TW, TH, sdf(paper(TW, TH, x => { x.scale(3 / l, TH / h); x.translate(N * l / 2, 0); x.strokeStyle = '#fff'; x.lineWidth = (S + s) * .52; [...z].forEach((n, i) => {
        const X = u => (tall ? -bw / 2 : i ? g : -g - bw) + u * bw, Y = u => (tall ? i * ch : 0) + (ch - bh) / 2 + u * bh;
        G[n]((u, a, b, k = 0) => x.fillRect(q(X(u) - S * k), Y(a), S, (b - a) * bh), (u, a, b, k = 0) => x.fillRect(q(X(a)), Y(u) - s * k, q(X(b)) - q(X(a)), s),
          (u, a) => { const o = q(X(u)); x.beginPath(); for (const j of [-a, a]) { x.moveTo(o, Y(.1)); x.quadraticCurveTo(o, Y(.6), o + j * bw, Y(.9)); } x.stroke(); },
          (u, b, rx, ry) => { const o = q(X(u)); x.beginPath(); for (const j of [0, 1]) { const a = rx * bw - S * .96 * j; x.moveTo(o + a, Y(b)); x.ellipse(o, Y(b), a, ry * bh - s * j, 0, 0, Math.PI * 2); } x.fill('evenodd'); }); }); })));
      for (const x of [A, B]) x && gl.deleteTexture(x); A = mk('문제'); B = mk('해답'); gl.viewport(0, 0, w, c.height); P.use(); P.tex({ A, B }); P.set({ p, N, mid: Math.floor(w / 2) + .5, v: TH / 3, tall: +tall, at: [c.height - txt.offsetTop * d, h * d] }); };
    return { draw(t) { const z = fit(c), r = at0(), k = r.y + '/' + txt.offsetTop; if (z || k !== key) { key = k; lay(r); } P.set({ t }); Q(); } };
  } };
