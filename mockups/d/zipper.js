import { THREE, stage, paper, aiText, canvasTex, room, clamp, ease, calm } from '../lib.js';
// 'AI' 손잡이가 지퍼를 열어 '문제' 를 터뜨리고, 같은 손잡이가 도로 잠가 없앤다. 손잡이의 가로 자리 s 하나가 이, 천, 글자의 모양을 모두 정한다. 길이 1 은 휴대폰(폭 360)에서 100px.
const BLUE = '#1c3fd6', PITCH = .2, OPEN = 1.2, LOOP = 5, { sin, cos, exp, abs, min, max, hypot, PI } = Math;
// 둥근 획으로 그린 '문제'. 글자 안에서 푸아송 방정식을 풀어 풍선처럼 솟은 높이를 얻고, 테두리는 윤곽선에 맞춰 자른다. 가로 0~1, 세로 -1~1
function balloon(W = 196, H = 126) {
  const k = paper(W, H, x => { x.translate(2, 2); x.scale((W - 4) / 2.56, (H - 4) / 1.64); x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = .27; x.stroke(new Path2D('M.2 .13H.97V.55H.2ZM.13 .87H1.05M.59 .87V1.1M.2 1.17V1.51H1.02M1.31 .16H1.84M1.58 .2Q1.55 .95 1.31 1.36M1.58 .75Q1.64 1.08 1.8 1.33M1.85 .74H2.08M2.08 .15V1.45M2.425 .13V1.51')); }), d = k.getContext('2d').getImageData(0, 0, W, H).data, e = i => d[i * 4] / 255 || 0, m = new Float32Array(W * H).map((_, i) => (4 * e(i) + 2 * (e(i - 1) + e(i + 1) + e(i - W) + e(i + W)) + e(i - W - 1) + e(i - W + 1) + e(i + W - 1) + e(i + W + 1)) / 16 - .5), u = new Float32Array(W * H);
  for (let n = 0; n < 300; n++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i] > 0) u[i] += 1.85 * ((u[i - 1] + u[i + 1] + u[i - W] + u[i + W] + 1) / 4 - u[i]); }
  const top = max(...u), P = [], N = [], I = [], id = new Map(), grad = (a, i) => [(a[i + 1] - a[i - 1]) / 2, (a[i - W] - a[i + W]) / 2];
  // 두 격자점 사이(a 는 안쪽, b 는 바깥쪽)에서 윤곽선과 만나는 점
  const vert = (a, b = a) => { const key = a * W * H + b; if (id.has(key)) return id.get(key); const f = a === b ? 0 : m[a] / (m[a] - m[b]), x = a % W + (b % W - a % W) * f, y = (a / W | 0) + ((b / W | 0) - (a / W | 0)) * f, h = a === b ? u[a] / top : 0;
    if (a === b) { const g = grad(u, a), q = 5.2 / top; N.push(-g[0] * q, -g[1] * q, Math.sqrt(h) + .02); } else { const g = grad(m, a), l = hypot(...g) || 1; N.push(-g[0] / l, -g[1] / l, .3); }
    P.push((x - 2) / (W - 4), 1 - 2 * (y - 2) / (H - 4), Math.sqrt(h)); id.set(key, P.length / 3 - 1); return P.length / 3 - 1; };
  for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) { const c = [y * W + x, (y + 1) * W + x, (y + 1) * W + x + 1, y * W + x + 1], p = []; c.forEach((a, i) => { const b = c[(i + 1) % 4]; if (m[a] > 0) p.push(vert(a)); if (m[a] > 0 !== m[b] > 0) p.push(m[a] > 0 ? vert(a, b) : vert(b, a)); }); for (let i = 2; i < p.length; i++) I.push(p[0], p[i - 1], p[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); // 아래쪽과 옆면에는 주황빛이 되비치고, 왼쪽 위에는 풍선 같은 윤이 난다
  const w = new THREE.Color('#e0dae5'), o = new THREE.Color('#ff7a35'), q = new THREE.Color(), C = []; for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]); q.copy(w).lerp(o, clamp(.05 + .5 * (1 - N[i + 2] / l) - .55 * N[i + 1] / l) * .8); const g = .55 * ease(((-.3 * N[i] + .42 * N[i + 1] + .857 * N[i + 2]) / l - .965) / .03); C.push(q.r + g, q.g + g, q.b + g); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return { g, P, N };
}
export default { id: 'zipper', still: 1.4, play: 2.5, tone: '파랑', name: '터졌다 잠기는 지퍼', idea: '열리면 문제가 드러나고, 도로 잠기면 사라지는 AI 지퍼', css: `background:${BLUE};color:#ffffff`, cls: '', sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const at0 = room(el), hero = el.querySelector('.hero'), T = stage(c, { bg: BLUE, env: 1, fov: 18 }), { S, R } = T, M = o => T.mat(o); R.toneMapping = THREE.NoToneMapping;
    const add = (g, m, p = S, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; p.add(o); return o; };
    // 금속에 비칠 방: 위는 밝고, 눈높이는 은은하고, 아래는 어둡다
    const sky = canvasTex(paper(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); [[0, '#fff'], [.3, '#fff'], [.42, '#aab2c4'], [.5, '#c9cedb'], [.56, '#8d95ab'], [.68, '#2b3558'], [1, '#6f7ca8']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(i * 128 + 20, 70, 26, 90); })); sky.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromEquirectangular(sky).texture;
    const dome = (m, a) => { m.onBeforeCompile = h => h.vertexShader = h.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(position.xy * ${a.toFixed(1)}, 0.));`); m.customProgramCacheKey = () => 'dome' + a; return m; };
    const metal = { color: '#e8ebf2', metalness: 1, roughness: .24, envMapIntensity: 1.15 }, steel = dome(M(metal), 1), tooth = dome(M({ ...metal, color: '#c3cadb' }), 2), chrome = M({ color: '#f4f6fa', metalness: 1, roughness: .16, envMapIntensity: 1.2 });
    const sun = T.sun(-3.2, 5.5, 8, 1.9, 4.6); sun.shadow.radius = 4; S.add(new THREE.AmbientLight('#fff', 1.25));
    // 천: 가는 직조 무늬
    const weave = paper(128, 128, (x, w) => { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const a = (i + j) % 4 < 2; x.fillStyle = a ? '#fff' : '#e6e9f6'; x.beginPath(); x.roundRect(i * 8 + .6, j * 8 + .6, 7, 7, 2.5); x.fill(); } }, '#c6ccea'), wt = canvasTex(weave, 1); wt.repeat.set(2.6, 2.6);
    const cloth = M({ color: '#ffffff', vertexColors: true, roughness: .92, envMapIntensity: .12, map: wt, bumpMap: wt, bumpScale: .3, side: 2 });
    // 이의 끝줄(v=0)에서 천 쪽으로 멀어지는 거리. 지퍼 띠, 도톰한 솔기, 박음질 골, 넓은 천 차례
    const V = [.03, .1, .17, .22, .25, .27, .29, .32, .37, .43, .47, .5, .53, .58, .66, .76, .88, 1, 1.12, 1.24, 1.36, 1.5, 1.64, 1.8, 1.96, 2.14, 2.34, 2.56, 2.8, 3.1, 3.5, 4.2, 5.2, 6.5, 8], NX = 104, bump = v => v < .26 ? 0 : .11 * ease((v - .25) / .09) - .05 * exp(-(((v - .5) / .045) ** 2)) - .035 * ease((v - .5) / .5);
    const half = [1, -1].map(k => { const g = new THREE.PlaneGeometry(1, 1, NX, V.length - 1); if (k < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } const n = NX + 1, C = V.flatMap(v => { const q = new THREE.Color('#2754ff').multiplyScalar(v < .26 ? .54 : 1.1 - .3 * exp(-(((v - .5) / .05) ** 2)) - .18 * exp(-(v - .26) * 22)); return Array(n).fill(q.toArray()).flat(); }); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return { k, g, m: add(g, cloth) }; });
    const rr = (p, w, h, r, y = 0) => { const a = w / 2 - r, b = h / 2 - r; p.absarc(a, y + b, r, 0, PI / 2); p.absarc(-a, y + b, r, PI / 2, PI); p.absarc(-a, y - b, r, PI, PI * 1.5); p.absarc(a, y - b, r, PI * 1.5, PI * 2); p.closePath(); return p; }, ex = (s, depth, b, n = 4) => new THREE.ExtrudeGeometry(s, { depth, bevelSize: b, bevelThickness: b, bevelSegments: n, curveSegments: 14 });
    // 이: 끝이 볼록한 굵은 블록
    const ts = new THREE.Shape(); [[-.05, .2], [-.052, .05], [-.036, .02], [-.05, -.045], [-.03, -.075], [.03, -.075], [.05, -.045], [.036, .02], [.052, .05], [.05, .2]].forEach(([x, y], i) => i ? ts.lineTo(x, y) : ts.moveTo(x, y));
    const tg = new THREE.ExtrudeGeometry(ts, { depth: .06, bevelSize: .018, bevelThickness: .03, bevelSegments: 2 }), teeth = new THREE.InstancedMesh(tg, tooth, 200); teeth.castShadow = teeth.receiveShadow = true; teeth.frustumCulled = false; S.add(teeth);
    const st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.0135, .07, 3, 6).rotateZ(PI / 2), M({ color: '#dfe6ff', roughness: .7, envMapIntensity: .3 }), 320); st.receiveShadow = true; st.frustumCulled = false; S.add(st);
    // 넓은 화면은 왼쪽이 글이라 지퍼가 거기서 끝난다. 끝막이 쇠와, 끝을 반 바퀴 도는 솔기
    const stop = add(ex(rr(new THREE.Shape(), .07, .4, .035), .1, .03), steel);
    // 주머니 속
    const deep = add(new THREE.PlaneGeometry(16, 3.4), M({ color: '#ff5a0a', roughness: .8, envMapIntensity: .2, emissive: '#ff4a00', emissiveIntensity: .25 }), S, -.42, false);
    const B = balloon(), puff = M({ vertexColors: true, roughness: .4, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .5 }), word = add(B.g, puff); word.receiveShadow = false;
    const bits = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.036, .13, 4, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 11); bits.frustumCulled = false; S.add(bits);
    // 손잡이
    const pull = new THREE.Group(), tab = new THREE.Group(); S.add(pull); pull.add(tab);
    const bs = new THREE.Shape(); bs.moveTo(-.42, -.2); bs.quadraticCurveTo(-.42, -.3, -.32, -.32); bs.lineTo(.34, -.42); bs.quadraticCurveTo(.48, -.43, .48, -.3); bs.lineTo(.48, .3); bs.quadraticCurveTo(.48, .43, .34, .42); bs.lineTo(-.32, .32); bs.quadraticCurveTo(-.42, .3, -.42, .2); bs.closePath();
    add(ex(bs, .1, .055), steel, pull, .1); add(ex(rr(new THREE.Shape(), .62, .15, .07), .05, .045), chrome, pull, .5); for (const x of [-.27, .27]) add(new THREE.BoxGeometry(.12, .14, .36), chrome, pull, .34).position.x = x;
    // 고리와 손잡이 판
    const ring = rr(new THREE.Shape(), .4, .74, .17, -.32); ring.holes.push(rr(new THREE.Path(), .22, .56, .09, -.32)); add(ex(ring, .02, .035), chrome, tab, .4);
    const pw = 1.08, ph = 1.42, py = -.44 - ph / 2, ps = rr(new THREE.Shape(), pw - .1, ph - .1, .2, py); ps.holes.push(rr(new THREE.Path(), .46, .16, .08, -.64)); add(ex(ps, .08, .05, 5), steel, tab, .36);
    const ink = paper(560, 710, (x, w, h) => { x.clearRect(0, 0, w, h); x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 92); x.roundRect(158, 52, w - 316, 96, 48); x.clip('evenodd'); const g = x.createLinearGradient(0, 0, w, h); [[0, '#ffffff'], [.22, '#dfe4f0'], [.36, '#ffffff'], [.44, '#ffffff'], [.5, '#c9d0e0'], [.8, '#b3bbd0'], [1, '#e6eaf4']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (const [d, f] of [[5, '#ffffff'], [-4, '#6b7592'], [0, '#04104e']]) { x.fillStyle = f; aiText(x, 44, 196 + d, w - 88, 456, { font: '900 $px Archivo', stretch: true }); } });
    const plate = add(new THREE.PlaneGeometry(pw, ph), M({ map: canvasTex(ink), transparent: true, roughness: .5, envMapIntensity: .25 }), tab, .493, false); plate.position.y = py;

    // 상태: q 는 저절로 도는 시간표의 시각, mode 는 auto(시간표), drag(손끝), shut(스스로 잠금), peek(잠겼을 때 톡)
    let mode = 'auto', q = 0, s = 1.2, v = 0, a = 0, va = 0, goal = 0, pk = 0, air = 0, vair = 0, live = false, pop = 9, click = 9, px = 0, hit = 9, k = 100, ox = 180, oy = 190, r0, L = -1.2, E = 1.2, xr = 1.8, vw = 2.2, vl = -2.2, jx = 0, down = null, was = '', side = false;
    const o = new THREE.Object3D(), toX = e => (e.clientX - c.getBoundingClientRect().left - ox) / k, amp = () => { const e = clamp((E - s) / 1.9); return e * e * (3 - 2 * e); };
    const gap = (x, A) => { const d = x - s; if (d <= 0) return 0; const p = d * d; return A * p / (p + .5); };
    const ev = { pointerdown(e) { if (e.target.closest('a,button')) return; down = { x: e.clientX, y: e.clientY }; hit = 0; navigator.vibrate?.(15); }, pointermove(e) { if (!down) return; if (mode !== 'drag' && abs(e.clientX - down.x) > 6) { mode = 'drag'; hero.setPointerCapture?.(e.pointerId); }; goal = toX(e); }, pointerup() { if (!down) return; if (mode === 'drag' || E - s > .05) mode = 'shut'; else { mode = 'peek'; pk = 0; } down = null; }, pointercancel() { if (down && mode === 'drag') mode = 'shut'; down = null; } };
    for (const n in ev) hero.addEventListener(n, ev[n]);

    function move(dt) {
      const was = s, wide = E - L;
      if (mode === 'drag') s += (clamp(goal, L, E) - s) * (1 - exp(-dt * 32));
      else if (mode === 'shut') { px = min(px + dt * 40, 11); s = min(E, s + px * dt); }
      else if (mode === 'peek') { pk += dt; s = E - .95 * sin(min(1, pk / .55) * PI) ** .8; if (pk >= .55) { mode = 'shut'; s = E - .001; } }
      else { q += dt; if (q > LOOP) q -= LOOP; if (calm) q = min(q, q < 2 ? 1.4 : 4.5); const go = clamp((q - .2) / .9), back = clamp((q - 1.9) / 1.1); s = E - wide * (go * go * (3 - 2 * go)) + wide * (back * back * (2.2 - 1.2 * back)); }
      if (mode !== 'shut') px = 2; if (s >= E - .002) { s = E; if (mode === 'shut') { mode = 'auto'; q = 3.05; } if (was < E - .002) click = 0; }
      v = (s - was) / dt; pop += dt; click += dt; hit += dt;
      // 손잡이는 달리는 쪽의 반대로 조금 끌린다
      const lean = clamp(-v * .05, -.17, .17) + (hit < .3 ? .16 * sin(hit * 34) * exp(-hit * 9) : 0); va += ((lean - a) * 260 - va * 15) * dt; a += va * dt;
      const span = xr - s, was1 = live; live = live ? span > 1.35 || v < 0 && span > .7 : span > .75 && v < 0; if (was1 && !live) { pop = 0; air = vair = 0; jx = s + .95; }
      // 잠글 때는 글자가 눌려 납작해진다
      if (live) { const g = v > 0 ? clamp((span - 1.3) / 1.2) : 1; air = min(air, g + .25); vair += ((g - air) * 190 - vair * 9) * dt; air += vair * dt; }
    }
    function shape() {
      const A = OPEN * amp(), W = vw - vl, wave = (x, y) => { if (click > 1.2) return 0; const r = hypot(x - E, y), d = r - click * 6.5; return .15 * exp(-click * 2.6 - r * .75) * exp(-d * d * 3.4) * cos(d * 4); };
      // 천 위의 한 점: x 는 가로 자리, d 는 이의 끝줄에서 떨어진 거리, K 는 위(1) 아래(-1)
      const P = (x, d, K) => { const f = gap(x, A), t = (gap(x + .02, A) - gap(x - .02, A)) / .04, l = hypot(1, t), n = exp(-d * 2.6), e = 1 - n + n / l, y = f * exp(-d * .42 / max(.5, A)) + d * e, crease = f * .1 * exp(-(((d - 1) / .55) ** 2)) * sin(x * 6.5 + d * 2.4 * K);
        o.position.set(x - d * n * t / l, K * y, bump(d) + f * .16 * exp(-d * 1.6) + crease + wave(x, K * y)); o.rotation.set(0, 0, K * Math.atan(t)); return o.position; };
      const key = [s, vl, vw, L, click > 1.2].join(); if (key !== was || click <= 1.2) { was = key;
      for (const { k: K, g } of half) { const p = g.attributes.position, u = g.attributes.uv; let i = 0; for (const d of V) for (let j = 0; j <= NX; j++, i++) { if (side && j < 40) { const f = PI * (1 - j / 80), e = d > 7 ? 30 : d, x = L + e * cos(f), y = K * e * sin(f); p.setXYZ(i, x, y, bump(d) + wave(x, y)); u.setXY(i, x, y); continue; }
        const x = side ? L + (vw - L) * (j - 40) / (NX - 40) : vl + W * j / NX, b = P(x, d, K); p.setXYZ(i, b.x, b.y, b.z); u.setXY(i, x, d * K); } p.needsUpdate = u.needsUpdate = true; g.computeVertexNormals(); }
      let n = 0; o.scale.setScalar(1); for (const K of [1, -1]) for (let x = (side ? L + .06 : Math.floor(vl / PITCH) * PITCH) + (K < 0 ? PITCH / 2 : 0); x < vw; x += PITCH) { P(x, 0, K); o.position.z += .02; if (K < 0) o.rotation.z += PI; o.updateMatrix(); teeth.setMatrixAt(n++, o.matrix); } teeth.count = n; teeth.instanceMatrix.needsUpdate = true;
      n = 0; for (const K of [1, -1]) for (let x = side ? L + .15 : Math.floor(vl / .15) * .15; x < vw; x += .15) { P(x, .5, K); o.position.z += .012; o.updateMatrix(); st.setMatrixAt(n++, o.matrix); }
      if (side) for (let i = 0; i <= 10; i++) { const f = PI * (.5 + i / 10), x = L + .5 * cos(f), y = .5 * sin(f); o.position.set(x, y, bump(.5) + wave(x, y) + .012); o.rotation.set(0, 0, f - PI / 2); o.updateMatrix(); st.setMatrixAt(n++, o.matrix); } st.count = n; st.instanceMatrix.needsUpdate = true;
      }
      // 글자는 벌어진 틈의 높이에 맞춰 눌린다
      word.visible = live; if (live) { const p = B.g.attributes.position, m = B.g.attributes.normal, x0 = s + .6, w = xr - .1 - x0, u = amp(), hy = X => max(.07, min(gap(x0 + w * X, A) * 1.12, .98 * u + .05)) * (.3 + .7 * air), h1 = hy(.26), h2 = hy(.76);
        for (let i = 0; i < p.count; i++) { const X = B.P[i * 3], Y = B.P[i * 3 + 1], e = ease((X - .44) / .1), hh = (h1 + (h2 - h1) * e) * .6 + hy(X) * .4, z = min(1, hh / .6); p.setXYZ(i, x0 + X * w, Y * hh, -.06 + (.18 + B.P[i * 3 + 2] * .42) * z * (.4 + .6 * air)); m.setXYZ(i, B.N[i * 3] * 2.4 / w, B.N[i * 3 + 1] / max(.12, hh), B.N[i * 3 + 2] / max(.15, z)); } p.needsUpdate = m.needsUpdate = true; }
      // 뽁: 터진 자리에서 짧은 선이 방사형으로 튄다
      bits.visible = pop < .32; if (bits.visible) { for (let i = 0; i < 11; i++) { const g = i / 11 * PI * 2 + .2, r = .3 + .5 * (1 - exp(-pop * 12)); o.rotation.set(0, 0, g - PI / 2); o.position.set(jx + cos(g) * r * 1.05, sin(g) * r, .32); o.scale.setScalar(1.15 * Math.sqrt(1 - pop / .32)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); } bits.instanceMatrix.needsUpdate = true; }
      deep.visible = E - s > .01;
      const kick = click < .4 ? exp(-click * 12) : 0, tap = exp(-hit * 11); pull.position.set(s, sin(s / PITCH * PI * 2) * .012 * min(1, abs(v)), wave(s, 0) * .5); pull.scale.setScalar(1 + .05 * kick - .07 * tap); tab.rotation.z = a;
    }
    return { warm: true, draw(t, dt) {
      const r = at0(); if (r !== r0 || T.w !== c.clientWidth || T.h !== c.clientHeight) { r0 = r; const W = c.clientWidth, H = c.clientHeight, x = r.side ? r.side.x : W * .4, b = r.tall ? r : { ...r, x, w: W - x }, bw = r.side ? 3.8 : 3.6, D = T.frame(b, bw, 3.94, 1); k = min(b.w / bw, b.h / 3.94); ox = b.x + b.w / 2; oy = b.y + b.h / 2; T.cam.position.set(0, -.3, D); T.cam.near = D - 4; T.cam.far = D + 4; T.cam.updateProjectionMatrix(); T.w = 0; // 넓은 화면에서는 글자와 손잡이가 페이지 여백 안에 머물고, 자리가 남는 만큼 길게 연다
        const m = r.side ? (W - r.side.x - r.side.w) / k : 0; side = !!r.side; xr = (W - ox) / k - m; vl = -ox / k - .5; vw = xr + m + .5; E = xr - .66; L = E - (side ? min(3.3, max(2.3, E - (r.side.x - ox) / k - .62)) : 2.3); stop.visible = side; stop.position.set(L - .05, 0, .02);
        Object.assign(sun.shadow.camera, { left: vl - .5, right: vw + .5, bottom: -7 }); sun.shadow.camera.updateProjectionMatrix(); if (mode === 'auto') s = E; }
      if (dt > 0) move(min(dt, .034)); shape(); T.draw(); }, free() { for (const n in ev) hero.removeEventListener(n, ev[n]); pm.dispose(); T.free(); } };
  } };
