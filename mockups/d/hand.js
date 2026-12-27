import { gl2, prog, quad, fit, fbo, VS, HEAD, ptr, seg, calm, room } from '../lib.js';
import { HAND } from './handsdf.js';
export default { id: 'hand', eye: .35, tone: '다크', name: '여섯 손가락', idea: '손가락이 5개에서 6개로 늘어나는 손',
  tip: '손가락이 몇 개일까요?', cls: 'lb', css: `background:#17100f;color:#ffd9cf`,
  sub: `h1{font:900 var(--name,max(76px,13.5vw))/.78 Archivo;font-stretch:62%;letter-spacing:-.03em}.tip{font:400 clamp(25px,3.7vw,62px)/1.15 "Black Han Sans"}.t .tip{position:static;height:auto;margin:0 0 .55em;font-size:calc(var(--u)*2.6)}@media(max-height:480px) and (max-width:600px){h1{font-size:62px}}`,
  make(c, el) {
    const gl = gl2(c), Q = quad(gl), at0 = room(el), tp = el.querySelector('.tip'), ask = tp.textContent, tx = el.querySelector('.hero .t'), wide = matchMedia('(min-width:601px)'); let six = false;
    // 넓은 화면에서는 질문을 이름 바로 위에 붙여 글을 한 덩어리로 둔다
    const seat = () => wide.matches ? tx.prepend(tp) : tx.before(tp); seat();
    const R = prog(gl, VS, HEAD + `uniform float ar,e,t,sc,cut;uniform vec2 m,off;${HAND}
void main(){vec2 u=((uv*2.-1.)*vec2(ar,1.)-off)/sc;float l=shade(u,rot(.38*sin(t*.33)-.12+m.x*.45,.1*sin(t*.41)-m.y*.25),e,.03*sin(t*.9),0.).x;l*=smoothstep(cut-.02,cut+.13,uv.y);C=vec4(l,0,0,1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B;uniform vec2 res;uniform float cell,e;
void main(){vec2 p=uv*res;const float a=.4;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=r*p/cell,i=floor(q);float o=0.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y)+.5,w=(g*r)*cell/res;float l=texture(B,w).r,R=sqrt(clamp(l,0.,1.2))*.74,d=length(q-g);o=max(o,smoothstep(R+.6/cell,R-.6/cell,d)*step(.1,R));}
C=vec4(mix(vec3(.09,.063,.059),mix(vec3(1.,.82,.75),vec3(1.,.34,.24),e),o),1);}`);
    let F;
    return { draw(t) { const rs = fit(c), w = c.width, h = c.height, d = w / c.clientWidth, tall = h > w, cell = (tall ? 4.6 : Math.max(5, c.clientHeight / 150)) * d; if (rs || !F) { seat(); F?.free(); F = fbo(gl, Math.round(w / cell * 1.5), Math.round(h / cell * 1.5)); }
      const r0 = at0(), z = r0.side, top = 1 - 2 * r0.y / c.clientHeight, low = 1 - 2 * (r0.y + r0.h) / c.clientHeight, flat = !tall && c.clientHeight < 430, sc = tall ? (top - low) / 2.5 : flat ? .6 : .7, T = t % 11, e = calm ? 1 : seg(T, .8, 2) * (1 - seg(T, 9.4, 10.4)); if (six !== (e > .97 && !calm)) { six = !six; tp.textContent = six ? '손가락이 여섯 개입니다.' : ask; }
      R.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, F.w, F.h); R.set({ ar: w / h, e, t, m: [ptr.sx, ptr.sy], off: [tall ? .05 * sc : z ? ((z.x + z.w / 2) * d / w * 2 - 1) * w / h : w / h * .44, tall ? low + 1.13 * sc : flat ? -.28 : -.12], sc, cut: tall ? (low + 1) / 2 : -1 }); Q();
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); D.tex({ B: F.t }); D.set({ res: [w, h], cell, e }); Q(); } };
  } };
