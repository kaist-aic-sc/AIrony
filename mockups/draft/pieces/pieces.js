// 첫 화면의 조각 글자. 버튼으로 문제와 해답을 오가고, 조각을 끌어 직접 맞출 수 있다.
(() => {
  const stage = document.getElementById('stage'), hero = stage.closest('.hero'), flip = document.getElementById('flip'), hand = document.getElementById('hand'), say = document.getElementById('say'), slots = stage.querySelector('.slots');
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), tall = matchMedia('(max-width:699px)'), touch = matchMedia('(pointer:coarse)');
  // 움직이는 차례. 왼쪽으로 가는 조각과 오른쪽으로 가는 조각이 번갈아 나선다
  const ORDER = [2, 5, 3, 0, 6, 8, 1, 10, 7, 13, 12, 9, 4, 11, 14];
  const P = [...stage.querySelectorAll('.p')].map((el, i) => {
    const v = k => +el.style.getPropertyValue('--' + k), w = v('w'), h = v('h');
    return { el, i, w, h, wide: [[v('x0'), v('y0')], [v('x1'), v('y1')]], tall: [[v('m0'), v('n0')], [v('m1'), v('n1')]], edge: el.style.getPropertyValue('--pl'), shape: el.style.getPropertyValue('--pl') + w + 'x' + h, at: [0, 0] };
  });
  const home = (p, k) => (tall.matches ? p.tall : p.wide)[k], cols = () => tall.matches ? 12 : 25, rows = () => tall.matches ? 27 : 13;
  const put = (p, x, y) => { p.at = [x, y]; p.el.style.transform = `translate(calc(${x.toFixed(4)}*var(--u)),calc(${y.toFixed(4)}*var(--v)))`; };
  const jolt = y => { stage.style.transform = Math.abs(y) > .002 ? `translateY(calc(${y.toFixed(3)}*var(--v)))` : ''; };

  // 천천히 밀리기 시작해 무겁게 멈춘다. 아래로 갈 때는 떨어지듯 빨라지다가 바로 선다
  const slide = t => { const q = t * t * (3 - 2 * t); return 1 - (1 - q) ** 1.7; }, fall = t => t ** 2.4, rise = t => 1 - (1 - t) ** 3;
  function plan(from, to) {
    const back = to === 0, L = P.map(p => { const [x, y] = from ? from[p.i] : home(p, 1 - to), [X, Y] = home(p, to), n = ORDER.indexOf(p.i), s = (back ? ORDER.length - 1 - n : n) * .13;
      const dx = Math.abs(X - x), dy = Math.abs(Y - y), a = dx < .01 ? 0 : .5 + dx * .032, b = dy < .01 ? 0 : .26 + dy * .018; return { p, x, y, X, Y, s, a, b, end: s + a + b }; });
    return { L, T: Math.max(...L.map(l => l.end)), to };
  }
  function draw(m, t) {
    let shake = 0; hero.classList.toggle('cut', t > 0 && t < m.T);
    for (const l of m.L) {
      const q = t - l.s, a = l.a ? Math.min(1, Math.max(0, q / l.a)) : 1, b = l.b ? Math.min(1, Math.max(0, (q - l.a) / l.b)) : 1;
      put(l.p, l.x + (l.X - l.x) * slide(a), l.y + (l.Y - l.y) * (l.Y > l.y ? fall(b) : rise(b)));
      l.p.el.classList.toggle('air', t > l.s && t < l.end);
      const since = t - l.end; if (since > 0 && since < .5 && l.b && l.Y > l.y) shake += l.p.w * l.p.h * .003 * Math.exp(-12 * since) * Math.cos(26 * since);
    }
    jolt(shake);
  }

  let word = calm.matches ? 1 : 0, free = false, raf = 0, wait = 0;
  const label = () => { const next = free ? 1 : 1 - word; flip.lastElementChild.textContent = next ? '해답으로 옮기기' : '문제로 되돌리기'; flip.dataset.next = next; };
  const stop = () => { cancelAnimationFrame(raf); clearTimeout(wait); raf = 0; jolt(0); };
  const rest = k => { stop(); word = k; free = false; hero.classList.remove('cut'); hero.classList.toggle('loose', stage.classList.contains('play')); for (const p of P) { p.el.classList.remove('air'); put(p, ...home(p, k)); } label(); };
  function go(k) {
    stop(); const from = P.map(p => p.at.slice()); word = k; free = false; hero.classList.remove('loose'); label();
    if (calm.matches || !seen) return rest(k);
    const m = plan(from, k), t0 = performance.now(), f = now => { const t = (now - t0) / 1000; draw(m, Math.min(t, m.T + .5)); if (t < m.T + .5) raf = requestAnimationFrame(f); else rest(k); }; raf = requestAnimationFrame(f);
  }
  // 첫 화면이 안 보이면 움직임을 끝내고 멈춘다
  let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen && raf) rest(word); }).observe(stage);

  const hint = () => { say.textContent = touch.matches ? '' : '조각을 끌어서 옮길 수도 있습니다.'; };
  const mode = on => { stage.classList.toggle('play', on); hand.setAttribute('aria-pressed', on); hand.textContent = on ? '그만하기' : '직접 맞추기'; };
  flip.addEventListener('click', () => { mode(false); hint(); go(free ? 1 : 1 - word); });
  hand.addEventListener('click', () => { const on = !stage.classList.contains('play'); mode(on); if (on) { go(0); hero.classList.add('loose'); say.textContent = '흰 선에 맞춰 조각을 옮겨 보세요.'; } else { hint(); go(1); } });

  // 끌어서 옮기기. 터치에서는 '직접 맞추기'를 켠 동안만 잡히게 해서 화면을 넘기는 손가락을 막지 않는다
  let held = null; for (const p of P) p.el.style.zIndex = 60 - p.w * p.h; // 작은 조각이 큰 조각 밑에 숨지 않게 한다
  stage.addEventListener('pointerdown', e => {
    const p = P.find(q => q.el === e.target); if (!p || e.button || (e.pointerType === 'touch' && !stage.classList.contains('play'))) return;
    if (raf) { stop(); hero.classList.remove('cut'); for (const q of P) { q.el.classList.remove('air'); if (q !== p) put(q, ...home(q, word)); } } clearTimeout(wait);
    const s = getComputedStyle(p.el), u = parseFloat(s.width) / p.w, v = parseFloat(s.height) / p.h;
    held = { p, u, v, x: e.clientX, y: e.clientY, o: p.at.slice() }; p.el.setPointerCapture(e.pointerId); p.el.classList.remove('snap'); p.el.classList.add('held'); hero.classList.add('loose'); e.preventDefault();
  });
  stage.addEventListener('pointermove', e => { if (!held) return; const { p, u, v, x, y, o } = held, c = (n, m) => Math.min(m, Math.max(0, n)); put(p, c(o[0] + (e.clientX - x) / u, cols() - p.w), c(o[1] + (e.clientY - y) / v, rows() - p.h)); });
  const drop = () => {
    if (!held) return; const { p } = held, [x, y] = p.at; held = null; p.el.classList.remove('held'); p.el.classList.add('snap');
    const near = P.filter(q => q.shape === p.shape).map(q => home(q, 1)).find(([a, b]) => Math.abs(a - x) < 1.3 && Math.abs(b - y) < 1.3);
    put(p, ...(near || [Math.round(x), Math.round(y)]));
    const done = [1, 0].find(k => { const left = P.map(q => q.shape + home(q, k)); return P.every(q => { const n = left.indexOf(q.shape + q.at); return n >= 0 && left.splice(n, 1); }); });
    free = done === undefined; hero.classList.toggle('loose', done !== 1 && (free || stage.classList.contains('play')));
    if (!free) { word = done; if (done === 1 && (say.dataset.on || stage.classList.contains('play'))) { mode(false); say.textContent = '다 맞췄습니다.'; delete say.dataset.on; stage.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(8px)' }, { transform: 'translateY(0)' }], calm.matches ? 0 : 220); } }
    else { say.dataset.on = 1; say.textContent = '흰 선에 맞춰 조각을 옮겨 보세요.'; }
    label();
  };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

  // 해답 자리의 윤곽선
  function outline() {
    slots.setAttribute('viewBox', `0 0 ${cols()} ${rows()}`); slots.setAttribute('preserveAspectRatio', 'none');
    slots.innerHTML = P.map(p => { const [x, y] = home(p, 1), c = p.edge.trim(), a = c ? c.slice(8, -1).replace(/calc\(|\*? ?var\(--.\)\)?|\)/g, '').split(',').map(q => q.trim().split(/\s+/).map(parseFloat)) : [[0, 0], [p.w, 0], [p.w, p.h], [0, p.h]]; return `<path d="M${a.map(([m, n]) => `${x + m} ${y + n}`).join('L')}Z"/>`; }).join('');
  }
  tall.addEventListener('change', () => { outline(); mode(false); rest(free ? 1 : word); });
  touch.addEventListener('change', () => { hand.hidden = !touch.matches; hint(); });

  window.__still = k => { stop(); const m = plan(null, 1); draw(m, k * m.T); if (k >= 1) rest(1); else if (k <= 0) rest(0); };
  outline(); rest(word); hint(); flip.hidden = false; hand.hidden = !touch.matches;
  if (!calm.matches) { const start = () => { wait = setTimeout(() => go(1), 1300); }; document.hidden ? document.addEventListener('visibilitychange', start, { once: true }) : start(); }
})();
