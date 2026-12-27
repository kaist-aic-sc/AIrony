import { THREE, stage, room, paper, sdf, canvasTex, aiText, clamp, ease, calm } from '../lib.js';
// 바닥에 '문제' 를 잉크로 찍어 놓고 제가 닦는 AI 로봇청소기.
// 자리와 크기는 모두 가로 360, 세로 394 짜리 밑그림 단위다. 화면에는 U 배로 늘려 놓는다.
const SKY = '#9fd4f7', INK = '#0b0f18', HOME = [168, 300], ROW = 100, BOX = [6, 8, 346, 184], RAD = 77, UP = -Math.PI / 2;
// 둥근 붓으로 쓴 '문제'. 획 사이를 넉넉히 띄워 작아도 읽힌다
const GLYPH = 'M31 12H129V60H31ZM14 97H146M80 97V122M31 134V161H137M190 30H249M221 30C221 82 208 122 186 148M217 84C223 112 233 130 246 143M256 82H287M287 16V156M329 12V160';
// 달아나며 흘리는 방울 [x, y, 반지름]
const LEAK = [[327, 204, 11], [331, 235, 8.5], [322, 264, 10], [303, 285, 6.5], [282, 300, 7.5], [262, 309, 4]];
const GL = `precision highp float;varying vec2 vUv;uniform vec2 size,org;uniform float U;uniform sampler2D S;`;
// 잉크 판 한 칸 나아가기. r = 잉크 가장자리까지의 거리(안쪽이 음수), g = 방금 닦여 젖은 정도
const STEP = GL + `uniform sampler2D L;uniform vec4 box,path;uniform vec3 drop[18];uniform vec2 mouth;uniform float n,front,suck,dry,dt;
float cap(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-4),0.,1.));}
void main(){vec2 p=(vec2(vUv.x,1.-vUv.y)*size-org)/U,q=p-mouth;float m=length(q),pull=suck*exp(-m*m/8600.);
  vec2 s=p+q/max(m,1.)*min(pull*620.*dt,m*.6);vec2 o=texture2D(S,vec2(0,1)+(s*U+org)/size*vec2(1,-1)).rg;
  float d=o.r+pull*dt*26.+dry*dt*90.,w=max(0.,o.g-dt*.62),c=cap(p,path.xy,path.zw);
  if(suck>0.){d=max(d,71.-c);w=max(w,smoothstep(80.,56.,c));}
  if(front>0.){vec2 l=(p-box.xy)/box.zw;float e=texture2D(L,vec2(l.x,1.-l.y)).r*box.w;if(any(greaterThan(abs(l-.5),vec2(.5))))e=40.;
    d=min(d,max(e+5.*(1.-clamp((front-p.x)/28.,0.,1.)),p.x-front));}
  float k=60.;for(int i=0;i<18;i++){if(float(i)>=n)break;float r=length(p-drop[i].xy)-drop[i].z,h=clamp(.5+.5*(r-k)/10.,0.,1.);k=mix(r,k,h)-10.*h*(1.-h);}
  gl_FragColor=vec4(clamp(min(d,k),-30.,40.),w,0,1);}`;
