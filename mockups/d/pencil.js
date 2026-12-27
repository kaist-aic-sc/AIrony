import { THREE, stage, room, clamp, ease, canvasTex, paper, calm, NOISE } from '../lib.js';
// 휘어진 연필 한 자루. 심이 '문제'를 다 쓰면 같은 연필의 지우개가 싹 지운다. 손가락을 대면 지우개가 손끝을 따라온다.
// 단위는 휴대폰의 CSS 픽셀, 종이는 z=0. 글씨 높이는 BASE 를 가운데로 하고, X0 은 글씨 왼쪽 끝이다.
// Z 는 연필 굵기, HH 는 글씨를 담은 종이의 높이, GW 는 지운 자리를 적는 너비.
const R = 36, LEAD = 34, CONE = 88, Z = .86, W = 262, H = 160, HH = 196, GW = 290, PEN = 21, BASE = -114, CX = 112, EX = -136, TOP = 154, RC = 40.4, X0 = -134;
const YEL = '#ffc20a', INK = '#17171a', SEC = 1.5, BEAT = .42; // '문제' 한 번을 쓰는 시간, 다 쓰고 지우기 전에 멈칫하는 시간

// 글씨의 획. 왼쪽 위가 (0,0), 오른쪽 아래가 (1,1)
const MUN = [[[.17, .01], [.13, .19], [.16, .38]], [[.09, .05], [.5, .02], [.89, .035], [.87, .2], [.83, .39]], [[.12, .365], [.5, .36], [.9, .34]], [[-.03, .59], [.5, .56], [1.03, .54]], [[.54, .56], [.5, .78]], [[.17, .74], [.14, .87], [.18, .975], [.45, .985], [.95, .95]]];
const JE = [[[-.02, .11], [.25, .09], [.5, .075]], [[.27, .09], [.23, .36], [.12, .63], [-.04, .87]], [[.21, .45], [.35, .66], [.53, .81]], [[.42, .43], [.66, .41]], [[.69, .02], [.675, .5], [.69, .94]], [[1, -.03], [1.015, .5], [1, 1.02]]];
// 연필에 적힌 'AI'. I 는 위아래에 가로획을 붙여 소문자 l 로 읽히지 않게 한다
const label = x => { x.font = '900 400px Archivo, sans-serif'; const A = x.measureText('A').width, I = x.measureText('I'), h = I.actualBoundingBoxAscent, w = I.width * 1.62, q = A + h * .05; x.translate(4, 4); x.scale(632 / (q + w), 336 / h); x.fillText('A', 0, h); x.fillText('I', q + (w - I.width) / 2, h); for (const y of [0, h * .8]) x.fillRect(q, y, w, h * .2); };
const word = [...MUN.map(s => s.map(([x, y]) => [14 + x * 102, (.5 - y) * H])), ...JE.map(s => s.map(([x, y]) => [136 + x * 110, (.5 - y) * H]))];
// 획과 획 사이의 헛걸음까지 이어 붙인 심의 길. 시각은 0~1
const road = (() => { const o = []; let t = 0; const put = (p, pen) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const d = pen ? l.at(-1) + 26 : l.at(-1) * .5 + 14; o.push({ p, l, pen, a: t, b: t += d }); };
  word.forEach((s, i) => { if (i) put([word[i - 1].at(-1), s[0]], 0); put(s, 1); }); for (const q of o) { q.a /= t; q.b /= t; } return o; })();
