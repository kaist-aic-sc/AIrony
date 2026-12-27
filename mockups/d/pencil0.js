import { THREE, stage, room, clamp, ease, canvasTex, aiText, paper, NOISE } from '../lib.js';
// 휘어진 연필 한 자루가 오른쪽 심으로 '문제'를 쓰고, 왼쪽 지우개로 바로 지운다. 단위는 휴대폰의 CSS 픽셀, 종이는 z=0.
const R = 36, LEAD = 34, CONE = 88, W = 204, H = 118, PEN = 15.5, BASE = -107, CX = 114, EX = -117, TOP = 139;
const YEL = '#ffc20a', INK = '#17171a', SEC = 4.2; // SEC: '문제' 한 번을 쓰는 시간

// 글씨의 획. 왼쪽 위가 (0,0), 오른쪽 아래가 (1,1)
const MUN = [[[.14, .03], [.15, .36]], [[.14, .04], [.87, .03], [.86, .36]], [[.15, .36], [.86, .355]], [[0, .56], [1, .55]], [[.52, .56], [.52, .75]], [[.16, .73], [.16, .975], [.9, .965]]];
const JE = [[[.0, .13], [.5, .12]], [[.27, .13], [.24, .42], [.15, .67], [0, .87]], [[.24, .46], [.36, .66], [.52, .82]], [[.5, .43], [.7, .43]], [[.71, .05], [.71, .93]], [[1, 0], [1, 1]]];
const word = [...MUN.map(s => s.map(([x, y]) => [13 + x * 73, (.5 - y) * H])), ...JE.map(s => s.map(([x, y]) => [112 + x * 80, (.5 - y) * H]))];
// 획과 획 사이의 헛걸음까지 이어 붙인 심의 길. 시각은 0~1
const road = (() => { const o = []; let t = 0; const put = (p, pen) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const d = pen ? l.at(-1) + 26 : l.at(-1) * .5 + 14; o.push({ p, l, pen, a: t, b: t += d }); };
  word.forEach((s, i) => { put(s, 1); const n = word[i + 1] ?? word[0].map(([x, y]) => [x + W, y]); put([s.at(-1), n[0]], 0); }); for (const q of o) { q.a /= t; q.b /= t; } return o; })();
const along = (q, u) => { u = u * .5 + u * u * (3 - 2 * u) * .5; const s = u * q.l.at(-1); let i = 1; while (i < q.l.length - 1 && q.l[i] < s) i++; const v = (s - q.l[i - 1]) / (q.l[i] - q.l[i - 1]), a = q.p[i - 1], b = q.p[i]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
const nib = f => { const q = road.find(q => f < q.b) ?? road.at(-1), u = clamp((f - q.a) / (q.b - q.a)); return [...along(q, u), q.pen ? 0 : Math.sin(u * Math.PI)]; };

// 화면이 심을 따라가는 만큼. 글자 안에서 심이 오가는 폭을 부드럽게 눌러 다리가 화면 밖으로 나가지 않게 한다
const follow = (() => { const n = 240, a = [...Array(n).keys()].map(i => nib(i / n)[0] - W * i / n), o = a.map((_, i) => { let s = 0, m = 0; for (let j = -40; j <= 40; j++) { const g = 1 + Math.cos(j / 41 * Math.PI); s += a[(i + j + n) % n] * g; m += g; } return s / m; });
  return w => { const f = (w - Math.floor(w)) * n, i = f | 0; return W * w + o[i] + (o[(i + 1) % n] - o[i]) * (f - i); }; })();

// 육각 단면: 모서리를 살짝 죽인 열두 점과 그 자리의 법선 [x, z, nx, nz]
const HEX = (() => { const c = [[1, 0], [.64, .82], [-.64, .82], [-1, 0], [-.64, -.82], [.64, -.82]].map(p => p.map(v => v * R)), o = [], nor = (a, b) => { const x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z); return [x / l, z / l]; };
  c.forEach((p, i) => { const a = c[(i + 5) % 6], b = c[(i + 1) % 6], k = .09; o.push([p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k, ...nor(a, p)], [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k, ...nor(p, b)]); }); return o; })();
