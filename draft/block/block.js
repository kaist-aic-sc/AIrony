// 앞에서 보면 '문제', 90도 돌리면 '해답'으로 읽히는 입체 글자.
// block.bin 은 두 글자를 직각으로 교차시켜 미리 계산한 모양이다. 면마다 어느 글자에서 나왔는지 적혀 있어서
// '문제'에서 나온 면은 검정, '해답'에서 나온 면은 하양, 윗면은 바탕색으로 칠한다.
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; };
  const GAP = .045, TILT = .34, WIDE = [.8, 1.42, 2]; // 두 글자 사이 간격, 돌 때 내려다보는 각도(라디안), 화면에 맞춰 글자를 넓히는 범위(최소, 가로로 놓을 때 최대, 세로로 놓을 때 최대)
  const mesh = fetch('block.bin').then(r => r.arrayBuffer()).then(b => { const a = new Int16Array(b), o = []; for (let i = 0; i < a.length;) { const v = a[i++], n = a[i++]; o.push({ v: a.slice(i, i += v * 4), n: new Uint16Array(a.slice(i, i += n)) }); } return o; });
  const rgb = s => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => x / 255);
  const VS = 'attribute vec4 p;uniform vec4 r;uniform vec3 s;uniform vec2 o;varying float k;void main(){vec3 q=p.xyz/20000.*vec3(s.z,1.,s.z);q=vec3(q.x*r.x+q.z*r.y,q.y,q.z*r.x-q.x*r.y);q=vec3(q.x,q.y*r.z-q.z*r.w,q.y*r.w+q.z*r.z);k=p.w;gl_Position=vec4(q.xy*s.xy+o,-q.z*.3,1.);}';
  const FS = 'precision mediump float;varying float k;uniform vec3 a,b,t,u;void main(){gl_FragColor=vec4(k<.5?a:k<1.5?b:k<2.5?t:u,1.);}';

  async function mount(el) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
    const M = await mesh, P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P);
    const U = Object.fromEntries([...'rsoabtu'].map(k => [k, gl.getUniformLocation(P, k)])), L = gl.getAttribLocation(P, 'p');
    const B = M.map(m => { const v = gl.createBuffer(), n = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, n); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.n, gl.STATIC_DRAW); return { v, n, c: m.n.length }; });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enableVertexAttribArray(L);
    const css = (e, p) => rgb(getComputedStyle(e)[p]), sec = el.closest('section'), bg = css(sec, 'backgroundColor'), ink = css(el.querySelector('.ink-c') || el, 'color'), paper = [1, 1, 1]; gl.clearColor(...bg, 1); gl.uniform3f(U.a, ...ink); gl.uniform3f(U.b, ...paper); gl.uniform3f(U.u, ...bg);
    let W = 0, H = 0, now = 0, same = false, cap = 2;
    const size = () => { const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, cap); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height); };
    // k: 0 이면 '문제', 1 이면 '해답'. 둘째 글자는 조금 늦게 돈다. both 면 두 글자를 같은 각도로 세운다
    const draw = (k, both = false) => { now = k; same = both; const tall = W < H * 1.1, f = clamp(tall ? W * (2 + GAP) / H : (W / H - GAP) / 2, WIDE[0], WIDE[tall ? 2 : 1]);
      const q = (both ? [k, k] : [ease(k * 1.18), ease(k * 1.18 - .18)]).map(e => { const a = -e * Math.PI / 2, t = TILT * Math.sin(e * Math.PI), c = f * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))); return { a, t, w: c / 2, h: (Math.cos(t) + Math.sin(t) * c) / 2 }; });
      const [x, y] = q, tw = tall ? 2 * Math.max(x.w, y.w) : 2 * (x.w + y.w) + GAP, th = tall ? 2 * (x.h + y.h) + GAP : 2 * Math.max(x.h, y.h), s = Math.min(W / tw, H / th), ox = -(W - tw * s) / 2 * (1 - Math.sin(Math.PI * clamp(k)));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      q.forEach((o, i) => { const cx = ox + (tall ? 0 : (i ? tw / 2 - y.w : x.w - tw / 2) * s), cy = tall ? (i ? y.h - th / 2 : th / 2 - x.h) * s : 0, m = clamp(Math.sin(o.t) / .05), side = o.a < -.8 ? paper : ink;
        gl.bindBuffer(gl.ARRAY_BUFFER, B[i].v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B[i].n); gl.vertexAttribPointer(L, 4, gl.SHORT, false, 0, 0);
        gl.uniform4f(U.r, Math.cos(o.a), Math.sin(o.a), Math.cos(o.t), Math.sin(o.t)); gl.uniform3f(U.s, 2 * s / W, 2 * s / H, f); gl.uniform2f(U.o, 2 * cx / W, 2 * cy / H); gl.uniform3f(U.t, ...bg.map((v, j) => side[j] + (v - side[j]) * m)); gl.drawElements(gl.TRIANGLES, B[i].c, gl.UNSIGNED_SHORT, 0); }); };
    size(); el.append(cv); draw(0); el.classList.add('live'); new ResizeObserver(() => { size(); draw(now, same); }).observe(el);
    const info = gl.getExtension('WEBGL_debug_renderer_info'), slow = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
    return { el, draw, slow, ease() { if (cap > 1) { cap = 1; size(); } } };
  }

  // 첫 화면: 잠깐 '문제'로 서 있다가 한 번 돌아 '해답'이 된다. 그다음부터는 커서나 손가락을 따라 돈다.
  // 그래픽 가속이 없는 기기에서는 저절로 돌지 않고, 두 낱말이 함께 보이는 각도로 서 있는다
  function hero(b) {
    const el = b.el; let k = 0, to = 0, last = 0, raf = 0, auto = 0, drag = null, seen = true, late = 0;
    const run = () => { if (!raf && seen) { last = 0; raf = requestAnimationFrame(step); } };
    const step = n => { const dt = last ? Math.min(.05, (n - last) / 1000) : .016; if (last && n - last > 40 && ++late === 4) b.ease(); last = n; raf = 0;
      if (auto) { k = clamp((n - auto) / 1700); if (k >= 1) { auto = 0; to = 1; } } else k += (to - k) * (1 - Math.exp(-dt * (drag ? 18 : 5.5)));
      if (!auto && Math.abs(to - k) < .0008) k = to; b.draw(k); if (auto || k !== to) run(); };
    const aim = v => { auto = 0; to = clamp(v); run(); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(el);
    if (b.slow) { k = to = .5; b.draw(.5, true); } else setTimeout(() => { if (!drag && !to) { auto = performance.now(); run(); } }, 900);
    const sec = el.closest('section'); if (hover) { sec.addEventListener('pointermove', e => { if (auto || (!to && !k)) return; const r = sec.getBoundingClientRect(); aim(((e.clientX - r.left) / r.width - .22) / .56); }); sec.addEventListener('pointerleave', () => { if (!auto && k) aim(1); }); }
    else { el.addEventListener('pointerdown', e => { drag = { x: e.clientX, k: to, moved: false }; auto = 0; to = k; }); addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 6) drag.moved = true; if (drag.moved) aim(drag.k - d / (el.clientWidth * .7)); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (!drag) return; const g = drag; drag = null; aim(g.moved ? Math.round(to) : t === 'pointerup' ? 1 - Math.round(g.k) : Math.round(k)); }); }
    window.__still = v => { auto = 0; cancelAnimationFrame(raf); raf = 0; k = to = v; b.draw(v, true); };
  }
  // 마지막 화면: 스크롤에 맞춰 '문제'에서 '해답'으로 돈다
  function end(b) { const f = () => { const r = b.el.getBoundingClientRect(), H = innerHeight; if (r.bottom < 0 || r.top > H) return; b.draw(clamp((H * .95 - r.top) / (H * .8))); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); }

  const start = el => mount(el).then(b => { if (!b) return; const h = el.dataset.block === 'hero'; if (calm) { b.draw(h ? .5 : 1, true); if (h) window.__still = v => b.draw(v, true); return; } h ? hero(b) : end(b); }).catch(() => {});
  // 마지막 화면의 글자는 가까이 왔을 때 만든다
  for (const el of document.querySelectorAll('[data-block]')) el.dataset.block === 'hero' ? start(el) : new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); start(el); } }, { rootMargin: '150% 0px' }).observe(el);

  // 40명: 화면에 들어오기 전에는 흩어 놓았다가 들어오면 팀으로 모은다
  const people = document.querySelector('.people'); if (people && !calm) { people.classList.add('apart'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { people.classList.remove('apart'); o.disconnect(); } }, { rootMargin: '0px 0px -35% 0px' }).observe(people); }
})();
