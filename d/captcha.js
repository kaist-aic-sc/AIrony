import { gl2, prog, quad, fit, VS, HEAD, NOISE, calm } from '../lib.js';
import { HAND } from './handsdf.js';
export default { id: 'captcha', tone: '화이트', name: '캡차', idea: '손가락이 6개인 손을 고르는 캡차', light: 1,
  box: `<div class="box"><div class="hd">손가락이 6개인 손을 모두 고르세요.</div><div class="gw"><div class="grid"></div></div><div class="ft"><span role="status"></span><button class="ok">확인</button></div></div>`,
  css: `background:#f1f0ee;color:#111`, cls: 'lb',
  sub: `h1{font:900 var(--name,max(58px,11.5vw))/.8 Archivo;font-stretch:75%;letter-spacing:-.05em}
.box{background:#fff;box-shadow:0 0 0 1px #111,14px 14px 0 #111;padding:10px;display:flex;flex-direction:column}
.hd{background:#1c4dff;color:#fff;line-height:1.2;font-weight:700;letter-spacing:-.045em}
.gw{position:relative;flex:1;min-height:0;margin-top:10px}.gw canvas{position:absolute;inset:0;width:100%;height:100%}.grid{display:grid;position:relative;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;height:100%;gap:4px}.grid button{border:0;background:none;padding:0;cursor:pointer;position:relative;}.grid button[aria-pressed=true]::after{content:"";position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#1c4dff}.grid button[aria-pressed=true]::before{content:"";position:absolute;z-index:1;left:10px;top:6px;width:6px;height:12px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(42deg)}
.ft{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:10px;font-size:16px;font-weight:500}.ok{border:2px solid #1c4dff;background:none;color:#1c4dff;font:700 17px "Gothic A1";padding:0 26px;min-height:46px;cursor:pointer}
@media(min-width:601px){.box{--x:calc(var(--g) + var(--tw) + 3.5vw);--w:min(100vw - var(--x) - var(--g) - 24px,max(330px,(var(--hh) - var(--nv) - var(--g)*.8 - 14px)*.96));position:absolute;inset:var(--nv) calc(var(--g) + 14px) calc(var(--g)*.8 + 14px) var(--x);width:var(--w);max-height:calc(var(--w)*1.1);margin:auto}.hd{padding:calc(var(--u)*1.1) calc(var(--u)*1.3);font-size:calc(var(--u)*1.2 + 8px)}.ft{padding-top:max(6px,var(--u)*.7);font-size:max(16px,var(--s)*.85)}.ok{min-height:calc(var(--u)*1.8 + 20px);font-size:max(16px,var(--s)*.85)}}
@media(max-width:600px) and (min-height:481px),(max-width:600px) and (orientation:portrait){display:flex;flex-direction:column;.box{order:1;flex:1;min-height:0;margin:0 calc(var(--g) + 4px) 26px var(--g);padding:8px;box-shadow:0 0 0 1px #111,7px 7px 0 #111}.hd{padding:13px 14px;font-size:clamp(15px,5vw,20px);white-space:nowrap}.gw{margin-top:8px}.ft{padding-top:8px}.ok{min-height:42px}.t{position:static;padding:24px var(--g) 20px}}
@media(max-width:600px) and (max-height:560px) and (orientation:landscape){h1{font-size:64px}.box{display:none}}`,
  make(c, el) {
    const gl = gl2(c, { alpha: false }), Q = quad(gl), box = el.querySelector('.grid'), st = el.querySelector('[role=status]'); let six = [], seed = [];
    const say = t => { st.textContent = t; }, count = () => say(`정답은 ${six.filter(Boolean).length}장입니다.`);
    el.querySelector('.gw').prepend(c);
    const P = prog(gl, VS, HEAD + `uniform float t;uniform vec2 res;uniform float six[9];uniform float sd[9];uniform float on[9];uniform float gap;${NOISE}${HAND}
void main(){vec2 g=uv;g.y=1.-g.y;vec2 w=(res-2.*gap)/3.,p=g*res,i=min(floor(p/(w+gap)),2.),f=(p-i*(w+gap))/w;int id=int(i.y*3.+i.x);f=(f-.5)/mix(1.,.8,on[id])+.5;if(any(greaterThan(abs(f-.5),vec2(.5)))){C=vec4(1);return;}float e=six[id],s=sd[id];
vec2 u=vec2(f.x-.5,.5-f.y)*2.;float as=w.x/w.y;u*=as>1.?vec2(as,1.):vec2(1.,1./as);u*=1.04+.1*h(vec2(s,2.));float a=(h(vec2(s,1.))-.5)*1.1;u=mat2(cos(a),sin(a),-sin(a),cos(a))*u;u-=vec2(.04,-.27);if(h(vec2(s,4.))>.5)u.x=-u.x;
vec2 q=shade(u/.98,rot((h(vec2(s,3.))-.5)*.8+.08*sin(t*.6+s),(h(vec2(s,5.))-.5)*.3),e,.05*sin(t*.8+s*3.),.25*h(vec2(s,6.)));
float b=mix(.13,.42,h(vec2(s,7.)));b*=1.05-.35*length(f-.5)+.12*(f.x-f.y);float sk=mix(.92,1.2,h(vec2(s,8.)));float v=mix(b,pow(q.x,.62)*sk+.09,q.y);v+=(h(floor(gl_FragCoord.xy)+floor(t*12.))-.5)*.09;C=vec4(vec3(v)*vec3(1.,.985,.96),1);}`);
    const deal = () => { six = Array.from({ length: 9 }, () => Math.random() < .36 ? 1 : 0); if (!six.includes(1)) six[4] = 1; seed = six.map(() => Math.random() * 50); for (const b of box.children) b.setAttribute('aria-pressed', 'false'); };
    box.innerHTML = six.concat(Array(9).fill(0)).map((_, i) => `<button aria-pressed="false" aria-label="손 이미지 ${i + 1}"></button>`).join(''); deal(); six = [0, 1, 0, 0, 0, 1, 1, 0, 0]; seed = six.map((_, i) => i * 3.7 + 1); box.children[1].setAttribute('aria-pressed', 'true'); count();
    box.onclick = e => { count(); const b = e.target.closest('button'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); if (calm) draw(3); };
    el.querySelector('.ok').onclick = () => { const ok = [...box.children].every((b, i) => (b.getAttribute('aria-pressed') === 'true') === !!six[i]); st.textContent = ok ? '정답입니다. 사람이 맞네요!' : '틀렸습니다. 다시 선택해 보세요.'; deal(); if (calm) draw(3); };
    const sel = Array(9).fill(0), draw = (t, dt = 1) => { fit(c, 2, 8e5); [...box.children].forEach((b, i) => { const k = +(b.getAttribute('aria-pressed') === 'true'); sel[i] += (k - sel[i]) * (calm ? 1 : Math.min(1, dt * 14)); }); P.use(); gl.viewport(0, 0, c.width, c.height); P.set({ t, res: [c.width, c.height], gap: 4 * c.width / c.clientWidth }); gl.uniform1fv(P.u('on'), sel); gl.uniform1fv(P.u('six'), six); gl.uniform1fv(P.u('sd'), seed); Q(); };
    return { draw };
  } };
