import { ptr, calm } from './lib.js';
import { body, nav, wire } from './pages.js';
const ids = ['mobius', 'solid', 'switch', 'snow', 'domino', 'yarn', 'lines', 'chrome', 'stairs', 'filings', 'captcha', 'hand', 'fire', 'posters', 'scan'];
const D = (await Promise.all(ids.map(i => import(`./d/${i}.js`)))).map(m => m.default);
const $ = s => document.querySelector(s), view = $('#view'), list = $('#list');
document.head.append(Object.assign(document.createElement('style'), { textContent: D.map(d => `#s-${d.id}{${d.css}}#s-${d.id} .hero .t{${d.sub}}`).join('\n') }));
list.innerHTML = D.map((d, i) => `<a href="#${d.id}"><img src="thumb/${d.id}.jpg" alt="${d.name} 시안 첫 화면" width="960" height="600"><b>${i + 1}. ${d.name}</b><span>${d.idea}</span><em>${d.tone}</em></a>`).join('');
let unwire = null, holes = [], cur = null, api = null, el = null, clock = 0, last = 0, raf = 0;
function close() { cancelAnimationFrame(raf); unwire?.(); unwire = null; if (api) { api.free ? api.free() : el.querySelector('canvas').getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } api = null; view.querySelector('.stage')?.remove(); cur = null; }
function open(i) {
  close(); cur = i; const d = D[i]; el = document.createElement('section'); el.className = 'stage ' + d.cls + (d.light ? ' light' : ''); el.id = 's-' + d.id;
  el.innerHTML = `<canvas></canvas><div class="pg" tabindex="0"><div class="hero">${nav(d.id)}<div class="t">${d.html}</div></div>${body(d.id)}</div>`;
  view.prepend(el); unwire = wire(el); holes = [...el.querySelectorAll('.hero,.win,.end')]; $('#nm').textContent = `${i + 1}. ${d.name}`; api = d.make(el.querySelector('canvas'), el); clock = 0; last = 0; if (calm) { clock = 3; if (api.warm) for (let k = 0; k < 90; k++) step(1 / 30); step(1 / 60); } else raf = requestAnimationFrame(loop);
}
function step(dt) { ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06; clock += dt; api.draw(clock, dt); }
function loop(n) { const dt = last ? Math.min(.033, (n - last) / 1000) : .016; last = n; const H = innerHeight; if (holes.some(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < H; })) step(dt); raf = requestAnimationFrame(loop); }
function route() { const i = D.findIndex(d => '#' + d.id === location.hash); document.body.classList.toggle('open', i >= 0); if (i >= 0) { if (i !== cur) open(i); } else close(); }
const go = k => location.hash = D[(cur + k + D.length) % D.length].id;
$('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); $('#all').onclick = () => location.hash = 'list';
addEventListener('keydown', e => { if (cur === null) return; if (e.target.closest?.('.s-time')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') location.hash = 'list'; });
addEventListener('hashchange', route); if (calm) addEventListener('resize', () => cur !== null && step(1 / 60));
// 점검용: 정한 시각의 화면으로 건너뛰기
window.__shot = (t, dt = 1 / 30) => { cancelAnimationFrame(raf); if (api.warm) while (clock < t) step(dt); else { clock = t - dt; step(dt); } };
const F = ['850 40px Archivo', '900 40px Archivo', '800 40px Hahmlet'].map(f => document.fonts.load(f, 'AIrony')).concat(['400 40px "Gasoek One"', '400 40px "Bagel Fat One"', '900 40px "Gothic A1"'].map(f => document.fonts.load(f, 'AIrony 문제해답가만든로푸는 0123456789.–')));
await Promise.race([Promise.all(F), new Promise(r => setTimeout(r, 4000))]); route(); document.body.dataset.ready = 1;
