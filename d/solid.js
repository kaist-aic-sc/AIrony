import { THREE, stage, paper, canvasTex, ptr, room, seg, clamp } from '../lib.js';
// 앞에서 보면 '문제', 옆으로 돌리면 '해답'. 두 글자를 직각으로 뚫어 겹친 덩어리.
// 앞면은 남색, 옆면은 파랑으로 칠하고 썰린 속은 옅게 두어, 멈추면 한 단어만 한 가지 색으로 보인다.
// 획은 [왼쪽, 오른쪽, 아래, 위]. 기운 획은 뒤에 위쪽의 [왼쪽, 오른쪽]을 더 적는다.
// 폭이 .02 인 것은 얇은 판이다. 획 사이 틈 때문에 옆 단어의 글자가 끊겨 보이는 것을 막는다.
const L = {
  문: [[-1.2, -.86, .24, 1], [.86, 1.2, .24, 1], [-.86, .86, .75, 1], [-.86, .86, .24, .5], [-1.2, 1.2, -.12, .13], [-.17, .17, -.5, -.12], [-1.2, -.86, -1, -.22], [-.86, 1.2, -1, -.75], [-1.2, -1.18, .13, .24], [-1.2, -1.18, -.22, -.12]],
  제: [[-1.16, .04, .62, .88], [-.9, -.22, .077, .62, -.73, -.39], [-1.2, -.86, -.88, .077, -.9, -.56], [-.26, .08, -.88, .077, -.56, -.22], [.06, .4, -.04, .22], [.4, .72, -.96, .96], [.88, 1.2, -1, 1]],
  해: [[-.69, -.35, .5, 1], [-1.2, -.69, .5, .75], [-.35, .16, .5, .75], [.36, .68, -.96, .96], [.68, .88, -.12, .16], [.88, 1.2, -1, 1]],
  답: [[-1.2, -.86, .04, 1], [-.86, .24, .74, 1], [-.86, .3, .04, .3], [.46, .8, -.04, 1], [.8, 1.2, .36, .62], [-1.2, -.86, -1, -.14], [.46, .8, -1, -.14], [-.86, .46, -.52, -.28], [-.86, .46, -1, -.75], [-1.2, -1.18, -.14, .04]],
};
// ㅎ의 동그라미는 가로로 얇게 썰어 좌우 두 조각씩 넣는다
{ const x = (r, h, y) => r * Math.sqrt(Math.max(0, 1 - (y / h) ** 2)), arc = (h, n) => [...Array(n + 1).keys()].map(i => +(h * Math.cos(i / n * Math.PI)).toFixed(3)), Y = arc(.68, 40).concat(arc(.4, 24)).sort((a, b) => a - b);
  Y.slice(1).forEach((b, i) => { const a = Y[i], o = x(.62, .68, a), O = x(.62, .68, b), n = x(.29, .4, a), N = x(.29, .4, b); if (b > a) L.해.push([-.52 - o, -.52 - n, a - .28, b - .28, -.52 - O, -.52 - N], [-.52 + n, -.52 + o, a - .28, b - .28, -.52 + N, -.52 + O]); }); }