// 바닥, 청소기 그림자, 부푼 잉크
const SHOW = GL + `uniform vec3 sky,ink;uniform vec4 bot;uniform float px;
float at(vec2 p){return texture2D(S,vec2(0,1)+(p*U+org)/size*vec2(1,-1)).r;}
void main(){vec2 p=(vec2(vUv.x,1.-vUv.y)*size-org)/U;vec2 o=texture2D(S,vUv).rg;float d=o.r;
  vec2 g=vec2(at(p+vec2(1.6,0))-at(p-vec2(1.6,0)),at(p+vec2(0,1.6))-at(p-vec2(0,1.6)))/3.2;
  float a=length(p-bot.xy-vec2(9.,15.)*bot.w),sh=.34*smoothstep(${RAD}.+22.*bot.w,${RAD}.-20.*bot.w,a)+.22*smoothstep(${RAD}.+7.,${RAD}.-3.,length(p-bot.xy-vec2(1.,6.)));
  vec3 F=mix(sky,vec3(1),.62*o.g);
  F*=1.-.3*smoothstep(5.,-3.,at(p-vec2(3.,5.)));F=mix(F,F*vec3(.36,.52,.72),sh);
  float x=clamp(-d/15.,0.,1.),y=1.-x,H=y/sqrt(1.-y*y+.06)*.95;vec3 N=normalize(vec3(g*H,1.)),r=2.*N.z*N-vec3(0,0,1);
  float box=smoothstep(.42,.0,abs(r.x+.2)-.3)*smoothstep(.09,.0,abs(r.y+.6)-.1),rim=smoothstep(.45,.95,dot(r.xy,vec2(.5,.8)));
  vec3 I=ink+sky*(.42*rim+.10*(1.-N.z))+vec3(.95)*box*(1.-.7*sh*2.);
  gl_FragColor=vec4(mix(F,I,smoothstep(px,-px,d/max(length(g),.35))),1);}`;