const hexAt = a => { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 12; i++) { const p = HEX[i], q = HEX[(i + 1) % 12], ex = q[0] - p[0], ez = q[1] - p[1], d = c * ez - s * ex, r = (p[0] * ez - p[1] * ex) / d, u = (c * p[1] - s * p[0]) / -d; if (d && r > 0 && u >= -1e-6 && u <= 1 + 1e-6) return { r, n: [p[2] + (q[2] - p[2]) * u, p[3] + (q[3] - p[3]) * u] }; } return { r: R, n: [c, s] }; };
const coneR = s => s > CONE - 5 ? 4.6 * Math.sqrt(Math.max(0, 1 - ((s - CONE + 5) / 5) ** 2)) : R * 1.03 + (4.6 - R * 1.03) * (s / (CONE - 5));

// 깎은 자리. 원뿔이 육각 기둥을 파고든 만큼만 나무가 드러나, 칠의 경계가 저절로 물결이 된다. 축은 +y
function tipMesh(T) {
  const A = 80, S = 44, pos = [], nor = [], uv = [], ix = [], k = 37 / CONE, kl = Math.hypot(1, k);
  for (let j = 0; j <= S; j++) { const s = j < S - 8 ? j / (S - 8) * (CONE - 5) : CONE - 5 + 5 * Math.sin((j - S + 8) / 8 * Math.PI / 2), rc = coneR(s);
    for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, h = hexAt(a), c = Math.cos(a), z = Math.sin(a), wood = rc < h.r, r = Math.min(rc, h.r) - .25; pos.push(c * r, s, z * r); wood ? nor.push(c / kl, k / kl, z / kl) : nor.push(h.n[0], 0, h.n[1]); uv.push(i / A, s / CONE); } }
  for (let j = 0; j < S; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const map = canvasTex(paper(1024, 512, (x, w, h) => {
    const Y = s => h - s / CONE * h, cut = i => { let r = 0; for (let j = -8; j <= 8; j++) r += hexAt((i + j * 2.5) / w * Math.PI * 2).r / 17; return (R * 1.03 - r) / (R * 1.03 - 4.6) * (CONE - 5); };
    x.fillStyle = '#f3c98f'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= w; i++) x.lineTo(i, Y(cut(i))); x.lineTo(w, 0); x.fill();
    for (let i = 0; i < 150; i++) { const X = (i * 61.8) % w; x.fillStyle = `rgba(150,88,30,${.05 + (i % 5) * .025})`; x.fillRect(X, 0, 1 + i % 4, Y(cut(X))); }
    x.fillStyle = '#26262b'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= w; i += 4) x.lineTo(i, Y(CONE - LEAD + 1.6 * Math.sin(i / w * Math.PI * 14) + 1.2 * Math.sin(i / w * Math.PI * 6))); x.lineTo(w, 0); x.fill();
  }, YEL));
  return new THREE.Mesh(g, T.mat({ map, roughness: .5 }));
}

