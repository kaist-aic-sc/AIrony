// 첫 화면의 상자. 스위치를 켜면 문제에 불이 들어오고, 손이 나와 끄면 해결 예시가 나온다.
// 장면 그림은 toy/l.bin(넓은 화면), toy/s.bin(휴대폰)에 묶여 있고 위치는 toy/frames.js 에 있다.
(() => {
  const toy = document.getElementById('toy'), F = window.TOY; if (!toy || !F) return;
  const $ = s => toy.querySelector(s), stage = $('.stage'), end = $('.stage img'), lever = $('.lever'), say = $('[role=status]');
  const list = [...document.querySelectorAll('.pairs li')].map(li => [li.querySelector('h3'), li.querySelector('div p'), li.querySelector('.paper')].map(e => e.textContent));
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), small = matchMedia('(max-width:700px)').matches, set = small ? F.s : F.l;
  const FPS = 30, ON = 2, SLAM = 15, OFF = 62, LAST = set.f.length - 1;
  let now = 0, playing = false, ready = null, cv, ctx, bases, crops;

  const fill = i => { const [a, b, c] = list[i]; $('.sign b').textContent = a; $('.sign span').textContent = b; $('.card b').textContent = c; };
  const light = v => toy.classList.toggle('on', v);
  const tell = () => { say.textContent = `문제: ${list[now][0]}. 해결 예시: ${list[now][2]}`; };
  const jolt = () => { toy.classList.remove('jolt'); void toy.offsetWidth; toy.classList.add('jolt'); };

  // 멈춘 장면. 0: 켜진 순간, .5: 손이 닿은 순간, 1: 꺼지고 해결 예시가 나온 순간
  const stills = {}; const still = n => stills[n] ||= (() => { const i = new Image(); i.alt = ''; i.hidden = true; i.src = `toy/${n}${small ? '-s' : ''}.webp`; stage.append(i); return i; })();
  const show = n => { end.style.visibility = n ? 'hidden' : ''; for (const k in stills) stills[k].hidden = k !== n; if (cv) cv.hidden = n !== 'play'; };
  window.__still = k => { playing = false; const n = k < .25 ? 'on' : k < .75 ? 'touch' : ''; if (n) still(n); show(n); light(!!n); };

  async function load() {
    const buf = await (await fetch(`toy/${small ? 's' : 'l'}.bin`)).arrayBuffer();
    const pic = async ([at, size]) => { const i = new Image(); i.src = URL.createObjectURL(new Blob([buf.slice(at, at + size)], { type: 'image/webp' })); await i.decode(); return i; };
    bases = await Promise.all(set.b.map(pic)); const seen = new Map(); crops = [];
    for (const f of set.f) { if (f.length > 1 && !seen.has(f[5])) seen.set(f[5], await pic(f.slice(5))); crops.push(f.length > 1 ? seen.get(f[5]) : null); }
    cv = Object.assign(document.createElement('canvas'), { width: set.w, height: set.h, hidden: true }); stage.append(cv); ctx = cv.getContext('2d');
  }
  const get = () => ready ||= load().catch(() => { ready = null; throw 0; });
  function draw(n) { const f = set.f[n]; ctx.clearRect(0, 0, set.w, set.h); ctx.drawImage(bases[f[0]], 0, 0); if (f.length > 1) { ctx.clearRect(f[1], f[2], f[3], f[4]); ctx.drawImage(crops[n], f[1], f[2]); } }

  function finish() { playing = false; light(false); show(''); }
  function run(next) {
    playing = true; let t0 = 0, was = -1; const to = next ? (now + 1) % list.length : now;
    const step = t => {
      if (!playing) return; t0 ||= t; const n = Math.min(LAST, Math.floor((t - t0) / 1000 * FPS));
      if (n !== was) {
        draw(n); if (was < 0) show('play');
        if (was < ON && n >= ON) { light(true); if (next) { const s = $('.sign'), c = $('.card b'); now = to; s.querySelector('b').textContent = list[now][0]; s.querySelector('span').textContent = list[now][1]; setTimeout(() => { c.textContent = list[now][2]; }, 200); } }
        if (was < SLAM && n >= SLAM) jolt();
        if (was < OFF && n >= OFF) { fill(now); light(false); jolt(); if (next) tell(); }
        was = n;
      }
      n >= LAST ? finish() : requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const press = async () => {
    if (playing) return;
    if (calm.matches) { now = (now + 1) % list.length; fill(now); window.__still(1); tell(); return; }
    try { playing = true; await get(); run(true); } catch { playing = false; now = (now + 1) % list.length; fill(now); tell(); }
  };
  lever.addEventListener('click', press);

  // 화면 밖으로 나가면 바로 끝 장면으로 멈춘다
  let first = true, seen = false;
  const begin = () => {
    if (calm.matches) { still('on'); still('touch'); return; }
    new IntersectionObserver(async ([e]) => {
      seen = e.intersectionRatio >= .15;
      if (!seen) { if (playing && ctx) { fill(now); finish(); } return; }
      if (first && e.intersectionRatio > .55) { first = false; try { await get(); setTimeout(() => { if (playing) return; if (seen) run(false); else first = true; }, 500); } catch { /* 그림을 못 받으면 멈춘 장면 그대로 둔다 */ } }
    }, { threshold: [0, .15, .56] }).observe(stage);
  };
  document.readyState === 'complete' ? begin() : addEventListener('load', begin);
})();