export default { id: 'vacuum', still: 1.5, play: 2.3, tone: '하늘색', name: '흘리고 닦는 청소기', idea: '바닥에 ‘문제’를 찍어 놓고 스스로 닦는 AI 청소기', light: 1, css: `background:${SKY};color:#0d1420`, cls: '',
  sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const at0 = room(el), T = stage(c, { bg: SKY, ortho: true, env: .55 }), { R, S, cam } = T, V = (...a) => new THREE.Vector2(...a), hero = el.querySelector('.hero');
    R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = false; cam.near = -900; cam.far = 900;
    // 글자의 거리장. 모서리가 물처럼 둥글도록 조금 뭉갠다
    const LW = 528, LH = 276, raw = sdf(paper(LW, LH, x => { x.scale(1.5, 1.5); x.translate(6, 6); x.lineWidth = 28; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.stroke(new Path2D(GLYPH)); }));
    const soft = (a, dx, n) => a.map((_, i) => { let s = 0; for (let k = -n; k <= n; k++) s += a[clamp(i + k * dx, 0, a.length - 1)]; return s / (2 * n + 1); });
    let f = raw; for (let i = 0; i < 2; i++) f = soft(soft(f, 1, 4), LW, 4);
    f = f.map((v, i) => { const X = i % LW, Y = i / LW | 0; return v + (Math.sin(X * .031 + Y * .017 + 1) * Math.sin(Y * .041 - X * .013) + .6 * Math.sin(X * .067 + 2) * Math.sin(Y * .073)) * .0045; });
    const L = new THREE.DataTexture(Uint16Array.from(f, THREE.DataUtils.toHalfFloat), LW, LH, THREE.RedFormat, THREE.HalfFloatType); L.minFilter = L.magFilter = THREE.LinearFilter; L.needsUpdate = true;
    // 잉크 판 두 장을 번갈아 쓴다
    const tgt = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }); let A = tgt(), B = tgt();
    const both = { size: { value: V() }, org: { value: V() }, U: { value: 1 }, S: { value: null } }, vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0,1);}';
    const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...both, ...u }, depthTest: false, depthWrite: false }), full = m => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -1; return o; };
    const col = s => { const k = new THREE.Color(s).convertLinearToSRGB(); return new THREE.Vector3(k.r, k.g, k.b); };
    const st = sm(STEP, { L: { value: L }, box: { value: new THREE.Vector4(...BOX) }, path: { value: new THREE.Vector4() }, drop: { value: [...Array(18)].map(() => new THREE.Vector3()) }, mouth: { value: V() }, n: { value: 0 }, front: { value: 0 }, suck: { value: 0 }, dry: { value: 0 }, dt: { value: 0 } }).uniforms, P = new THREE.Scene(), pm = full(null);
    pm.material = sm(STEP, st); P.add(pm); const flo = sm(SHOW, { sky: { value: col(SKY) }, ink: { value: col(INK) }, bot: { value: new THREE.Vector4() }, px: { value: 1 } }); S.add(full(flo));

    // 청소기
    const sun = new THREE.DirectionalLight('#fff', 1.5); sun.position.set(-3, 5, 6); S.add(sun, new THREE.HemisphereLight('#fff', '#b9dcf5', 1.5));
    const white = T.mat({ color: '#fdfeff', roughness: .42, clearcoat: .5, clearcoatRoughness: .25 }), dark = T.mat({ color: INK, roughness: .2, clearcoat: 1 }), grey = T.mat({ color: '#b9cbd9', roughness: .5 });
    const bot = new THREE.Group(), body = new THREE.Group(); S.add(bot); bot.add(body); const add = (g, m, p = body) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };
    const lathe = (pts, n = 96) => new THREE.LatheGeometry(pts.map(q => V(...q)), n).rotateX(Math.PI / 2), arc = [...Array(9).keys()].map(i => i / 8 * Math.PI / 2);
    add(lathe([[66, 0], [74, 3], [RAD, 7], ...arc.map(a => [66 + 11 * Math.cos(a), 19 + 11 * Math.sin(a)]), [61, 30.4]]), white);
    add(lathe([[61.2, 30.4], [60, 28.6], [58.8, 28.6], [57.6, 30.8]]), grey);
    add(lathe([[57.6, 30.8], [55, 32], [40, 33.4], [20, 34.2], [0, 34.5]]), white);
    const band = (a, r, t, z, m) => { const o = add(new THREE.TorusGeometry(r, t, 14, 48, a * 2).rotateZ(-a), m); o.position.z = z; for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(t, 16, 12), m); e.position.set(r * Math.cos(a), s * r * Math.sin(a), z); } };
    add(new THREE.LatheGeometry([[72, 0], [79, 2], [79.6, 5], [79, 8], [76, 9]].map(q => V(...q)), 96).rotateX(Math.PI / 2), grey);
    band(.62, 70, 5.4, 27, dark); band(.1, 70.5, 4.6, 27, dark); body.children.slice(-3).forEach(o => o.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI)));
    // 앞 양쪽에서 도는 솔
    const tuft = new THREE.Shape(); for (let i = 0; i < 3; i++) for (let j = -2; j <= 2; j++) { const a = i * 2.0944 + j * .11, l = 33 - Math.abs(j) * 1.5, q = (r, w) => [r * Math.cos(a) - w * Math.sin(a), r * Math.sin(a) + w * Math.cos(a)]; tuft.moveTo(...q(0, -1.6)); tuft.lineTo(...q(l, -.9)); tuft.lineTo(...q(l, .9)); tuft.lineTo(...q(0, 1.6)); }
    const tg = new THREE.ShapeGeometry(tuft), br = [-1, 1].map(s => { const o = add(tg, new THREE.MeshBasicMaterial({ color: '#1b2a40', side: 2 })); o.position.set(66 * Math.cos(.98), s * 66 * Math.sin(.98), 1); return o; });
    // 'AI' 는 몸과 함께 돌지 않는다
    const ai = add(new THREE.PlaneGeometry(104, 104), new THREE.MeshBasicMaterial({ map: canvasTex(paper(512, 512, x => { x.clearRect(0, 0, 512, 512); x.fillStyle = INK; aiText(x, 10, 96, 492, 320); })), transparent: true, depthTest: false }), bot); ai.position.z = 35; ai.renderOrder = 5;
    // 닦인 바닥의 반짝임
    const star = new THREE.Shape(); star.moveTo(0, 1); for (const [a, b] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) star.quadraticCurveTo(.06 * (a || (b < 0 ? 1 : -1)), .06 * (b || (a > 0 ? 1 : -1)), a, b);
    const stars = [[82, 92, 40, 0], [278, 70, 28, .16], [212, 142, 20, .3], [150, 40, 16, .42]].map(q => [add(new THREE.ShapeGeometry(star, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), S), ...q]);

    // 할 일 목록: p 까지 T 초에 간다(v 는 닿을 때의 빠르기). 목록이 비면 처음부터 되풀이
    let W = 0, H = 0, U = 1, ox = 0, oy = 0, jobs = [], job = null, u = 0, now = 0, ready = 0;
    let x = HOME[0], y = HOME[1], vx = 0, vy = 0, dir = Math.PI / 2, hop = 0, hv = 0, suck = 0, front = 0, spin = 0, shine = 9, seed = 7;
    let lo = 999, hi = -999, blobs = [], drops = [], hold = null, idle = calm; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, dirty = () => hi > lo || blobs.length > 0;
    const drip = (X, Y, r) => { drops.push([X, Y, r, 0]); if (r > 5) blobs.push([X, Y]); }, tail = (r, k = 86) => drip(x - Math.cos(dir) * k, y - Math.sin(dir) * k, r), jump = (v = 190) => hv = Math.max(hv, v);
    const wipe = () => { lo = 999; hi = -999; blobs = []; };
    const back = () => [{ p: HOME, T: .55, face: Math.PI / 2, suck: 1, go() { wipe(); shine = -.2; } }, { T: .62, go() { jump(150); }, spin: 1, face: Math.PI / 2 }, { T: .45, face: Math.PI / 2 }];
    const loop = () => [{ T: .22, go() { tail(11, 89); jump(90); }, face: Math.PI / 2 }, { p: [70, ROW], v: [170, -20], T: .48, go: wipe }, { p: [184, ROW], v: [230, 0], T: .5, print: 1 },
      { p: [270, ROW], v: [150, 90], T: .38, print: 1 }, { p: [270, 226], v: [-150, 190], T: .32, print: 2, leak: 1 }, { p: HOME, T: .42, face: UP, leak: 1 }, { T: .75, face: UP, go() { jump(210); }, shake: 1 },
      { p: [290, 238], v: [60, -420], T: .3, suck: 1 }, { p: [276, ROW], v: [-240, 0], T: .3, suck: 1 }, { p: [62, ROW], v: [-150, 80], T: .7, suck: 1 }, ...back()];
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    function sweep() { // 남은 잉크를 가까운 끝부터 훑는다
      let q = [x, y], o = []; const go = (p, v, k = 1000) => { o.push({ p, v, T: clamp(far(q, p) / k, .13, .42), suck: 1 }); q = p; };
      if (hi > lo) { const a = clamp(lo + 20, 60, 300), b = clamp(hi - 20, 60, 300), l = Math.abs(x - a) < Math.abs(x - b); go([l ? a : b, ROW], [0, 0]); go([l ? b : a, ROW], [l ? 200 : -200, 0], 760); }
      for (const p of blobs.filter(b => !(hi > lo && Math.abs(b[1] - ROW) < 60)).sort((a, b) => far(q, a) - far(q, b))) if (far(q, p) > 70) go(p, [0, 0]);
      return [...o, ...back()]; }
    function spill(X, Y) { const s = X > 180 ? -1 : 1, to = [clamp(X + s * 150, 80, 280), clamp(Y + (Y > 200 ? -50 : 50), 84, 306)];
      return [{ p: [X, Y], v: [s * 260, 0], T: clamp(far([x, y], [X, Y]) / 900, .1, .26) }, { p: to, T: .34, go() { jump(170); drip(X, Y, 40); for (let i = 0; i < 9; i++) { const a = i * .698 + rnd() * .4, r = 36 + rnd() * 12; drops.push([X + Math.cos(a) * r, Y + Math.sin(a) * r, 9 + rnd() * 8, 0]); } for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, r = 72 + rnd() * 14; drops.push([X + Math.cos(a) * r, Y + Math.sin(a) * r, 3 + rnd() * 4, 0]); } } },
        { T: .22, look: [X, Y] }, { p: [X, Y], v: [-s * 200, 0], T: .3, suck: 1 }, { p: [clamp(X - s * 70, 70, 290), Y], T: .22, suck: 1 }, ...back()]; }
    const start = j => { job = j; u = 0; if (j) { j.a = [x, y, vx, vy]; j.go?.(); } }, plan = o => { jobs = o; start(jobs.shift()); };

    function step(dt) {
      now += dt; shine += dt; const px = x, py = y; let j = job, print = 0;
      if (hold?.drag) { const k = 1 - Math.exp(-dt * 20); x += (hold.x - x) * k; y += (hold.y - y) * k; suck = 1; }
      else { u += dt; while (job && u >= job.T) { const r = u - job.T; if (job.p) { [x, y] = job.p;[vx, vy] = job.v ?? [0, 0]; } else vx = vy = 0; if (!jobs.length) jobs = loop(); start(jobs.shift()); u = r; } j = job;
        if (j.p) { const T = j.T, s = u / T, [a, b, c, d] = j.a, [e, f] = j.v ?? [0, 0], s2 = s * s, s3 = s2 * s, h = (p, v, q, w) => (2 * s3 - 3 * s2 + 1) * p + (s3 - 2 * s2 + s) * T * v + (3 * s2 - 2 * s3) * q + (s3 - s2) * T * w; x = h(a, c, j.p[0], e); y = h(b, d, j.p[1], f); }
        suck += ((j.suck ?? 0) - suck) * (1 - Math.exp(-dt * 16)); if (suck < .03) suck = 0; print = j.print; }
      x = clamp(x, 72, 288); y = clamp(y, 82, 310); if (dt) { vx = (x - px) / dt; vy = (y - py) / dt; } const sp = Math.hypot(vx, vy);
      // 가는 쪽을 본다. 멈출 때는 정해 둔 쪽을 본다
      const slow = !hold?.drag && j.face !== undefined && (sp < 170 || !j.p), want = hold && !hold.drag ? Math.atan2(hold.y - y, hold.x - x) : j.look ? Math.atan2(j.look[1] - y, j.look[0] - x) : slow ? j.face : sp > 30 ? Math.atan2(vy, vx) : dir;
      dir += Math.atan2(Math.sin(want - dir), Math.cos(want - dir)) * (1 - Math.exp(-dt * 15)); spin = j.spin && !hold ? ease(u / j.T) * Math.PI * 2 : 0;
      hv -= 1500 * dt; hop += hv * dt; if (hop < 0) { hop = 0; hv = hv < -90 ? -hv * .3 : 0; }
      // 찍는 끝은 늘 몸 아래에 숨긴다. 마지막 획은 몸이 비키기 전에 마저 찍는다
      if (print) { if (hi < 0) front = 0; front = print > 1 ? front + 1100 * dt : Math.max(front, x - 5); lo = 14; hi = Math.min(350, front); }
      if (suck > .5 && Math.abs(y - ROW) < 60) { if (x - 74 < lo) lo = Math.max(lo, x + 40); if (x + 74 > hi) hi = Math.min(hi, x - 40); } if (suck > .5) blobs = blobs.filter(b => far(b, [x, y]) > 50);
      if (j.leak && !hold) for (const [X, Y, r] of LEAK) if (y > Y - 30 && py <= Y - 30) drip(X, Y, r);
      drops.forEach(d => d[3] += dt); st.n.value = Math.min(18, drops.length); drops.slice(0, 18).forEach((d, i) => { const s = clamp(d[3] / .13); st.drop.value[i].set(d[0], d[1], d[2] * (1 - (1 - s) ** 3)); }); drops = drops.filter(d => d[3] < .14);
      st.front.value = print ? front : 0; st.suck.value = suck; st.dry.value = dirty() ? 0 : 1; st.dt.value = dt; st.path.value.set(px, py, x, y); st.mouth.value.set(x + Math.cos(dir) * 66, y + Math.sin(dir) * 66);
      both.S.value = A.texture; R.setRenderTarget(B); R.render(P, cam); R.setRenderTarget(null);[A, B] = [B, A]; br.forEach((o, i) => o.rotation.z += (i ? -1 : 1) * dt * (suck > .1 ? 24 : 7 + sp * .03)); }
    function size() { const r = at0(), w = c.clientWidth, h = c.clientHeight; if (w === W && h === H) return; W = w; H = h; const q = r.tall ? r : r.side || { x: W * .36, y: r.y, w: W * .62, h: r.h }, gap = r.side ? 24 : 0; // 왼쪽 끝에서 돌 때 옆 솔이 이만큼 더 나온다. 넓은 화면은 바로 옆이 글이라 비워 둔다
      U = Math.min(q.w / (360 + gap), q.h / 394); ox = Math.max(q.x + (q.w - 360 * U) / 2, q.x + gap * U); oy = q.y + (q.h - 394 * U) / 2; cam.right = W; cam.left = 0; cam.top = 0; cam.bottom = -H; both.size.value.set(W, H); both.org.value.set(ox, oy); both.U.value = U; flo.uniforms.px.value = .75 / U / Math.min(devicePixelRatio || 1, 2);
      const k = Math.min(1, Math.sqrt(6e5 / W / H)); for (const t of [A, B]) { t.setSize(Math.round(W * k), Math.round(H * k)); R.setRenderTarget(t); R.setClearColor(new THREE.Color(40, 0, 0), 1); R.clear(); } R.setRenderTarget(null);
      // 첫 장면부터 '문' 이 찍혀 있도록 앞부분을 미리 돌린다
      wipe(); drops = [];[x, y] = HOME; vx = vy = 0; dir = Math.PI / 2; plan(loop()); for (let i = 0; i < 72; i++) step(1 / 60); }

    // 톡 치면 치우거나 쏟는다. 가로로 끌면 따라온다
    const spot = e => { const b = c.getBoundingClientRect(); return [clamp((e.clientX - b.left - ox) / U, 60, 300), clamp((e.clientY - b.top - oy) / U, 82, 310)]; };
    const on = { pointerdown(e) { if (!W || e.target.closest('a,button')) return; const [X, Y] = spot(e); idle = false; hold = { id: e.pointerId, x: X, y: Y, sx: e.clientX, sy: e.clientY }; jump(230); },
      pointermove(e) { if (!hold || e.pointerId !== hold.id) return;[hold.x, hold.y] = spot(e); if (!hold.drag && Math.abs(e.clientX - hold.sx) > 9) { hold.drag = 1; hero.setPointerCapture?.(e.pointerId); } },
      pointerup(e) { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; if (h.drag) return plan(dirty() ? sweep() : back()); if (Math.abs(e.clientY - h.sy) > 12) return; navigator.vibrate?.(15); plan(dirty() ? sweep() : spill(h.x, h.y)); },
      pointercancel(e) { if (!hold || e.pointerId !== hold.id) return; const d = hold.drag; hold = null; if (d) plan(sweep()); } };
    for (const k in on) hero.addEventListener(k, on[k]);
    return { warm: true, draw(t, dt) { size(); step(idle && now > 2.7 ? 0 : Math.min(dt, .05)); // 움직임 줄이기에서는 만질 때까지 '문제' 장면에 멈춘다
      const sh = job?.shake && !hold ? Math.sin(now * 75) * 3.4 * Math.max(0, 1 - u / .5) : 0, z = 1 + hop * .004; both.S.value = A.texture;
      bot.position.set(ox + (x + sh) * U, -(oy + (y - hop * .35) * U), 60); bot.scale.setScalar(U * z); bot.rotation.x = -.3; body.rotation.z = -(dir + spin); flo.uniforms.bot.value.set(x + sh, y, 0, 1 + hop * .06);
      for (const [o, X, Y, s, d] of stars) { const k = clamp((shine - d) / .9), q = Math.sin(k * Math.PI) ** .7 * s * U; o.visible = q > .1; o.scale.set(q * .8, q, 1); o.position.set(ox + X * U, -(oy + Y * U), 1); }
      T.draw(); }, free() { for (const k in on) hero.removeEventListener(k, on[k]); A.dispose(); B.dispose(); T.free(); } }; } };
