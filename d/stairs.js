import { THREE, stage, ptr, room } from '../lib.js';
// 펜로즈 계단: 정사영에서만 이어져 보인다. 공은 영원히 올라간다.
export default { id: 'stairs', eye: .36, tone: '화이트', name: '끝없는 계단', idea: '계속 올라가도 제자리로 돌아오는 계단', light: 1,
  css: `background:#f2b705;color:#17130a`, cls: 'lb',
  sub: `h1{font:400 var(--name,54px)/.85 "Gasoek One","Black Han Sans";letter-spacing:0}h1 i{--c:.78em;--w:.27em;margin:0 .05em 0 .035em}`,
  make(c, el) {
    const at0 = room(el), T = stage(c, { bg: '#f2b705', ortho: true }), cells = []; T.R.toneMapping = THREE.NoToneMapping;
    const runs = [[1, 0, 5], [0, 1, 5], [-1, 0, 2], [0, -1, 2]], N = 14, h = 3 / N; let x = 0, y = 0, i = 0;
    // 화면에서 x+1,z+1 이동이 높이 1과 상쇄되도록 하는 등각 투영
    for (const [a, b, n] of runs) for (let k = 0; k < n; k++) { cells.push([x, y, i++ * h]); x += a; y += b; }
    const [top, L, Rr] = ['#fff8e2', '#17130a', '#cf3a1d'].map(color => new THREE.MeshBasicMaterial({ color })), G = new THREE.Group(), put = (m, w, h, x, y, z, rx, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); G.add(p); };
    // 디딤판마다 검은 테두리를 남겨 칸이 구분되게 한다. 벽은 옆 칸보다 높은 부분만 그린다. 가려진 벽까지 그리면 칸 사이에 실금이 비친다
    const H = 16, up = (a, b, z) => { const q = cells.find(k => k[0] === a && k[1] === b); return q ? z - q[2] : H; };
    for (const [a, b, z] of cells) { const r = up(a + 1, b, z), l = up(a, b + 1, z); put(L, 1.004, 1.004, a, z, b, -Math.PI / 2, 0); put(top, .94, .94, a, z + .004, b, -Math.PI / 2, 0); if (r > 0) put(Rr, 1.004, r, a + .5, z - r / 2, b, 0, Math.PI / 2); if (l > 0) put(L, 1.004, l, a, z - l / 2, b + .5, 0, 0); } T.S.add(G);
    const balls = [], sh = []; for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.27, 40, 24), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;void main(){float d=dot(normalize(n),normalize(vec3(-.5,.75,.6)));vec3 c=mix(vec3(.4,.075,.03),vec3(.88,.235,.1),smoothstep(-.32,-.28,d));c=mix(c,vec3(1.,.965,.85),smoothstep(.93,.94,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); const s = new THREE.Mesh(new THREE.CircleGeometry(.25, 32), new THREE.MeshBasicMaterial({ color: '#17130a', transparent: true, opacity: .55 })); s.rotation.x = -Math.PI / 2; T.S.add(b, s); balls.push(b); sh.push(s); }
    T.R.localClippingEnabled = true;
    return { draw(t) { const w = c.clientWidth, H2 = c.clientHeight, r0 = at0(), q = r0.tall, z = r0.side, u = z && Math.min(z.w / 6.5, z.h / 6), v = q ? 3.82 * H2 / w : z ? H2 / u / 2 : 4.1, a = w / H2; Object.assign(T.cam, { left: -v * a, right: v * a, top: v, bottom: -v, near: -60, far: 90 }); T.cam.updateProjectionMatrix();
      const cx = 2.6, cy = .3, cz = 2.6; T.cam.position.set(cx + 10, cy + 10, cz + 10); T.cam.lookAt(cx, cy, cz); const ox = q ? 1.06 : z ? 1.06 + (w / 2 - z.x - z.w / 2) / u : Math.max(-v * a * .3, 4.5 - v * a), oy = z ? z.y + (z.h - 5.2 * u) / 2 : r0.y + 16; T.cam.translateX(ox + ptr.sx * .1); T.cam.translateY(q || z ? 2.35 - v * (1 - 2 * oy / H2) : -.1);
      balls.forEach((b, k) => { const u = (t * .8 + k * N / 5) % N, j = Math.floor(u), f = u - j, A = cells[j], B = cells[(j + 1) % N], e = f < .22 ? 0 : f > .82 ? 1 : (f - .22) / .6, wr = j === N - 1; let [X, Y, Z] = A, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; if (wr) { dx = 0; dy = -1; dz = h; }
        X += dx * e; Y += dy * e; const jump = Math.sin(e * Math.PI) * .36, base = Z + (e > .5 ? dz : 0), sq = e === 0 ? 1 - .22 * Math.sin(f / .22 * Math.PI) : e === 1 ? 1 - .1 * Math.sin((f - .82) / .18 * Math.PI) : 1.05; b.scale.set(2 - sq, sq, 2 - sq); b.scale.x = b.scale.z = 1 + (1 - sq) * .6;
        const lift = 0; b.position.set(X + lift, Z + dz * e + jump + .27 * sq, Y + lift); sh[k].position.set(X, base + .012, Y); sh[k].scale.setScalar(1 - jump * .6); });
      T.draw(); }, free: T.free };
  } };
