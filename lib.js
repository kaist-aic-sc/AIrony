// 시안들이 함께 쓰는 도구. 각 시안은 d/*.js 에 있고 make(canvas, el) 이 draw(t, dt) 를 돌려줍니다.
import * as THREE from './vendor/three.module.min.js';
export { THREE };
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// 가리키는 자리. el 은 그림 캔버스이고, 그림이 화면과 함께 움직였으면 그만큼 빼고 센다.
export const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false, el: null };
addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - (e.clientY - (ptr.el?.getBoundingClientRect().top ?? 0)) / innerHeight * 2; ptr.on = true; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerType !== 'mouse') ptr.on = false; });
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const seg = (t, a, b) => ease((t - a) / (b - a));
export const VS = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
export const HEAD = `#version 300 es
precision highp float;in vec2 uv;out vec4 C;
`;
export const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`;
export function gl2(c, o) { const gl = c.getContext('webgl2', { antialias: false, ...o }); gl.getExtension('EXT_color_buffer_float'); return gl; }
export function prog(gl, v, f) {
  const P = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(P, h); }
  gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
  const c = {}, u = n => c[n] ?? (c[n] = gl.getUniformLocation(P, n));
  return { u, use() { gl.useProgram(P); }, set(o) { for (const k in o) { const v = o[k]; Array.isArray(v) ? gl['uniform' + v.length + 'f'](u(k), ...v) : gl.uniform1f(u(k), v); } }, tex(o) { let i = 0; for (const k in o) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o[k]); gl.uniform1i(u(k), i++); } } };
}
export function quad(gl) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return () => { gl.bindVertexArray(v); gl.drawArrays(gl.TRIANGLES, 0, 3); }; }
// 화면 크기에 맞추기. px 는 그릴 최대 픽셀 수(무거운 셰이더용).
export function fit(c, max = 2, px = 1e9) { let d = Math.min(devicePixelRatio || 1, max); const a = c.clientWidth * c.clientHeight * d * d; if (a > px) d *= Math.sqrt(px / a); const w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; } return false; }
const par = (gl, w = gl.CLAMP_TO_EDGE) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
export function texCanvas(gl, k) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); par(gl); return t; }
export function texFloat(gl, w, h, a) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, a); par(gl); return t; }
export function fbo(gl, w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); par(gl); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } }; }
export function paper(w, h, fn, bg = '#000', fg = '#fff') { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; fn(x, w, h); return k; }
// 글자를 상자에 꽉 채워 그리기(가로세로 따로 늘림)
export function fillText(x, s, font, X, Y, W, H, stretch = true) { x.save(); x.font = font.replace('$', 400); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const m = x.measureText(s), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; let a = W / w, b = H / h; if (!stretch) a = b = Math.min(a, b); x.translate(X + (W - w * a) / 2, Y + (H - h * b) / 2); x.scale(a, b); x.fillText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); x.restore(); }
// 이름을 상자에 꽉 채워 쓴다. I 는 위아래에 가로획을 붙여 소문자 l 로 읽히지 않게 한다. wide 와 th 는 가로획의 길이(글자 폭 대비)와 두께(글자 높이 대비), round 면 끝이 둥글다.
// 자리는 어느 브라우저에서나 같은 값이 나오는 글자 폭으로만 잡는다. 사파리 계열은 글자의 실제 왼쪽과 오른쪽 끝을 알려 주지 않는다
export function nameText(x, font, X, Y, W, H, { wide = 1.2, th = .2, gap = .02, round = false } = {}) {
  x.save(); x.font = font.replace('$', 400); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const [A, I, R] = ['A', 'I', 'rony'].map(s => x.measureText(s)), up = I.actualBoundingBoxAscent, h = up + I.actualBoundingBoxDescent, t = h * th, iw = I.width * wide, q = A.width + h * gap, r = q + iw + h * gap;
  x.translate(X, Y); x.scale(W / (r + R.width), H / (up + R.actualBoundingBoxDescent)); x.translate(0, up); x.fillText('A', 0, 0); x.fillText('I', q + (iw - I.width) / 2, 0); x.fillText('rony', r, 0);
  x.beginPath(); for (const y of [-up, h - up - t]) x.roundRect(q, y, iw, t, round ? t / 2 : 0); x.fill(); x.restore();
}
// 캔버스 글자를 거리장으로(안쪽이 음수, 단위: 캔버스 높이). 위아래는 GL 방향.
export function sdf(k) {
  const w = k.width, h = k.height, d = k.getContext('2d').getImageData(0, 0, w, h).data, INF = 1e12;
  const run = inside => { const g = new Float64Array(w * h); for (let i = 0; i < w * h; i++) { const a = d[i * 4] / 255, v = inside ? 1 - a : a; g[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, .5 - v) ** 2 + (v > .5 ? 0 : 0); }
    const N = Math.max(w, h), f = new Float64Array(N), o = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
    const one = n => { let q = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let i = 1; i < n; i++) { let s; do { const r = v[q]; s = (f[i] + i * i - f[r] - r * r) / (2 * i - 2 * r); } while (s <= z[q] && --q > -1); q++; v[q] = i; z[q] = s; z[q + 1] = INF; } q = 0; for (let i = 0; i < n; i++) { while (z[q + 1] < i) q++; o[i] = (i - v[q]) ** 2 + f[v[q]]; } };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; one(h); for (let y = 0; y < h; y++) g[y * w + x] = o[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; one(w); for (let x = 0; x < w; x++) g[y * w + x] = o[x]; } return g; };
  const a = run(false), b = run(true), r = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; r[(h - 1 - y) * w + x] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) / h; }
  return r;
}
// 휴대폰 배치인지. style.css 의 경계와 같아야 한다
export const slim = matchMedia('(max-width:600px)');
// 첫 화면에서 글을 뺀 빈 자리(CSS px). 세로 화면이면 글 위나 아래의 넓은 쪽, 가로 화면이면 메뉴 아래 전체. 그림은 여기에 맞춘다.
// 넓은 화면은 첫 화면이 창보다 낮을 수 있어 .hero 를 재고, 글 오른쪽에 남는 자리도 side 로 알려 준다. 휴대폰에는 side 가 없다.
export function room(el) {
  const s = el.querySelector('.hero'), t = s.querySelector('.t'), n = el.querySelector('.top'), p = el.querySelector('.tip'); let r = null, k; new ResizeObserver(() => r = null).observe(t);
  return () => { const e = slim.matches ? el : s, W = e.clientWidth, H = e.clientHeight, q = W + 'x' + H; if (r && q === k) return r; k = q;
    const top = Math.max(getComputedStyle(n).position === 'sticky' ? 0 : n.offsetHeight, p ? p.offsetTop + p.offsetHeight : 0), a = t.offsetTop, b = a + t.offsetHeight, tall = H > W, g = t.offsetLeft, x = g + t.offsetWidth + W * .035;
    return r = !tall ? { x: 0, y: top, w: W, h: H - top, tall, side: e === s && { x, y: top, w: W - g - x, h: H - top - g * .8 } } : a > H - b ? { x: 0, y: top, w: W, h: a - top, tall } : { x: 0, y: b, w: W, h: H - b, tall }; };
}
// three.js 무대: 소프트박스 조명 환경, 그림자, 톤매핑
export function stage(c, { fov = 30, bg = '#100f0e', env = .5, ortho = false, exposure = 1 } = {}) {
  const R = new THREE.WebGLRenderer({ canvas: c, antialias: true }), S = new THREE.Scene();
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = exposure;
  S.background = new THREE.Color(bg);
  const E = new THREE.Scene(), box = (x, y, z, w, h, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
  E.background = new THREE.Color(.05, .05, .05); box(-6, 6, 4, 5, 3, 9); box(7, 3, 2, 1.2, 7, 6); box(0, 7, -5, 9, 1.4, 5); box(0, -7, 0, 12, 12, .12);
  const G = new THREE.PMREMGenerator(R), ev = G.fromScene(E, .02).texture; S.environment = ev; S.userData.env = env;
  const cam = ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200) : new THREE.PerspectiveCamera(fov, 1, .1, 200);
  return { R, S, cam, THREE, tall: () => c.clientHeight > c.clientWidth,
    mat(o) { return new THREE.MeshPhysicalMaterial({ envMapIntensity: env, ...o }); },
    sun(x, y, z, i, r = 5, col = '#fff') { const L = new THREE.DirectionalLight(col, i); L.position.set(x, y, z); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: 60 }); L.shadow.bias = -.0004; L.shadow.normalBias = .02; L.shadow.radius = 5; S.add(L, L.target); return L; },
    draw() { const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (this.w !== w || this.h !== h) { this.w = w; this.h = h; R.setPixelRatio(d); R.setSize(w, h, false); if (!ortho) { cam.aspect = w / h; } cam.updateProjectionMatrix(); } R.render(S, cam); },
    // 가로 w, 세로 h 인 물체가 빈 자리 r 을 채우도록 화면 중심을 옮기고, 필요한 카메라 거리를 돌려준다
    frame(r, w, h, m = .92) { const W = c.clientWidth, H = c.clientHeight, k = Math.min(r.w * m / w, r.h * m / h); cam.setViewOffset(W, H, W / 2 - r.x - r.w / 2, H / 2 - r.y - r.h / 2, W, H); return H / (2 * k * Math.tan(cam.fov * Math.PI / 360)); },
    free() { R.dispose(); G.dispose(); R.forceContextLoss(); } };
}
export function canvasTex(k, rep) { const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// 'AI' 두 글자를 상자에 맞춰 쓴다. I 는 위아래에 가로획을 붙여 소문자 l 로 읽히지 않게 한다. 비율을 지키며 상자 가운데에 놓는다.
export function aiText(x, X, Y, W, H, { font = '900 $px Archivo', wide = 1.62, th = .2, gap = .05, stretch = false } = {}) {
  x.save(); x.font = font.replace('$', 400); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const A = x.measureText('A'), I = x.measureText('I'), h = I.actualBoundingBoxAscent, t = h * th, iw = I.width * wide, q = A.width + h * gap, w = q + iw;
  let a = W / w, b = H / h; if (!stretch) a = b = Math.min(a, b); x.translate(X + (W - w * a) / 2, Y + (H - h * b) / 2); x.scale(a, b); x.fillText('A', 0, h); x.fillText('I', q + (iw - I.width) / 2, h);
  x.fillRect(q, 0, iw, t); x.fillRect(q, h - t, iw, t); x.restore();
}
