// 틀린 곳 고르기. '못한다.'를 고르면 로봇의 코가 튀어나오고, 이어서 코가 줄어들며 그 말을 얼굴 안으로 끌고 들어가고 '잘한다.'로 바뀐다.
// 멈춰 보기: window.__still(0) 고르기 전, (.5) 고른 순간, (1) 고친 뒤
(() => {
  const hero = document.querySelector('.hero'), head = hero.querySelector('.ask h2'), text = hero.querySelector('.ask p'), nose = hero.querySelector('.nose');
  // 파란 줄에 나오는 글: [제목, 설명]. 처음 글은 index.html 에 적힌 그대로 쓴다
  const ASK = [head.textContent, text.textContent], NO = [ASK[0], '여기가 아닙니다. 밑줄 친 말을 누르세요.'];
  const YES = ['이것도 AI가 만든 문제입니다', '이런 문제를 하나 골라 AI로 해결합니다.'];
  const tiles = [...hero.querySelectorAll('.t')], hit = hero.querySelector('[data-hit]'), marks = [...hero.querySelectorAll('.l.on')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let wait = 0, busy = 0;
  // 고친 뒤에는 화면 읽기 프로그램에 고친 문장부터 들려준다(vh 는 화면에 보이지 않는 글)
  const say = m => {
    head.textContent = m[0]; text.textContent = m[1]; if (m !== YES) return;
    const s = document.createElement('span'); s.className = 'vh'; s.textContent = tiles.map(t => (t.querySelector('.fix') || t).textContent).join(' ') + ' '; head.prepend(s);
  };
  // 말 하나의 상태: 0 그대로, 1 고름, 2 고침
  const set = (t, n) => {
    t.classList.toggle('on', n > 0); t.classList.toggle('done', n > 1); t.setAttribute('aria-pressed', n > 0); if (t !== hit) return;
    hero.classList.toggle('caught', n > 0); hero.classList.toggle('fixed', n > 1);
    t.children[0].setAttribute('aria-hidden', n < 2); t.children[1].setAttribute('aria-hidden', n > 1);
  };
  // 저절로 움직이던 것을 멈춘다. 코가 자라는 중이었으면 그 길이에서 이어 움직인다
  const still = () => {
    if (hero.classList.contains('still')) return;
    nose.style.setProperty('--now', getComputedStyle(nose, '::before').transform); hero.classList.add('still');
    nose.offsetWidth; nose.style.removeProperty('--now');
  };
  // 틀린 말의 자리와 너비, 거기서 로봇의 얼굴까지의 거리를 잰다
  const aim = () => {
    const b = hit.querySelector('.bad'), g = document.createRange(); g.selectNodeContents(b); const w = g.getBoundingClientRect(), o = b.getBoundingClientRect(), f = hero.querySelector('.oops img').getBoundingClientRect();
    Object.entries({ '--ox': w.left - o.left, '--pw': w.width * 1.04, '--mx': f.left + f.width / 2 - w.left, '--my': f.top + f.height * .62 - w.top - w.height / 2 }).forEach(([k, v]) => b.style.setProperty(k, v + 'px'));
  };
  function solve() {
    clearTimeout(wait); busy = Date.now(); still(); tiles.forEach(t => set(t, t === hit ? 1 : 0)); say(ASK);
    wait = setTimeout(() => { aim(); set(hit, 2); say(YES); }, calm ? 0 : 620);
  }
  hero.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t || (t === hit && Date.now() - busy < 1400)) return;
    clearTimeout(wait); busy = 0; still(); const was = t.classList.contains('on');
    if (t === hit && !was) return solve();
    tiles.forEach(x => set(x, x === t && !was ? 1 : 0)); say(t === hit || was ? ASK : NO);
  });
  // 틀린 말이 화면에 보이는데 5초 동안 아무도 누르지 않으면 코가 그 말을 한 번 건드려 누를 곳을 알려 준다. 두 번까지만 한다. 화면을 내리거나, 문장 위에서 마우스를 움직이거나, 키보드로 고르는 중이면 그때부터 다시 센다
  if (!calm) {
    let left = 2;
    const seen = () => { const r = hit.getBoundingClientRect(); return !document.hidden && r.top >= 0 && r.top + r.height * .7 <= innerHeight; };
    const poke = () => { if (!seen()) return; left--; hero.classList.add('poke'); setTimeout(() => { hero.classList.remove('poke'); count(); }, 1300); };
    const count = () => { if (!left || hero.classList.contains('still')) return; clearTimeout(wait); wait = setTimeout(poke, 5000); };
    count(); ['scroll', 'resize'].forEach(e => addEventListener(e, count, { passive: true })); document.addEventListener('visibilitychange', count);
    ['pointermove', 'focusin'].forEach(e => hero.querySelector('.play').addEventListener(e, count));
  }
  window.__still = k => {
    clearTimeout(wait); hero.classList.add('still'); marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    tiles.forEach(t => set(t, t !== hit ? 0 : k > .8 ? 2 : k > .4 ? 1 : 0)); say(k > .8 ? YES : ASK);
  };
})();
