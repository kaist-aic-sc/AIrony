// 첫 화면의 문장. 한 군데를 일부러 틀리게 썼고, 틀린 말을 누르면 줄이 그어진 뒤 바른 말로 바뀐다.
// 한 줄이 배열 하나이고, [틀린 말, 바른 말]로 적은 곳이 고칠 자리다.
(() => {
  const list = [
    { rows: [['세종대왕은'], [['노트북을', '훈민정음을']], ['만들었다.']], end: '이런 문제를 할루시네이션이라고 합니다. AIrony에서는 이렇게 AI가 만든 문제를 AI로 해결하는 서비스를 만듭니다.' },
    { rows: [['올챙이는'], [['공룡으로', '개구리로']], ['자란다.']], end: '한 문장 더 있습니다.' },
    { rows: [['얼음은'], ['녹으면'], [['불이', '물이'], '된다.']], end: '세 문장을 모두 고쳤습니다.' },
  ];
  const say = document.querySelector('.say'), out = document.querySelector('.res p'), next = document.querySelector('.res button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text || '' });
  let at = 0, done = false, raf = 0, self = false, word;

  function show(i) {
    cancelAnimationFrame(raf); at = i; done = false; out.textContent = ''; next.hidden = true;
    say.replaceChildren(...list[i].rows.flatMap(row => {
      const line = make('span', 'row');
      row.forEach((t, n) => {
        const b = make('button', 'w'); b.type = 'button';
        if (Array.isArray(t)) { b.classList.add('x'); b.append(make('span', 'was', t[0]), make('span', 'now', t[1])); b.lastChild.hidden = true; word = b; } else b.textContent = t;
        line.append(n ? ' ' : '', b);
      });
      return [line, ' '];
    }));
    draw(0);
  }
  // k: 0 틀린 문장, .5 줄이 그어지는 중, 1 고친 문장
  const part = (k, a, b, f) => f(Math.min(1, Math.max(0, (k - a) / (b - a))));
  const soft = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, stop = t => 1 - (1 - t) ** 3;
  function draw(k) {
    const s = word.style;
    s.setProperty('--line', part(k, .3, .56, t => t)); s.setProperty('--move', part(k, .64, .84, soft)); s.setProperty('--write', part(k, .74, 1, stop));
    word.lastChild.hidden = k < .7;
    word.firstChild.toggleAttribute('aria-hidden', false); if (k >= .7) word.firstChild.setAttribute('aria-hidden', 'true');
    say.classList.toggle('fixed', k >= 1);
  }
  function finish() { out.textContent = (self ? `틀린 말은 ‘${word.firstChild.textContent}’입니다. ` : '찾았습니다. ') + list[at].end; next.textContent = at < list.length - 1 ? '다음 문장' : '처음 문장으로'; next.hidden = false; }
  function play() {
    cancelAnimationFrame(raf); done = true;
    if (calm.matches) { finish(); return draw(1); }
    const t0 = performance.now(), step = t => { const k = Math.min(1, .3 + (t - t0) / 1700); draw(k); if (k > .8 && next.hidden) finish(); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); draw(.3);
  }
  say.addEventListener('click', e => {
    const b = e.target.closest('.w'); if (!b) return;
    if (done || b === word) play(); else { out.textContent = `‘${b.textContent.replace('.', '')}’에는 틀린 데가 없습니다. 다른 말을 눌러 보세요.`; out.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
  });
  next.addEventListener('click', () => { self = false; show((at + 1) % list.length); say.querySelector('.w').focus({ preventScroll: true }); });
  // 첫 문장은 6초 동안 누르지 않으면 스스로 고쳐진다
  let wait = 0; const hold = () => clearTimeout(wait), arm = () => { hold(); if (!done && at === 0) wait = setTimeout(() => { if (!done && !document.hidden && scrollY < innerHeight * .5) { self = true; play(); } }, 6000); };
  say.addEventListener('pointerdown', hold); say.addEventListener('focusin', hold); addEventListener('load', arm); document.addEventListener('visibilitychange', () => document.hidden ? hold() : arm());
  window.__still = k => { hold(); show(0); draw(k); if (k >= 1) { done = true; finish(); } };
  show(0);

  // 붙어 있던 40명이 화면에 들어오면 팀으로 나뉜다
  const me = document.querySelector('.me');
  if (me && !calm.matches) { me.classList.add('one'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { me.classList.remove('one'); o.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(me); }
})();
