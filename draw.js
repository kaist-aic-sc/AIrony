// 첫 화면 아래의 연필 그림을 그 자리에 왔을 때 한 번씩 움직인다. 제목과 설명은 움직이지 않고 숨기지도 않는다.
//   주제(.rub): 연필이 종이를 칠하면 '2월 2일 공개'가 하얗게 드러난다. 칠한 자리를 누르면 다시 칠한다.
//   날짜 숫자(.num): 획을 따라 써진다.   마흔 자루(.crowd): 한 팀씩 올라온다.   심사(.score): 배점만큼 길어진다.
//   움직이기 전의 모습으로 바꾸는 일과 원래의 멈춘 그림으로 되돌리는 일은 화면 밖에서만 한다. 그래서 그림이 갑자기 사라지거나 튀지 않는다.
//   움직임 줄이기, 고대비, 데이터 절약, 느린 연결에서는 멈춘 그림 그대로다.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], net = navigator.connection || {}, calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (calm.matches || matchMedia('(forced-colors: active)').matches || net.saveData || /[23]g$/.test(net.effectiveType || '') || !window.IntersectionObserver || !window.createImageBitmap) return;

  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = t => (t = clamp(t), t * t * (3 - 2 * t)), softer = t => (t = clamp(t), t * t * t * (t * (6 * t - 15) + 10)), slow = t => 1 - (1 - clamp(t)) ** 4;
  const wait = ms => new Promise(r => setTimeout(r, ms)), open = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true })), idle = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 40 }) : setTimeout(r));
  const canvas = (w, h, c) => { const e = document.createElement('canvas'); e.width = w; e.height = h; e.className = c; e.setAttribute('aria-hidden', 'true'); return e; };
  const loaded = async img => { img.loading = 'eager'; if (!img.complete) await new Promise((ok, no) => { img.onload = ok; img.onerror = no; }); await img.decode(); return img; };
  const sheer = b => { const c = canvas(1, 1, ''), x = c.getContext('2d'); x.drawImage(b, 1, 1, 1, 1, 0, 0, 1, 1); if (x.getImageData(0, 0, 1, 1).data[3] > 8) throw new Error(); };   // 투명한 자리를 까맣게 푸는 기기에서는 움직이지 않는다
  const shot = async img => {   // 그림을 화면에 보이는 크기로 뜬다. 브라우저가 그림을 놓는 칸 수와 똑같아야 한 번 더 줄이느라 흐려지지 않는다. img.naturalWidth 는 sizes 로 정한 너비라 파일의 크기와 다르다
    const d = devicePixelRatio, v = window.visualViewport?.scale || 1, k = Math.min(1, 3 / d, v < 1 ? 2 * v : 1), r = img.getBoundingClientRect(), dots = (a, b) => Math.round((Math.round((a + b) * d) - Math.round(a * d)) * k), w = dots(r.left + scrollX, r.width), h = dots(r.top + scrollY, r.height);   // v 가 1보다 작으면 '데스크톱 사이트'처럼 페이지를 줄여 보여 주는 것이라 그만큼 작게 뜬다
    let b = await createImageBitmap(img), x = b.width, y = b.height; const to = async (w, h) => { const c = await createImageBitmap(b, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }).catch(() => null); if (c) { b.close(); b = c; } };
    while (x >= 2 * w && y >= 2 * h) await to(x = x + 1 >> 1, y = y + 1 >> 1); if (w < x) await to(w, h); sheer(b); return b;   // 브라우저가 그림을 줄이는 방법과 같다. 다르면 다 그린 뒤의 결이 원래 그림과 달라 보인다
  };

  // 그림(img)을 획이 지나간 자리부터 드러내는 캔버스. 길이의 단위는 글씨 높이이고 왼쪽 위가 (0,0)
  //   w, h 그림의 크기, Z 단위 1을 몇 칸으로 나눌지, trail 획마다 [x, y, 때(ms)] 를 이은 것, r 획 굵기의 반, fog 한 자리가 다 드러나는 데 걸리는 때(ms)
  const reveal = async (img, { w, h, Z, trail, r, fog }) => {
    const W = Math.round(w * Z), H = Math.round(h * Z), n = W * H, T = new Float32Array(n).fill(1e9), off = new Float32Array(n).fill(1e9), rag = new Float32Array(n), reach = .34 * Z, end = Math.max(...trail.map(l => l[l.length - 1][2]));
    let s = 7; for (const [k, m] of [[3, .05], [9, .035]]) { const a = Math.ceil(W / k) + 2, v = Float32Array.from({ length: a * (Math.ceil(H / k) + 2) }, () => (s = s * 16807 % 2147483647) / 1073741824 - 1); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const c = x / k | 0, d = y / k | 0, j = d * a + c, f = x / k - c; rag[i] += m * mix(mix(v[j], v[j + 1], f), mix(v[j + a], v[j + a + 1], f), y / k - d); } await idle(); }   // 가장자리를 흐트러뜨리는 결
    // T 는 자리마다 드러나기 시작하는 때. 가장 가까운 획이 지나갈 때이고, 획에서 벗어난 만큼(off) 늦다
    let count = 0; for (const line of trail) for (let i = 1; i < line.length; i++) {
      const [[ax, ay, ta], [bx, by, tb]] = [line[i - 1], line[i]].map(([x, y, t]) => [x * Z, y * Z, t]), dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, x0 = Math.max(0, Math.min(ax, bx) - reach | 0), x1 = Math.min(W, Math.max(ax, bx) + reach + 1 | 0), y0 = Math.max(0, Math.min(ay, by) - reach | 0), y1 = Math.min(H, Math.max(ay, by) + reach + 1 | 0);
      for (let y = y0; y < y1; y++) for (let x = x0, j = y * W + x0; x < x1; x++, j++) { const t = clamp(((x - ax) * dx + (y - ay) * dy) / l), p = x - ax - t * dx, q = y - ay - t * dy, g = Math.sqrt(p * p + q * q) / Z, d = Math.max(0, g - .05); if (d < off[j]) { off[j] = d; T[j] = mix(ta, tb, t) + Math.max(0, g + rag[j] - r) * 1100; } }
      if (++count % 24 === 0) await idle();
    }
    // 드러나는 차례대로 8ms 씩 묶는다. 장면마다 바뀌는 자리만 고치려는 것이다
    const bins = (end >> 3) + 2, from = new Uint32Array(bins + 1), order = new Uint32Array(n), box = Array.from({ length: bins }, () => [W, H, 0, 0]), bin = t => clamp(t >> 3, 0, bins - 1); for (let i = 0; i < n; i++) { if (T[i] > end) T[i] = end; from[bin(T[i]) + 1]++; } for (let b = 0; b < bins; b++) from[b + 1] += from[b];
    { const at = from.slice(); for (let i = 0; i < n; i++) { const b = bin(T[i]), q = box[b], x = i % W, y = i / W | 0; order[at[b]++] = i; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x >= q[2]) q[2] = x + 1; if (y >= q[3]) q[3] = y + 1; } }
    const full = await shot(img), el = canvas(full.width, full.height, 'g'), X = el.getContext('2d'), mask = canvas(W, H, ''), C = mask.getContext('2d'), px = C.createImageData(W, H), sx = el.width / W, sy = el.height / H; let last = 0; { const r = img.getBoundingClientRect(); el.style.cssText = `${img.style.cssText};aspect-ratio:${r.width}/${r.height}`; }
    return {
      el, end: end + fog, close() { el.remove(); full.close(); el.width = mask.width = 0; },   // 크기를 0으로 줄여야 메모리가 바로 비워진다
      clear() { last = 0; px.data.fill(0); C.clearRect(0, 0, W, H); X.clearRect(0, 0, el.width, el.height); },
      show(t) {
        const a = bin(last - fog), b = bin(t); let [l, u, r, d] = [W, H, 0, 0]; for (let j = a; j <= b; j++) { const q = box[j]; l = Math.min(l, q[0]); u = Math.min(u, q[1]); r = Math.max(r, q[2]); d = Math.max(d, q[3]); } last = t; if (r <= l) return;
        for (let j = from[a]; j < from[b + 1]; j++) { const i = order[j]; px.data[i * 4 + 3] = 255 * soft((t - T[i]) / fog); }
        C.putImageData(px, 0, 0, l, u, r - l, d - u); const x = Math.floor((l - 1) * sx), y = Math.floor((u - 1) * sy);
        X.save(); X.beginPath(); X.rect(x, y, Math.ceil((r + 1) * sx) - x, Math.ceil((d + 1) * sy) - y); X.clip(); X.globalCompositeOperation = 'copy'; X.drawImage(full, 0, 0); X.globalCompositeOperation = 'destination-in'; X.drawImage(mask, 0, 0, el.width, el.height); X.restore();
      },
    };
  };

  // 장면. box 는 그림이 있는 자리, need 는 그중 at 만큼 보이면 시작할 자리, busy 는 아직 기다려야 하는지
  //   ready 준비, arm 움직이기 전의 모습으로, step(t) 그 때의 모습으로(끝났으면 true), rest 멈춘 그림으로, drop 준비한 것을 버린다
  //   mode: still(준비 전) load(준비 중) armed(화면 밖에서 준비를 마침) ready(준비했을 때 벌써 보여서 멈춘 그림으로 기다림) play(움직임) hold(다 그린 채 화면에 있음) done(멈춘 그림)
  const scenes = [], live = new Set(); let raf = 0, past = 0;
  const near = new IntersectionObserver(es => { for (const e of es) { const s = scenes.find(s => s.need === e.target); if (e.isIntersecting && s.mode === 'still') prepare(s); } }, { rootMargin: '120% 0px' });
  const seen = new IntersectionObserver(es => {   // 머리글에 가려지지 않은 만큼만 센다
    for (const e of es) {
      const s = scenes.find(s => s.need === e.target), r = e.boundingClientRect; if (!/armed|ready/.test(s.mode) || e.intersectionRect.height < s.at * Math.min(r.height, (e.rootBounds || r).height) || s.busy?.()) continue;
      if (s.mode === 'ready') play(s, true); else for (const q of s.row ? scenes.filter(q => q.row && q.mode === 'armed' && Math.abs(q.box.getBoundingClientRect().top - r.top) < r.height / 2) : [s]) play(q);
    }
  }, { rootMargin: `-${$('.top').offsetHeight}px 0px 0px`, threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  const look = s => { seen.unobserve(s.need); seen.observe(s.need); };   // 지금 보이는 만큼으로 다시 따진다
  const gone = new IntersectionObserver(es => {   // 그림이 화면에서 다 나갔을 때
    for (const e of es) { const s = scenes.find(s => s.box === e.target); if (e.isIntersecting || !/ready|play|hold/.test(s.mode)) continue; if (s.mode === 'ready' || s.mode === 'play' && !s.back && s.t < s.end * .6) { live.delete(s); s.arm(); s.mode = 'armed'; } else finish(s); }   // 그리다 만 채 지나가면 다음에 처음부터 그린다
  });
  const prepare = async (s, now) => {   // now 는 눌러서 준비하는 것이라 바로 움직일지
    const me = s.me = {}; s.mode = 'load'; try { await s.ready(() => me === s.me); } catch { if (me === s.me) s.mode = 'done'; return; } if (me !== s.me) return;
    const r = s.box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { s.arm(); s.mode = 'armed'; } else if (s.again) { s.mode = 'ready'; now ? play(s, true) : look(s); } else finish(s);   // 벌써 보이고 있으면 갑자기 사라지게 하지 않는다
  };
  const play = (s, back) => { s.mode = 'play'; s.back = !!back; s.t = s.start ? s.start() : 0; live.add(s); if (!raf) { past = 0; raf = requestAnimationFrame(tick); } };
  const finish = s => { live.delete(s); s.mode = 'done'; s.rest(); if (!s.again) { near.unobserve(s.need); seen.unobserve(s.need); gone.unobserve(s.box); } };
  const tick = now => { raf = 0; const dt = Math.min(100, now - (past || now)); past = now; for (const s of [...live]) { let over = true; try { s.t += dt; over = s.t >= 0 && s.step(s.t); } catch { finish(s); continue; } if (over) { live.delete(s); s.mode = 'hold'; } } if (live.size) raf = requestAnimationFrame(tick); };
  const add = s => { s.mode = 'still'; s.need ||= s.box; scenes.push(s); s.box.parentNode.addEventListener('contextlost', () => { if (/armed|ready|play|hold/.test(s.mode)) finish(s); s.drop?.(); }, true); };   // 그래픽이 끊기면 캔버스가 비어 버린다

  // ---- 주제. 자리는 글씨 높이 단위이고 글씨의 왼쪽 위가 (0,0), 아래가 +. autoresearch/art/pencil/theme.py 의 V 와 같다
  const rub = $('.rub'), tall = matchMedia('(max-aspect-ratio:5/6),(max-width:640px)');
  if (rub) {
    // H 글씨 높이(연필 굵기 단위), cut 칠한 그림의 왼쪽, 위, 너비, 높이, end 심이 멈추는 자리
    // rows 칠하는 줄: [왼쪽, 오른쪽, 위, 아래, 왼쪽의 기울기, 오른쪽의 기울기, 긋는 횟수, 시작하는 쪽(1 아래, -1 위)], top 마지막에 짧게 내려 긋기 시작하는 자리, beat 한 번 긋는 시간(ms), r 한 번에 칠하는 굵기의 반, lie 왼쪽에서 연필을 더 눕히는 각도와 그 구간(위의 문장을 가리지 않게)
    const LAY = { w: { H: 4.1, cut: [-.84, -.6, 7.59, 2.23], end: [6.24, .56], rows: [[-.38, 6.16, -.36, 1.36, .42, .42, 14, 1]], top: [6.63, -.36], beat: 128, r: .15, lie: [24, .8, 5.6] },
      t: { H: 3.3, cut: [-.77, -.62, 4.67, 3.54], end: [2.53, 1.9], rows: [[-.22, 3.55, -.36, 1.28, .2, .34, 12, 1], [-.52, 2.26, 1.24, 2.7, .2, .2, 9, -1]], top: [2.62, 1.12], beat: 90, r: .1, lie: [0, 0, 1] } };
    const CE = .6157, LX = .451, LY = .222, HOP = 290, BACK = 620;   // 카메라가 내려다보는 각도의 코사인, 높이 1에 그림자가 밀리는 만큼, 다음 줄로 옮기는 시간, 처음 자리로 돌아가는 시간
    const g = $('.g', rub), pen = $('.p', rub), cast = $('.s', rub), hero = $('.hero .w'), id = () => (tall.matches ? 't' : 'w') + Math.round(g.getBoundingClientRect().width * Math.min(devicePixelRatio, 3)); let L, legs, pic, made, early = true;   // made 는 준비해 둔 것의 배치와 크기(id), early 는 페이지를 연 지 얼마 안 됐는지
    // 심의 자리와 기운 각도를 때마다 셈한다. legs 는 [걸리는 시간, k => [x, y, 기울기, 높이], 긋는 중인지]
    const plan = () => {
      const out = [], lean = (x, y, r) => 7 * ((r[2] + r[3]) / 2 - y) / ((r[3] - r[2]) / 2) + L.lie[0] * (1 - soft((x - L.lie[1]) / (L.lie[2] - L.lie[1])));
      L.rows.forEach((r, i) => {
        const [x0, x1, y0, y1, s0, s1, n, way] = r, at = p => { const c = way * Math.cos(Math.PI * p), y = (y0 + y1) / 2 + (y1 - y0) / 2 * c * (1 - .05 * (1 + Math.sin(p * 2.3)) * (p > 0 && p < n)); const x = mix(x0, x1, p / n) + mix(s0, s1, p / n) * ((y0 + y1) / 2 - y); return [x, y, lean(x, y, r), 0]; }, a = .4, u = k => { const t = k * (n + a); return t - a * (1 - Math.exp(-t / a)); };
        if (i) { const p = out[out.length - 1][1](1), q = at(0); out.push([HOP, k => { const e = soft(k); return [mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e), 1.1 * Math.sin(Math.PI * k)]; }]); }
        out.push([(n + a) * L.beat, k => at(Math.min(n, u(k))), true]);
      });
      const r = L.rows[L.rows.length - 1], p = out[out.length - 1][1](1), line = (a, b, f) => k => { const e = f(k), x = mix(a[0], b[0], e), y = mix(a[1], b[1], e); return [x, y, lean(x, y, r), 0]; };
      out.push([L.beat * 1.15, line(p, L.top, k => (1 - Math.cos(Math.PI * k)) / 2), true]); const z = line(L.top, L.end, soft); out.push([L.beat * 1.9, k => { const q = z(k); q[2] *= 1 - soft((k - .2) / .8); return q; }, true]);
      return out;
    };
    const at = t => { for (const [d, f] of legs) { if (t <= d) return f(t / d); t -= d; } return [...L.end, 0, 0]; };
    const pose = ([x, y, a, z]) => { const X = (x - L.end[0]) * L.H, Y = (y - L.end[1]) * L.H, go = (e, p, q, d) => { e.style.transform = `translate(calc(${p.toFixed(3)}*var(--u)),calc(${q.toFixed(3)}*var(--u))) rotate(${d.toFixed(2)}deg)`; }; go(pen, X, Y - z * CE, a); go(cast, X + z * LX, Y - z * LY, a * .8); };
    const scene = {
      box: rub, need: g, get at() { return tall.matches ? .5 : .75; }, again: true,
      busy: () => hero && (early || hero.classList.contains('on')) && hero.getBoundingClientRect().bottom - $('.top').offsetHeight > hero.offsetHeight / 4,   // 첫 화면의 연필이 움직이고 있거나 곧 움직일 때면 끝날 때까지 기다린다
      async ready(ok) {
        const key = id(); if (made === key) return; pic?.close(); pic = made = null; await Promise.all($$('img', rub).map(loaded)); if (!ok()) return;
        L = LAY[key[0]]; legs = plan(); const trail = [], [l, u, w, h] = L.cut; let t0 = 0; for (const [d, f, ink] of legs) { if (ink) { const n = Math.ceil(d / 7), line = Array.from({ length: n + 1 }, (_, i) => { const p = f(i / n); return [p[0] - l, p[1] - u, t0 + d * i / n]; }), e = trail[trail.length - 1]; if (e && e[e.length - 1][2] === line[0][2]) e.push(...line.slice(1)); else trail.push(line); } t0 += d; }
        const p = await reveal($('img', g), { w, h, Z: 72, trail, r: L.r, fog: 50 }); if (!ok()) return p.close(); pic = p; made = key; scene.end = pic.end; g.after(pic.el);
      },
      arm() { rub.classList.add('on'); pic.el.style.opacity = 1; pic.clear(); pose(at(0)); },
      start() { if (!this.back) return 0; rub.classList.add('on'); pic.el.style.opacity = 1; pic.clear(); pic.show(pic.end); return 0; },
      step(t) {
        if (this.back) {   // 다시 칠할 때: 칠한 자국을 지우고 연필을 들어 처음 자리로 가져간다
          const k = t / BACK, e = softer(k), p = [...L.end, 0], q = at(0); pic.el.style.opacity = 1 - soft(k / .55); if (k < 1) return pose([mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e), 2.2 * Math.sin(Math.PI * k)]);
          this.back = false; this.t = t = t - BACK; pic.clear(); pic.el.style.opacity = 1;
        }
        pose(at(t)); pic.show(t); return t >= pic.end;
      },
      rest() { rub.classList.remove('on'); for (const e of [pen, cast]) e.style.transform = ''; }, drop() { made = null; },
    };
    let down = null; g.addEventListener('pointerdown', e => { down = e.isPrimary && !e.button ? [e.clientX, e.clientY] : null; });   // click 을 쓰면 화면을 읽어 주는 기기가 누르는 것이라고 알린다
    g.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10 && !calm.matches) { if (scene.mode === 'armed') play(scene); else if (/done|still|ready|hold/.test(scene.mode)) made === id() ? play(scene, true) : prepare(scene, true); } down = null; }); add(scene);
    if (hero) { const ask = () => { if (/armed|ready/.test(scene.mode)) look(scene); }; open.then(() => wait(2500)).then(() => { early = false; ask(); }); new MutationObserver(ask).observe(hero, { attributeFilter: ['class'] }); new IntersectionObserver(ask, { rootMargin: `-${$('.top').offsetHeight}px 0px 0px`, threshold: [.25] }).observe(hero); }
  }

  // ---- 날짜의 숫자. 획은 autoresearch/art/pencil/word.py 의 N 과 같다. 높이가 1 이고 그림에는 둘레에 .14 씩 여백이 있다
  const N = { 2: [[[.07, .25], [.19, .07], [.42, .005], [.66, .07], [.73, .27], [.6, .52], [.33, .77], [.02, .985]], [[.02, .985], [.42, .975], [.83, .955]]],
    3: [[[.06, .1], [.27, .005], [.55, .03], [.68, .2], [.58, .39], [.28, .47]], [[.28, .47], [.6, .5], [.77, .69], [.65, .92], [.34, 1.01], [.02, .91]]],
    4: [[[.56, -.01], [.36, .3], [.17, .55], [-.01, .735]], [[-.01, .735], [.42, .725], [.88, .705]], [[.615, .4], [.61, .72], [.625, 1.03]]] };
  const walk = s => {   // 점들을 지나는 부드러운 곡선을 잘게 나눈 점들과, 거기까지의 길이
    const m = s.length - 1, q = []; let d = 0; for (let k = 0; k <= m * 10; k++) { const i = Math.min(m - 1, k / 10 | 0), t = k / 10 - i, b = s[i], c = s[i + 1], a = s[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], e = s[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], p = [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t)), o = q[q.length - 1]; if (o) d += Math.hypot(p[0] - o[0], p[1] - o[1]); q.push([...p, d]); } return q;
  };
  let free = 0;   // 나란히 놓인 숫자(row)는 하나가 시작할 때 왼쪽부터 조금씩 겹쳐 차례로 쓴다
  for (const img of $$('.num img')) {
    const strokes = N[img.alt], pic = img.parentElement; let p; if (!strokes) continue;
    add({
      box: img, at: .35, end: 620, row: true,
      async ready(ok) {
        await loaded(img); let t = 0, was; const trail = strokes.map(s => { const q = walk(s), d = q[q.length - 1][2], ms = 50 + 165 * d; if (was) t += 25 + 160 * Math.hypot(s[0][0] - was[0], s[0][1] - was[1]); was = s[s.length - 1]; const line = q.map(([x, y, l]) => { let a = l / d, b = a; for (let i = 0; i < 6; i++) b -= (.55 * b + .45 * soft(b) - a) / (.55 + 2.7 * b * (1 - b)); return [x + .14, y + .14, t + ms * b]; }); t += ms; return line; });   // 획의 처음과 끝에서는 조금 느리게
        const c = await reveal(img, { w: Math.max(...strokes.flat().map(q => q[0])) + .28, h: 1.3, Z: 110, trail, r: .082, fog: 70 }); if (!ok()) return c.close(); p = c; this.end = p.end; img.after(p.el);
      },
      arm() { pic.classList.add('on'); p.clear(); },
      start() { const now = performance.now(), late = scenes.some(s => s.row && s !== this && live.has(s)) ? Math.max(0, free - now) : 0; free = now + late + this.end * .45; return -late; },
      step(t) { p.show(t); return t >= this.end; },
      rest() { pic.classList.remove('on'); p?.close(); p = null; },
    });
  }

  // ---- 참가자 마흔 자루. 그림을 열 팀으로 나눠 노란 구역의 맨 아래에서 한 팀씩 올린다
  const crowd = $('.crowd');
  if (crowd) {
    const img = $('img', crowd), tag = $('figcaption', crowd); let full, el, X, parts;
    add({
      box: crowd, at: .3, end: 1400,
      async ready(ok) {
        await loaded(img); const b = await shot(img); if (!ok()) return b.close();
        const phone = /crowdt/.test(img.currentSrc), cols = phone ? 5 : 10, W = b.width, H = b.height, cut = i => Math.round(W * (i <= 0 ? 0 : i >= cols ? 1 : phone ? (.86 + 5.0925 * i) / 26.6 : (1.56 + 5.7156 * i) / 60)), mid = Math.round(H * .484), r = img.getBoundingClientRect(), low = Math.ceil((crowd.parentNode.getBoundingClientRect().bottom - r.bottom) * W / r.width);
        full = b; el = canvas(W, H + low, 'rise'); el.style.aspectRatio = `${r.width}/${r.height + low * r.width / W}`; X = el.getContext('2d'); parts = (phone ? [[0, mid], [mid, H]] : [[0, H]]).flatMap(([y, d]) => Array.from({ length: cols }, (_, i) => [cut(i), y, cut(i + 1) - cut(i), d - y])); tag.before(el);   // 팀마다 [왼쪽, 위, 너비, 높이]
      },
      arm() { crowd.classList.add('on'); this.step(0); },
      step(t) { X.clearRect(0, 0, el.width, el.height); parts.forEach(([x, y, w, h], i) => X.drawImage(full, x, y, w, h, x, y + (el.height * 1.05 - y) * (1 - slow((t - i * 60) / 860)), w, h)); tag.style.opacity = soft((t - 520) / 280); return t >= this.end; },
      rest() { crowd.classList.remove('on'); tag.style.opacity = ''; if (!el) return; el.remove(); el.width = 0; full.close(); el = null; },
    });
  }

  // ---- 심사. 네 자루가 같은 길이(20)에서 시작해 배점만큼 길어진다. 더 짧으면 항목과 배점의 글자가 겹친다
  const score = $('.score');
  if (score) {
    const rows = $$('li', score).map(e => [e, +e.style.getPropertyValue('--n')]), to = f => rows.forEach(([e, n], i) => e.style.setProperty('--n', f(n, i)));
    add({ box: score, at: .4, end: 1130, ready() {}, arm() { to(() => 20); }, step(t) { to((n, i) => { const k = clamp((t - i * 90) / 860); return mix(20, n, slow(soft(k * 6) * k)).toFixed(3); }); return t >= this.end; }, rest() { to(n => n); } });
  }

  // 창의 너비나 배치가 바뀌면 그림도 바뀐다. 아직 다 그리지 않은 것은 멈춘 그림으로 되돌렸다가 다시 준비한다
  const all = mode => { for (const s of scenes) if (s.mode === 'hold') finish(s); else if (/load|armed|ready|play/.test(s.mode)) { live.delete(s); s.me = null; s.rest(); s.mode = mode; } };
  let wide = innerWidth, high = tall.matches, timer = 0; const soon = () => { clearTimeout(timer); timer = setTimeout(() => { for (const s of scenes) if (s.mode === 'still' && s.hot) { near.unobserve(s.need); near.observe(s.need); } }, 300); };
  addEventListener('resize', () => { if (innerWidth === wide && tall.matches === high) return; wide = innerWidth; high = tall.matches; all('still'); soon(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return soon(); all('still'); for (const s of scenes) s.drop?.(); });   // 다른 앱에 다녀오는 사이에 캔버스가 비어 버리는 기기가 있다
  addEventListener('beforeprint', () => all('done'));
  calm.addEventListener?.('change', () => { if (!calm.matches) return; for (const o of [near, seen, gone]) o.disconnect(); all('done'); for (const s of scenes) s.mode = 'done'; });
  addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1)); if (to) for (const s of scenes) if (s.mode === 'still' && to.contains(s.need)) prepare(s); });   // 메뉴로 건너뛸 때는 도착하기 전에 준비한다
  const first = async () => { await open; const to = document.getElementById(location.hash.slice(1)); if (!to || !scenes.some(s => to.contains(s.need))) await wait(800); for (const s of scenes) { s.hot = true; near.observe(s.need); seen.observe(s.need); gone.observe(s.box); } };   // 움직일 그림이 있는 자리로 바로 들어왔으면 기다리지 않는다
  first();
})();
