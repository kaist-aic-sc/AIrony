// 고르기 놀이. 멈춰 보기: window.__still(0) 고르기 전, (.5) 하나 고른 처음 상태, (1) 모두 고른 상태
(() => {
  const play = document.getElementById('play'), hero = play.closest('.hero'), say = play.querySelector('[role=status]'), first = say.textContent;
  const tiles = [...play.querySelectorAll('.t')], hits = tiles.filter(t => 'hit' in t.dataset), marks = [...hero.querySelectorAll('h1 .l.on')];
  const set = (t, on) => { t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); };
  function check(msg) {
    const done = hits.every(t => !t.offsetParent || t.classList.contains('on'));
    if (done && !play.classList.contains('done')) tiles.forEach(t => { if (!hits.includes(t)) set(t, false); });
    play.classList.toggle('done', done);
    say.textContent = done ? '모두 골랐습니다. 이런 문제를 AI로 해결하는 해커톤입니다.' : msg;
  }
  play.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t) return;
    hero.classList.add('still'); const on = !t.classList.contains('on');
    set(t, on); check(on ? t.dataset.say : first);
  });
  window.__still = k => {
    hero.classList.add('still');
    marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    const at = { mask: .4, pens: .7, five: .85 };
    tiles.forEach(t => { set(t, k >= (at[t.id.slice(2)] || 9)); });
    check(first);
  };
})();
