// 첫 화면의 연필을 움직인다: 지우개로 '문제'를 마저 지우고, 180도 돌려 심으로 다시 쓰고, 또 180도 돌려 지우개를 대고 멈춘다.
//   화면이 뜨면 한 번(5초 안쪽) 움직인다. 누르면 다시 움직이고, 글씨를 옆으로 문지르면 문지른 자리가 지워진다.
//   지울 때는 멈춘 그림(.p 와 그림자 .s)을 그대로 옮긴다. 쓸 때와 돌 때만 구워 둔 장면 24장(img/turn-*)을 각도에 맞춰 돌려 그린다.
//   움직임 줄이기, 데이터 절약, 느린 연결에서는 멈춘 그림 그대로다. 그래도 빠지는 내용은 없다.
(() => {
  const w = document.querySelector('.hero .w'), net = navigator.connection || {}, calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));
  if (!w || calm.matches || net.saveData || /[23]g$/.test(net.effectiveType || '') || !window.IntersectionObserver || !window.createImageBitmap) return;

  // 길이의 단위는 셋이다. 연필: 연필 굵기(--u), 글씨: 글씨 높이(1.962em), 화면: px. 연필과 화면의 세로는 위가 +, 글씨의 세로는 아래가 +
  const LAY = { w: { a: 38, L: 12.5, T: [4.349, 3.41], E: [4.349, 3.539], h: 4.53 }, t: { a: 65, L: 11, T: [2.052, 4.414], E: [2.052, 4.488], h: 4.82 } };   // 기운 각도, 길이, 닿은 끝(심, 지우개)에서 연필 가운데까지, 가운데의 높이
  const N = 24, HY = .84, TILT = 28, SE = .788, CE = .6157, LX = .451, LY = .222, RAD = Math.PI / 180;   // 장면 수, 장면의 반높이, 보는 쪽으로 기운 각도, 카메라의 높이(사인, 코사인), 높이 1에 그림자가 밀리는 만큼
  const K = 1.962, TOP = 1.915;   // 글씨 높이(em), 바닥에서 글씨 위쪽까지(em)
  // '문제'의 획. 왼쪽 위가 (0,0). autoresearch/art/pencil/word.py 와 같다
  const WORD = [[[.172, .01], [.146, .19], [.166, .38]], [[.119, .05], [.39, .02], [.647, .035], [.634, .2], [.608, .39]], [[.139, .365], [.39, .36], [.654, .34]], [[.04, .59], [.39, .56], [.74, .54]], [[.416, .56], [.39, .78]], [[.172, .74], [.152, .87], [.179, .975], [.357, .985], [.687, .95]],
    [[.826, .11], [1.015, .09], [1.19, .075]], [[1.029, .09], [1.001, .36], [.924, .63], [.812, .87]], [[.987, .45], [1.085, .66], [1.211, .81]], [[1.134, .43], [1.302, .41]], [[1.323, .02], [1.312, .5], [1.323, .94]], [[1.54, -.03], [1.55, .5], [1.54, 1.02]]];
  // 지우는 길. REST 는 멈춘 자리, RUB 은 다 쓴 뒤 문지르는 길(멈춘 그림은 여기까지 지워진 모습), WIPE 는 거기서 나머지를 지우는 길
  const REST = [1.42, .42], RUB = [[1.64, -.02], [1.23, .02], [1.66, .09], [1.22, .15], [1.64, .25], REST], WIPE = [[1.22, .17], [.1, .12], [.06, .46], [1.5, .5], [1.5, .84], [.06, .9]];
  const TIME = [950, 640, 1880, 720, 690];   // 마저 지우기, 돌리기, 쓰기, 돌리기, 문지르기 (ms)

  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = t => (t = clamp(t), t * t * (3 - 2 * t)), softer = t => (t = clamp(t), t * t * t * (t * (6 * t - 15) + 10));
  const ramp = (t, a) => t < a ? t * t / (2 * a) / (1 - a) : t > 1 - a ? 1 - (1 - t) ** 2 / (2 * a) / (1 - a) : (t - a / 2) / (1 - a);   // 처음과 끝에서만 느린 움직임
  // 점들을 지나는 부드러운 곡선. f(0~1) 은 길이를 따라 고르게 걷는다
  const curve = s => {
    const m = s.length - 1, q = [], L = [0];
    for (let k = 0; k <= m * 24; k++) {
      const i = Math.min(m - 1, k / 24 | 0), t = k / 24 - i, b = s[i], c = s[i + 1], a = s[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = s[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]];
      q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); if (k) L.push(L[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]));
    }
    const all = L[L.length - 1], f = u => { const v = clamp(u) * all; let k = 1; while (k < L.length - 1 && L[k] < v) k++; const t = (v - L[k - 1]) / (L[k] - L[k - 1] || 1); return [mix(q[k - 1][0], q[k][0], t), mix(q[k - 1][1], q[k][1], t)]; };
    f.len = all; return f;
  };
  // 쓰는 차례: 획은 길이만큼, 획 사이는 떨어진 거리만큼 시간을 쓴다
  const pens = WORD.map(curve), plan = []; { let t = 0; pens.forEach((f, k) => { plan.push({ a: t, b: t += .13 + f.len, f, k }); if (!pens[k + 1]) return; const p = f(1), q = pens[k + 1](0), d = Math.hypot(q[0] - p[0], q[1] - p[1]); plan.push({ a: t, b: t += .1 + .62 * d, p, q, up: Math.min(.95, .35 + .55 * d) }); }); for (const o of plan) { o.a /= t; o.b /= t; } }
  const rub = curve(RUB), start = pens[0](0), end = pens[pens.length - 1](1), press = t => .55 * t + .45 * soft(t);

  const mq = matchMedia('(max-aspect-ratio:5/6)'); let kill = () => {}, round = 0, done = false;
  const boot = async () => {
    kill(); kill = () => {}; const me = ++round; if (calm.matches) return; const n = mq.matches ? 't' : 'w', P = LAY[n], HX = P.L / 2 + .45, img = w.querySelector('.g img'), pen = w.querySelector('.p'), css = getComputedStyle(w), thick = () => pen.getBoundingClientRect().width / parseFloat(getComputedStyle(pen).getPropertyValue('--n'));
    const pic = (name, big) => new Promise((ok, no) => { const i = new Image(); i.fetchPriority = 'low'; i.onload = () => ok(i); i.onerror = no; i.src = `img/${name}${big ? '' : '-s'}.${/avif$/.test(img.currentSrc) ? 'avif' : 'webp'}`; });   // 형식은 멈춘 글씨가 이미 고른 것을 따른다
    let sheet, shade, full;
    try { [sheet, shade, full] = await Promise.all([pic('turn-' + n, 2 * HX * thick() * Math.min(devicePixelRatio, 3) > (n === 't' ? 775 : 864)).then(createImageBitmap), pic('shade-' + n + '-T', true), (img.complete ? Promise.resolve() : new Promise((a, b) => { img.onload = a; img.onerror = b; })).then(() => createImageBitmap(img)).then(b => { const a = Math.max(620, Math.ceil(img.getBoundingClientRect().width * Math.min(devicePixelRatio, 3))); return a < b.width ? createImageBitmap(b, { resizeWidth: a, resizeHeight: Math.round(a * b.height / b.width), resizeQuality: 'high' }).then(c => (b.close(), c), () => b) : b; })]); } catch { return; }   // 글씨는 화면에 보이는 크기로 줄여 둔다
    await wait(0); if (me !== round) { sheet.close(); full.close(); return; }

    const cv = (c, a, b) => { const e = document.createElement('canvas'); e.width = a; e.height = b; e.className = c; e.setAttribute('aria-hidden', 'true'); return e; };
    const sw = sheet.width, sh = sheet.height / N, body = cv('t', sw, sh), B = body.getContext('2d'), word = cv('g', full.width, full.height), X = word.getContext('2d'), air = cv('a', 160, 32), A = air.getContext('2d');
    B.drawImage(sheet, 0, 0); if (B.getImageData(1, 1, 1, 1).data[3] > 8) return;   // 투명한 자리를 까맣게 푸는 기기에서는 움직이지 않는다
    { const d = A.createImageData(160, 32); for (let i = 0; i < 5120; i++) d.data[i * 4 + 3] = 255 * Math.exp(-5 * ((i / 160 | 0) / 15.5 - 1) ** 2) * (1 - soft(Math.abs(i / 160 % 1 - .497) / .5 * 2.4 - 1.4)); A.putImageData(d, 0, 0); }   // 떠 있을 때의 흐린 그림자
    await wait(0);

    // 종이(작은 그림 한 장): I 는 심이, D 는 지우개가 얼마나 가까이 지나갔는지(D0 은 멈춘 그림의 D). R 은 지운 자리의 가장자리를 흐트러뜨리는 결, H 는 지워도 남는 자국, own 은 자리마다 어느 획의 것인지(두 획 사이의 가루는 나중에 쓰는 획의 것)
    const Z = 200, M = .14, mw = Math.round((1.62 + 2 * M) * Z), mh = Math.round((1.04 + 2 * M) * Z), size = mw * mh, mask = cv('', mw, mh), C = mask.getContext('2d', { willReadFrequently: true }), px = C.createImageData(mw, mh), [I, D, D0, R, H, near] = Array.from({ length: 6 }, () => new Float32Array(size)), own = new Uint16Array(size);
    { let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, noise = (k, l = k) => { const a = Math.ceil(mw / k) + 2, v = Array.from({ length: a * (Math.ceil(mh / l) + 2) }, rnd); return (x, y) => { const i = x / k | 0, j = y / l | 0, p = soft(x / k - i), q = soft(y / l - j), o = j * a + i; return mix(mix(v[o], v[o + 1], p), mix(v[o + a], v[o + a + 1], p), q); }; }, a = noise(4), b = noise(11), c = noise(20), d = noise(70, 7); for (let y = 0, i = 0; y < mh; y++) { for (let x = 0; x < mw; x++, i++) { R[i] = (a(x, y) * .6 + b(x, y) * .4 - .5) * .34; H[i] = .05 + .2 * c(x, y) * d(x, y); } if (y % 40 === 39) await wait(0); } }
    // 점 a 에서 b 까지 그은 선에 가까운 만큼 F 를 줄인다. box 는 지난번에 그린 뒤로 바뀐 자리
    let box = [mw, mh, 0, 0];
    const sweep = (F, a, b, r, each) => {
      const rp = r * Z, e = rp * 1.3, [ax, ay, bx, by] = [a[0], a[1], b[0], b[1]].map(v => (v + M) * Z), dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, x0 = Math.max(0, Math.min(ax, bx) - e | 0), y0 = Math.max(0, Math.min(ay, by) - e | 0), x1 = Math.min(mw, Math.max(ax, bx) + e + 1 | 0), y1 = Math.min(mh, Math.max(ay, by) + e + 1 | 0);
      for (let y = y0; y < y1; y++) for (let x = x0, i = y * mw + x0; x < x1; x++, i++) { const t = clamp(((x - ax) * dx + (y - ay) * dy) / l), p = x - ax - t * dx, q = y - ay - t * dy, v = each(i, Math.sqrt(p * p + q * q) / rp); if (v < F[i]) F[i] = v; }
      box = [Math.min(box[0], x0), Math.min(box[1], y0), Math.max(box[2], x1), Math.max(box[3], y1)];
    };
    const walk = (F, f, a, b, r, each, m = 40) => { for (let i = 0; i < m; i++) sweep(F, f(mix(a, b, i / m)), f(mix(a, b, (i + 1) / m)), r, each); }, plain = (i, v) => v, rough = (i, v) => v + R[i];
    { const F = []; near.fill(9); for (const f of pens) { const o = new Float32Array(size).fill(9); walk(o, f, 0, 1, .15, plain, 12); for (let i = 0; i < size; i++) if (o[i] < near[i]) near[i] = o[i]; F.push(o); await wait(0); } for (let k = F.length; k--;) for (let i = 0, o = F[k]; i < size; i++) if (o[i] < .42 || !own[i] && o[i] < near[i] + .1) own[i] |= 1 << k; await wait(0); }
    D0.fill(9); for (let k = 0; k < 4; k++) { walk(D0, rub, k / 4, (k + 1) / 4, .112, rough, 60); await wait(0); } if (me !== round) return;
    const show = (ghost, all) => {
      const [l, t, r, b] = all ? [0, 0, mw, mh] : box, sx = word.width / mw, sy = word.height / mh; box = [mw, mh, 0, 0]; if (r <= l || b <= t) return;
      for (let y = t; y < b; y++) for (let i = y * mw + l, e = i + r - l; i < e; i++) { const ink = clamp((1 - I[i]) / .14) * (1 - soft((1.1 - D[i]) / .26)); px.data[i * 4 + 3] = 255 * (ink + (1 - ink) * H[i] * ghost); }
      C.putImageData(px, 0, 0, l, t, r - l, b - t); const x = Math.floor((l - 1) * sx), y = Math.floor((t - 1) * sy);
      X.save(); X.beginPath(); X.rect(x, y, Math.ceil((r + 1) * sx) - x, Math.ceil((b + 1) * sy) - y); X.clip(); X.globalCompositeOperation = 'copy'; X.drawImage(full, 0, 0); X.globalCompositeOperation = 'destination-in'; X.drawImage(mask, 0, 0, word.width, word.height); X.restore();
    };
    const left = () => { let a = 0, b = 0; for (let i = 0; i < size; i++) if (near[i] < .3) { b++; if (D[i] > 1) a++; } return a / b; };   // 아직 지우지 않은 글씨의 몫

    const cast = w.querySelector('.s'), bits = w.querySelector('.c'), all = [pen, cast, bits, body, shade, air, word]; shade.className = 'q'; shade.alt = '';
    let fs, u, sky, west, east, strip = -1, tilt = 0, lag = 0, mode = 'rest', part = 0, from = 0, prev = null, here = REST, goal = REST, idle = 0, raf = 0, last = 0, path;
    const at = ([x, y]) => [x * K * fs, (TOP - y * K) * fs], put = (e, t, o = 1) => { const s = e.style; s.transform = t; s.opacity = o; s.visibility = o > .004 ? 'visible' : 'hidden'; }, off = (...e) => { for (const x of e) put(x, 'none', 0); };
    const spin = ([x, y], d) => { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return [x * c - y * s, x * s + y * c]; };
    const lean = y => (y - REST[1]) * 12, sway = ([x, y], dt, k) => { lag += (x - lag) * (1 - Math.exp(-dt / 110)); tilt = clamp((x - lag) * 15, -9, 9) * k + lean(y); };   // 위쪽 끝은 조금 늦게 따라오고, 위에서는 눕고 아래에서는 선다
    const dark = (e, p, home, z, o = 1, d = 0) => { const a = at(p), b = home ? at(home) : [0, 0]; put(e, `translate(${a[0] - b[0] + LX * z * u}px,${b[1] - a[1] - LY * z * u}px) rotate(${-d}deg)`, o); };
    const baton = (cx, cy, turn, d) => { const i = Math.round(Math.acos(clamp(1 - turn / 90, -1, 1)) / Math.PI * (N - 1)); if (i !== strip) { strip = i; B.clearRect(0, 0, sw, sh); B.drawImage(sheet, 0, i * sh, sw, sh, 0, 0, sw, sh); } put(body, `translate(${cx - HX * u}px,${HY * u - cy}px) rotate(${-(P.a + turn + d)}deg)`); };
    // 지우는 자세, 쓰는 자세(z 만큼 들고), 도는 자세(way 1 은 쓰던 a 에서 지울 b 로, -1 은 그 반대로)
    const erase = p => { const a = at(p), b = at(REST); put(pen, `translate(${a[0] - b[0]}px,${b[1] - a[1]}px) rotate(${-tilt}deg)`); dark(cast, p, REST, 0, 1, tilt * .8); };
    const write = (p, z) => { const a = at(p), m = spin(P.T, tilt); baton(a[0] + m[0] * u, a[1] + (m[1] + z * CE) * u, 0, tilt); dark(shade, p, null, z, 1, tilt * .8); };
    const flip = (a, b, k, way) => {
      const e = softer(k), up = Math.sin(Math.PI * k), z = 3.2 * up, turn = way > 0 ? 180 * e : 180 - 180 * e, d = mix(tilt, lean(b[1]), soft(k)), pa = at(a), pb = at(b), ma = spin(way > 0 ? P.T : P.E, tilt), mb = spin(way > 0 ? P.E : P.T, lean(b[1]));
      // 연필 가운데의 자리. 돌다가 화면 밖으로 잘리면 그만큼 안으로 들어온다
      const l = (P.a + turn + d) * RAD, t = TILT * Math.cos(turn * RAD) * RAD, half = P.L / 2 * Math.cos(t) * u, hx = half * Math.abs(Math.cos(l)) + .6 * u, hy = half * Math.abs(Math.sin(l)) + .9 * u, keep = soft(Math.min(k, 1 - k) / .3), push = o => (o + Math.hypot(o, u)) / 2 * keep;
      let cx = mix(pa[0] + ma[0] * u, pb[0] + mb[0] * u, e) - (n === 't' ? 1.5 : .6) * up * u, cy = mix(pa[1] + ma[1] * u, pb[1] + mb[1] * u, e) + z * CE * u; cx += push(west + hx - cx) - push(cx - east + hx); cy -= push(cy + hy - sky); baton(cx, cy, turn, d);
      // 공중에 뜬 그림자: 두 끝이 종이에 비치는 자리를 이은 띠
      const x = Math.cos(t) * Math.cos(l), v = Math.cos(t) * Math.sin(l), y = v * SE - Math.sin(t) * CE, q = v * CE + Math.sin(t) * SE, vx = (x + LX * q) * P.L / 2 * u, vy = (y * SE + LY * q) * P.L / 2 * u, L = Math.hypot(vx, vy), h = P.h + z, wide = (1 + .13 * h) * u, far = (way < 0) === (k < .5) ? 1 - soft(1 - z / .9) : soft(Math.min(k, 1 - k) / .16);   // 지우개 쪽에서는 닿은 그림자가 옅어지는 만큼만 나타난다
      put(air, `matrix(${vx / 74},${-vy / 74},${vy / L * wide / 16},${vx / L * wide / 16},${cx + LX * h * u - 80},${16 - cy + (CE - LY) * h * u})`, far * (.4 - .1 * up));
      // 닿았을 때의 그림자. 지우개가 뜨면 먼저 없앤다
      const s = (p, erasing, o) => erasing ? dark(cast, p, REST, z, o * soft(1 - z / .9), d) : dark(shade, p, null, z, o, d); s(a, way < 0, soft(1 - k / .24)); s(b, way > 0, soft(1 - (1 - k) / .24));
    };

    const fresh = () => { I.fill(0); D.set(D0); here = REST; lag = REST[0]; tilt = 0; show(1, true); };
    const rest = () => { cancelAnimationFrame(raf); raf = 0; mode = 'rest'; on = null; way = 0; w.classList.remove('on'); for (const e of all) e.removeAttribute('style'); fresh(); };
    const begin = (i, t) => { part = i; from = t; prev = 0; if (!i) { path = curve([here, ...WIPE]); if (left() < .08) { part = 1; } } if (part === 2) { I.fill(9); D.fill(9); show(0, true); lag = start[0]; } if (part === 3) { I.fill(0); show(0, true); } if (part === 4) { lag = RUB[0][0]; } };
    const draw = [
      (k, dt) => { const v = ramp(k, .16); walk(D, path, prev, v, mix(.112, .245, soft(v / .1)), rough, Math.max(1, Math.ceil((v - prev) * 50))); prev = v; here = path(v); show(1); sway(here, dt, .7); erase(here); },
      k => { word.style.opacity = (1 - soft(k / .55)) * (1 - soft((k - .1) / .5)); put(bits, 'none', 1 - soft(k / .5)); off(pen); flip(here, start, k, -1); },
      (k, dt) => {
        word.style.opacity = 1; for (const o of plan) if (o.f && o.a < k && o.b > prev) { const a = press(clamp((prev - o.a) / (o.b - o.a))), b = press(clamp((k - o.a) / (o.b - o.a))); walk(I, o.f, a, b, .15, (i, v) => own[i] >> o.k & 1 ? v : 9, Math.max(1, Math.ceil((b - a) * 12))); }
        const o = plan.find(o => k <= o.b) || plan[plan.length - 1], v = clamp((k - o.a) / (o.b - o.a)), s = soft(v), p = o.f ? o.f(press(v)) : [mix(o.p[0], o.q[0], s), mix(o.p[1], o.q[1], s)]; prev = k; show(0); off(cast, air); sway(p, dt, .8); write(p, o.f ? 0 : o.up * Math.sin(Math.PI * v));
      },
      k => flip(end, RUB[0], k, 1),
      (k, dt) => { const v = 1 - (1 - soft(k * 4) * k) ** 1.6; walk(D, rub, prev, Math.max(prev, v), .112, rough, 24); prev = Math.max(prev, v); show(1); put(bits, 'none', soft((k - .15) / .6)); sway(rub(prev), dt, .7 * (1 - soft((k - .65) / .35))); off(body, shade, air); erase(rub(prev)); },
    ];
    const step = (t, dt) => { const k = clamp((t - from) / TIME[part]); draw[part](k, dt); if (k < 1) return; if (part === 4) return rest(); begin(part + 1, from + TIME[part]); };
    const tick = t => {
      raf = requestAnimationFrame(tick); const dt = Math.min(50, t - (last || t)); if (!last) { if (mode === 'play') from = t; } else if (t - last > 400) from += t - last - 50; last = t;   // 다른 탭에 다녀와도 이어서 움직인다
      if (mode === 'play') return step(t, dt);
      const s = 1 - Math.exp(-dt / 45), b = [mix(here[0], goal[0], s), mix(here[1], goal[1], s)]; sweep(D, here, b, .125, rough); here = b; show(1); sway(b, dt, .6); erase(b); if (t - idle > 650) { mode = 'play'; begin(0, t); }
    };
    const ready = () => { fs = parseFloat(css.fontSize); u = thick(); const r = w.getBoundingClientRect(); sky = r.bottom + scrollY; west = -r.left; east = west + document.documentElement.clientWidth; w.classList.add('on'); off(body, shade, air); last = 0; };
    const go = m => { if (mode === 'play' ? m !== 'rub' || part : mode === 'rub' && m === 'rub') return; done = true; if (mode === 'rest') ready(); if (m === 'rub') mode = m; else { mode = 'play'; begin(0, performance.now()); } if (!raf) raf = requestAnimationFrame(tick); };

    // 스치거나 화면을 내리는 손짓에는 움직이지 않고, 옆으로 문지르거나 누를 때만 움직인다
    const hit = cv('hit', 1, 1); let on = null, way = 0, seen = false, many = false; const free = () => { on = null; way = 0; idle = -1e9; };
    hit.addEventListener('pointerdown', e => { many = !e.isPrimary; on = [e.clientX, e.clientY]; way = 0; });   // 손가락 둘은 화면 확대다
    hit.addEventListener('pointermove', e => {
      if (many) return; on ||= [e.clientX, e.clientY]; way += Math.abs(e.movementX || 0); const dx = Math.abs(e.clientX - on[0]), dy = Math.abs(e.clientY - on[1]); if (e.pointerType === 'mouse' ? way < 60 : dx < 10 || dx < dy) return;
      way = 1e9; const r = w.getBoundingClientRect(), f = parseFloat(css.fontSize) * K; goal = [clamp((e.clientX - r.left) / f, -.02, 1.64), clamp(TOP / K - (r.bottom - e.clientY) / f, -.02, 1.06)]; idle = performance.now(); go('rub');
    });
    hit.addEventListener('pointerup', e => { const tap = on && !many && Math.hypot(e.clientX - on[0], e.clientY - on[1]) < 10; free(); if (tap) go('play'); });
    for (const v of ['pointerleave', 'pointercancel']) hit.addEventListener(v, free);
    w.querySelector('.g').after(word); w.append(air, shade, body, hit); fresh();
    for (const c of [word, body, air]) c.addEventListener('contextrestored', () => { if (me === round) boot(); });   // 그래픽이 다시 시작되면 캔버스가 비어 있으니 처음부터 준비한다
    // 화면에 절반 넘게 들어와 있을 때 한 번만 시작하고, 화면 밖으로 나가거나 창 크기가 바뀌면 멈춘 그림으로 돌아간다
    const io = new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= .5; if (!e.isIntersecting) { if (mode !== 'rest') rest(); } else if (seen && !done) setTimeout(() => { if (seen && !done && mode === 'rest' && me === round) { done = true; go('play'); } }, 700); }, { threshold: [0, .5] });
    const size0 = () => { if (mode !== 'rest' && Math.abs(parseFloat(css.fontSize) - fs) > .5) rest(); }; addEventListener('resize', size0);
    kill = () => { rest(); io.disconnect(); removeEventListener('resize', size0); for (const e of [word, air, shade, body, hit]) e.remove(); for (const e of [word, air, body]) e.width = 0; sheet.close(); full.close(); };   // 크기를 0으로 줄이고 닫아야 메모리가 바로 비워진다
    io.observe(word);
  };
  const first = async () => { if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); await wait(300); for (const q of [mq, calm]) q.addEventListener?.('change', boot); await boot(); };
  first();
})();
