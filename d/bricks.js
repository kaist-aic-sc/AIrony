import { THREE, stage, room, canvasTex, aiText, ptr, seg, clamp, calm } from '../lib.js';
// 'AI' 조각으로 쓴 '문제'가, 똑같은 조각들이 뒤집혀 날아가 '해결'이 된다.
const BG = '#efeee9', BAD = '#000', GOOD = '#0a2cff', W = 18, H = 22.9;
// 글자는 획(x, y, 가로 칸, 세로 칸)으로 짠다. 왼쪽 위가 0,0 이고 획 사이 틈은 한 칸보다 좁게 둔다.
const bars = L => L.flatMap(([x, y, w, h]) => Array.from({ length: w * h }, (_, i) => [x + i % w + .5, y + (i / w | 0) + .5]));
// ㅈ 의 두 다리: 아래로 갈수록 벌어진다
const legs = (x, y, n, s) => Array.from({ length: n }, (_, r) => r * s < .5 ? [[x, y + r, 2, 1]] : r * s < 1 ? [[x - 1, y + r, 4, 1]] : [[x - r * s, y + r, 2, 1], [x + r * s, y + r, 2, 1]]).flat();
const BADW = bars([
  [3, 0, 12, 2], [3, 2, 2, 2], [13, 2, 2, 2], [3, 4, 12, 2], [0, 6.6, 18, 2], [8, 8.6, 2, 1], [2, 9.2, 2, 1], [2, 10.2, 14, 2],
  [0, 12.9, 10, 2], ...legs(4, 14.9, 8, .57), [10.6, 16.9, 2, 2], [12.6, 12.9, 2, 10], [16, 12.9, 2, 10]]);
const GOODW = bars([
  [3.5, 0, 4, 2], [0, 2.35, 11, 2], [2.5, 4.7, 6, 1], [1.5, 5.7, 8, 1], [1.5, 6.7, 2, 1], [7.5, 6.7, 2, 1], [1.5, 7.7, 8, 1], [2.5, 8.7, 6, 1], [12, .9, 2, 8], [14, 4, 2, 2], [16, 0, 2, 10],
  [.8, 10.45, 10, 2], [8.7, 12.45, 2, 1], [8, 13.45, 2, 1], [6.7, 14.45, 2, 1], [12, 11.1, 3, 1], [12, 13.4, 3, 1], [15, 10.45, 2, 5], [3, 16, 14, 2], [15, 18, 2, 1], [3, 19, 14, 1], [3, 20, 2, 1], [3, 21, 14, 2]]);
