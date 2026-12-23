import { gl2, prog, quad, fit, texFloat, sdf, paper, fillText, VS, HEAD, NOISE, ptr } from '../lib.js';
export default { id: 'lines', tone: '흑백 반반', name: '줄무늬', idea: '선 굵기가 바뀌면서 ‘문제’가 ‘해답’으로 변하는 화면', light: 1,
  html: `<h1>AIrony</h1><p><span style="display:inline-block">AI가 만든 문제를</span> <span style="display:inline-block">AI로 해결하는 해커톤</span></p>`, css: `background:#fff;color:#0a0a0a`, cls: 'bar',
  sub: `h1{font:850 clamp(30px,3.4vw,54px)/.9 Archivo;font-stretch:110%;letter-spacing:-.05em}p{font-weight:700;font-size:clamp(16px,1.3vw,19px)}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl); let A, B, key;
    const P = prog(gl, VS, HEAD + `uniform sampler2D A,B;uniform float t,ar,N,w,sp;uniform vec2 res,m;${NOISE}
void main(){float x=uv.x*N,i=floor(x),f=fract(x),ux=(i+.5)/N;float ph=fract(t*.09);float k=smoothstep(0.,.22,ph*1.5-ux*.4-.06)-smoothstep(0.,.22,ph*1.5-ux*.4-.8);
float mo=exp(-pow((ux-(m.x*.5+.5))*7.,2.))*step(-1.5,m.x);k=clamp(k+mo*sin(t*2.)*.0,0.,1.);
float y=uv.y+.02*sin(k*3.14159)*sin(ux*30.+t*2.);float d=mix(texture(A,vec2(ux,y)).r,texture(B,vec2(ux,y)).r,k)*1.;
float s=smoothstep(.018,-.03,d);float bg=.13+.05*sin(ux*14.+t*.7+uv.y*5.);float W=mix(bg,.86,s);W=mix(W,W*.86+.03,sin(k*3.14159));
float e=N/res.x*.7;float on=smoothstep(W*.5+e,W*.5-e,abs(f-.5));float inv=step(sp,uv.x);C=vec4(vec3(mix(1.-on,on,inv)*.96+.02),1);}`);
    return { draw(t) { fit(c); const w = c.width, h = c.height, ar = w / h, k = ar.toFixed(2); if (k !== key) { key = k; for (const x of [A, B]) x && gl.deleteTexture(x); const H = 360, W = Math.round(H * ar), tall = ar < 1; const mk = s => texFloat(gl, W, H, sdf(paper(W, H, x => tall ? [...s].forEach((g, i) => fillText(x, g, '400 $px "Gasoek One"', W * .07, H * (.1 + i * .4), W * .86, H * .36)) : fillText(x, s, '400 $px "Gasoek One"', W * .03, H * .11, W * .94, H * .7)))); A = mk('문제'); B = mk('해답'); }
      P.use(); gl.viewport(0, 0, w, h); P.tex({ A, B }); P.set({ t: t + 1, ar, N: Math.round(c.clientWidth / (ar < 1 ? 5 : 8.5)), sp: .5 + .5 * Math.sin(t * .16) * .0, res: [w, h], m: ptr.on ? [ptr.sx, ptr.sy] : [-9, 0] }); Q(); } };
  } };
