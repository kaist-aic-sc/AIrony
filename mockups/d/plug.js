import { THREE, stage, ptr, room, seg, clamp, ease, calm } from '../lib.js';
// 'AI' 가 제 모양대로 벽을 뚫고 나왔다가, 같은 자리로 돌아가 구멍을 메운다
const A = [[0, 0], [.58, 2], [1.42, 2], [2, 0], [1.41, 0], [1.28, .44], [.72, .44], [.59, 0]], N = [[.84, .84], [1.16, .84], [1, 1.42]], I = [[2.2, 0], [3.5, 0], [3.5, .46], [3.13, .46], [3.13, 1.54], [3.5, 1.54], [3.5, 2], [2.2, 2], [2.2, 1.54], [2.57, 1.54], [2.57, .46], [2.2, .46]].map(p => p);
const V = p => p.map(([x, y]) => new THREE.Vector2(x - 1.75, y - 1)), dice = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0, (s >>> 0) / 4294967296), rnd = dice(7);
export default { id: 'plug', still: 1.6, play: 4.5, tone: '주황', name: 'AI 모양 구멍', idea: '벽을 뚫고 나왔다가 제 구멍을 도로 메우는 AI 글자', css: `background:#ff5a1f;color:#140a05`, cls: '', sub: `h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const at0 = room(el), tx = el.querySelector('.hero .t'), at = () => { const r = at0(); if (r.tall) return r; if (r.side) return { ...r.side, wide: true }; const x = tx.offsetLeft + tx.offsetWidth; return { x, y: 0, w: r.w - x, h: r.y + r.h, tall: false }; }, T = stage(c, { bg: '#ff5a1f', fov: 26 }), { R, S, cam } = T; R.toneMapping = THREE.NoToneMapping; S.environment = null;
    const sun = T.sun(-3.2, 5.5, 8, 2.5, 7); sun.shadow.radius = 7; S.add(new THREE.HemisphereLight('#fff', '#ffc9ae', 1.7));
    const letters = () => { const a = new THREE.Shape(V(A)); a.holes.push(new THREE.Path(V(N))); return [a, new THREE.Shape(V(I))]; };
    // 벽: 바탕색 그대로인 판(구멍 뚫림) + 그림자만 받는 판
    const w = new THREE.Shape([[-40, -40], [40, -40], [40, 40], [-40, 40]].map(p => new THREE.Vector2(...p))); w.holes.push(new THREE.Path(V(A)), new THREE.Path(V(I)));
    const wall = new THREE.ShapeGeometry([w, new THREE.Shape(V(N))]), W = new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ color: '#ff5a1f' })), sh = new THREE.Mesh(wall, new THREE.ShadowMaterial({ color: '#7a1c00', opacity: .5 })); sh.position.z = .002; sh.receiveShadow = true;
    const deep = new THREE.ExtrudeGeometry(letters(), { depth: .75, bevelEnabled: false }); deep.translate(0, 0, -.75);
    const hole = new THREE.Mesh(deep, [new THREE.MeshBasicMaterial({ color: '#1d0903', side: THREE.BackSide }), new THREE.MeshLambertMaterial({ color: '#a8330c', side: THREE.BackSide })]);
    const solid = new THREE.ExtrudeGeometry(letters(), { depth: .62, bevelThickness: .045, bevelSize: .035, bevelOffset: -.035, bevelSegments: 3 }); solid.translate(0, 0, -.62);
    const B = new THREE.Mesh(solid, [new THREE.MeshLambertMaterial({ color: '#fff' }), new THREE.MeshLambertMaterial({ color: '#f3d9cc' })]); B.castShadow = true; B.receiveShadow = true;
    S.add(W, sh, hole, B);
    // 금: 글자 둘레에서 바깥으로 뻗는 톱니 선. s 는 구멍에서 떨어진 정도
    // 넓은 화면은 옆이 글, 위가 메뉴다. 금을 뿌리 쪽으로 줄여(k) 거기 닿기 전에 저절로 끝나게 한다
    const cracks = (wide, rnd) => { let k, X, Y; const pos = [], lv = [], kd = [], strip = (P, w0, s0, s1) => { if (wide) { w0 *= .8; P = P.map(([x, y]) => [X + (x - X) * k, Y + (y - Y) * k]); } const L = P.map((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, u = i / (P.length - 1), k = w0 * (1 - u) ** .65 * (.55 + rnd() * .9); return [p, Math.cos(a) * k, Math.sin(a) * k, s0 + (s1 - s0) * u]; });
      for (const [z, ox, oy, d] of [[.004, .022, -.026, 1], [.006, 0, 0, 0]]) for (let i = 0; i < L.length - 1; i++) { const [p, a, b, s] = L[i], [q, e, f, r] = L[i + 1], v = [[p[0] + a, p[1] + b, s], [p[0] - a, p[1] - b, s], [q[0] - e, q[1] - f, r], [q[0] + e, q[1] + f, r]]; for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(v[j][0] + ox, v[j][1] + oy, z); lv.push(v[j][2]); kd.push(d); } } };
    // 방향은 조금씩만 틀고 마디마다 꺾는다. 갈림길은 꺾인 곳에서 나온다. 끝으로 갈수록 가늘다
    const run = (x, y, dir, len, w, s0, deep) => { const P = [[x, y]], nx = []; let go = 0; while (go < len) { const l = .06 + rnd() ** 2 * .34, a = dir + (rnd() - .5) * 1.5; dir += (rnd() - .5) * .3; x += Math.cos(a) * l; y += Math.sin(a) * l; go += l; P.push([x, y]); if (deep < 2 && go > .25 && go < len * .8 && rnd() < .34) nx.push([x, y, dir + (rnd() < .5 ? -1 : 1) * (.55 + rnd() * .6), (len - go) * (.35 + rnd() * .4), w * .6 * (1 - go / len * .5), s0 + go / 2.6]); }
      strip(P, w, s0, s0 + go / 2.6); for (const q of nx) run(...q, deep + 1); };
    for (const [x, y, a, l] of [[-1.17, 1, 2.35, 2.2], [-.33, 1, 1.35, 1.2], [-1.4, .15, 3.0, 1.5], [-1.75, -1, 3.85, 1.9], [-.34, -1, -1.75, 1.1], [.45, 1, 1.9, 1.3], [1.75, 1, .7, 2.1], [1.75, .54, .1, 1.2], [1.38, 0, -.15, 1.4], [1.75, -1, -.6, 1.7], [.45, -1, -1.5, 1.2]]) { X = x; Y = y; k = y === 1 ? .32 : .44; run(x, y, a, l, .042, 0, 0); }
    // 모서리에서 떨어져 나간 자리
    const O = [V(A), V(I)].flatMap(P => P.map((p, i) => [p, P[(i + 1) % P.length]])); for (let i = 0; i < 15; i++) { const [p, q] = O[Math.floor(rnd() * O.length)], u = .1 + rnd() * .8, x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u, a = Math.atan2(q.y - p.y, q.x - p.x), r = .05 + rnd() * .11, m = [[-r * 1.3, 0], [-r * .4, r * .7], [r * .5, r * .55], [r * 1.5, 0], [0, -r * .6]].map(([e, f]) => [x + Math.cos(a) * e - Math.sin(a) * f, y + Math.sin(a) * e + Math.cos(a) * f]); for (const [z, o, d] of [[.004, .02, 1], [.006, 0, 0]]) for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) for (const j of t) { pos.push(m[j][0] + o, m[j][1] - o * 1.2, z); lv.push(.02); kd.push(d); } }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['s', lv, 1], ['k', kd, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; };
    const cg = cracks(false, rnd), cw = cracks(true, dice(7));
    const cr = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: 2, uniforms: { g: { value: 0 } }, vertexShader: 'attribute float s,k;varying float v,q;void main(){v=s;q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float g;varying float v,q;void main(){if(v>g)discard;gl_FragColor=vec4(q>.5?vec3(1.,.36,.13):vec3(.0123,.0027,.0009),1.);\n#include <colorspace_fragment>\n}' })); S.add(cr);
    // 부스러기
    const n = 34, chip = new THREE.IcosahedronGeometry(1, 0), Q = new THREE.InstancedMesh(chip, new THREE.MeshLambertMaterial({ color: '#ff5a1f', flatShading: true }), n), D = [...Array(n)].map((_, i) => { const a = rnd() * 6.28, r = .5 + rnd() * 1.2; return { x: Math.cos(a) * r * 1.3, y: Math.sin(a) * r * .8, a, v: 1.6 + rnd() * 4.2, z: 2 + rnd() * 5, s: .035 + rnd() * .1, w: rnd() * 9 }; }); Q.castShadow = true; Q.frustumCulled = false; S.add(Q);
    const o = new THREE.Object3D(), pose = { p: new THREE.Vector3(), r: new THREE.Euler() }, from = { p: new THREE.Vector3(), r: new THREE.Euler() };
    let out = false, u = 0, wait = .35, shake = 0, view = 0, held = false, felt = false, back0 = false; const grab = new THREE.Vector3(), ray = new THREE.Raycaster(), off = new THREE.Vector3(), rest = new THREE.Vector3();
    const aim = e => { const b = c.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.25), grab); };
    const burst = () => { out = true; u = 0; shake = 1; off.set(0, 0, 0); }, slam = () => { from.p.copy(B.position); from.r.copy(B.rotation); out = held = false; back0 = true; u = 0; };
    const hero = el.querySelector('.hero'); hero.style.touchAction = 'pan-y'; hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; if (out) { held = felt = true; wait = 9; aim(e); } else if (u > .4) { burst(); wait = .85; navigator.vibrate?.(40); } }); hero.addEventListener('pointermove', e => held && aim(e)); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(k, () => { if (!held) return; held = false; if (out) { slam(); wait = 3.1; } });
    const lerp = (a, b, k) => a + (b - a) * k, back = x => { x = clamp(x) - 1; return 1 + x * x * (2.4 * x + 1.4); };
    return { warm: true, draw(t, dt) {
      const r = at(), low = r.wide ? 2.5 : 2.86; u += dt; wait -= dt; if (wait <= 0) { if (out) { slam(); wait = 3.1; } else { burst(); wait = 1.8; } }
      let g;
      if (out) { // 튀어나와 멈춘 뒤, 제가 낸 구멍을 보고 흠칫한다
        const k = back(u / .55), q = clamp(u / .16), eek = Math.exp(-Math.max(0, u - .8) * 6) * (u > .8 ? Math.sin(u * 95) : 0), lean = seg(u, .8, 1.05) * .16;
        // 넓은 화면은 다음 칸이 같은 색이다. 끌어내려도 글자와 그림자가 경계에서 잘리지 않는 높이에서 멈춘다
        off.lerp(held ? rest.set(grab.x, r.wide ? Math.max(.2, grab.y + low) : grab.y + low, .5) : rest.set(0, 0, 0), 1 - Math.exp(-dt * 16));
        B.position.set(.02 * k + eek * .05, -low * k * clamp(u / .5) ** (r.wide ? 1.2 : .6) + Math.sin(u * 3) * .035, lerp(0, 1.25, k) + Math.sin(clamp(u / .5) * Math.PI) * (r.wide ? 1.3 : 1.7)); B.position.add(off);
        B.rotation.set(lerp(0, -.2, k) - lean + Math.sin(u * 2.3) * .025, lerp(0, .34, k) + Math.sin(u * 1.9) * .04 + ptr.sx * .15, lerp(0, -.1, k) + eek * .03 + Math.sin(u * 2.7) * .02); g = 1 - (1 - q) ** 3;
      } else if (back0) { // 구멍 앞에 맞춰 섰다가 그대로 박힌다. 금은 바깥에서 안으로 아문다
        const a = ease(u / .26), s = clamp((u - .26) / .07), hit = Math.max(0, u - .33);
        B.position.set(lerp(from.p.x, 0, a), lerp(from.p.y, 0, a), lerp(from.p.z, r.wide ? 1.4 : 1.9, a) * (1 - s * s) + .02 + (hit > 0 ? .1 * Math.exp(-hit * 12) * Math.abs(Math.sin(hit * 24)) : 0)); B.rotation.set(from.r.x * (1 - a), from.r.y * (1 - a), from.r.z * (1 - a));
        if (u > .33 && u - dt <= .33) { shake = 1; if (felt) navigator.vibrate?.(28); felt = false; } g = 1 - ease((u - .36) / .6);
      } else { B.position.set(0, 0, .02); g = 0; }
      cr.geometry = r.wide ? cw : cg; cr.visible = g > .001; cr.material.uniforms.g.value = g; view += ((out || (back0 && u < .26) ? 1 : 0) - view) * (1 - Math.exp(-dt * 9)); shake *= Math.exp(-dt * 8);
      D.forEach((d, i) => { const k = out ? u : u < .33 && back0 ? (.33 - u) * 1.2 : -1, v = d.v * (r.wide ? .75 : 1); let s = k < 0 ? 0 : d.s * clamp((1.05 - k) * 4); o.position.set(d.x + Math.cos(d.a) * v * k, d.y + Math.sin(d.a) * v * k + 2 * k - 7 * k * k, d.z * k * (1 - k * .3) + .05);
        // 넓은 화면에서는 메뉴와 다음 칸의 경계에 닿기 전에 사라진다
        if (r.wide) { const { y, z } = o.position; s *= clamp(Math.min(1.5 - (y + 1.62) / (1 - z / 15) + 1.62, y - z * .69 + 4.8) * 4); }
        o.rotation.set(d.w + k * 9, d.w * 2 + k * 7, 0); o.scale.set(s, s * .7, s * 1.2); o.updateMatrix(); Q.setMatrixAt(i, o.matrix); }); Q.instanceMatrix.needsUpdate = true;
      const d1 = r.wide ? T.frame(r, 4.9, 6.05, 1) : T.frame(r, 4.5, 6.2, 1), d0 = r.wide ? T.frame(r, 4.7, 3.4, 1) : T.frame(r, 4.4, 3.4, 1), k = ease(view), d = lerp(d0, d1, k), y = lerp(0, -1.62, k), j = shake * .09;
      cam.position.set(Math.sin(t * 71) * j + ptr.sx * .5, y + Math.cos(t * 83) * j - ptr.sy * .3, d); cam.lookAt(Math.sin(t * 71) * j, y + Math.cos(t * 83) * j, 0); T.draw(); }, free: T.free };
  } };
