// 첫 화면의 연필을 움직인다. 미리 구운 장면(연필과 그림자)을 1초에 24장씩 넘기고, 글씨는 그때그때 지우고 쓴다.
//   화면이 뜨면 한 번(5초쯤) 움직이고 멈춘다. 글씨를 옆으로 문지르면 지우개가 따라오고, 손을 떼면 마저 지운 뒤 다시 쓰고 멈춘다.
//   움직임 줄이기, 데이터 절약, 느린 연결, 오래된 브라우저에서는 멈춘 그림 그대로다. 그래도 빠지는 내용은 없다.
(async () => {
  const w = document.querySelector('.hero .w'), net = navigator.connection || {}, wait = ms => new Promise(r => setTimeout(r, ms));
  if (!w || matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData || /[23]g$/.test(net.effectiveType || '') || !window.createImageBitmap || !window.IntersectionObserver) return;
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  await wait(300);
  // 연필은 움직이는 동안만 보이니 화면이 촘촘한 휴대폰에서도 작은 묶음을 쓴다. 글씨는 멈춘 그림과 결이 같도록 화면에 맞춰 고른다
  const D = devicePixelRatio, pens = w.clientWidth * Math.min(D, 2) < 545 ? 'play-s' : 'play', word0 = w.clientWidth * D < 667 ? 'full-s' : 'full', load = async (u, t) => { const r = await fetch(u, { priority: 'low' }); if (!r.ok) throw r.status; return t(r); }, pic = u => load(u, async r => createImageBitmap(await r.blob()));
  let bin, full, map, H, off, first;
  // 투명한 자리를 까맣게 푸는 기기에서는 움직이지 않는다. 왼쪽 위 모서리는 늘 비어 있다
  const solid = b => { const c = document.createElement('canvas').getContext('2d'); c.drawImage(b, 0, 0); return c.getImageData(2, 2, 1, 1).data[3] > 8; };
  // 묶음 파일: 머리말 길이(4바이트), 머리말(JSON), 이어 붙인 avif 장면들
  const seen = new Map(), get = f => {
    let o = seen.get(f); if (o) return o; seen.set(f, o = {});
    o.p = createImageBitmap(new Blob([new Uint8Array(bin, off + H.at[f], H.at[f + 1] - H.at[f])], { type: 'image/avif' })).then(b => { if (seen.get(f) === o) o.b = b; else b.close(); }, () => { o.bad = true; }); return o;
  };
  const drop = k => { seen.get(k)?.b?.close(); seen.delete(k); };
  try {
    [bin, full, map] = await Promise.all([load(`img/${pens}.bin`, r => r.arrayBuffer()), pic(`img/${word0}.avif`), pic('img/map.webp')]);
    off = 4 + new DataView(bin).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, off - 4))); await get(0).p; first = get(0).b; if (!first || solid(first)) return;
  } catch { return; }

  const N = H.state.length, cv = (cls, a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; c.className = cls; c.setAttribute('aria-hidden', 'true'); return c; };
  const word = cv('g', full.width, full.height), pen = cv('p', first.width, first.height), mask = cv('', map.width, map.height), X = word.getContext('2d'), Y = pen.getContext('2d'), M = mask.getContext('2d', { willReadFrequently: true });
  M.drawImage(map, 0, 0); const px = M.getImageData(0, 0, map.width, map.height), n = map.width * map.height, E = new Float32Array(n), T = new Float32Array(n), G = new Float32Array(n);
  for (let i = 0; i < n; i++) { E[i] = px.data[i * 4] / 127.5 - 1; T[i] = px.data[i * 4 + 1] / 255; G[i] = px.data[i * 4 + 2] / 1275; }
  const soft = (v, a) => { v = v / a + .5; return v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); };
  // 글씨: 지워진 때(E)와 써지는 때(T)를 지금과 견줘 자리마다 얼마나 남았는지 정한다. G 는 지우고 남은 자국
  const ink = (k, v) => { const e = k === 'e'; for (let i = 0; i < n; i++) px.data[i * 4 + 3] = 255 * (e ? 1 - soft(v - E[i] + .004, .03) * (1 - G[i]) : G[i] + (1 - G[i]) * soft(v - T[i], .012)); M.putImageData(px, 0, 0); X.globalCompositeOperation = 'copy'; X.drawImage(full, 0, 0); X.globalCompositeOperation = 'destination-in'; X.drawImage(mask, 0, 0, word.width, word.height); };

  // 상태는 셋: rest(멈춘 그림), rub(손을 따라 지우기), play(끝까지 가서 멈추기). f 는 지금 장면, gone 은 가장 많이 지운 만큼
  const step = 1000 / H.fps, hit = Object.assign(document.createElement('span'), { className: 'hit' }); let mode = 'rest', f = 0, gone = 0, goal = 0, last = 0, idle = 0, raf = 0, done = false;
  const rest = () => { cancelAnimationFrame(raf); raf = f = gone = 0; mode = 'rest'; w.classList.remove('on'); for (const k of [...seen.keys()]) drop(k); };
  const tick = t => {
    raf = requestAnimationFrame(tick); if (t - last < step - 1) return;
    if (mode === 'rub' && t - idle > 700) mode = 'play';
    const d = mode === 'rub' ? Math.sign(goal - f) : 1, to = mode === 'rub' ? f + d * Math.min(2, Math.abs(goal - f)) : f + 1; if (to >= N) return rest(); if (to === f) return;
    for (let i = 0; i < 6; i++) { const k = to + i * (d || 1); if (k >= 0 && k < N) get(k); } for (const k of [...seen.keys()]) if (d < 0 ? k > to + 1 || k < to - 6 : k < to - 1 || k > to + 6) drop(k);
    const o = get(to); if (o.bad) return rest(); if (!o.b) return;   // 아직 풀리지 않은 장면은 기다리고, 못 푸는 기기에서는 멈춘 그림으로 돌아간다
    last = t - last > 3 * step ? t : last + step; f = to; const [k, v] = H.state[f], e = k === 'e' && f < H.erase; gone = e ? Math.max(gone, v) : 0;
    ink(k, e ? gone : v); Y.clearRect(0, 0, pen.width, pen.height); Y.drawImage(o.b, 0, 0); w.classList.add('on');
  };
  const go = m => { if (mode === 'rest' || (m === 'rub' && f < H.erase)) mode = m; if (!raf) raf = requestAnimationFrame(tick); };

  // 스치거나 화면을 내리는 손짓에는 움직이지 않고, 옆으로 문지르거나 누를 때만 움직인다
  let on = null, way = 0, near = false;
  const free = () => { on = null; way = 0; idle = -1e9; };
  hit.addEventListener('pointerdown', e => { on = [e.clientX, e.clientY]; way = 0; });
  hit.addEventListener('pointermove', e => {
    if (!on) on = [e.clientX, e.clientY]; way += Math.abs(e.movementX || 0); const dx = Math.abs(e.clientX - on[0]), dy = Math.abs(e.clientY - on[1]); if (e.pointerType === 'mouse' ? way < 60 : dx < 10 || dx < dy) return;
    way = 1e9; const r = hit.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; for (goal = 0; goal < H.erase - 1 && H.x[goal] < x;) goal++; idle = performance.now(); go('rub');
  });
  hit.addEventListener('pointerup', e => { const tap = on && Math.hypot(e.clientX - on[0], e.clientY - on[1]) < 10; free(); if (tap) go('play'); });
  for (const v of ['pointerleave', 'pointercancel']) hit.addEventListener(v, free);
  w.append(word, pen, hit); drop(0);
  window.__still = () => { done = true; rest(); };   // 목록에 쓸 그림을 찍을 때
  // 화면에 절반 넘게 들어와 있을 때 한 번만 시작하고, 화면 밖으로 나가면 멈춘다
  new IntersectionObserver(([e]) => { near = e.intersectionRatio >= .5; if (!e.isIntersecting) rest(); else if (near && !done) setTimeout(() => { if (near && !done && mode === 'rest') { done = true; go('play'); } }, 700); }, { threshold: [0, .5] }).observe(word);
})();
