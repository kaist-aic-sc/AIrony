// 틀린 곳 고르기. '못한다.'를 고르면 로봇의 코가 튀어나오고, 이어서 그 말이 파란 줄로 빠져나가며 '잘한다.'로 바뀐다.
// 멈춰 보기: window.__still(0) 고르기 전, (.5) 고른 순간, (1) 고친 뒤
(() => {
  const hero = document.querySelector('.hero'), head = hero.querySelector('.ask h2'), text = hero.querySelector('.ask p');
  // 파란 줄에 나오는 글: [제목, 설명]. 처음 글은 index.html 에 적힌 그대로 쓴다
  const ASK = [head.textContent, text.textContent], NO = [ASK[0], '틀린 곳이 아닙니다. 다른 곳을 선택하세요.'];
  const YES = ['정답입니다', 'AI가 거짓말하는 문제도 AI로 해결합니다.'], AUTO = ['틀린 곳을 고쳤습니다', YES[1]];
  const tiles = [...hero.querySelectorAll('.t')], hit = hero.querySelector('[data-hit]'), marks = [...hero.querySelectorAll('.l.on')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let wait = 0, busy = 0;
  const say = m => { head.textContent = m[0]; text.textContent = m[1]; };
  // 말 하나의 상태: 0 그대로, 1 고름, 2 고침
  const set = (t, n) => {
    t.classList.toggle('on', n > 0); t.classList.toggle('done', n > 1); t.setAttribute('aria-pressed', n > 0); if (t !== hit) return;
    hero.classList.toggle('caught', n > 0); hero.classList.toggle('fixed', n > 1); t.children[0].setAttribute('aria-hidden', n < 2); t.children[1].setAttribute('aria-hidden', n > 1);
  };
  function solve(m) {
    clearTimeout(wait); busy = Date.now(); hero.classList.add('still'); tiles.forEach(t => set(t, t === hit ? 1 : 0));
    wait = setTimeout(() => { set(hit, 2); say(m); }, calm ? 0 : 620);
  }
  hero.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t || (t === hit && Date.now() - busy < 1000)) return;
    clearTimeout(wait); hero.classList.add('still'); const was = t.classList.contains('on');
    if (t === hit && !was) return solve(YES);
    tiles.forEach(x => set(x, x === t && !was ? 1 : 0)); say(t === hit || was ? ASK : NO);
  });
  // 아무도 누르지 않으면 한 번 스스로 고친다. 문장 위에서 마우스가 움직이거나 키보드로 고르는 중이면 그때부터 다시 센다
  if (!calm) {
    const count = () => { if (hero.classList.contains('still')) return; clearTimeout(wait); wait = setTimeout(() => { if (scrollY < innerHeight * .6) solve(AUTO); }, 4200); };
    count(); ['pointermove', 'focusin'].forEach(e => hero.querySelector('.play').addEventListener(e, count));
  }
  window.__still = k => {
    clearTimeout(wait); hero.classList.add('still'); marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    tiles.forEach(t => set(t, t !== hit ? 0 : k > .8 ? 2 : k > .4 ? 1 : 0)); say(k > .8 ? YES : ASK);
  };
})();
