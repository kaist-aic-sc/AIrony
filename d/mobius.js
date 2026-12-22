import { THREE, stage, paper, fillText, canvasTex, ptr } from '../lib.js';
// 한 면뿐인 띠. s 를 0..4π 로 돌려 앞뒤를 한 번씩 덮으면 글자가 뒤집히지 않고 이어진다.
export default { id: 'mobius', tone: '다크', name: '뫼비우스', idea: '문제와 답이 같은 면 위에 있는 띠',
  html: `<h1>AIrony</h1><p>따라가 보면 한 면입니다.<br>AI가 만든 문제와 AI로 푸는 답.</p>`,
  css: `background:#0e0d0c;color:#ece6da`, cls: 'lb',
  sub: `h1{font:850 clamp(60px,9vw,150px)/.8 Archivo;font-stretch:112%;letter-spacing:-.055em}p{margin-top:clamp(24px,3vw,44px);font-size:clamp(17px,1.4vw,21px);font-weight:500}`,
  make(c) {
    const T = stage(c, { bg: '#0e0d0c', env: .42, fov: 26 }), NS = 720, NV = 14, W = .4, th = .011;
    const P = (s, v, o) => { const a = s / 2, r = 1 + v * Math.cos(a); o.set(r * Math.cos(s), r * Math.sin(s), v * Math.sin(a)); return o; };
    const A = new THREE.Vector3(), B = A.clone(), D = A.clone(), N = A.clone(), pos = [], uv = [], ix = [];
    const at = (s, v) => { P(s, v, A); P(s + .01, v, B).sub(A); P(s, v + .01, D).sub(A); N.crossVectors(B, D).normalize(); return A.addScaledVector(N, th); };
    for (let i = 0; i <= NS; i++) for (let j = 0; j <= NV; j++) { const s = i / NS * Math.PI * 4, v = (j / NV * 2 - 1) * W; at(s, v); pos.push(A.x, A.y, A.z); uv.push(i / NS * 2, j / NV); }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const nrm = []; for (let i = 0; i <= NS; i++) for (let j = 0; j <= NV; j++) { at(i / NS * Math.PI * 4, (j / NV * 2 - 1) * W); nrm.push(N.x, N.y, N.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const ep = [], ei = []; for (let i = 0; i <= NS; i++) { const s = i / NS * Math.PI * 4; at(s, W); ep.push(A.x, A.y, A.z); at(s + Math.PI * 2, -W); ep.push(A.x, A.y, A.z); if (i < NS) { const a = i * 2; ei.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setIndex(ei); eg.computeVertexNormals();
    const k = paper(4096, 440, x => { const w = [['AI-MADE PROBLEMS', 2360], ['AI SOLUTIONS', 1500]]; let X = 60; for (const [s, L] of w) { fillText(x, s, '850 $px Archivo', X, 82, L, 276); X += L + 118; } }, '#ece5d8', '#12100e');
    const bump = paper(512, 512, x => { for (let i = 0; i < 9000; i++) { const v = 90 + Math.random() * 120 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 5, 1); } }, '#888');
    const m = canvasTex(k, 1), b = canvasTex(bump, 1); b.colorSpace = ''; b.repeat.set(14, 2);
    const G = new THREE.Group(), a = new THREE.Mesh(g, T.mat({ map: m, bumpMap: b, bumpScale: .5, roughness: .55, clearcoat: .35, clearcoatRoughness: .4 })), e = new THREE.Mesh(eg, T.mat({ color: '#cfc6b4', roughness: .7, side: 2 }));
    for (const o of [a, e]) { o.castShadow = o.receiveShadow = true; } G.add(a, e); const O = new THREE.Group(); O.add(G); T.S.add(O);
    T.sun(-3, 5, 4, 2.6, 1.8); const r = new THREE.DirectionalLight('#fff', .7); r.position.set(4, -1, 3); T.S.add(r);
    return { draw(t) { const q = T.tall(); m.offset.x = -t * .035; G.rotation.z = t * .085 + .5; O.rotation.set(-1.02 + Math.sin(t * .13) * .16 - ptr.sy * .2, .26 + Math.sin(t * .1) * .2 + ptr.sx * .32, 0);
      T.cam.position.set(q ? -.05 : -.72, q ? -.5 : -.02, q ? 7.6 : 5); T.draw(); }, free: T.free };
  } };