const along = (q, u) => { u = u * .5 + u * u * (3 - 2 * u) * .5; const s = u * q.l.at(-1); let i = 1; while (i < q.l.length - 1 && q.l[i] < s) i++; const v = (s - q.l[i - 1]) / (q.l[i] - q.l[i - 1]), a = q.p[i - 1], b = q.p[i]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
const nib = f => { const q = road.find(q => f < q.b) ?? road.at(-1), u = clamp((f - q.a) / (q.b - q.a)); return [...along(q, u), q.pen ? 0 : Math.sin(u * Math.PI)]; };

// 육각 단면: 모서리를 살짝 죽인 열두 점과 그 자리의 법선 [x, z, nx, nz]
const HEX = (() => { const c = [[1.06, 0], [.62, .8], [-.62, .8], [-1.06, 0], [-.62, -.8], [.62, -.8]].map(p => p.map(v => v * R)), o = [], nor = (a, b) => { const x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z); return [x / l, z / l]; };
  c.forEach((p, i) => { const a = c[(i + 5) % 6], b = c[(i + 1) % 6], k = .05; o.push([p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k, ...nor(a, p)], [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k, ...nor(p, b)]); }); return o; })();
const hexAt = a => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 12; i++) { const p = HEX[i], q = HEX[(i + 1) % 12], ex = q[0] - p[0], ez = q[1] - p[1], d = c * ez - s * ex, r = (p[0] * ez - p[1] * ex) / d, u = (c * p[1] - s * p[0]) / -d; if (d && r > 0 && u >= -1e-6 && u <= 1 + 1e-6) return { r, n: [p[2] + (q[2] - p[2]) * u, p[3] + (q[3] - p[3]) * u] }; } return { r: R, n: [c, s] }; };
const coneR = s => s > CONE - 5 ? 4.6 * Math.sqrt(Math.max(0, 1 - ((s - CONE + 5) / 5) ** 2)) : RC + (4.6 - RC) * (s / (CONE - 5));

// 깎은 자리. 원뿔이 육각 기둥을 파고든 만큼만 나무가 드러나, 칠의 경계가 저절로 물결이 된다. 축은 +y
function tipMesh(T) {
  const A = 80, S = 44, pos = [], nor = [], uv = [], ix = [], k = RC / CONE, kl = Math.hypot(1, k);
  for (let j = 0; j <= S; j++) { const s = j < S - 8 ? j / (S - 8) * (CONE - 5) : CONE - 5 + 5 * Math.sin((j - S + 8) / 8 * Math.PI / 2), rc = coneR(s);
    for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, h = hexAt(a), c = Math.cos(a), z = Math.sin(a), wood = rc < h.r, r = Math.min(rc, h.r) - .25; pos.push(c * r, s, z * r); wood ? nor.push(c / kl, k / kl, z / kl) : nor.push(h.n[0], 0, h.n[1]); uv.push(i / A, s / CONE); } }
  for (let j = 0; j < S; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const map = canvasTex(paper(1024, 512, (x, w, h) => {
    const Y = s => h - s / CONE * h, cut = i => { let r = 0; for (let j = -8; j <= 8; j++) r += hexAt((i + j * 2.5) / w * Math.PI * 2).r / 17; return (RC - r) / (RC - 4.6) * (CONE - 5); };
    x.fillStyle = '#f3c98f'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= w; i++) x.lineTo(i, Y(cut(i))); x.lineTo(w, 0); x.fill();
    for (let i = 0; i < 150; i++) { const X = (i * 61.8) % w; x.fillStyle = `rgba(150,88,30,${.05 + (i % 5) * .025})`; x.fillRect(X, 0, 1 + i % 4, Y(cut(X))); }
    x.fillStyle = '#26262b'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= w; i += 4) x.lineTo(i, Y(CONE - LEAD + 1.6 * Math.sin(i / w * Math.PI * 14) + 1.2 * Math.sin(i / w * Math.PI * 6))); x.lineTo(w, 0); x.fill();
  }, YEL));
  return new THREE.Mesh(g, T.mat({ map, roughness: .5 }));
}

