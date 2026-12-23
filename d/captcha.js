import { gl2, prog, quad, fit, VS, HEAD, NOISE, calm } from '../lib.js';
import { HAND } from './handsdf.js';
export default { id: 'captcha', tone: '화이트', name: '캡차', idea: '사람인지 AI에게 증명하는 화면', light: 1,
  html: `<h1>AIrony</h1><p>AI에게 사람임을 증명하는 시대.<br>AI가 만든 문제를 AI로 풀어 봅니다.</p><div class="box"><div class="hd"><b>손가락이 여섯 개인 손</b><span>해당하는 사진을 모두 고르세요</span></div><div class="gw"><div class="grid"></div></div><div class="ft"><span role="status">여섯 개짜리는 몇 장일까요?</span><button class="ok">확인</button></div></div>`,
  css: `background:#f1f0ee;color:#111`, cls: 'full',
  sub: `h1{position:absolute;left:var(--g);bottom:calc(var(--b) + 96px);font:900 clamp(60px,11.5vw,190px)/.8 Archivo;font-stretch:75%;letter-spacing:-.05em}h1+p{position:absolute;left:var(--g);bottom:var(--b);font-weight:500;font-size:clamp(16px,1.3vw,20px)}
.box{position:absolute;right:var(--g);top:calc(50% + 26px);transform:translateY(-50%);width:min(44vw,calc(100vh - 340px),620px);background:#fff;box-shadow:0 0 0 1px #111,14px 14px 0 #111;padding:10px;pointer-events:auto}
.hd{background:#1c4dff;color:#fff;padding:16px 20px}.hd b{display:block;font-size:clamp(20px,2vw,30px);line-height:1.2}.hd span{font-size:15px}
.gw{position:relative;margin-top:10px}.gw canvas{position:absolute;inset:0;width:100%;height:100%}.grid{display:grid;position:relative;grid-template-columns:repeat(4,1fr);aspect-ratio:1;gap:4px}.grid button{border:0;background:none;padding:0;cursor:pointer;position:relative;transition:box-shadow .15s}.grid button[aria-pressed=true]{box-shadow:inset 0 0 0 9px #fff}.grid button[aria-pressed=true]::after{content:"";position:absolute;left:2px;top:2px;width:26px;height:26px;border-radius:50%;background:#1c4dff;clip-path:circle()}.grid button[aria-pressed=true]::before{content:"";position:absolute;z-index:1;left:11px;top:6px;width:6px;height:12px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(42deg)}
.ft{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:10px;font-size:15px;font-weight:500}.ok{border:0;background:#1c4dff;color:#fff;font:700 16px "Gothic A1";padding:0 26px;min-height:46px;cursor:pointer}
@media(max-width:760px){position:relative;display:flex;flex-direction:column;min-height:calc(100svh - 56px);padding:92px var(--g) var(--b);.box{position:relative;order:-1;inset:auto;width:auto;margin-bottom:28px;transform:none;box-shadow:0 0 0 1px #111,7px 7px 0 #111}.hd{padding:10px 14px}.grid{aspect-ratio:auto;height:clamp(230px,100svh - 500px,(100vw - 60px)/1.12)}h1{position:static;margin-top:auto;font-size:clamp(54px,17vw,90px)}h1+p{position:static;margin-top:18px}}
@media(min-width:761px) and (max-height:640px){.hd{padding:10px 14px}.hd b{font-size:18px}}@media(min-width:761px) and (max-height:560px){.box{display:none}}`,
  make(c, el) {
    const gl = gl2(c, { alpha: false }), Q = quad(gl), box = el.querySelector('.grid'), st = el.querySelector('[role=status]'); let six = [], seed = [];
    el.querySelector('.gw').prepend(c);
    const P = prog(gl, VS, HEAD + `uniform float t;uniform vec2 res;uniform float six[16];uniform float sd[16];${NOISE}${HAND}
void main(){vec2 g=uv;g.y=1.-g.y;vec2 k=g*4.,i=floor(min(k,3.99)),f=fract(k);int id=int(i.y*4.+i.x);float e=six[id],s=sd[id];
vec2 u=vec2(f.x-.5,.5-f.y)*2.;u*=1.22+.12*h(vec2(s,2.));float a=(h(vec2(s,1.))-.5)*1.1;u=mat2(cos(a),sin(a),-sin(a),cos(a))*u;u-=vec2(.04,-.22);if(h(vec2(s,4.))>.5)u.x=-u.x;
vec2 q=shade(u/.98,rot((h(vec2(s,3.))-.5)*1.1+.12*sin(t*.6+s),(h(vec2(s,5.))-.5)*.4),e,.05*sin(t*.8+s*3.),.25*h(vec2(s,6.)));
float b=mix(.16,.78,h(vec2(s,7.)));b*=1.05-.35*length(f-.5)+.12*(f.x-f.y);float sk=mix(.62,1.25,h(vec2(s,8.)));float v=mix(b,pow(q.x,.75)*sk+.03,q.y);v+=(h(floor(gl_FragCoord.xy)+floor(t*12.))-.5)*.09;C=vec4(vec3(v)*vec3(1.,.985,.96),1);}`);
    const deal = () => { six = Array.from({ length: 16 }, () => Math.random() < .36 ? 1 : 0); if (!six.includes(1)) six[5] = 1; seed = six.map(() => Math.random() * 50); for (const b of box.children) b.setAttribute('aria-pressed', 'false'); };
    box.innerHTML = six.concat(Array(16).fill(0)).map((_, i) => `<button aria-pressed="false" aria-label="손 사진 ${i + 1}"></button>`).join(''); deal(); six = [0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0]; seed = six.map((_, i) => i * 3.7 + 1); box.children[1].setAttribute('aria-pressed', 'true'); box.children[7].setAttribute('aria-pressed', 'true');
    box.onclick = e => { const b = e.target.closest('button'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); };
    el.querySelector('.ok').onclick = () => { const ok = [...box.children].every((b, i) => (b.getAttribute('aria-pressed') === 'true') === !!six[i]); st.textContent = ok ? '사람이 맞네요. 한 판 더 할까요?' : '틀렸어요. 다시 세어 보세요.'; deal(); if (calm) draw(3); };
    const draw = t => { fit(c, 1.5, 8e5); P.use(); gl.viewport(0, 0, c.width, c.height); P.set({ t }); gl.uniform1fv(P.u('six'), six); gl.uniform1fv(P.u('sd'), seed); Q(); };
    return { draw };
  } };
