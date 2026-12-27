import { THREE, stage, paper, fillText, canvasTex, ptr, room } from '../lib.js';
// 한 면뿐인 띠. s 를 0..4π 로 돌려 앞뒤를 한 번씩 덮으면 글자가 뒤집히지 않고 이어진다.
export default { id: 'mobius', tone: '다크', name: '뫼비우스', idea: '글자가 끝없이 이어지는 뫼비우스 띠',
  css: `background:#0e0d0c;color:#ece6da`, cls: 'lb',
  sub: `h1{font:850 var(--name,58px)/.8 Archivo;font-stretch:112%;letter-spacing:-.055em}`,
  make(c, el) {
    const at0 = room(el), T = stage(c, { bg: '#0e0d0c', env: .42, fov: 26 }), NS = 720, NV = 14, W = .4, th = .011;
    const P = (s, v, o) => { const a = s / 2, r = 1 + v * Math.cos(a); o.set(r * Math.cos(s), r * Math.sin(s), v * Math.sin(a)); return o; };
    const A = new THREE.Vector3(), B = A.clone(), D = A.clone(), N = A.clone(), pos = [], uv = [], ix = [];
    const at = (s, v) => { P(s, v, A); P(s + .01, v, B).sub(A); P(s, v + .01, D).sub(A); N.crossVectors(B, D).normalize(); return A.addScaledVector(N, th); };
    for (let i = 0; i <= NS; i++) for (let j = 0; j <= NV; j++) { const s = i / NS * Math.PI * 4, v = (j / NV * 2 - 1) * W; at(s, v); pos.push(A.x, A.y, A.z); uv.push(i / NS * 3, j / NV); }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const nrm = []; for (let i = 0; i <= NS; i++) for (let j = 0; j <= NV; j++) { at(i / NS * Math.PI * 4, (j / NV * 2 - 1) * W); nrm.push(N.x, N.y, N.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const ep = [], ei = []; for (let i = 0; i <= NS; i++) { const s = i / NS * Math.PI * 4; at(s, W); ep.push(A.x, A.y, A.z); at(s + Math.PI * 2, -W); ep.push(A.x, A.y, A.z); if (i < NS) { const a = i * 2; ei.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setIndex(ei); eg.computeVertexNormals();
    const k = paper(4096, 640, x => { let X = 130; for (const [s, L, n] of [['AI-MADE', 880, 170], ['PROBLEMS', 1075, 280], ['AI', 215, 170], ['SOLUTIONS', 1046, 0]]) { fillText(x, s, '850 semi-condensed $px Archivo', X, 116, L, 408); X += L + n; } }, '#ece5d8', '#12100e');
    const bump = paper(512, 512, x => { for (let i = 0; i < 9000; i++) { const v = 90 + Math.random() * 120 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 5, 1); } }, '#888');
    const m = canvasTex(k, 1), b = canvasTex(bump, 1); b.colorSpace = ''; b.repeat.set(14, 2);
    const G = new THREE.Group(), a = new THREE.Mesh(g, T.mat({ map: m, bumpMap: b, bumpScale: .5, roughness: .55, clearcoat: .35, clearcoatRoughness: .4 })), e = new THREE.Mesh(eg, T.mat({ color: '#cfc6b4', roughness: .7, side: 2 }));
    for (const o of [a, e]) { o.castShadow = o.receiveShadow = true; } G.add(a, e); const O = new THREE.Group(); O.add(G); T.S.add(O);
    T.sun(-3, 5, 4, 2.6, 1.8); const r = new THREE.DirectionalLight('#fff', .7); r.position.set(4, -1, 3); T.S.add(r);
    // 세로 화면에서는 띠가 잘리지 않게 통째로 넣고, 조금 세워서 빈 자리를 채운다
    return { draw(t) { const r = at0(), q = r.tall; m.offset.x = t * .05 + .12; G.rotation.z = .5 - t * .085; O.rotation.set((q ? -.84 : -1.02) + Math.sin(t * .13) * (q ? .1 : .16) - ptr.sy * .2, (q ? .12 : .26) + Math.sin(t * .1) * (q ? .12 : .2) + ptr.sx * .32, 0);
      if (q) T.cam.position.set(0, 0, T.frame(r, 2.78, 2.7, .91)); else if (r.side) T.cam.position.set(0, -.02, T.frame(r.side, 2.5, 2.36, 1)); else { T.cam.clearViewOffset(); T.cam.position.set(-.7, -.02, 5.35); } T.draw(); }, free: T.free };
  } };
