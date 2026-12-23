import { THREE, stage, ptr } from '../lib.js';
// 펜로즈 계단: 정사영에서만 이어져 보인다. 공은 영원히 올라간다.
export default { id: 'stairs', tone: '화이트', name: '끝없는 계단', idea: '계속 오르는데 제자리인 계단', light: 1,
  html: `<h1>AIrony</h1><p>오르고 또 올랐는데 제자리라면,<br>계단을 다시 설계할 때입니다.</p>`, css: `background:#f2b705;color:#17130a`, cls: 'lb',
  sub: `h1{font:400 clamp(50px,7.4vw,124px)/.85 "Gasoek One","Black Han Sans";letter-spacing:0}p{margin-top:20px;font-weight:700;font-size:clamp(16px,1.35vw,20px)}`,
  make(c) {
    const T = stage(c, { bg: '#f2b705', ortho: true }), cells = []; T.R.toneMapping = THREE.NoToneMapping;
    const runs = [[1, 0, 5], [0, 1, 5], [-1, 0, 2], [0, -1, 2]], N = 14, h = 3 / N; let x = 0, y = 0, i = 0;
    // 화면에서 x+1,z+1 이동이 높이 1과 상쇄되도록 하는 등각 투영
    for (const [a, b, n] of runs) for (let k = 0; k < n; k++) { cells.push([x, y, i++ * h]); x += a; y += b; }
    const top = new THREE.MeshBasicMaterial({ color: '#fff6da' }), L = new THREE.MeshBasicMaterial({ color: '#17130a' }), Rr = new THREE.MeshBasicMaterial({ color: '#c8371b' }), G = new THREE.Group();
    const H = 16; cells.forEach(([a, b, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, H, 1), [Rr, Rr, top, top, L, L]); m.position.set(a, z - H / 2, b); G.add(m); }); T.S.add(G);
    const balls = [], sh = []; for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.24, 40, 24), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;void main(){float d=dot(normalize(n),normalize(vec3(-.5,.75,.6)));vec3 c=mix(vec3(.09,.075,.04),vec3(.78,.215,.105),smoothstep(-.02,.02,d));c=mix(c,vec3(1.,.965,.85),smoothstep(.93,.94,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); const s = new THREE.Mesh(new THREE.CircleGeometry(.24, 32), new THREE.MeshBasicMaterial({ color: '#17130a', transparent: true, opacity: .85 })); s.rotation.x = -Math.PI / 2; T.S.add(b, s); balls.push(b); sh.push(s); }
    T.R.localClippingEnabled = true;
    return { draw(t) { const w = c.clientWidth, H2 = c.clientHeight, q = T.tall(), v = q ? 5.6 * H2 / w * .72 : 4.1, a = w / H2; Object.assign(T.cam, { left: -v * a, right: v * a, top: v, bottom: -v, near: -60, far: 90 }); T.cam.updateProjectionMatrix();
      const cx = 2.6, cy = .3, cz = 2.6; T.cam.position.set(cx + 10, cy + 10, cz + 10); T.cam.lookAt(cx, cy, cz); const ox = q ? 1.06 : Math.max(-v * a * .3, 4.5 - v * a); T.cam.translateX(ox + ptr.sx * .1); T.cam.translateY(q ? v * .16 : -.1);
      balls.forEach((b, k) => { const u = (t * .8 + k * 2) % N, j = Math.floor(u), f = u - j, A = cells[j], B = cells[(j + 1) % N], e = f < .22 ? 0 : f > .82 ? 1 : (f - .22) / .6, wr = j === N - 1; let [X, Y, Z] = A, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; if (wr) { dx = 0; dy = -1; dz = h; }
        X += dx * e; Y += dy * e; const jump = Math.sin(e * Math.PI) * .62, base = Z + (e > .5 ? dz : 0), sq = e === 0 ? 1 - .22 * Math.sin(f / .22 * Math.PI) : e === 1 ? 1 - .1 * Math.sin((f - .82) / .18 * Math.PI) : 1.05; b.scale.set(2 - sq, sq, 2 - sq); b.scale.x = b.scale.z = 1 + (1 - sq) * .6;
        const lift = 0; b.position.set(X + lift, Z + dz * e + jump + .24 * sq, Y + lift); sh[k].position.set(X, base + .012, Y); sh[k].scale.setScalar(1 - jump * .6); });
      T.draw(); }, free: T.free };
  } };
