import { ptr, calm, room, slim } from './lib.js';
import { body, hero, nav, wire } from './pages.js';
const ids = ['mobius', 'solid', 'switch', 'snow', 'domino', 'yarn', 'lines', 'chrome', 'stairs', 'filings', 'captcha', 'hand', 'fire', 'posters', 'scan', 'pencil'];
const rough = ['pencil0', 'ext', 'crack', 'zipper', 'vacuum', 'plug', 'bricks']; // 초안. 나머지 초안은 draft/list.js 에 있다
// 파일 하나를 못 받아도 나머지는 나오게 한다
const get = f => import(f).then(m => m.default, e => (console.error(e), null)), [pages, ...all] = await Promise.all([get('./draft/list.js'), ...[...ids, ...rough].map(i => get(`./d/${i}.js`))]);
const M = all.filter(Boolean), D = [...M, ...pages ?? []];
const $ = s => document.querySelector(s), view = $('#view'), list = $('#list');
document.head.append(Object.assign(document.createElement('style'), { textContent: M.map(d => `#s-${d.id}{${d.css}}#s-${d.id} .hero{${d.sub}}`).join('\n') }));
// 번호를 매기고, 같은 생각을 다르게 만든 판(also)은 앞 시안에 묶어 31-2 처럼 센다
const G = []; for (const d of D) { if (d.also) G.at(-1).push(d); else G.push([d]); d.no = G.length + (d.also ? '-' + G.at(-1).length : ''); }
const pic = d => `<picture><source media="(max-width:600px)" srcset="thumb/${d.id}-m.jpg" width="540" height="944"><img src="thumb/${d.id}.jpg" alt="${d.name} 시안 첫 화면" width="960" height="600"${D.indexOf(d) > 5 ? ' loading="lazy"' : ''}></picture>`;
const tile = ([d, ...v]) => `<div><a href="#${d.id}">${pic(d)}<b>${d.no}. ${d.name}</b><span>${d.idea.replace(/’(?=[가-힣])/g, '’\u2060')}</span><em>${d.tone}</em></a>${v.length ? `<p>${v.map(x => `<a href="#${x.id}" title="${x.name}">${pic(x)}<b>${x.no}</b></a>`).join('')}</p>` : ''}</div>`;
const done = G.filter(([d]) => ids.includes(d.id)); list.innerHTML = done.map(tile).join(''); $('#rough').innerHTML = G.slice(done.length).map(tile).join('');
if (location.hash === '#draft') $('#draft').scrollIntoView();
let unwire = null, holes = [], cur = null, api = null, el = null, cv = null, free = null, clock = 0, last = 0, raf = 0, stop = 0, listY = 0;
function close() { cancelAnimationFrame(raf); unwire?.(); unwire = null; if (api) { api.free ? api.free() : cv.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } api = null; view.querySelector('.stage,.page')?.remove(); cur = null; }
function open(i) {
  close(); cur = i; const d = D[i]; $('#nm').textContent = `${d.no}. ${d.name}`; if (d.page) return frame(d); el = document.createElement('section'); el.className = 'stage ' + d.cls + (d.named ? ' named' : '') + (d.light ? ' light' : ''); el.id = 's-' + d.id;
  el.innerHTML = `<canvas></canvas><div class="pg" tabindex="0"><div class="hero">${hero(d)}</div>${nav(d)}${body(d.id)}</div>`;
  view.prepend(el); unwire = wire(el); holes = [...el.querySelectorAll('.hero,.win,.pic,.end')]; ptr.el = cv = el.firstElementChild; free = room(el); place(); el.querySelector('.pg').focus({ preventScroll: true });
  try { api = d.make(cv, el); } catch (e) { console.error(e); el.classList.add('nogl'); api = { draw() {}, free() {} }; }
  clock = 0; last = 0; if (!calm) { raf = requestAnimationFrame(loop); return; }
  still(); el.querySelector('.pg').addEventListener('scroll', () => place() && step(1 / 60), { passive: true }); if (d.play) el.addEventListener('click', () => { stop = clock + d.play; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); });
}
// 따로 만든 페이지는 통째로 끼워 넣는다. 화살표와 Esc 는 그 안에서도 듣는다
function frame(d) {
  el = document.createElement('iframe'); el.className = 'page'; el.title = d.name; el.src = d.page; view.prepend(el);
  el.onload = e => { const w = e.target.contentWindow; try { w.addEventListener('keydown', key); } catch { return; } w.focus(); // 못 받은 페이지에는 손댈 수 없다
    // 안에서 메뉴를 누를 때마다 방문 기록이 쌓이면 뒤로 가기가 여러 번 헛돈다
    w.addEventListener('click', c => { const a = c.target.closest?.('a[href^="#"]'); if (a && !c.defaultPrevented) { c.preventDefault(); w.location.replace(a.href); } }); };
}
// 그림을 뒤에 고정하지 않고 지금 보이는 칸에 넣는다. 글과 함께 움직여 서로 겹치지 않는다.
// 휴대폰은 본문 중간과 끝의 칸에 그림 일부를 칸 가운데에 맞춰 보여 주고, 넓은 화면은 첫 화면과 맨 끝에 그림 전체를 보여 준다.
function place() {
  const d = D[cur]; if (d.box) return false; const near = x => { const r = x.getBoundingClientRect(); return r.height && r.bottom > -200 && r.top < innerHeight + 200; };
  const to = holes.find(x => !(slim.matches && x.matches('.end')) && near(x)) ?? (cv.parentNode === el ? holes[0] : cv.parentNode); let y = '';
  if (slim.matches && to !== holes[0]) { const r = free(); y = Math.round(to.clientHeight / 2 - r.y - r.h * (d.eye ?? .5)) + 'px'; }
  if (cv.parentNode === to && cv.style.top === y) return false; if (cv.parentNode !== to) to.prepend(cv); cv.style.top = y; return true;
}
// 움직임 줄이기 설정에서는 시안마다 정한 시각(still)의 한 장면만 그린다
function still() { const t = D[cur].still ?? 3; stop = 0; clock = api.warm ? 0 : t; while (clock < t) step(1 / 30); step(1 / 60); }
function step(dt) { place(); ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06; clock += dt; api.draw(clock, dt); }
function loop(n) { const dt = last ? Math.min(.033, (n - last) / 1000) : .016; last = n; const H = innerHeight; if (holes.some(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < H; })) step(dt); if (!calm || clock < stop) raf = requestAnimationFrame(loop); }
const here = () => D.findIndex(d => '#' + d.id === location.hash);
function route() {
  const i = here(), was = cur; history.scrollRestoration = i >= 0 ? 'manual' : 'auto'; if (i >= 0 && was === null) listY = scrollY; document.body.classList.toggle('open', i >= 0);
  if (i >= 0) { if (i !== cur) open(i); } else { close(); if (was !== null) { scrollTo(0, listY); const a = $(`.list a[href="#${D[was].id}"]`), r = a.getBoundingClientRect(); a.focus({ preventScroll: r.bottom > 0 && r.top < innerHeight }); } }
}
const go = k => { const i = here(); if (i >= 0) location.hash = D[(i + k + D.length) % D.length].id; };
$('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); $('#all').onclick = () => location.hash = 'list';
function key(e) { if (cur === null || e.altKey || e.ctrlKey || e.metaKey || e.view.document.querySelector('dialog[open]')) return; if (e.key === 'Escape') location.hash = 'list'; if (e.target.closest?.('[role=tablist]')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }
addEventListener('keydown', key);
addEventListener('hashchange', route); if (calm) addEventListener('resize', () => api && still());
// 점검용: 정한 시각의 화면으로 건너뛰기
window.__shot = (t, dt = 1 / 30) => { if (D[cur].page) return el.contentWindow.__still?.(t); cancelAnimationFrame(raf); if (api.warm) while (clock < t) step(dt); else { clock = t - dt; step(dt); } };
if (D[here()]?.page) route(); // 따로 만든 페이지는 이쪽 글꼴을 기다릴 필요가 없다
const F = ['850 40px Archivo', '900 40px Archivo', '800 40px Hahmlet'].map(f => document.fonts.load(f, 'AIrony')).concat(['400 40px "Black Han Sans"', '400 40px "Bagel Fat One"', '900 40px "Gothic A1"', '700 40px "Gothic A1"'].map(f => document.fonts.load(f, 'AIrony 문제해답')));
await Promise.race([Promise.all(F), new Promise(r => setTimeout(r, 4000))]); route(); document.body.dataset.ready = 1;