export default { id: 'pencil', still: 1.41, play: 3.9, eye: .7, tone: '화이트', name: '쓰고 지우는 연필', idea: '스스로 쓴 문제를 제 지우개로 지우는 AI 연필. 완성안 1의 바탕입니다', light: 1, css: `background:#f4f3ef;color:#17171a`, cls: '', sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const at = room(el), hero = el.querySelector('.hero'), T = stage(c, { bg: '#f4f3ef', env: .55, ortho: true }), { S, cam } = T, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
    T.R.toneMapping = THREE.NoToneMapping; T.R.shadowMap.type = THREE.VSMShadowMap; G.scale.setScalar(.01); S.add(G); cam.position.z = 10;
    const sun = T.sun(-3.2, 4.2, 7.5, 2.1, 2.9); sun.shadow.mapSize.set(512, 512); sun.shadow.radius = 5.5; sun.shadow.blurSamples = 8; Object.assign(sun.shadow.camera, { near: 5.5, far: 13 }); sun.shadow.bias = -.002; S.add(new THREE.HemisphereLight('#fff', '#ffe9c4', 1.15));
    const add = (g, m, p = G) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
    const floor = add(new THREE.PlaneGeometry(3000, 2000), new THREE.ShadowMaterial({ color: '#2b2418', opacity: .23 })); floor.castShadow = false; floor.receiveShadow = true; floor.renderOrder = 2; floor.customDepthMaterial = new THREE.MeshDepthMaterial({ colorWrite: false, depthWrite: false });
    // 그림자 깊이에는 종이 대신 조금 낮은 판을 넣는다. 종이를 그대로 넣으면 사파리와 파이어폭스에서 종이에 점선이 생긴다
    add(new THREE.PlaneGeometry(3000, 2000), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })).position.z = -14;

    // 글씨: 획 무늬와, 그 자리가 언제 써지는지를 적은 무늬를 함께 본다
    const mk = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o.getContext('2d', { willReadFrequently: true }); };
    const q = 5, line = (x, k, z, m, w) => { for (const v of [0, 1]) { x.lineWidth = (PEN * (v ? .62 : 1) + w) * z; x.beginPath(); word[k].forEach(([a, b], n) => x.lineTo((a + v * Math.sin(k * 2.7 + n * 2.1) * 6) * z, (HH / 2 - m * (b + v * Math.cos(k * 1.9 + n * 2.6) * 6)) * z)); x.stroke(); } };
    const ink = canvasTex(paper(W * q, HH * q, x => { x.lineCap = x.lineJoin = 'round'; for (let i = 0; i < 6; i++) { x.strokeStyle = `rgb(${[1, 1, 1].map(() => (i + 1) * 42)})`; word.forEach((s, k) => line(x, k, q, 1, 5 - i * 2.4)); } }), 1); ink.generateMipmaps = false; ink.minFilter = THREE.LinearFilter;
    const A = 2 * W, when = new Float32Array(A * 2 * HH).fill(9), one = mk(A, 2 * HH); one.lineCap = one.lineJoin = 'round'; one.strokeStyle = '#fff';
    const near0 = road.filter(r => r.pen).map(r => { const x0 = Math.max(0, Math.min(...r.p.map(p => p[0])) * 2 - 44 | 0), w = Math.min(A, Math.max(...r.p.map(p => p[0])) * 2 + 44 | 0) - x0, far = new Float32Array(w * 2 * HH).fill(1600), at = new Float32Array(w * 2 * HH);
      for (let i = 0, n = Math.ceil(r.l.at(-1) / 2); i <= n; i++) { const [a, b] = along(r, i / n), X = a * 2 - x0, Y = b * 2 + HH, v = r.a + (r.b - r.a) * i / n; for (let y = Math.max(0, Y - 40 | 0); y < Math.min(2 * HH, Y + 40); y++) for (let x = Math.max(0, X - 40 | 0); x < Math.min(w, X + 40); x++) { const d = (x - X) ** 2 + (y - Y) ** 2, o = y * w + x; if (d < far[o]) { far[o] = d; at[o] = v; } } }
      return { x0, w, far, at }; });
    for (const wide of [-6, 0, 7]) { const old = when.slice(); near0.forEach(({ x0, w, far, at }, k) => { one.clearRect(0, 0, A, 2 * HH); line(one, k, 2, -1, wide); const m = one.getImageData(x0, 0, w, 2 * HH).data;
      for (let o = 0; o < far.length; o++) { const i = (o / w | 0) * A + o % w + x0; if (m[o * 4 + 3] > 99 && far[o] < 1600 && old[i] > 8) when[i] = wide > -6 && when[i] < 9 ? Math.max(when[i], at[o]) : Math.min(when[i], at[o]); } }); }
    const wt = new THREE.DataTexture(when, 2 * W, 2 * HH, THREE.RedFormat, THREE.FloatType); wt.needsUpdate = true;
    // 지운 자리: 지우개가 지나간 곳을 찍어 둔다
    const mx = mk(2 * GW, 2 * HH), br0 = mk(136, 136), gr = br0.createRadialGradient(68, 68, 46, 68, 68, 66), mt = new THREE.CanvasTexture(mx.canvas); gr.addColorStop(0, 'rgba(255,0,0,.5)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); br0.fillStyle = gr; br0.fillRect(0, 0, 136, 136); mt.generateMipmaps = false; mt.minFilter = THREE.LinearFilter;
    const U = { ink: { value: ink }, wt: { value: wt }, gone: { value: mt }, f: { value: 0 }, o: { value: 0 }, s: { value: 0 }, e: { value: V(EX, 0, 0) } };
    const text = add(new THREE.PlaneGeometry(480, HH), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform sampler2D ink,wt,gone;uniform float f,o,s;uniform vec3 e;${NOISE}
float at(vec2 b){vec2 r=p+b,u=vec2((r.x-(${X0}.))/${W}.,r.y/${HH}.+.5);return u.x<0.||u.x>1.||u.y<0.||u.y>1.?0.:texture2D(ink,u).r*step(texture2D(wt,u).r,f);}
void main(){float g=n(p*1.9)*.6+n(p*vec2(.7,.9)+9.)*.4,w=n(vec2(p.x*.21,p.y*.035))*.7+n(p*vec2(.5,.08))*.3,q=texture2D(gone,vec2(p.x/${GW}.+.5,p.y/${HH}.+.5)).r;
float a=smoothstep(.43,.6,at(vec2(0))+(g-.5)*.3)*mix(.97,.74,smoothstep(.5,.85,g))*(1.-smoothstep(.2,.7,q+(w-.5)*.6*step(.02,q)));
float z=e.z*(1.-smoothstep(24.,66.,length((p-e.xy)*vec2(1.,.6)))),m=0.;z*=1.-smoothstep(74.,94.,abs(p.y));if(z>0.)for(int i=-3;i<4;i++)m+=at(vec2(float(i),(float(i)+w*2.-1.)*9.));
float b=texture2D(ink,vec2((p.x-(${X0}.))/${W}.,p.y/${HH}.+.5)).r;a=max(a,step(abs(p.x-(${X0 + W / 2}.)),${W / 2}.)*b*o*(.03+.09*w)*max(q,s));
gl_FragColor=vec4(vec3(.018,.018,.022),max(a,m*.143*z*(.12+.42*w)));
#include <colorspace_fragment>
}` })); text.castShadow = false; text.position.set(0, BASE, .5); text.renderOrder = 1;

    // 몸통: 매 프레임 휜 길을 따라 육각 단면을 다시 세운다
    const N = 72, bp = new Float32Array((N + 1) * 36), bn = new Float32Array((N + 1) * 36), ix = []; for (let j = 0; j < N; j++) for (let i = 0; i < 12; i++) { const a = j * 12 + i, b = j * 12 + (i + 1) % 12; ix.push(a, a + 12, b, b, a + 12, b + 12); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(bn, 3)); bg.setIndex(ix);
    const pen = new THREE.Group(); G.add(pen); const body = add(bg, T.mat({ color: YEL, roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), pen); body.frustumCulled = false;
    const tip = tipMesh(T); tip.castShadow = true; pen.add(tip);
    const turn = (p, m) => add(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 64), m, pen), end = new THREE.Group(); pen.add(end);
    const prof = [[38, -3], [41, -2], [41, 4]]; for (const y of [7, 13, 24, 30]) prof.push([41, y - 2.4], [38.4, y - 1], [38.4, y + 1], [41, y + 2.4]); prof.push([41, 35], [39, 37], [33, 37]);
    end.add(turn(prof, T.mat({ color: '#c3c7cd', metalness: .85, roughness: .3, envMapIntensity: 1.2 })), turn([[36, 34], [36.5, 40], [36.5, 65], [35, 71], [31, 76.5], [23, 80], [0, 81]], T.mat({ color: '#ff7f9c', roughness: .85, envMapIntensity: .3 })));
    const logo = add(new THREE.PlaneGeometry(72, 38.4), new THREE.MeshBasicMaterial({ color: INK, transparent: true, depthTest: false, alphaMap: canvasTex(paper(640, 344, label)) }), pen); logo.castShadow = false; logo.renderOrder = 5;

    // 지우개 가루
    let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, M = 130, D = [], cr = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.5, 5, 2, 6), T.mat({ roughness: .9, envMapIntensity: .3 }), M), O = new THREE.Object3D(); cr.castShadow = true; cr.frustumCulled = false; G.add(cr);
    for (let i = 0; i < M; i++) { D.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, w: 0, s: 0, l: 0 }); cr.setColorAt(i, new THREE.Color(['#ff8fa9', '#ee7f98', '#d98c9c', '#ff9db3', '#8d7f84'][i % 5])); }
    let di = 0; const puff = (n, x, y, v) => { while (n-- > 0) { const o = D[di = (di + 1) % M], a = rnd() * 6.283, k = v * (.35 + rnd() * .9); Object.assign(o, { x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 18, z: 4, vx: Math.cos(a) * k - v * .25, vy: Math.sin(a) * k * .8, vz: 60 + rnd() * v * .8, a, w: (rnd() - .5) * 16, s: .55 + rnd() * .85, m: -190 + rnd() * 34, l: .55 + rnd() * .6 }); } };

    // 흔들리는 고무 느낌: 누르면 힘을 받고 제자리로 돌아온다
    const sp = (k, d) => ({ x: 0, v: 0, go(to, dt) { this.v += ((to - this.x) * k - this.v * d) * dt; return this.x += this.v * dt; } }), hop = sp(320, 13), lean = sp(150, 11);
    const curve = (a, b, c2, d, u) => { const v = 1 - u; return [0, 1, 2].map(i => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c2[i] + u * u * u * d[i]); }, mix = (a, b, u) => a + (b - a) * u, near = (a, b, r, h) => mix(a, b, 1 - Math.exp(-r * h));
    const P = V(), Q = V(), tan = V(), up = V(), sd2 = V(), mtx = new THREE.Matrix4();
    const seat = (o, x, y, z, dir) => { tan.set(...dir); up.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize(); sd2.crossVectors(tan, up); o.quaternion.setFromRotationMatrix(mtx.makeBasis(sd2, tan, up)); o.position.set(x, y, z); };
    const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

    // 글씨를 6px 간격의 점으로도 들고 있어, 얼마나 지워졌는지 안다
    const dots = road.filter(r => r.pen).flatMap(r => { const n = Math.ceil(r.l.at(-1) / 6); return [...Array(n + 1)].map((_, i) => { const [x, y] = along(r, i / n); return { x: x + X0, y, w: r.a + (r.b - r.a) * i / n, on: true }; }); }), left = () => dots.filter(q => q.on && q.w <= f);
    // 쓰기 → 멈칫 → 지우기 → 쉬기를 되풀이한다. L 은 심, E 는 지우개. 높이는 글씨 가운데가 0
    let ph = 'write', pt = .34, f = .5, rush = 1, a0 = 0, a1 = 0, len = 1, tl = .27, old = 0, idle = 0, hand = null, down = null, sx = EX, sy = 0; const L = { x: CX, y: 60, z: 1 }, E = { x: EX, y: 78, p: 0 };
    const clean = () => { mx.globalCompositeOperation = 'source-over'; mx.fillStyle = '#000'; mx.fillRect(0, 0, 2 * GW, 2 * HH); mx.globalCompositeOperation = 'lighter'; mt.needsUpdate = true; dots.forEach(q => q.on = true); };
    const go = p => { if (p === 'wipe') { const o = left(); if (!o.length) return go('rest'); a0 = Math.min(...o.map(q => q.x)) - 24; a1 = Math.max(...o.map(q => q.x)) + 12; len = (.3 + .7 * (a1 - a0) / 215) / rush; } if (p === 'write') { f = 0; clean(); } if (p === 'rest') { hop.v += 10; rush = 1; mx.fillStyle = '#f00'; mx.fillRect(0, 0, 2 * GW, 2 * HH); mt.needsUpdate = true; } ph = p; pt = 0; };
    function rub(h) {
      if (E.p < .55) { sx = E.x; sy = E.y; return; } const d = Math.hypot(E.x - sx, E.y - sy); if (d < 1) return; const n = Math.ceil(d / 9); let c = 0;
      for (let i = 1; i <= n; i++) { const x = mix(sx, E.x, i / n), y = mix(sy, E.y, i / n); mx.drawImage(br0.canvas, (x + GW / 2) * 2 - 68, (HH / 2 - y) * 2 - 68); for (const q of dots) if (q.on && q.w <= f && Math.hypot(q.x - x, q.y - y) < 28) { q.on = false; c++; } }
      if (ph === 'wipe') { mx.fillStyle = 'rgba(255,0,0,.16)'; mx.fillRect(0, 0, Math.max(0, (E.x + GW / 2 - 14) * 2), 2 * HH); }
      mt.needsUpdate = true; if (c) puff(Math.min(3, Math.ceil(c * .5)), E.x, BASE + E.y - 16, 70 + Math.min(d / h, 900) * .07); sx = E.x; sy = E.y;
    }
    function live(h) {
      // 움직임 줄이기 설정에서는 막 지우기 시작한 장면에서 멈춘다. 손을 대면 한 바퀴 돌고 다시 그 장면에 멈춘다
      if (calm && ph === 'wipe' && rush === 1 && pt > .24) ph = 'still'; if (ph === 'still') return;
      pt += h; let gx = EX - 5, gy = 76, gp = 0, gr = 13, nx = CX + 10, ny = 50, nz = 1, free = 1; // 지우개가 갈 자리와 심이 갈 자리
      if (ph === 'write') { if (pt > .34) f = Math.min(1, f + h * rush / SEC); const q = nib(f), k = ease(pt / .34); nx = mix(L.x, q[0] + X0, k); ny = mix(L.y, q[1], k); nz = mix(L.z, q[2] * .12, k); free = 0; gy += 34 * clamp((-L.x - 30) / 80); if (f >= 1) go('hold'); }
      else if (ph === 'hold') { nx = CX + 24; ny = 22; nz = 1; gx = EX + 2; gy = 98; if (pt > BEAT) go('wipe'); }
      else if (ph === 'wipe') { const u = clamp(pt / len); gx = mix(a0, a1, u); gy = Math.cos(pt * 23) * 60; gp = 1; gr = 42; if (u >= 1) go('rest'); }
      else if (ph === 'hand') { gx = hand.x; gy = hand.y; gp = 1; gr = 30; if (!down && (idle += h) > .5) off(); }
      else if (pt > .42) go('write');
      if (free) { const away = Math.max(0, E.x - 10); nx += away * .9; ny += away * .3; L.x = near(L.x, nx, 11, h); L.y = near(L.y, ny, 11, h); L.z = near(L.z, nz, 11, h); tl = near(tl, .1, 12, h); } else { L.x = nx; L.y = ny; L.z = nz; tl = mix(tl, .27 + (CX - nx) * .0042, ph === 'write' ? ease(pt / .34) : 1); }
      old = ph === 'write' ? near(old, 0, 3.5, h) : 1; E.x = near(E.x, gx, gr, h); E.y = near(E.y, gy, gr, h); E.p = near(E.p, gp, 18, h); rub(h);
      for (const o of D) if (o.l > 0) { o.l -= h; o.vz -= 900 * h; o.z += o.vz * h; if (o.z < 2) { o.z = 2; o.vz *= -.3; const k = Math.exp(-h * 9); o.vx *= k; o.vy *= k; o.w *= k; } o.x += o.vx * h; o.y += o.vy * h; o.a += o.w * h; if (o.y < o.m) { o.y = o.m; o.vy = 0; } }
    }
    // 가운데 등에서 바깥으로 s 만큼 간 자리: 곧은 등, 반지름 r 의 둥근 모서리, 곧은 다리. 모서리가 몸통 굵기보다 좁아지지 않아 접히지 않는다
    const bend = (e, d3, sg, ox, top, zt) => { const q = Math.hypot(d3[0], d3[1]), d = [d3[0] / q, d3[1] / q], t = (e[1] - top) / d[1], cx = e[0] - d[0] * t, fi = Math.acos(clamp(sg * d[0], -.95, .95)), tn = Math.tan(fi / 2), r = Math.max(33, Math.min(108, (Math.abs(cx - ox) - 24) / tn, (t - 4) / tn)), a = Math.max(0, sg * (cx - ox) - r * tn), b = r * fi, S = a + b + Math.max(1, t - r * tn), k = d3[2] / q;
      return u => { const s = u * S, h = s < a ? [ox + sg * s, top] : s < a + b ? [ox + sg * (a + r * Math.sin((s - a) / r)), top - r + r * Math.cos((s - a) / r)] : [e[0] - d[0] * (S - s), e[1] - d[1] * (S - s)], v = u * u; return [...h, zt * (2 * v * u - 3 * v + 1) + e[2] * (3 * v - 2 * v * u) + k * S * (v * u - v)]; }; };
    function pose() {
      const hx = hop.x, lx = 24 * Math.tanh(lean.x / 24), tx = L.x, ty = BASE + L.y - 5 + L.z * 6, ex = E.x, ey = BASE + E.y + 4;
      const oy = L.y * .08 + hx * 10 - 3, zt = 62 + 46 * Math.max(0, hx), ty0 = TOP + oy, dr = unit(-tl, -1, -.36), de = unit((ex - EX) * .0027 + .02, -1, -.05);
      const K = CONE * Z, J = 74 * Z, br = [tx - dr[0] * K, ty - dr[1] * K, 4 - dr[2] * K + 24 * L.z], bl = [ex - de[0] * J, ey - de[1] * J, 32 - de[2] * J + 10 * Math.max(0, hx) + 16 * (1 - E.p)];
      // 등의 가운데: 두 모서리가 다 둥글게 돌 자리를 남기고 심과 지우개 사이에 둔다
      const lim = (e, d, sg) => e[0] - d[0] * (e[1] - ty0) / d[1] - sg * (24 + 36 * Math.tan(Math.acos(clamp(sg * d[0] / Math.hypot(d[0], d[1]), -.95, .95)) / 2)), lo = lim(bl, de, -1), hi = lim(br, dr, 1), mid = (tx - CX) * .22 + (ex - EX) * .22 + lx, ox = lo < hi ? clamp(mid, lo, hi) : (lo + hi) / 2;
      const lf = bend(bl, de, -1, ox, ty0, zt), rt = bend(br, dr, 1, ox, ty0, zt), at2 = u => u < .5 ? lf(1 - u * 2) : rt(u * 2 - 1);
      for (let j = 0; j <= N; j++) { const u = j / N; P.set(...at2(Math.max(0, u - .004))); Q.set(...at2(Math.min(1, u + .004))); tan.subVectors(Q, P).normalize(); P.set(...at2(u)); up.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize(); sd2.crossVectors(tan, up);
        for (let i = 0; i < 12; i++) { const h = HEX[i], o = (j * 12 + i) * 3; for (let k = 0; k < 3; k++) { const a = sd2.getComponent(k), b = up.getComponent(k); bp[o + k] = P.getComponent(k) + (a * h[0] + b * h[1]) * Z; bn[o + k] = a * h[2] + b * h[3]; } } }
      bg.attributes.position.needsUpdate = bg.attributes.normal.needsUpdate = true; seat(tip, ...br, dr); seat(end, ...bl, de); tip.scale.setScalar(Z); end.scale.setScalar(Z); logo.position.set(ox, ty0, zt + R * Z + 1);
      U.f.value = f > .001 ? f : -1; U.o.value = old; U.s.value = +(ph === 'write'); U.e.value.set(E.x, E.y, E.p * (ph === 'wipe' || ph === 'hand' || ph === 'still' ? 1 : .4));
      D.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(0, 0, o.a); const m = o.l > 0 ? o.s * clamp(o.l * 3) : 0; O.scale.set(m * (.8 + i % 3 * .3), m * (.6 + i % 7 * .12), m); O.updateMatrix(); cr.setMatrixAt(i, O.matrix); }); cr.instanceMatrix.needsUpdate = true;
    }

    // 손가락을 대면 지우개가 따라와 문지른 곳이 지워진다. 톡 치면 한 번에 싹 지운다. 빈 종이를 치면 얼른 또 쓴다
    const ac = new AbortController(), on = (k, fn) => hero.addEventListener(k, fn, { signal: ac.signal }); let k = 1, was, X = 0, Y = 0;
    const aim = ev => { const r = c.getBoundingClientRect(), x = (ev.clientX - r.left - X) / k, y = (Y - ev.clientY + r.top) / k - BASE; hand = { x: clamp(x, -138, 128), y: clamp(y, -78, 104) }; return Math.abs(x) < 170 && Math.abs(y) < 110; };
    on('pointerdown', ev => { if (ev.target.closest('a,button')) return; down = { x: ev.clientX, y: ev.clientY, m: 0 }; hop.v += 8; navigator.vibrate?.(12); if (ph === 'rest') { rush = 2.2; go('write'); } else { aim(ev); go('hand'); } });
    on('pointermove', ev => { if (!down) { if (ev.pointerType !== 'mouse' || calm) return; const over = aim(ev); if (over && ph !== 'hand' && left().length) go('hand'); if (over) idle = 0; return; } down.m += Math.hypot(ev.clientX - down.x, ev.clientY - down.y); lean.v += clamp(ev.clientX - down.x, -40, 40) * 9; down.x = ev.clientX; down.y = ev.clientY; if (ph === 'hand') aim(ev); });
    const off = () => { if (!down && ph !== 'hand') return; if (ph === 'hand') { rush = down?.m < 8 ? 1.7 : 1.3; go('wipe'); } down = null; }; on('pointerup', off); on('pointercancel', off); on('pointerleave', off);
    clean(); live(0);
    return { warm: true, draw(t, dt) {
      const r = at(); if (r !== was) { was = r; const cw = c.clientWidth, ch = c.clientHeight, m = r.tall ? { x: 8, y: r.y, w: cw - 16, h: r.h } : r.side || { x: cw * .4, y: r.y, w: cw * .58, h: r.h }; k = Math.min(m.w / 376, m.h / (r.tall ? 404 : 450)); X = m.x + m.w / 2 - 13 * k; Y = m.y + m.h / 2 - 6 * k; Object.assign(cam, { left: -X / k / 100, right: (cw - X) / k / 100, top: Y / k / 100, bottom: -(ch - Y) / k / 100 }); cam.updateProjectionMatrix(); }
      // 용수철이 튀지 않게 잘게 나눠 나아간다
      for (let n = Math.ceil(dt / .012), h = dt / n; n-- > 0;) { hop.go(0, h); lean.go(0, h); live(h); }
      pose(); T.draw(); }, free() { ac.abort(); T.free(); } };
  } };