export const count = [BADW.length, GOODW.length];
export default { id: 'bricks', still: 3.2, play: 2, tone: '화이트', name: 'AI 조각 글자', idea: 'AI 조각으로 쓴 ‘문제’가 뒤집혀 ‘해결’이 되는 글자', light: 1,
  css: `background:${BG};color:#15151a`, cls: 'lt', sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, N = Math.min(...count);
    const T = stage(c, { bg: BG, env: .3, fov: 40 }), at = room(el), hero = el.querySelector('.hero'); T.R.toneMapping = THREE.NoToneMapping; T.cam.near = 5;
    // 조각: 앞 절반은 문제 색, 뒤 절반은 해결 색. 가로축으로 반 바퀴 돌면 뒷면의 'AI'가 바로 선다
    const w = .97, d = .7, b = .06, r = .13, q = w / 2 - b - r, o = new THREE.Shape(); [[q, q], [-q, q], [-q, -q], [q, -q]].forEach(([x, y], i) => o.absarc(x, y, r, i * Math.PI / 2, (i + 1) * Math.PI / 2));
    const g = new THREE.ExtrudeGeometry(o, { depth: d - 2 * b, steps: 2, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }); g.translate(0, 0, b - d / 2);
    const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i += 3) { const z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, cap = Math.abs(z) > d / 2 - .001; for (let j = i; j < i + 3; j++) cap ? uv.setXY(j, (z < 0 ? .5 : 0) + (P.getX(j) / w + .5) / 2, .5 + P.getY(j) / w * Math.sign(z)) : uv.setXY(j, z < 0 ? .98 : .02, .5); }
    const k = document.createElement('canvas'); k.width = 512; k.height = 256; const x = k.getContext('2d'); [BAD, GOOD].forEach((v, i) => { x.fillStyle = v; x.fillRect(i * 256, 0, 256, 256); x.fillStyle = '#fff'; aiText(x, i * 256 + 38, 60, 180, 136, { stretch: true }); });
    const M = new THREE.InstancedMesh(g, T.mat({ map: canvasTex(k), roughness: .55, envMapIntensity: .3, specularIntensity: .45 }), N); M.receiveShadow = true;
    // 그림자는 같은 자리의 단순한 상자가 대신 드리운다
    const Z = new THREE.InstancedMesh(new THREE.BoxGeometry(w - .06, w - .06, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N); Z.instanceMatrix = M.instanceMatrix; Z.castShadow = true; for (const o of [M, Z]) { o.frustumCulled = false; T.S.add(o); }
    const F = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .3, color: '#1a1a30' })); F.position.z = -d / 2;
    // 글이 놓이는 아래쪽에는 그림자를 드리우지 않는다. 넓은 화면은 lo 를 그림 끝에 맞춰, 그림자가 다음 칸과의 경계에서 잘리지 않게 한다
    const lo = { value: 0 }; F.material.onBeforeCompile = s => { s.uniforms.lo = lo; s.vertexShader = s.vertexShader.replace('void main() {', 'varying float py; void main() { py = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float py; uniform float lo; void main() {').replace('( 1.0 - getShadowMask() )', '( 1.0 - getShadowMask() ) * smoothstep( lo, lo + 1.2, py )'); };
    F.receiveShadow = true; T.S.add(F);
    T.sun(-7, 11, 36, 2.1, 17); T.S.add(new THREE.AmbientLight('#fff', .9));
    // 짝짓기: 되도록 가까운 자리로 가게 서로 바꿔 본다
    const to = GOODW.slice(0, N), D = (a, b) => (a[0] - b[0]) ** 2 * 1.5 + (a[1] - b[1]) ** 2; for (let n = 0, z = 1; z && n < 30; n++) { z = 0; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) if (D(BADW[i], to[j]) + D(BADW[j], to[i]) < D(BADW[i], to[i]) + D(BADW[j], to[j]) - 1e-6) { [to[i], to[j]] = [to[j], to[i]]; z = 1; } }
    const mid = ([x, y]) => [x - W / 2, H / 2 - y], B = to.map((e, i) => { const a = mid(BADW[i]), odd = rnd() < .2; return { home: [a, mid(e)], x: a[0], y: a[1], side: 0, turn: 0, u: 1, wait: 0, h: 0, v: 0, rnd: rnd(), ph: rnd() * 6.3, bend: (odd ? .62 : .1) * (rnd() < .5 ? -1 : 1) * (.6 + .6 * rnd()), sp: 9 + rnd() * 9 }; });
    // 한 조각을 side 쪽 자리로 보낸다. 날던 중이면 그 자리에서 바로 돌아서고, 아직 출발 전이면 그냥 취소한다
    const soft = u => u * u * (3 - 2 * u), go = (o, side, wait, dur) => { if (o.side === side) return; const fly = o.u < 1; o.side = side; if (fly && o.wait > 0) return void Object.assign(o, { turn: o.turn - 1, wait: 0, u: 1 });
      Object.assign(o, { wait: fly ? 0 : wait, dur, x0: o.x, y0: o.y, z0: o.z || 0, turn: o.turn + 1, lag: Math.PI * (fly ? 1 + (1 - soft(o.u)) * o.lag / Math.PI : 1), u: 0, top: 4 + 6 * o.rnd }); };
    const near = (o, p) => Math.hypot(o.x - p[0], o.y - p[1]), pop = (o, v) => { if (o.h <= 0 && o.wait <= 0) { o.v = v; o.h = .001; } };
    let clk = 0, side = 0, mad = .5, hold = null;
    const wave = (n, f, dur) => { side = n; for (const o of B) go(o, n, f(o), dur + .12 * o.rnd); };
    // 손: 톡 치면 손끝에서 물결이 퍼지고, 가로로 쓸면 지나간 자리가 차례로 튄다
    const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -d / 2), v3 = new THREE.Vector3(), spot = e => { const b = c.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, T.cam); ray.ray.intersectPlane(pl, v3); return [v3.x, v3.y]; };
    const fix = p => { clk = 1.2; wave(1, o => near(o, p) * .052, .38); };
    const on = { pointerdown(e) { if (e.target.closest('a,button')) return; const p = spot(e); hold = { p, moved: 0, x: e.clientX }; navigator.vibrate?.(15); for (const o of B) { const n = near(o, p); if (n < 4.2) pop(o, 30 - n * 4); if (side && o.wait > 0) o.wait = Math.min(o.wait, n * .03); } },
      pointermove(e) { if (!hold) return; if (Math.abs(e.clientX - hold.x) > 8) hold.moved = 1; if (!hold.moved) return; const a = hold.p, p = spot(e), n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1])) || 1; for (const o of B) for (let i = 0; i <= n; i++) if (near(o, [a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]) < 2.3) { side ? pop(o, 24) : go(o, 1, i / n * .06, .5); break; } hold.p = p; },
      pointerup() { if (!hold) return; const { p, moved } = hold; hold = null; if (!side) fix(p); else { clk = Math.min(clk, 3.45); if (!moved) for (const o of B) { const n = near(o, p); if (n < 6.5) o.ring = n * .03; } } },
      pointercancel() { if (hold?.moved && !side) fix(hold.p); hold = null; } };
    for (const n in on) hero.addEventListener(n, on[n]);
    const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'ZXY'), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color();
    return { warm: true, draw(t, dt) {
      clk = Math.min(clk + dt, hold ? side ? 4.3 : 1.1 : calm ? 4 : 9);
      if (!side && clk > 1.2 && clk < 4) wave(1, o => (o.x + o.home[1][0] + W) / W / 2 * .74 + .03 * o.rnd, .38);
      if (side && clk > 4.4) wave(0, o => (W / 2 - o.x) / W * .24 + .05 * o.rnd, .42);
      if (clk > 5.6) clk -= 5.6;
      mad += ((clk > 4.3 ? 0 : .45 + .55 * seg(clk, 0, .9)) - mad) * Math.min(1, dt * 9);
      const shine = (clk - 2.5) / .75 * (W + H) - 4, f = at(), R = f.tall ? { ...f, y: -7, h: f.h + 2 } : f.side || { x: f.w * .42, y: f.y * .3, w: f.w * .56, h: f.h + f.y * .3 }, a = .26 + (f.tall ? 0 : ptr.sy * .03), L = T.frame(R, W + .6, H * 1.02, .97);
      // 넓은 화면은 바로 위가 메뉴다. 위쪽 조각은 낮게 날려, 화면에서 메뉴 아래까지만 올라가게 한다
      const q = R.h / c.clientHeight * Math.tan(Math.PI / 9), lid = y => Math.max(.3, (q * (L + y * Math.sin(a)) - y * Math.cos(a)) / (Math.sin(a) + q * Math.cos(a)));
      const e = (1 - (R.y + R.h / 2) / c.clientHeight) * 2 * Math.tan(Math.PI / 9); lo.value = f.side ? -e * (L + d / 2 * Math.cos(a)) / (Math.cos(a) + e * Math.sin(a)) : -H / 2 - 1.6;
      B.forEach((o, i) => { let z = 0, tilt = 0, rx = o.turn * Math.PI, li = 0;
        if (o.wait > 0) { o.wait -= dt; rx -= Math.PI; } else if (o.u < 1) {
          o.u = Math.min(1, o.u + dt / o.dur); const u = o.u, e = soft(u), [a, b] = o.home[o.side]; o.x = o.x0 + (a - o.x0) * e; o.y = o.y0 + (b - o.y0) * e; z = o.z0 * (1 - u) + o.top * 4 * u * (1 - u); rx -= o.lag * (1 - e); tilt = Math.sin(u * Math.PI) * (o.rnd - .5) * .9; if (u === 1) { o.v = 9; o.h = .001; } }
        if (o.ring !== undefined && (o.ring -= dt) <= 0) { o.ring = undefined; pop(o, 22); }
        if (o.h > 0) { o.h += o.v * dt; o.v -= 90 * dt; if (o.h <= 0) { o.h = 0; o.v = 0; } }
        o.z = z; z += o.h; const still = o.u === 1 || o.wait > 0, bad = still && (o.wait > 0 || !o.side) ? mad : 0;
        z += bad * (.7 + Math.abs(o.bend) * 2.5) * Math.max(0, Math.sin(clk * o.sp + o.ph)) ** 3; tilt += bad * (o.bend + Math.sin(clk * o.sp * 1.3 + o.ph) * .05) + o.h * .07 * (o.rnd - .5);
        if (side && still && !calm) { const n = clamp(1 - Math.abs(o.x + W / 2 + (H / 2 - o.y) - shine) / 4); li = n * n; z += li * .7; }
        if (f.side) z /= (1 + (z / lid(o.y + .75) / (.5 + o.rnd / 2)) ** 4) ** .25;
        m.compose(v3.set(o.x + bad * bad * o.bend * .3, o.y - bad * bad * Math.abs(o.bend) * .25, z), Q.setFromEuler(E.set(rx + o.h * .06 * (o.rnd - .3), 0, tilt)), S); M.setMatrixAt(i, m); M.setColorAt(i, C.setRGB(1 + 90 * li, 1 + 18 * li, 1)); });
      M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
      T.cam.position.set(f.tall ? 0 : ptr.sx * L * .04, -Math.sin(a) * L, Math.cos(a) * L); T.cam.lookAt(0, 0, 0); T.draw();
    }, free: T.free };
  } };
