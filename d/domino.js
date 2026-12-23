import { THREE, stage, paper, fillText, canvasTex, ptr, clamp } from '../lib.js';
export default { id: 'domino', tone: '화이트', name: '도미노', idea: '마지막 조각이 첫 조각을 다시 넘어뜨리는 고리', light: 1,
  html: `<h1>AIrony</h1><p>마지막 하나가<br>처음을 다시 넘어뜨립니다.</p>`, css: `background:#e9e7e3;color:#111`, cls: 'lt',
  sub: `h1{font:900 clamp(56px,8.6vw,146px)/.8 Archivo;font-stretch:88%;letter-spacing:-.055em}p{margin-top:24px;font-weight:500;font-size:clamp(16px,1.4vw,21px)}`,
  make(c) {
    const T = stage(c, { bg: '#e9e7e3', env: .55, fov: 24 }), S = 'AI-MADE PROBLEMS·AI SOLUTIONS·', N = 60, Rx = 5, w = .5, h = .98, d = .13;
    const body = T.mat({ color: '#121110', roughness: .32, clearcoat: .7, clearcoatRoughness: .25 }), face = {}, D = [];
    for (const s of new Set(S)) { const t = canvasTex(paper(256, 512, x => { if (s === '·') { x.beginPath(); x.arc(128, 256, 30, 0, 7); x.fill(); } else if (s === '-') x.fillRect(70, 236, 116, 40); else if (s !== ' ') { x.font = '900 236px Archivo'; x.textAlign = 'center'; x.fillText(s, 128, 340); } }, '#121110', '#f4f1ea')); face[s] = T.mat({ map: t, roughness: .32, clearcoat: .7, clearcoatRoughness: .25 }); }
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, -d / 2);
    // 고리 뒤쪽 절반은 글자 순서를 뒤집어야 카메라에서 바로 읽힌다
    for (let i = 0; i < N; i++) { const f = face[S[Math.sin(-i / N * 6.2832) * Math.cos(.5) + Math.cos(i / N * 6.2832) * Math.sin(.5) < 0 ? S.length - 1 - i % S.length : i % S.length]], m = new THREE.Mesh(g, [body, body, body, body, f, f]); m.castShadow = m.receiveShadow = true; const o = new THREE.Group(), a = -i / N * Math.PI * 2; o.position.set(Math.cos(a) * Rx, 0, Math.sin(a) * Rx); o.rotation.y = -a + Math.PI; o.add(m); T.S.add(o); D.push(m); }
    const F = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .34 })); F.rotation.x = -Math.PI / 2; F.receiveShadow = true; T.S.add(F);
    T.sun(-5, 8, 3, 2.6, 7.5); T.S.fog = new THREE.Fog('#e9e7e3', 15, 27);
    const sp = 2 * Math.PI * Rx / N, lean = Math.acos(clamp(d / sp * .98)) , ez = x => x * x;
    // 앞으로 넘어지는 물결(k)과 뒤따라 일어서는 물결이 같은 고리를 돈다
    return { draw(t) { const q = T.tall(), k = t * 7.5; for (let i = 0; i < N; i++) { const x = ((k - i) % N + N) % N; const down = ez(clamp(x / 3.2)), up = 1 - (1 - clamp((x - 34) / 5)) ** 2, L = clamp(lean, .9, 1.12); D[i].rotation.x = L * down * (1 - up) + (x > 39 && x < 45 ? Math.sin((x - 39) * 1.6) * .05 * (1 - (x - 39) / 6) : 0); }
      const a = .5 + ptr.sx * .12 + Math.sin(t * .1) * .12; T.cam.position.set(Math.sin(a) * 15, q ? 12 : 6.1 - ptr.sy * .8, Math.cos(a) * 15); if (q) T.cam.position.multiplyScalar(1.75); T.S.fog.near = q ? 32 : 15; T.S.fog.far = q ? 60 : 27; T.cam.lookAt(q ? 0 : -1.1, q ? 2.8 : 1.35, 0); T.draw(); }, free: T.free };
  } };
