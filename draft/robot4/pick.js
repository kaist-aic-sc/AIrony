// 틀린 곳 고르기. '못한다.'를 고르면 로봇의 코가 튀어나오고, 이어서 그 말이 파란 줄로 빠져나가며 '잘한다.'로 바뀐다.
// 멈춰 보기: window.__still(0) 고르기 전, (.5) 고른 순간, (1) 고친 뒤
(() => {
  const hero = document.querySelector('.hero'), head = hero.querySelector('.ask h2'), text = hero.querySelector('.ask p'), got = hero.querySelector('.got'), nose = hero.querySelector('.nose');
  // 파란 줄에 나오는 글: [제목, 설명]. 처음 글은 index.html 에 적힌 그대로 쓴다
  const ASK = [head.textContent, text.textContent], NO = [ASK[0], '틀린 곳이 아닙니다. 다른 곳을 선택하세요.'];
  const YES = ['정답입니다', 'AI가 거짓말하는 문제도 AI로 해결합니다.'], AUTO = ['AI가 틀린 곳을 고쳤습니다', YES[1]];
  const tiles = [...hero.querySelectorAll('.t')], hit = hero.querySelector('[data-hit]'), marks = [...hero.querySelectorAll('.l.on')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let wait = 0, busy = 0;
  const say = m => { head.textContent = m[0]; text.textContent = m[1]; };
  // 말 하나의 상태: 0 그대로, 1 고름, 2 고침
  const set = (t, n) => {
    t.classList.toggle('on', n > 0); t.classList.toggle('done', n > 1); t.setAttribute('aria-pressed', n > 0); if (t !== hit) return;
    hero.classList.toggle('caught', n > 0); hero.classList.toggle('fixed', n > 1);
    t.children[0].setAttribute('aria-hidden', n < 2); t.children[1].setAttribute('aria-hidden', n > 1); got.setAttribute('aria-hidden', n < 2);
  };
  // 저절로 움직이던 것을 멈춘다. 코가 자라는 중이었으면 그 길이에서 이어 움직인다
  const still = () => {
    if (hero.classList.contains('still')) return;
    nose.style.setProperty('--now', getComputedStyle(nose, '::before').transform); hero.classList.add('still');
    nose.offsetWidth; nose.style.removeProperty('--now');
  };
  function solve(m) {
    clearTimeout(wait); busy = Date.now(); still(); tiles.forEach(t => set(t, t === hit ? 1 : 0)); if (m === YES) say(m);
    wait = setTimeout(() => { set(hit, 2); say(m); }, calm ? 0 : 620);
  }
  hero.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t || (t === hit && Date.now() - busy < 1400)) return;
    clearTimeout(wait); busy = 0; still(); const was = t.classList.contains('on');
    if (t === hit && !was) return solve(YES);
    tiles.forEach(x => set(x, x === t && !was ? 1 : 0)); say(t === hit || was ? ASK : NO);
  });
  // 틀린 말이 화면에 보이는데 6.5초 동안 아무도 누르지 않으면 한 번 스스로 고친다. 화면을 내리거나, 문장 위에서 마우스를 움직이거나, 키보드로 고르는 중이면 그때부터 다시 센다
  if (!calm) {
    const seen = () => { const r = hit.getBoundingClientRect(); return !document.hidden && r.top >= 0 && r.top + r.height * .7 <= innerHeight; };
    const count = () => { if (hero.classList.contains('still')) return; clearTimeout(wait); wait = setTimeout(() => { if (seen()) solve(AUTO); }, 6500); };
    count(); ['scroll', 'resize'].forEach(e => addEventListener(e, count, { passive: true })); document.addEventListener('visibilitychange', count);
    ['pointermove', 'focusin'].forEach(e => hero.querySelector('.play').addEventListener(e, count));
  }
  window.__still = k => {
    clearTimeout(wait); hero.classList.add('still'); marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    tiles.forEach(t => set(t, t !== hit ? 0 : k > .8 ? 2 : k > .4 ? 1 : 0)); say(k > .8 ? YES : ASK);
  };
})();
