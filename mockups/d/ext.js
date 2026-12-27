import { THREE, stage, room, seg, clamp, calm, canvasTex, paper, aiText } from '../lib.js';
// 불을 끄라고 있는데 불을 뿜고, 제가 낸 불을 제가 끄는 소화기. 불도 거품도 같은 노즐에서 나온다.
const BG = '#13204a', CX = -1.62, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// 한 바퀴의 시각(초): 불 시작, 깜짝 놀람, 거품 시작, 불 다 꺼짐, 거품 사그라듦, 끝
const FIRE = .3, SHOCK = 1.2, FOAM = 1.5, CLEAN = 2.75, FADE = 4.45, END = 5.4;
const NF = 17, NB = 446, AUTO = 200;
export default { id: 'ext', still: 1.5, play: 4, tone: '남색', name: '불 뿜는 소화기', idea: '불을 뿜었다가 제 거품으로 끄는 AI 소화기', css: `background:${BG};color:#ffffff`, cls: '',
  sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    let sd = 7; const rnd = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; };
    const at0 = room(el), hero = el.querySelector('.hero'), T = stage(c, { bg: BG, env: .75, fov: 16 }), { S, cam } = T; cam.near = 5; cam.far = 60;
    const add = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const lathe = (a, n = 48) => new THREE.LatheGeometry(a.map(p => new THREE.Vector2(...p)), n), arc = (x, y, rx, ry, a, b, n = 10) => [...Array(n + 1).keys()].map(i => { const q = a + (b - a) * i / n; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });

    // ── 소화기 ──
    const red = T.mat({ color: '#e0190f', roughness: .3, clearcoat: 1, clearcoatRoughness: .12 }), steel = T.mat({ color: '#f1f4fb', metalness: .25, roughness: .3 }), ink = T.mat({ color: '#0b0f1f', roughness: .38, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: 1.3 });
    const G = new THREE.Group(), H = Math.PI / 2; S.add(G);
    add(lathe([[0, .12], ...arc(.8, .3, .18, .18, -H, 0, 6), ...arc(.36, 2.72, .62, .66, 0, H * .94, 14), [.3, 3.42], [.3, 3.5]], 64), red, G);
    add(lathe([[0, 0], ...arc(.85, .09, .09, .09, -H, 0, 5), ...arc(.93, .3, .075, .07, 0, H, 5), [.8, .38]], 64), ink, G);
    add(new THREE.CylinderGeometry(.33, .36, .2, 32), steel, G, 0, 3.52); add(new THREE.CylinderGeometry(.25, .27, .5, 32), ink, G, 0, 3.8);
    // 'AI' 는 앞에서 보아 반듯하도록 통에 정면으로 비춘다
    const LW = .93, LH = 1.62, lg = new THREE.PlaneGeometry(2, LH, 40, 1), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i) * LW; lp.setXYZ(i, x, lp.getY(i), Math.sqrt(.99 * .99 - x * x)); } lg.computeVertexNormals();
    const label = add(lg, T.mat({ color: '#fff', emissive: '#fff', emissiveIntensity: 1, roughness: .45, transparent: true, alphaMap: canvasTex(paper(744, 648, (x, w, h) => aiText(x, 26, 26, w - 52, h - 52, { stretch: true }))), polygonOffset: true, polygonOffsetFactor: -2 }), G, 0, 1.56); label.castShadow = false;
    // 손잡이 두 개: 아래는 들고, 위는 누른다
    const slab = (pts, d = .3) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .035, bevelThickness: .05, bevelSegments: 4, curveSegments: 40 }).translate(0, 0, -d / 2); };
    add(slab([[.22, .1], [-.3, .12], [-.68, .03], [-.86, -.08], [-.82, -.2], [-.64, -.13], [-.3, -.04], [.22, -.08]]), steel, G, 0, 3.86);
    const lever = new THREE.Group(); lever.position.set(.18, 4.12, 0); G.add(lever); add(slab([[.12, .08], [-.4, .16], [-.82, .11], [-1.02, .02], [-.98, -.1], [-.78, -.06], [-.4, 0], [.1, -.12]]), steel, lever);
    // 안전핀과 압력계
    const pin = add(new THREE.TorusGeometry(.17, .035, 12, 32), steel, G, .52, 4.12, .16); pin.rotation.y = .35; add(new THREE.CylinderGeometry(.035, .035, .5, 12).rotateZ(H), steel, G, .16, 4.12, .22);
    const dial = add(new THREE.CylinderGeometry(.23, .23, .12, 40).rotateX(H), steel, G, 0, 3.74, .34); add(new THREE.CircleGeometry(.18, 40), new THREE.MeshBasicMaterial({ color: '#fff' }), dial, 0, 0, .062);
    const needle = add(new THREE.PlaneGeometry(.045, .15).translate(0, .06, 0), new THREE.MeshBasicMaterial({ color: '#e0190f' }), dial, 0, -.03, .066);
    // 나팔 노즐(+y 가 뿜는 쪽)과 호스
    const horn = new THREE.Group(), HL = .92; G.add(horn); const inside = new THREE.MeshBasicMaterial({ color: '#05070f', side: THREE.BackSide });
    add(lathe([[0, -.02], [.13, 0], [.15, .1], [.15, .26], [.19, .4], [.27, .6], [.38, .8], [.455, .92], [.45, .955], [.42, .95]], 40), ink, horn); add(lathe([[.42, .95], [.35, .8], [.24, .6], [.15, .4], [0, .36]], 40), inside, horn).castShadow = false;
    add(new THREE.TorusGeometry(.44, .027, 12, 48).rotateX(H), steel, horn, 0, .94);
    add(new THREE.CylinderGeometry(.175, .175, .14, 32), steel, horn, 0, .16);
    const HN = 28, HR = 12, hg = new THREE.CylinderGeometry(1, 1, 1, HR, HN, true), hp = hg.attributes.position, hn = hg.attributes.normal; add(hg, ink, G).frustumCulled = false;
    const P0 = V(.2, 3.92, .12), P1 = V(.95, 4.1, .3), P2 = V(), P3 = V(), crv = new THREE.CubicBezierCurve3(P0, P1, P2, P3), q0 = V(), tg = V(), n1 = V(), n2 = V();
    const hose = () => { let k = 0; for (let i = 0; i <= HN; i++) { crv.getPoint(i / HN, q0); crv.getTangent(i / HN, tg); n1.set(-tg.y, tg.x, 0).normalize(); n2.crossVectors(tg, n1); for (let j = 0; j <= HR; j++, k++) { const a = j / HR * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), x = n1.x * u + n2.x * v, y = n1.y * u + n2.y * v, z = n2.z * v; hn.setXYZ(k, x, y, z); hp.setXYZ(k, q0.x + x * .105, q0.y + y * .105, q0.z + z * .105); } } hp.needsUpdate = hn.needsUpdate = true; };

    // ── 빛, 바닥 그림자, 불빛 ──
    const sun = T.sun(-4, 8, 7, 2.9, 4.6); sun.shadow.mapSize.set(1024, 1024); S.add(new THREE.HemisphereLight('#cfdcff', '#26357a', 1.1)); const rim = new THREE.DirectionalLight('#9db4ff', 2.2); rim.position.set(5, 5, -5); S.add(rim);
    const hot = new THREE.PointLight('#ff7a1a', 0, 12, 1.6); hot.position.set(2.2, 2.4, 1.3); S.add(hot);
    const flr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-H), new THREE.ShadowMaterial({ color: '#040a24', opacity: .55 })); flr.receiveShadow = true; S.add(flr);
    const soft = canvasTex(paper(128, 128, (x, w) => { const d = x.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = clamp(1 - Math.hypot(i % w - 63.5, (i / w | 0) - 63.5) / 63); d.data.set([255, 255, 255, 255 * v * v * (3 - 2 * v)], i * 4); } x.clearRect(0, 0, w, w); x.putImageData(d, 0, 0); }));
    const blob = (col, w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color: col, transparent: true, depthWrite: false, toneMapped: false, ...o })); S.add(m); return m; };
    const glow = blob('#ff5a1e', 8.4, 8.2), pool = blob('#040a24', 5.4, 3); glow.position.set(1.7, 3, -2.2); glow.renderOrder = -2; pool.rotation.x = -H; pool.position.set(1.4, .01, .7);

    // ── 불: 끝이 뾰족한 둥근 덩어리를 빨강주황, 주황, 노랑 세 겹으로 ──
    const pf = v => v < .32 ? Math.sin(v / .32 * H) : (q => (1 - q) ** 1.7 * (1 + 1.7 * q))(Math.min(1, (v - .32) / .68)), rows = [...Array(33).keys()].map(i => (i / 32) ** 1.5), pos = [], idx = [];
    rows.forEach((v, i) => { for (const u of [-1, 0, 1]) pos.push(u, v, pf(v)); if (i) for (const j of [0, 1]) { const a = (i - 1) * 3 + j; idx.push(a, a + 1, a + 4, a, a + 4, a + 3); } });
    const A0 = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4), A1 = new THREE.InstancedBufferAttribute(new Float32Array(NF * 3), 3), fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.setAttribute('a0', A0); fg.setAttribute('a1', A1); fg.instanceCount = NF;
    // 안쪽 겹은 같은 불을 노즐 입 쪽으로 줄여 그린 것이다
    const tm = { value: 0 }, O = { value: V(0, 0) }, layers = [['#f7380a', '#ff480c', 1, 0], ['#ff8212', '#ff9316', .74, .25], ['#ffcb2a', '#ffdb42', .46, .5]].map(([a, b, w, z]) => { const v = k => V(...[1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16) / 255));
      const m = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: 2, uniforms: { T: tm, O, K: { value: w }, Z: { value: z }, a: { value: v(a) }, b: { value: v(b) } },
        vertexShader: `attribute vec4 a0;attribute vec3 a1;uniform float T,K,Z;uniform vec3 O;varying vec3 q;void main(){float v=position.y,ph=a1.x,k=a1.y,l=a0.z,c=cos(a0.w),s=sin(a0.w),b=(c*.52*v+(sin(T*8.+ph-v*4.5)*.1+sin(ph*3.)*.07)*sin(v*3.1))*v*l*k;
          vec2 p=vec2(v*l*k*(1.+.1*sin(T*11.+ph)),b-position.x*position.z*l*.31*k*(1.+.07*sin(T*13.+ph*2.)));p=O.xy+(a0.xy+mat2(c,s,-s,c)*p)*K;p.y=max(p.y,.02);q=vec3(position.x,v,a1.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,.1+Z+a1.z*.1,1.);}`,
        fragmentShader: `uniform vec3 a,b;varying vec3 q;void main(){float e=q.x*q.x;gl_FragColor=vec4(mix(b,a,clamp(q.y*.5+e*e*.12,0.,1.)),1.);}` })); m.frustumCulled = false; S.add(m); return m; });
    // 혓바닥 하나하나는 노즐 입에서 부채꼴로 뻗고 끝이 위로 휜다. r 은 뿌리가 입에서 떨어진 거리
    const F = [...Array(NF).keys()].map(i => { const near = i < 8, n = near ? i / 7 : (i - 8) / 8, a = near ? -1.02 + 1.98 * n : -1.2 + 2.4 * n + rnd(-.08, .08), r = near ? .02 : 1.25 + .4 * (i % 2), len = (near ? 2.3 : 1.75) + [.3, 0, .5, .15][i % 4] + .5 * Math.cos(a) + (a < -.6 ? .25 : 0); return { r, a, x: Math.cos(a) * r, y: Math.sin(a) * r, cx: Math.cos(a) * (r + len * .6), cy: Math.sin(a) * (r + len * .6), len, ph: rnd(0, 6.28), k: 0, dead: false }; });

    // ── 거품: 네모 한 장마다 공을 그려 넣는다(깊이까지 적어 서로 파묻힌다) ──
    const B0 = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4), bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); bg.setAttribute('b0', B0);
    const heat = { value: 0 }, fm = new THREE.Mesh(bg, new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: { heat },
      vertexShader: `attribute vec4 b0;varying vec2 q;varying vec4 o;varying float wy;void main(){q=position.xy*1.04;wy=b0.y;o=viewMatrix*vec4(b0.xyz,1.);o.w=b0.w;gl_Position=projectionMatrix*vec4(o.xy+q*b0.w,o.z,1.);}`,
      fragmentShader: `uniform mat4 projectionMatrix;uniform float heat;varying vec2 q;varying vec4 o;varying float wy;void main(){float d=length(q),e=fwidth(d),al=1.-smoothstep(1.-e,1.,d);if(al<=0.)discard;vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
        vec4 p=projectionMatrix*vec4(o.xy,o.z+n.z*o.w,1.);gl_FragDepth=p.z/p.w*.5+.5;float l=dot(n,normalize(vec3(-.45,.8,.55))),y=wy+n.y*o.w;vec3 c=mix(vec3(.60,.68,.92),vec3(1.),smoothstep(-.85,.7,l));c*=mix(vec3(.80,.85,.97),vec3(1.),smoothstep(-.1,1.1,y));
        c=mix(c,vec3(1.,.72,.42),heat*.55*smoothstep(.1,1.,n.x*.8+n.y*.3)*(1.-n.z*.6));gl_FragColor=vec4(c,al);}` })); fm.frustumCulled = false; S.add(fm);
    const B = [], X0 = -2.7, DX = .2, HM = new Float32Array(32); // HM: 바닥에 쌓인 거품의 높이
    // 거품 한 알이 내려앉을 자리: 가까우면서 낮은 곳. 'AI' 가 가리지 않게 소화기 앞에는 쌓지 않는다
    const place = b => { let m = 1e9, j = 0; for (let i = 0; i < 32; i++) { const x = X0 + i * DX, v = (x < -.35 ? 99 : 0) + HM[i] + Math.abs(x - b.x) * .6 + (x - 1.4) ** 2 * .16; if (v < m) { m = v; j = i; } } b.tx = X0 + j * DX + rnd(-.1, .1); b.ty = Math.max(HM[j] + b.r * .5, b.r * .98); b.tz = rnd(.1, 1); for (let i = 0; i < 32; i++) { const d = Math.abs(i - j) * DX / b.r / 1.3; if (d < 1) HM[i] += b.r * .14 * (1 - d * d); } b.rest = true; };
    const M = V(), D = V(), up = V(0, 1, 0), shoot = (x, y, z, r, own) => { if (B.length >= NB) { B.shift(); for (let i = 0; i < 32; i++) HM[i] *= 1 - 1 / NB; } const b = { x: M.x, y: M.y, z: M.z, vx: 0, vy: 0, vz: 0, tx: x, ty: Math.max(y, r), tz: z, r, k: .3, kv: 0, age: 0, own, hit: false, rest: false, out: 0 }; B.push(b); return b; };
    // 저절로 뿜는 거품의 겨냥 자리. 노즐에서 가깝고 낮은 곳부터 덮고, 오른쪽 위 불길이 맨 나중이다
    const Q = [...Array(AUTO).keys()].map(i => { const s = Math.sqrt((i + .5) / AUTO), a = -.12 + (((i * .618) % 1) * 2 - 1) * 1.1, x = Math.cos(a) * s * 3.1, y = Math.max(Math.sin(a) * s * 3, -2.8); return { x, y, z: rnd(.75, 1.5), r: i % 3 ? .24 + .2 * s + rnd(0, .1) : rnd(.12, .22), o: s + y * .05 + rnd(-.05, .05) }; }).sort((a, b) => a.o - b.o);

    let tau = 0, now = 0, lean = 0, lv = 0, hop = 0, hv = 0, aim = 0, av = 0, qi = 0, hold = calm, sq = 0, jet = 0; const tap = { x: 0, y: 0, n: 0, on: false, t: 9, acc: 0 };
    const MO = V(CX + 1.72, 3.02); // 가만히 있을 때 노즐 입의 자리
    const reset = () => { tau = 0; qi = 0; HM.fill(0); for (const f of F) f.dead = false; };
    // ── 손 ──
    const pt = V(), at = e => { const r = c.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position); const k = (.9 - cam.position.z) / pt.z; tap.x = cam.position.x + pt.x * k; tap.y = Math.max(.2, cam.position.y + pt.y * k); tap.t = 0; };
    const burn = () => F.some(f => f.k > .15), dn = e => { if (e.target.closest('a,button')) return; hold = false; at(e); tap.on = true; tap.n = 24; lv += 1.6; navigator.vibrate?.(15);
      if (burn()) tau = Math.max(tau, FOAM - .12); else { tau = CLEAN; for (const f of F) f.dead = true; qi = AUTO; } }, mv = e => { if (tap.on) { at(e); tap.n = Math.max(tap.n, 5); } }, end = () => { tap.on = false; };
    hero.addEventListener('pointerdown', dn); hero.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(k, end);

    return { warm: true, draw(t, dt) {
      now += dt; tau += dt; tm.value = now; tap.t += dt; if (hold) tau = Math.min(tau, 2.12); if (tap.on && tau > CLEAN) tau = CLEAN; if (tau > END) reset();
      const fire = tau > FIRE && tau < SHOCK, foam = tau > FOAM && tau < CLEAN - .1, busy = tap.t < .55;
      // 몸짓: 움찔, 뒤로 밀림, 화들짝, 펑펑, 시치미
      const N = Math.max(1, Math.ceil(dt / .009)), h = dt / N, shock = tau > SHOCK && tau < FOAM + .02, pf = foam ? Math.max(0, Math.sin((tau - FOAM) * 19)) : 0;
      if (tau > SHOCK && tau - dt <= SHOCK) { hv = 3.6; lv += 1.5; }
      const lt = tau < FIRE ? -.05 * seg(tau, 0, .25) : fire ? .07 : shock ? .2 : foam ? .05 + pf * .035 : busy ? .06 : 0, at1 = busy ? Math.atan2(tap.y - 3.1, tap.x - CX - .8) : fire ? -.05 + Math.sin(now * 9) * .08 : shock ? .55 : foam && Q[qi] ? clamp(Math.atan2(Q[qi].y, Q[qi].x + .9), -.6, .6) : -.12;
      for (let i = 0; i < N; i++) { lv += ((lt - lean) * 260 - lv * 15) * h; lean += lv * h; hv -= 26 * h; hop += hv * h; if (hop < 0) { hop = 0; hv = 0; } const w = busy ? 2600 : 420; av += ((at1 - aim) * w - av * 2 * Math.sqrt(w) * .7) * h; aim += av * h; }
      sq += ((tau < FIRE ? .07 * seg(tau, 0, .22) : 0) - sq) * Math.min(1, dt * 30); const sh = fire ? Math.sin(now * 74) * .014 : tau < FIRE ? Math.sin(now * 60) * .012 * seg(tau, 0, .2) : 0;
      G.position.set(CX + lean * 3.2 + sh, hop, 0); G.rotation.z = lean; G.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
      const press = fire || foam || busy ? 1 : 0; lever.rotation.z += ((press ? .05 : -.2) - lever.rotation.z) * Math.min(1, dt * 22); needle.rotation.z += ((fire ? -1.1 + Math.sin(now * 50) * .25 : 1 - 1.4 * (tau / END)) - needle.rotation.z) * Math.min(1, dt * 14);
      // 노즐은 어디로 돌아도 몸통 앞 같은 자리에 매달려 있다
      const kick = (fire ? .03 * Math.sin(now * 60) : 0) - pf * .09 - (busy ? .1 * Math.exp(-tap.t * 9) : 0), ca = Math.cos(aim), sa = Math.sin(aim); D.set(ca * .95, sa * .95, .31).normalize(); P3.set(.86 + kick * ca, 3.12 + kick * sa, .72); horn.position.copy(P3); horn.quaternion.setFromUnitVectors(up, D); P2.copy(P3).addScaledVector(D, -.55);
      hose(); G.updateMatrixWorld(); M.set(0, HL, 0).applyMatrix4(horn.matrixWorld);

      // 불
      const front = (tau - FIRE) / .62; let lit = 0;
      F.forEach((f, i) => { if (tau > CLEAN) f.dead = true; const on = !f.dead && front > f.r * .3, w = on ? 1 + (fire ? .07 * Math.sin(f.r * 4 - now * 26) : 0) : 0; f.k += (w - f.k) * Math.min(1, dt * (on ? 5.5 : 9)); if (f.k < .01) f.k = 0; lit += f.k / NF;
        const u = Math.min(1, f.k); A0.setXYZW(i, f.x * u, f.y * u, f.len, f.a); A1.setXYZ(i, f.ph, f.k, (i * 7 % NF) / NF); }); O.value.set(M.x, M.y, 0).addScaledVector(D, -.12); A0.needsUpdate = A1.needsUpdate = true; for (const m of layers) m.visible = lit > .001;
      glow.material.opacity = lit * .62; hot.intensity = lit * 46 * (1 + .1 * Math.sin(now * 31)); heat.value = clamp(lit * 1.6); inside.color.set(fire ? '#ffb21f' : '#05070f');

      // 거품
      if (foam || (tau >= CLEAN - .1 && qi < AUTO)) { const n = Math.min(AUTO, Math.ceil(AUTO * clamp((tau - FOAM) / (CLEAN - .15 - FOAM)) ** 1.15)); for (; qi < n; qi++) { const q = Q[qi]; shoot(MO.x + q.x, MO.y + q.y, q.z, q.r, true); } }
      if (foam) { jet += dt * 46; while (jet >= 1) { jet--; const e = rnd(.12, 1.25), w = .05 + e * .16, b = shoot(M.x + D.x * e + rnd(-w, w), M.y + D.y * e + rnd(-w, w), M.z + rnd(.1, .5), .1 + e * .13 + rnd(0, .05), false); b.jet = b.hit = true; } }
      if (tap.n > 0 && tap.t < .5) { tap.acc += dt * 100 + (tap.n === 24 ? 4 : 0); while (tap.acc >= 1 && tap.n > 0) { tap.acc--; tap.n--; const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * .8; shoot(tap.x + Math.cos(a) * d, tap.y + Math.sin(a) * d, rnd(.8, 1.6), rnd(.26, .5), false); } }
      if (tau > FADE) for (let i = 0; i < 32; i++) HM[i] *= Math.exp(-dt * 5);
      for (const b of B) { b.age += dt;
        if (!b.hit && b.age > .17) { b.hit = true; const R = b.own ? .62 : 1; for (const f of F) if (!f.dead && Math.hypot(MO.x + f.cx - b.tx, MO.y + f.cy - b.ty) < R) f.dead = true; }
        if (b.jet) { if (b.age > .3) b.out = 1; } else if (!b.rest && (b.own ? tau > CLEAN - .15 + b.ty * .13 : b.age > .34)) place(b); if (tau > FADE + (b.r * 7 % 1) * .45) b.out = 1;
        const w = b.rest ? 7.5 : 21, z = b.rest ? .82 : .85; for (let i = 0; i < N; i++) { for (const [p, v, g] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty'], ['z', 'vz', 'tz']]) { b[v] += ((b[g] - b[p]) * w * w - b[v] * 2 * w * z) * h; b[p] += b[v] * h; } b.kv += (((b.out ? 0 : 1) - b.k) * 300 - b.kv * (b.out ? 34 : 15)) * h; b.k += b.kv * h; } }
      for (let i = B.length; i--;) if (B[i].out && B[i].k < .14) B.splice(i, 1);
      let vol = 0; B.forEach((b, i) => { const r = b.r * Math.max(0, b.k) * (1 + .025 * Math.sin(now * 3 + b.r * 40)); vol += r / 50; B0.setXYZW(i, b.x, b.y, b.z, r); }); B0.needsUpdate = true; bg.instanceCount = B.length; pool.material.opacity = clamp(vol) * .6;

      // 카메라
      const r = at0(), z = r.side, W = c.clientWidth, d = r.tall ? T.frame(r, 5.5, 6, 1) : z ? T.frame(z, 6.8, 7.2, 1) : T.frame({ x: W * .36, y: r.y, w: W * .62, h: r.h }, 6.4, 5.9, 1), x = z ? .5 : 0, y = z ? 3.5 : 2.62; cam.position.set(x, y + d * .1, d * .995); cam.lookAt(x, y, 0); T.draw(); }, free: T.free };
  } };
