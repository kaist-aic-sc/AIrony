// 틀린 말 고르기. '노트북을'을 고르면 질문 줄로 빠져나가고 그 자리에 '훈민정음을'이 나온다.
// 멈춰 보기: window.__still(0) 고르기 전, (.5) 고른 순간, (1) 고친 뒤
(() => {
  const hero = document.querySelector('.hero'), say = hero.querySelector('[role=status]'), first = say.textContent;
  const tiles = [...hero.querySelectorAll('.t')], hit = hero.querySelector('[data-hit]'), marks = [...hero.querySelectorAll('.l.on')];
  const right = 'AI가 만든 문제를 AI로 해결합니다.';
  let wait = 0, busy = 0;
  // 말 하나의 상태: 0 그대로, 1 고름, 2 고침
  const set = (t, n) => { t.classList.toggle('on', n > 0); t.classList.toggle('done', n > 1); t.setAttribute('aria-pressed', n > 0); if (t === hit) hero.classList.toggle('fixed', n > 1); };
  const read = () => { const d = hit.classList.contains('done'); hit.children[0].setAttribute('aria-hidden', !d); hit.children[1].setAttribute('aria-hidden', d); };
  function solve(text) {
    clearTimeout(wait); busy = Date.now(); hero.classList.add('still'); tiles.forEach(t => set(t, t === hit ? 1 : 0));
    wait = setTimeout(() => { set(hit, 2); read(); say.textContent = text; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 520);
  }
  hero.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t || (t === hit && Date.now() - busy < 900)) return;
    clearTimeout(wait); hero.classList.add('still'); const was = t.classList.contains('on');
    if (t === hit && !was) return solve('맞습니다. ' + right);
    tiles.forEach(x => set(x, x === t && !was ? 1 : 0)); read(); say.textContent = t === hit || was ? first : '맞는 말입니다. 다른 말을 골라 보세요.';
  });
  read();
  // 아무도 누르지 않으면 한 번 스스로 고친다
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) wait = setTimeout(() => { if (scrollY < innerHeight * .6) solve(right); }, 4200);
  // 화면에 들어오면 손을 흔든다
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('seen', e.isIntersecting)), { threshold: .6 }); document.querySelectorAll('[data-seen]').forEach(e => io.observe(e)); }
  window.__still = k => {
    clearTimeout(wait); hero.classList.add('still'); marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    tiles.forEach(t => set(t, t !== hit ? 0 : k > .8 ? 2 : k > .4 ? 1 : 0)); read(); say.textContent = k > .8 ? '맞습니다. ' + right : first;
  };
})();
