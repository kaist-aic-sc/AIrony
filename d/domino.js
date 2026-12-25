import { THREE, stage, paper, fillText, canvasTex, ptr, room } from '../lib.js';
// 도미노 서른 개에 한 글자씩. 둥근 배지처럼 뒤쪽 호와 앞쪽 호가 각각 왼쪽에서 오른쪽으로 읽힌다(뒤쪽 호는 넘어지는 방향과 반대라 거꾸로 적는다).
const S = 'AI SOLUTIONS·' + [...'AI-MADE PROBLEMS'].reverse().join('') + '·', N = S.length;
export default { id: 'domino', eye: .6, still: 4.5, tone: '화이트', name: '도미노', idea: '끝없이 넘어지는 원형 도미노', light: 1,
  css: `background:#e9e7e3;color:#111`, cls: 'lt',
  sub: `h1{font:900 var(--name,58px)/.8 Archivo;font-stretch:88%;letter-spacing:-.055em}`,
  make(c, el) {
    const at0 = room(el), tx = el.querySelector('.hero .t'), T = stage(c, { bg: '#e9e7e3', env: .8, fov: 24 }), A = Math.PI * 2 / N, R = 5, w = 1.55, h = 2, d = .22, b = .035, roughness = .55, ink = '#1b1a18', D = [], face = {};
    // 몸통. 모서리 깎인 면만 밝게 칠해, 겹쳐 누워도 한 장씩 갈라져 보인다
    const o = new THREE.Shape(), X = w / 2 - b - .12, Y = h / 2 - b - .12; [[X, Y], [-X, Y], [-X, -Y], [X, -Y]].forEach(([x, y], i) => o.absarc(x, y, .12, i * Math.PI / 2, (i + 1) * Math.PI / 2));
    const g = new THREE.ExtrudeGeometry(o, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 3 }), n = g.attributes.normal, col = [ink, '#a29b8f', '#1f1d1b'].map(k => new THREE.Color(k)), rgb = [];
    for (let i = 0; i < n.count; i++) { const z = Math.abs(n.getZ(i)); rgb.push(...col[z > .99 ? 0 : z > .5 ? 1 : 2].toArray()); } g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); g.translate(0, h / 2, b - d);
    const body = T.mat({ vertexColors: true, roughness, shadowSide: THREE.FrontSide }), P = new THREE.PlaneGeometry(.78, 1.272);
    for (const s of new Set(S)) if (s !== ' ') face[s] = T.mat({ roughness, map: canvasTex(paper(184, 300, x => { if (s === '·') { x.beginPath(); x.arc(92, 150, 34, 0, 7); x.fill(); } else if (s === '-') x.fillRect(38, 130, 108, 40); else { const W = s === 'I' ? 68 : 164; fillText(x, s, '850 extra-condensed $px Archivo', 92 - W / 2, 15, W, 270); } }, ink, '#f4f1ea')) });
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(g, body), a = (i - 5.5) * A; m.position.set(Math.sin(a) * R, -.03, Math.cos(a) * R); m.rotation.set(0, a + Math.PI / 2, 0, 'YXZ'); m.castShadow = m.receiveShadow = true; T.S.add(m); D.push(m);
      // 등에는 누웠을 때, 배에는 섰을 때 바로 읽히는 방향으로 글자를 붙인다. 글자를 먼저 그려 가려질 몸통은 칠하지 않는다
      if (face[S[i]]) for (const [y, z, ry, rz] of [[1.53, -d - .003, Math.PI, i < 12 ? Math.PI / 2 : -Math.PI / 2], [1.49, .003, 0, 0]]) { const p = new THREE.Mesh(P, face[S[i]]); p.position.set(0, y, z); p.rotation.set(0, ry, rz); if (!ry) p.scale.set(1.2, .7, 1); p.receiveShadow = true; p.renderOrder = -1; m.add(p); } }
    const F = new THREE.Mesh(new THREE.RingGeometry(2.4, 8.4, 40), new THREE.ShadowMaterial({ opacity: .34 })); F.rotation.x = -Math.PI / 2; F.receiveShadow = true; T.S.add(F);
    T.sun(4.5, 8, 4, 2.6, 6.4).shadow.mapSize.set(1024, 1024); T.S.add(new THREE.AmbientLight('#fff', 1.4)); T.cam.near = 4;
    // 앞 도미노가 a 만큼 기울었을 때 뒤 도미노가 그 등에 기대는 각도. 간격이 가장 좁은 안쪽 모서리가 먼저 닿는다
    const gap = (R - w / 2) * Math.sin(A), lean = a => { const x = Math.cos(A) * Math.cos(a), y = Math.sin(a); return Math.atan2(y, x) + Math.asin((gap * Math.cos(a) - d - .01) / h / Math.hypot(x, y)); }, hit = lean(0); let was;
    return { draw(t) { const r = at0(), q = r.tall, z = q || r.side && r.side.h > r.side.w, k = 6.2 + t * 3.75, L = Math.floor(k), u = k - L; let a = hit * (.75 + .25 * u) * u;
      // 물결 앞머리(L)부터 뒤로 가며 차례로 기대고, 스물네 개 뒤에서는 다시 일어선다
      for (let j = 0; j < N; j++) { const s = Math.max(0, j + u - 24) * 1.1; D[((L - j) % N + N) % N].rotation.x = a * Math.exp(-s) * (Math.cos(s) + Math.sin(s)); a = lean(a); }
      // 가로 화면에서는 글 오른쪽의 빈 자리에 맞춘다
      if (r !== was) { was = r; const l = q ? 0 : tx.offsetLeft, x = q ? 0 : l + tx.offsetWidth + (r.side ? r.w * .016 : 0); T.cam.zoom = 18 / T.frame({ x, y: r.y, w: r.w - x - l, h: r.h }, 13.4, z ? 12.2 : 9.75, .94); T.cam.updateProjectionMatrix(); }
      const y = z ? -.57 : -.32; T.cam.position.setFromSphericalCoords(18, (z ? .52 : .84) + ptr.sy * .04, .1 + ptr.sx * .1 + Math.sin(t * .3) * .05).y += y; T.cam.lookAt(0, y, 0); T.draw(); }, free: T.free };
  } };
