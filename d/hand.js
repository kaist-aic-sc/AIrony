import { gl2, prog, quad, fit, fbo, VS, HEAD, ptr, seg, calm } from '../lib.js';
import { HAND } from './handsdf.js';
export default { id: 'hand', tone: '다크', name: '여섯 손가락', idea: '손가락이 5개에서 6개로 늘어나는 손',
  html: `<h1>AIrony</h1><p class="big">손가락이 몇 개일까요?</p><p>AI가 만든 문제를 AI로 해결하는 2박 3일 해커톤</p>`, cls: 'lb', css: `background:#17100f;color:#ffd9cf`,
  sub: `h1{font:900 clamp(72px,13.5vw,230px)/.78 Archivo;font-stretch:62%;letter-spacing:-.03em}.big{font:400 clamp(27px,3vw,48px)/1.2 "Black Han Sans";margin:28px 0 12px}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl);
    const R = prog(gl, VS, HEAD + `uniform float ar,e,t,sc;uniform vec2 m,off;${HAND}
void main(){vec2 u=((uv*2.-1.)*vec2(ar,1.)-off)/sc;float l=shade(u,rot(.38*sin(t*.33)-.12+m.x*.45,.1*sin(t*.41)-m.y*.25),e,.03*sin(t*.9),0.).x;l*=mix(1.,smoothstep(.27,.46,uv.y),step(ar,1.));C=vec4(l,0,0,1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B;uniform vec2 res;uniform float cell,e;
void main(){vec2 p=uv*res;const float a=.4;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=r*p/cell,i=floor(q);float o=0.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y)+.5,w=(g*r)*cell/res;float l=texture(B,w).r,R=sqrt(clamp(l,0.,1.2))*.74,d=length(q-g);o=max(o,smoothstep(R+.6/cell,R-.6/cell,d)*step(.1,R));}
C=vec4(mix(vec3(.09,.063,.059),mix(vec3(1.,.82,.75),vec3(1.,.255,.165),e),o),1);}`);
    let F;
    return { draw(t) { const rs = fit(c), w = c.width, h = c.height, d = w / c.clientWidth, tall = h > w, cell = (tall ? 4.6 : Math.max(5, c.clientHeight / 150)) * d; if (rs || !F) { F?.free(); F = fbo(gl, Math.round(w / cell * 1.5), Math.round(h / cell * 1.5)); }
      const T = t % 9, e = calm ? 1 : seg(T, 1.6, 3.1) * (1 - seg(T, 7, 8.1));
      R.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h); R.set({ ar: w / h, e, t, m: [ptr.sx, ptr.sy], off: [tall ? .02 : w / h * .44, tall ? .3 : -.12], sc: tall ? .4 : .7 }); Q();
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); D.tex({ B: F.t }); D.set({ res: [w, h], cell, e }); Q(); } };
  } };
