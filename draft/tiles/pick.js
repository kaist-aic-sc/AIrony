// 틀린 말 고르기. 멈춰 보기: window.__still(0) 고르기 전, (1) 고른 뒤
(() => {
  const play = document.getElementById('play'), hero = play.closest('.hero'), say = play.querySelector('[role=status]'), first = say.textContent;
  const tiles = [...play.querySelectorAll('.t')], marks = [...hero.querySelectorAll('h1 .l.on')];
  const set = (t, on) => { t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); };
  play.addEventListener('click', e => {
    const t = e.target.closest('.t'); if (!t) return;
    const on = !hero.classList.contains('still') || !t.classList.contains('on'); hero.classList.add('still'); // 처음부터 골라져 있는 답을 눌러도 고른 것으로 본다
    tiles.forEach(x => set(x, x === t && on)); say.textContent = on ? t.dataset.say : first;
  });
  window.__still = k => {
    hero.classList.add('still');
    marks.forEach((m, i) => m.classList.toggle('on', k > .12 + i * .1));
    tiles.forEach(t => set(t, 'hit' in t.dataset && k > .4)); say.textContent = k > .8 ? document.querySelector('.t[data-hit]').dataset.say : first;
  };
})();
