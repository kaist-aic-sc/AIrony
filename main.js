import { ptr, calm, room } from './lib.js';
import { body, hero, nav, wire } from './pages.js';
const ids = ['mobius', 'solid', 'switch', 'snow', 'domino', 'yarn', 'lines', 'chrome', 'stairs', 'filings', 'captcha', 'hand', 'fire', 'posters', 'scan', 'pencil'];
const D = (await Promise.all(ids.map(i => import(`./d/${i}.js`)))).map(m => m.default);
const $ = s => document.querySelector(s), view = $('#view'), list = $('#list');
document.head.append(Object.assign(document.createElement('style'), { textContent: D.map(d => `#s-${d.id}{${d.css}}#s-${d.id} .hero{${d.sub}}`).join('\n') }));
list.innerHTML = D.map((d, i) => `<a href="#${d.id}"><picture><source media="(max-width:600px)" srcset="thumb/${d.id}-m.jpg" width="540" height="944"><img src="thumb/${d.id}.jpg" alt="${d.name} 시안 첫 화면" width="960" height="600"${i > 5 ? ' loading="lazy"' : ''}></picture><b>${i + 1}. ${d.name}</b><span>${d.idea}</span><em>${d.tone}</em></a>`).join('');
const slim = matchMedia('(max-width:600px)');
let unwire = null, holes = [], cur = null, api = null, el = null, cv = null, free = null, clock = 0, last = 0, raf = 0, stop = 0, listY = 0;
function close() { cancelAnimationFrame(raf); unwire?.(); unwire = null; if (api) { api.free ? api.free() : cv.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } api = null; view.querySelector('.stage')?.remove(); cur = null; }
function open(i) {
  close(); cur = i; const d = D[i]; el = document.createElement('section'); el.className = 'stage ' + d.cls + (d.light ? ' light' : ''); el.id = 's-' + d.id;
  el.innerHTML = `<canvas></canvas><div class="pg" tabindex="0"><div class="hero">${hero(d)}</div>${nav(d)}${body(d.id)}</div>`;
  view.prepend(el); unwire = wire(el); holes = [...el.querySelectorAll('.hero,.win,.pic,.end')]; ptr.el = cv = el.firstElementChild; free = room(el); $('#nm').textContent = `${i + 1}. ${d.name}`; el.querySelector('.pg').focus({ preventScroll: true });
  try { api = d.make(cv, el); } catch (e) { console.error(e); el.classList.add('nogl'); api = { draw() {}, free() {} }; }
  clock = 0; last = 0; if (!calm) { raf = requestAnimationFrame(loop); return; }
  still(); el.querySelector('.pg').addEventListener('scroll', () => place() && step(1 / 60), { passive: true }); if (d.play) el.addEventListener('click', () => { stop = clock + d.play; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); });
}
// 휴대폰에서는 그림을 뒤에 고정하지 않고 지금 보이는 칸에 넣는다. 글과 함께 움직여 서로 겹치지 않고, 칸 가운데에 그림이 온다.
function place() {
  const d = D[cur]; if (d.box) return false; let to = el, y = '';
  if (slim.matches) { const near = x => { const r = x.getBoundingClientRect(); return r.height && r.bottom > -200 && r.top < innerHeight + 200; };
    to = holes.find(x => !x.matches('.end') && near(x)) ?? (cv.parentNode === el ? holes[0] : cv.parentNode); if (to !== holes[0]) { const r = free(); y = Math.round(to.clientHeight / 2 - r.y - r.h * (d.eye ?? .5)) + 'px'; } }
  if (cv.parentNode === to && cv.style.top === y) return false; if (cv.parentNode !== to) to.prepend(cv); cv.style.top = y; return true;
}
// 움직임 줄이기 설정에서는 시안마다 정한 시각(still)의 한 장면만 그린다
function still() { stop = 0; clock = D[cur].still ?? 3; if (api.warm) for (let k = 0; k < 90; k++) step(1 / 30); step(1 / 60); }
function step(dt) { place(); ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06; clock += dt; api.draw(clock, dt); }
function loop(n) { const dt = last ? Math.min(.033, (n - last) / 1000) : .016; last = n; const H = innerHeight; if (holes.some(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < H; })) step(dt); if (!calm || clock < stop) raf = requestAnimationFrame(loop); }
function route() { const i = D.findIndex(d => '#' + d.id === location.hash), was = cur; if (i >= 0 && was === null) listY = scrollY; document.body.classList.toggle('open', i >= 0); if (i >= 0) { if (i !== cur) open(i); } else { close(); if (was !== null) scrollTo(0, listY); } }
const go = k => location.hash = D[(cur + k + D.length) % D.length].id;
$('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); $('#all').onclick = () => location.hash = 'list';
addEventListener('keydown', e => { if (cur === null || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') location.hash = 'list'; if (e.target.closest?.('[role=tablist]')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
addEventListener('hashchange', route); if (calm) addEventListener('resize', () => cur !== null && still());
// 점검용: 정한 시각의 화면으로 건너뛰기
window.__shot = (t, dt = 1 / 30) => { cancelAnimationFrame(raf); if (api.warm) while (clock < t) step(dt); else { clock = t - dt; step(dt); } };
const F = ['850 40px Archivo', '900 40px Archivo', '800 40px Hahmlet'].map(f => document.fonts.load(f, 'AIrony')).concat(['400 40px "Black Han Sans"', '400 40px "Bagel Fat One"', '900 40px "Gothic A1"', '700 40px "Gothic A1"'].map(f => document.fonts.load(f, 'AIrony 문제해답')));
await Promise.race([Promise.all(F), new Promise(r => setTimeout(r, 4000))]); route(); document.body.dataset.ready = 1;