export default { id: 'pencil0', still: 1.5, play: 3, tone: '화이트', name: '쓰면서 지우는 연필', idea: '심으로 문제를 쓰는 동안 반대쪽 지우개로 바로 지우는 연필', light: 1, css: `background:#f4f3ef;color:#17171a`, cls: '', sub: `touch-action:pan-y;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const at = room(el), hero = el.querySelector('.hero'), T = stage(c, { bg: '#f4f3ef', env: .55, ortho: true }), { S, cam } = T, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
    T.R.toneMapping = THREE.NoToneMapping; T.R.shadowMap.type = THREE.VSMShadowMap; G.scale.setScalar(.01); S.add(G); cam.position.z = 10;
    const sun = T.sun(-3.2, 4.2, 7.5, 2.1, 2.9); sun.shadow.mapSize.set(512, 512); sun.shadow.radius = 5.5; sun.shadow.blurSamples = 8; Object.assign(sun.shadow.camera, { near: 5.5, far: 13 }); sun.shadow.bias = -.002; S.add(new THREE.HemisphereLight('#fff', '#ffe9c4', 1.15));
    const add = (g, m, p = G) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
    const floor = add(new THREE.PlaneGeometry(3000, 2000), new THREE.ShadowMaterial({ color: '#2b2418', opacity: .23 })); floor.castShadow = false; floor.receiveShadow = true; floor.renderOrder = 2; floor.customDepthMaterial = new THREE.MeshDepthMaterial({ colorWrite: false, depthWrite: false });
    // 그림자 깊이에는 종이 대신 조금 낮은 판을 넣는다. 종이를 그대로 넣으면 사파리와 파이어폭스에서 종이에 점선이 생긴다
    add(new THREE.PlaneGeometry(3000, 2000), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })).position.z = -14;

    // 글씨: 획 무늬와, 그 자리가 언제 써지는지를 적은 무늬를 함께 본다
    const TW = 1020, TH = 750, q = TW / W, hh = TH / q, ink = canvasTex(paper(TW, TH, x => { x.lineCap = x.lineJoin = 'round'; for (let i = 0; i < 6; i++) { x.strokeStyle = `rgb(${[1, 1, 1].map(() => (i + 1) * 42)})`; x.lineWidth = (PEN + 5 - i * 2.4) * q; for (const s of word) { x.beginPath(); for (const [a, b] of s) x.lineTo(a * q, TH / 2 - b * q); x.stroke(); } } }), 1); ink.generateMipmaps = false; ink.minFilter = THREE.LinearFilter;
    const when = new Float32Array(2 * W * 300).fill(9); for (const r of road) if (r.pen) for (let i = 0, n = Math.ceil(r.l.at(-1)); i <= n; i++) { const [a, b] = along(r, i / n), X = a * 2, Y = b * 2 + 150, m = PEN + .4, v = r.a + (r.b - r.a) * i / n; for (let y = Math.max(0, Y - m | 0); y < Math.min(300, Y + m); y++) for (let k = Math.max(0, X - m | 0); k < Math.min(2 * W, X + m); k++) if ((k - X) ** 2 + (y - Y) ** 2 < m * m && when[y * 2 * W + k] > v) when[y * 2 * W + k] = v; }
    const wt = new THREE.DataTexture(when, 2 * W, 300, THREE.RedFormat, THREE.FloatType); wt.needsUpdate = true;
    const U = { ink: { value: ink }, wt: { value: wt }, f: { value: 0 }, o: { value: 0 }, k: { value: -99 }, e: { value: EX }, s: { value: 0 } };
    const text = add(new THREE.PlaneGeometry(460, hh), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform sampler2D ink,wt;uniform float f,o,k,e,s;${NOISE}
float at(vec2 b){vec2 r=p+b;float q=(r.x-${CX}.+o)/${W}.,c=floor(q);vec2 u=vec2(q-c,r.y/${hh.toFixed(2)}+.5);return texture2D(ink,u).r*(c<k-.5||c>0.?0.:c<0.?1.:step(texture2D(wt,u).r,f));}
void main(){vec2 g=vec2(p.x+s,p.y);float d=p.x-e,a=at(vec2(0)),w=n(vec2(g.x*.21,g.y*.035))*.7+n(g*vec2(.5,.08))*.3,z=1.-smoothstep(18.,78.,d);
float gr=n(g*1.9)*.6+n(g*vec2(.7,.9)+9.)*.4;a=smoothstep(.43,.6,a+(gr-.5)*.3)*mix(.97,.74,smoothstep(.5,.85,gr))*smoothstep(8.,46.,d+(w-.5)*64.);
float m=0.;if(z>0.)for(int i=-3;i<4;i++)m+=at(vec2(float(i),(float(i)+w*2.-1.)*9.));a=max(a,m*.143*z*smoothstep(-26.,20.,d)*(.12+.42*w)*(1.-smoothstep(62.,78.,abs(p.y))));
gl_FragColor=vec4(vec3(.018,.018,.022),a);
#include <colorspace_fragment>
}` })); text.castShadow = false; text.position.set(0, BASE, .5); text.renderOrder = 1;

    // 몸통: 매 프레임 휜 길을 따라 육각 단면을 다시 세운다
    const N = 72, bp = new Float32Array((N + 1) * 36), bn = new Float32Array((N + 1) * 36), ix = []; for (let j = 0; j < N; j++) for (let i = 0; i < 12; i++) { const a = j * 12 + i, b = j * 12 + (i + 1) % 12; ix.push(a, a + 12, b, b, a + 12, b + 12); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(bn, 3)); bg.setIndex(ix);
    const pen = new THREE.Group(); G.add(pen); const body = add(bg, T.mat({ color: YEL, roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), pen); body.frustumCulled = false;
    const tip = tipMesh(T); tip.castShadow = true; pen.add(tip);
    const turn = (p, m) => add(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 64), m, pen), end = new THREE.Group(); pen.add(end);
    const prof = [[35, -3], [37, -2], [37, 4]]; for (const y of [7, 13, 24, 30]) prof.push([37, y - 2.4], [34.6, y - 1], [34.6, y + 1], [37, y + 2.4]); prof.push([37, 35], [35, 37], [31, 37]);
    end.add(turn(prof, T.mat({ color: '#c3c7cd', metalness: .85, roughness: .3, envMapIntensity: 1.2 })), turn([[33, 34], [33.5, 40], [33.5, 66], [32, 72], [28, 77], [21, 80], [0, 81]], T.mat({ color: '#ff7f9c', roughness: .85, envMapIntensity: .3 })));
    const logo = add(new THREE.PlaneGeometry(78, 41.5), new THREE.MeshBasicMaterial({ color: INK, transparent: true, alphaMap: canvasTex(paper(640, 344, x => aiText(x, 4, 4, 632, 336, { stretch: true }))) }), pen); logo.castShadow = false;

    // 지우개 가루
    let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, M = 130, D = [], cr = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.5, 5, 2, 6), T.mat({ roughness: .9, envMapIntensity: .3 }), M), O = new THREE.Object3D(); cr.castShadow = true; cr.frustumCulled = false; G.add(cr);
    for (let i = 0; i < M; i++) { D.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, w: 0, s: 0, l: 0 }); cr.setColorAt(i, new THREE.Color(['#ff8fa9', '#ee7f98', '#d98c9c', '#ff9db3', '#8d7f84'][i % 5])); }
    let di = 0; const puff = (n, x, y, v) => { while (n-- > 0) { const o = D[di = (di + 1) % M], a = rnd() * 6.283, k = v * (.35 + rnd() * .9); Object.assign(o, { x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 18, z: 4, vx: Math.cos(a) * k - v * .25, vy: Math.sin(a) * k * .8, vz: 60 + rnd() * v * .8, a, w: (rnd() - .5) * 16, s: .55 + rnd() * .85, m: -190 + rnd() * 34, l: 2.6 + rnd() * 2 }); } };

    // 흔들리는 고무 느낌: 누르면 힘을 받고 제자리로 돌아온다
    const sp = (k, d) => ({ x: 0, v: 0, go(to, dt) { this.v += ((to - this.x) * k - this.v * d) * dt; return this.x += this.v * dt; } }), hop = sp(320, 13), lean = sp(150, 11), lift = sp(90, 14);
    let w = 1.88, w0 = -99, fresh = true, flow = 0, e = EX, rub = 0, wipe = 9, pend = 0, fast = 0, acc = 0, down = null;
    const curve = (a, b, c2, d, u) => { const v = 1 - u; return [0, 1, 2].map(i => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c2[i] + u * u * u * d[i]); };
    const P = V(), Q = V(), tan = V(), up = V(), sd2 = V(), mtx = new THREE.Matrix4();
    const seat = (o, x, y, z, dir) => { tan.set(...dir); up.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize(); sd2.crossVectors(tan, up); o.quaternion.setFromRotationMatrix(mtx.makeBasis(sd2, tan, up)); o.position.set(x, y, z); };
    const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

    function live(dt) {
      wipe += dt; const busy = wipe < .72, extra = busy ? 0 : pend * (1 - Math.exp(-dt * 14)); pend -= extra; fast += (extra / dt / W - fast) * Math.min(1, dt * 12);
      const boost = wipe < 2.2 ? 2.6 * (1 - ease((wipe - 1.3) / .9)) : 0, dw = busy ? 0 : dt / SEC * (1 + boost) * (1.12 - .5 * Math.cos((w + .05) * Math.PI * 2)) + extra / W; const df = follow(w + dw) - follow(w); w += dw; flow += df; e -= df;
      rub += dt * (15 + Math.min(fast, 3) * 9 + (busy ? 14 : 0));
      const sweep = ease(wipe / .3) - ease((wipe - .38) / .42), ex = EX + 3 * Math.sin(rub * .37) + sweep * 186, ey = BASE + 4 + Math.sin(rub) * (30 + 10 * sweep);
      if (busy && !fresh && wipe > .4) { fresh = true; w = w0 = Math.ceil(w); e = EX; } // 다 지웠으니 새 글자부터 다시 쓴다
      e = Math.max(e, fresh ? ex - 60 * sweep : ex + 58 * sweep);
      acc += dt * (16 + Math.min(fast, 4) * 110); while (acc > 1) { acc--; puff(1, ex - 6, ey - 34, 70 + Math.min(fast, 4) * 60); }
      if (busy && sweep > .05) puff(2, ex, ey - 30, 240);
      for (const o of D) if (o.l > 0) { o.l -= dt; o.vz -= 900 * dt; o.z += o.vz * dt; if (o.z < 2) { o.z = 2; o.vz *= -.3; const k = Math.exp(-dt * 9); o.vx *= k; o.vy *= k; o.w *= k; } o.x += o.vx * dt - df; o.y += o.vy * dt; o.a += o.w * dt; if (o.x < -205) o.l = Math.min(o.l, .3); if (o.y < o.m) { o.y = o.m; o.vy = 0; } }
      return { ex, ey, sweep };
    }
    function pose({ ex, ey, sweep }) {
      const f = w - Math.floor(w), off = follow(f), [nx, ny, nz] = nib(f), hx = hop.x, lx = 24 * Math.tanh(lean.x / 24), up1 = lift.x;
      const tx = CX + nx - off + 8 * up1, ty = BASE + ny - 5 + 5 * nz + 46 * up1, oy = (ny * .16) + hx * 10 - 3, ox = (tx - CX) * .14 + lx + sweep * 16, zt = 62 + 46 * Math.max(0, hx);
      const dr = unit((tx - ox - 108) * .0062 - .05, -1, -.36), de = unit((ex - ox + 112) * .0034 + .03, -1, -.05);
      const br = [tx - dr[0] * CONE, ty - dr[1] * CONE, 4 - dr[2] * CONE + nz * 5 + 24 * up1], bl = [ex - de[0] * 74, ey - de[1] * 74, 36 - de[2] * 74 + 10 * Math.max(0, hx)];
      const ty0 = TOP + oy, L0 = [ox - 38, ty0, zt], R0 = [ox + 38, ty0, zt], hr = 26 + .42 * (ty0 - br[1]), hl = 26 + .42 * (ty0 - bl[1]);
      const at2 = u => u < .46 ? curve(bl, bl.map((v, i) => v - de[i] * hl), [L0[0] - 54 - 24 * sweep, ty0, zt], L0, u / .46) : u > .54 ? curve(R0, [R0[0] + 54, ty0, zt], br.map((v, i) => v - dr[i] * hr), br, (u - .54) / .46) : L0.map((v, i) => v + (R0[i] - v) * (u - .46) / .08);
      for (let j = 0; j <= N; j++) { const u = j / N; P.set(...at2(Math.max(0, u - .004))); Q.set(...at2(Math.min(1, u + .004))); tan.subVectors(Q, P).normalize(); P.set(...at2(u)); up.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize(); sd2.crossVectors(tan, up);
        for (let i = 0; i < 12; i++) { const h = HEX[i], o = (j * 12 + i) * 3; for (let k = 0; k < 3; k++) { const a = sd2.getComponent(k), b = up.getComponent(k); bp[o + k] = P.getComponent(k) + a * h[0] + b * h[1]; bn[o + k] = a * h[2] + b * h[3]; } } }
      bg.attributes.position.needsUpdate = bg.attributes.normal.needsUpdate = true; seat(tip, ...br, dr); seat(end, ...bl, de); logo.position.set(ox, ty0, zt + R * .82 + .6);
      U.f.value = fresh && wipe < .72 ? -1 : f; U.o.value = off; U.k.value = w0 - Math.floor(w); U.e.value = e; U.s.value = flow % 4000;
      D.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(0, 0, o.a); const m = o.l > 0 ? o.s * clamp(o.l * 3) : 0; O.scale.set(m * (.8 + i % 3 * .3), m * (.6 + i % 7 * .12), m); O.updateMatrix(); cr.setMatrixAt(i, O.matrix); }); cr.instanceMatrix.needsUpdate = true;
    }

    // 톡 치면 통 튀며 싹 지우고, 가로로 끌면 그만큼 빨리 쓰고 지운다
    const ac = new AbortController(), on = (k, fn) => hero.addEventListener(k, fn, { signal: ac.signal });
    on('pointerdown', ev => { if (ev.target.closest('a,button')) return; down = { x: ev.clientX, y: ev.clientY, m: 0 }; hop.v += 13; navigator.vibrate?.(15); });
    on('pointermove', ev => { if (!down) return; const dx = ev.clientX - down.x; down.x = ev.clientX; down.m += Math.abs(dx); if (down.m > 6) { pend = Math.min(pend + Math.abs(dx) * 2.4 / k, 900); lean.v += clamp(dx, -40, 40) * 15; } });
    on('pointerup', () => { if (down && down.m <= 6 && wipe > .85) { wipe = 0; fresh = false; hop.v += 9; puff(26, EX, BASE - 20, 260); } down = null; }); on('pointercancel', () => { down = null; });
    let k = 1, was, last; for (let i = 0; i < 90; i++) last = live(1 / 30); w = 1.88; e = EX;
    return { warm: true, draw(t, dt) {
      const r = at(); if (r !== was) { was = r; const cw = c.clientWidth, ch = c.clientHeight, m = r.tall ? r : r.side || { x: cw * .4, y: r.y, w: cw * .58, h: r.h }; k = Math.min(m.w / 344, m.h / 376); const X = m.x + m.w / 2, Y = m.y + m.h / 2 - 5; Object.assign(cam, { left: -X / k / 100, right: (cw - X) / k / 100, top: Y / k / 100, bottom: -(ch - Y) / k / 100 }); cam.updateProjectionMatrix(); }
      // 용수철이 튀지 않게 잘게 나눠 나아간다
      for (let n = Math.ceil(dt / .012), h = dt / n; n-- > 0;) { hop.go(0, h); lean.go(0, h); lift.go(wipe < .6 ? 1 : 0, h); last = live(h); }
      pose(last); T.draw(); }, free() { ac.abort(); T.free(); } };
  } };