// 앞 글자 A 와 옆 글자 B 를 겹친 덩어리. 가로로 층층이 썰어 두 글자가 만나는 칸만 남긴다. right 면 옆 글자를 오른쪽에서, 아니면 왼쪽에서 본다.
function block(A, B, right) {
  if (right) B = B.map(([l, r, b, t, m = l, n = r]) => [-r, -l, b, t, -n, -m]);
  const E = 1e-3, pos = [[], []], cl = [[], []], K = ['#0b1a4a', '#2f62ff', '#b0c2ff', '#5f80f0'].map(x => new THREE.Color(x)), k = new THREE.Color(), Y = [...new Set([...A, ...B].flatMap(q => [q[2], q[3]].map(v => +v.toFixed(3))))].sort((a, b) => a - b);
  // 한 층에서 획이 차지하는 구간 [아래 왼쪽, 아래 오른쪽, 위 왼쪽, 위 오른쪽]. 맞닿은 획은 하나로 잇는다
  const cut = (P, y, h) => P.filter(q => q[2] < (y + h) / 2 && q[3] > (y + h) / 2).map(([l, r, b, t, m = l, n = r]) => [y, h].flatMap(v => [l + (m - l) * (v - b) / (t - b), r + (n - r) * (v - b) / (t - b)])).sort((a, b) => a[0] + a[2] - b[0] - b[2])
    .reduce((o, q) => { const p = o[o.length - 1]; if (p && q[0] < p[1] + E && q[2] < p[3] + E) { p[1] = Math.max(p[1], q[1]); p[3] = Math.max(p[3], q[3]); } else o.push(q); return o; }, []);
  // n: 0 앞면, 1 옆면, 2 썰린 벽, 3 썰린 윗면과 아랫면. 썰린 면은 안쪽일수록 진하게
  const face = (n, y, h, ...p) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, z] = p[i], j = +(n > 2); pos[j].push(x, i < 2 ? y : h, z); k.copy(K[Math.min(n, 2)]); if (n > 1) k.lerp(K[3], clamp((1.2 - Math.max(Math.abs(x), Math.abs(z))) * .9) ** .7); cl[j].push(k.r, k.g, k.b); } };
  const S = Y.slice(1).map((h, i) => [cut(A, Y[i], h), cut(B, Y[i], h)]), hid = (o, j, ...c) => o && c.every((p, i) => o[i].some(q => q[j] < p[2 - j] + E && q[j + 1] > p[3 - j] - E));
  S.forEach(([X, Z], i) => { const y = Y[i], h = Y[i + 1], wall = (n, o, p, ...c) => { const e = Math.abs(o - p) < E ? E : 0; face(n, y - e, h + e, ...c); };
    for (const p of X) for (const q of Z) { const [a, b, d, e] = p, [s, t, u, v] = q;
      wall(!right && p === X[0] ? 1 : 2, a, d, [a, s], [a, t], [d, v], [d, u]); wall(right && p === X[X.length - 1] && t - s > .03 ? 1 : 2, b, e, [b, t], [b, s], [e, u], [e, v]);
      wall(q === Z[Z.length - 1] && b - a > .03 ? 0 : 2, t, v, [a, t], [b, t], [e, v], [d, v]); wall(2, s, u, [b, s], [a, s], [d, u], [e, u]);
      if (!hid(S[i + 1], 0, p, q)) face(3, h, h, [d, v], [e, v], [e, u], [d, u]); if (!hid(S[i - 1], 2, p, q)) face(3, y, y, [a, s], [b, s], [b, t], [a, t]); } });
  const g = new THREE.BufferGeometry(), n = pos[0].length / 3, M = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); for (const [k, a] of [['position', pos], ['color', cl]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a.flat(), 3)); g.computeVertexNormals(); g.addGroup(0, n, 0); g.addGroup(n, pos[1].length / 3, 1);
  return new THREE.Mesh(g, [M(), M({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })]);
}
export default { id: 'solid', still: 1.5, tone: '화이트', name: '돌아가는 글자', idea: '앞에서 보면 ‘문제’, 옆에서 보면 ‘해답’인 입체 글자', light: 1,
  css: `background:#dcdad5;color:#0b1a4a`, cls: 'split',
  sub: `h1{font:800 clamp(52px,4.6vw,76px)/.9 Archivo;font-stretch:100%;letter-spacing:-.045em}`,
  make(c, el) {
    const at0 = room(el), T = stage(c, { bg: '#dcdad5', fov: 11 }), tx = el.querySelector('.hero .t'), ln = tx.querySelector('.ln'); T.R.toneMapping = THREE.NoToneMapping; T.cam.near = 5;
    const G = [block(L.문, L.해), block(L.제, L.답, 1)], s = new THREE.DirectionalLight('#fff', 1.7); s.position.set(-1.2, 5, 5); T.S.add(...G, s, new THREE.HemisphereLight('#fff', '#bcc8ff', 2.2));
    // 바닥에 닿은 그늘
    const sh = canvasTex(paper(96, 96, (x, w) => { const d = x.createImageData(w, w), f = v => Math.max(Math.abs(v / w - .5) - .2, 0); for (let i = 0; i < w * w; i++) { const v = clamp(1 - Math.hypot(f(i % w), f(i / w | 0)) / .28); d.data.set([255, 255, 255, 255 * v * v * (3 - 2 * v)], i * 4); } x.putImageData(d, 0, 0); }));
    const F = G.map(o => { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: sh, color: '#0b1a4a', transparent: true, opacity: .4, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = -1.01; o.add(f); return f; });
    // 가로 화면에서 글자를 놓을 자리: 메뉴와 글 사이. 화면이 납작하면 왼쪽 이름과 오른쪽 글 사이
    let r0, R; const nm = document.createRange(); nm.selectNodeContents(tx.querySelector('h1'));
    const spot = r => { if (r === r0) return R; r0 = r; if (r.tall) return R = r; const m = tx.offsetLeft + 12, x = m + nm.getBoundingClientRect().width, a = { ...r, h: tx.offsetTop - r.y }, b = { x, y: r.y, w: r.w - x - m - ln.offsetWidth, h: r.h - 12 }, k = q => Math.min(q.w / 7.1, q.h / 2.6); return R = k(a) > k(b) ? a : b; };
    // 3.4초 멈췄다가 1.2초에 돈다. 두 글자는 서로 반대로, 뒤 글자가 조금 늦게. 나란히 놓이면 도는 동안 모서리만큼 벌어진다
    return { draw(t) { const r = spot(at0()), q = r0.tall, C = t % 9.6, y = (q ? .085 : .16) + Math.sin(t * .8) * .025, go = d => y + (seg(C, 3.4 + d, 4.6 + d) - seg(C, 8.2 + d, 9.4 + d)) * (Math.PI - y) / 2;
      G[0].rotation.y = go(0); G[1].rotation.y = -go(.2); F[0].visible = !q; G.forEach((o, i) => { const s = i * 2 - 1, v = o.rotation.y; o.position.set(q ? 0 : s * (.7 + .72 * (Math.abs(Math.cos(v)) + Math.abs(Math.sin(v)))), q ? -s * 1.09 : 0, 0); });
      const D = q ? T.frame(r, 3.6, 4.75, 1) : T.frame(r, 7.1, 2.6, 1), e = .08 - ptr.sy * .03, z = ptr.sx * .1;
      T.cam.position.set(Math.sin(z) * Math.cos(e) * D, Math.sin(e) * D - .06, Math.cos(z) * Math.cos(e) * D); T.cam.lookAt(0, -.06, 0); T.draw(); }, free: T.free };
  } };
