import { THREE, stage, ptr, room, clamp, calm, aiText, canvasTex } from '../lib.js';
// 누르면 유리를 깨뜨리고, 또 누르면 말끔히 붙이는 AI 버튼 하나.
const W = 3.5, H = 3.95, R0 = .32, BR = .8, FAR = 2.95; // 유리판 가로, 세로, 모서리 둥글기, 버튼 반지름, 금이 닿는 끝
const BREAK = .4, HEAL = 1.9, WAVE = 2.7, LOOP = 5; // 깨지는 때, 붙이는 때, 빛이 번지는 때, 한 바퀴

// 유리판을 볼록한 조각으로 나눈다. 꼭짓점의 w 는 그 꼭짓점에서 다음 꼭짓점까지 금의 굵기(판 가장자리는 0)
function shards() {
  let s = 11; const rnd = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * s / 2147483647; };
  const cut = (P, x, y, a, w) => { // 점 (x,y) 를 지나는 각도 a 의 직선으로 둘로 자른다
    const nx = -Math.sin(a), ny = Math.cos(a), D = P.map(p => (p.x - x) * nx + (p.y - y) * ny), L = [], M = [];
    P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j], d = D[i], e = D[j]; (d >= 0 ? L : M).push({ ...p });
      if (d >= 0 !== e >= 0) { const k = d / (d - e), c = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }; (d >= 0 ? L : M).push({ ...c, w }); (d >= 0 ? M : L).push({ ...c, w: p.w }); } });
    return [L, M]; };
  const area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p.x * q.y - q.x * p.y; }, 0)) / 2;
  const mid = P => { const n = P.length; return { x: P.reduce((a, p) => a + p.x, 0) / n, y: P.reduce((a, p) => a + p.y, 0) / n }; };
  const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: a * W / 2, y: b * H / 2, w: 0 })), out = [];
  const rays = [.12, .78, 1.3, 2.02, 2.62, 3.3, 3.98, 4.5, 5.02, 5.72];
  rays.forEach((a, i) => { const b = rays[(i + 1) % rays.length], m = (a + (b < a ? b + 6.2832 : b)) / 2;
    let P = cut(box, 0, 0, a, 1)[0]; P = cut(P, 0, 0, b, 1)[1];
    const split = (P, n) => { const c = mid(P), r = Math.hypot(c.x, c.y), A = area(P); if (n > 4 || A < .08 + r * .2 || P.length < 3) return out.push(P);
      const chord = n % 2 === 0 || r < 1.1, d = Math.atan2(c.y, c.x) + (chord ? Math.PI / 2 + rnd(.45, .85) * (rnd() < .5 ? -1 : 1) : rnd(.12, .35) * (rnd() < .5 ? -1 : 1));
      cut(P, c.x, c.y, d, chord ? .3 : .5).forEach(q => q.length > 2 && split(q, n + 1)); };
    const r = rnd(1.02, 1.35); cut(P, Math.cos(m) * r, Math.sin(m) * r, m + Math.PI / 2 + rnd(.25, .6) * (i % 2 ? 1 : -1), .42).forEach(q => { const c = mid(q); Math.hypot(c.x, c.y) < 1 ? out.push(q) : split(q, 1); }); });
  out.unshift(box); return out.map(P => ({ P, c: mid(P), ax: rnd(-1, 1), ay: rnd(-1, 1), rz: rnd(-1, 1), up: rnd(), go: rnd(.4, 1) }));
}

const VS = `in float id;uniform highp sampler2D E;uniform float D[80];uniform float shake;out vec2 p;flat out int k;flat out vec4 tl;
void main(){k=int(id+.5);p=position.xy;vec4 c=texelFetch(E,ivec2(9,k),0),m=texelFetch(E,ivec2(8,k),0);float d=D[k];
vec2 q=p-c.xy;float z=c.z*d;q=mat2(cos(z),sin(z),-sin(z),cos(z))*q;tl=vec4(m.xy*d,m.z,d);
vec3 P=vec3(c.xy+q+c.xy*c.w*d,max(.008,.012+d*(m.z*.05+dot(m.xy,p-c.xy)*.5))*sign(c.w)+.004);gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
const FS = `precision highp float;in vec2 p;flat in int k;flat in vec4 tl;uniform highp sampler2D E;uniform float F,heal,wave,press;uniform vec2 look;out vec4 C;
float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)-smoothstep(b-s,b+s,x);}
// 유리에 비친 창문 빛
vec3 sky(vec2 u){float g=u.x*.62+u.y*.78;vec3 c=mix(vec3(.50,.62,.70),vec3(.80,.875,.91),smoothstep(-2.4,2.6,u.y+u.x*.3));
return mix(c,vec3(.985,1.,1.),clamp(band(g,.62,1.5,.03)*.62+band(g,1.68,1.86,.03)*.5+band(g,-1.9,-1.35,.05)*.3+band(g,3.1,4.4,.05)*.6+band(g,-4.2,-3.1,.05)*.5,0.,1.));}
float rbox(vec2 q,vec2 b,float r){q=abs(q)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){float r=length(p),px=fwidth(p.x)+1e-5,m=9.,w=0.;vec2 n=vec2(0);
float open=smoothstep(0.,.28,F-r); // 금이 여기까지 왔는가
for(int i=0;i<8;i++){vec4 e=texelFetch(E,ivec2(i,k),0);float wi=e.w*open*mix(.05,.02,smoothstep(.8,2.5,r)),d=e.z-dot(e.xy,p)-wi;if(d<m){m=d;n=e.xy;w=wi;}}
vec2 dir=p/max(r,.01);float x=(r-wave*3.6)*3.2,rip=exp(-x*x)*step(.001,wave)*(1.-smoothstep(.55,.85,wave));
vec2 u=p+look+tl.xy*16.+dir*rip*x*.7;vec3 c=sky(u);
float lit=dot(tl.xy,vec2(5.,8.));c=mix(c*pow(vec3(1.+min(lit,0.)*.9),vec3(1.5,1.1,.9)),vec3(.97,.99,1.),clamp(lit*.6,0.,.6));c+=rip*.17;
// 버튼 그림자
vec2 sd=vec2(.13,-.24)*mix(1.,.35,press),q=p-sd*clamp(dot(p,sd)/dot(sd,sd),0.,1.);c*=mix(vec3(1),vec3(.36,.47,.56),(1.-smoothstep(${(BR + .02).toFixed(2)},${(BR + .3).toFixed(2)},length(q)))*mix(.85,.55,press));
// 판 테두리
float o=rbox(p,vec2(${W / 2},${H / 2}),${R0});c=mix(c,vec3(1),band(o,-.045,-.018,px)*.75);
// 금: 어두운 틈, 빛을 받는 쪽 모서리만 밝게
float cr=smoothstep(0.,.012,w),l=dot(n,normalize(vec2(-.5,.85)));
float ed=1.-smoothstep(.0,.035,m);c=mix(c,l>0.?vec3(1):vec3(.27,.38,.46),cr*ed*(l>0.?.95:.55)*abs(l));
c=mix(vec3(.055,.09,.12),c,k==0?1.-open:mix(1.,smoothstep(-px,px,m),cr)); // 0번은 조각 밑에 깔린 온전한 유리라서 금이 간 곳에서만 어두워진다
// 붙는 자리는 하얗게 빛난다
float gl=heal*exp(-abs(r-F)*6.5);c+=vec3(1.)*gl*(k==0?.25:.12+1.1*(1.-smoothstep(0.,.06,m)));
C=vec4(c,1.-smoothstep(-px,px,o));}`;

export default { id: 'crack', still: 1.5, play: 3, tone: '화이트', name: '유리 깨는 버튼', idea: '누르면 유리를 깨뜨리고, 또 누르면 도로 붙이는 AI 버튼', css: `background:#e6ecef;color:#121417`, cls: '',
  sub: `touch-action:pan-y;cursor:pointer;-webkit-tap-highlight-color:transparent;h1{font:850 var(--name,52px)/.85 Archivo;letter-spacing:-.055em}`,
  make(c, el) {
    const T = stage(c, { fov: 22, bg: '#e6ecef', env: .9 }), { S, cam } = T, free = room(el), hero = el.querySelector('.hero'), list = shards(), N = list.length;
    // 조각마다 변(법선, 거리, 굵기) 여덟 칸과 기울기, 중심을 표로 넘긴다
    const tab = new Float32Array(N * 40), pos = [], ids = [];
    list.forEach(({ P, c: m, ax, ay, rz, up }, k) => { const o = k * 40, r = Math.hypot(m.x, m.y);
      for (let i = 0; i < 8; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (!p) { tab.set([0, 0, 99, 0], o + i * 4); continue; } const l = Math.hypot(q.x - p.x, q.y - p.y) || 1e-6, nx = (q.y - p.y) / l, ny = -(q.x - p.x) / l; tab.set([nx, ny, p.w ? nx * p.x + ny * p.y : 99, p.w], o + i * 4); }
      tab.set([ax * .075, ay * .075, up, 0, m.x, m.y, rz * .045, k ? .01 / r + .022 : 0], o + 32);
      for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) { pos.push(p.x, p.y, 0); ids.push(k); } });
    const E = new THREE.DataTexture(tab, 10, N, THREE.RGBAFormat, THREE.FloatType); E.needsUpdate = true;
    const U = { E: { value: E }, D: { value: new Float32Array(80) }, F: { value: 0 }, heal: { value: 0 }, wave: { value: 0 }, press: { value: 0 }, look: { value: new THREE.Vector2() } };
    const G = new THREE.Group(); S.add(G); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('id', new THREE.Float32BufferAttribute(ids, 1));
    const glass = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, side: 2 })); glass.frustumCulled = false; G.add(glass);
    // 유리판 몸통: 조각 밑에 깔린 어두운 바닥과 두께
    const box = (w, h, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); return s; };
    const slab = new THREE.ExtrudeGeometry(box(W, H, R0), { depth: .32, bevelEnabled: false, curveSegments: 24 }); slab.translate(0, 0, -.32);
    const under = new THREE.MeshBasicMaterial({ color: '#0e171e', toneMapped: false }), side = new THREE.ShaderMaterial({ vertexShader: 'varying float z;void main(){z=position.z/-.32;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float z;void main(){vec3 c=mix(vec3(.36,.53,.60),vec3(.62,.76,.82),z*z);gl_FragColor=vec4(mix(c,vec3(.93,.98,1.),smoothstep(.12,.0,z)+.8*smoothstep(.9,1.,z)),1.);}' }); G.add(new THREE.Mesh(slab, [under, side]));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, H + 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;void main(){vec2 q=abs(p)-vec2(${W / 2},${H / 2})+.4;float d=length(max(q,0.))-.4;gl_FragColor=vec4(.12,.2,.26,.26*pow(clamp(1.-d/.34,0.,1.),2.2));}` })); sh.position.set(.05, -.08, -.34); G.add(sh);
    // 버튼: 둥글린 원통 하나에 글자까지 한 장으로 입힌다
    const k = document.createElement('canvas'); k.width = k.height = 1024; const x = k.getContext('2d'); x.fillStyle = '#e01a06'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; aiText(x, 160, 270, 704, 484);
    const turn = p => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 96).rotateX(Math.PI / 2), arc = (x, y, r, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
    const bg = turn([[BR, -.5], ...arc(BR - .11, .39, .11, 0, Math.PI / 2, 10), [BR - .3, .505], [.0001, .51]]), bp = bg.attributes.position, uv = bg.attributes.uv; for (let i = 0; i < bp.count; i++) uv.setXY(i, bp.getX(i) / BR / 2 + .5, bp.getY(i) / BR / 2 + .5);
    const btn = new THREE.Mesh(bg, T.mat({ map: canvasTex(k), roughness: .8, specularIntensity: .3, clearcoat: .6, clearcoatRoughness: .16, envMapIntensity: .35, toneMapped: false })); G.add(btn);
    const ring = new THREE.Mesh(turn([[BR + .015, -.1], [BR + .015, .08], ...arc(BR + .055, .08, .04, Math.PI, 0, 8), [BR + .095, 0]].reverse()), T.mat({ color: '#dfe7eb', metalness: .2, roughness: .35, toneMapped: false, envMapIntensity: .5 })); G.add(ring);
    const well = new THREE.Mesh(new THREE.RingGeometry(BR - .05, BR + .03, 96), under); well.position.z = .085; G.add(well);
    T.sun(-2.5, 4, 6, 2.3, 3).castShadow = false; S.add(new THREE.HemisphereLight('#fff', '#c9d4da', 1.1));

    let now = 0, end = HEAL, mode = 0, F = 0, vF = 0, pt = 9, hold = false, touched = false, wave = 0, shake = 0, depth = 0, vd = 0; const D = new Float32Array(N), V = new Float32Array(N);
    const push = () => { pt = 0; };
    const crack = () => { push(); mode = 1; shake = 1; wave = 0; now = BREAK; }, fix = () => { push(); mode = 0; vF = 1.5; now = HEAL; wave = 0; };
    const tap = () => { if (F > 0) fix(); else { crack(); end = BREAK + .6; F = .9; } touched = true; navigator.vibrate?.(15); };
    const down = e => { if (e.target.closest('a,button')) return; hold = true; tap(); }, up = () => hold = false;
    hero.addEventListener('pointerdown', down); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, up);
    return { warm: true, draw(t, dt) {
      if (calm && now + dt > (touched ? 3.6 : 1.5)) dt = 0; // 움직임 줄이기: 깨진 장면에서 기다리고, 만지면 붙는다
      const was = now; now += dt; if (was < BREAK && now >= BREAK) { crack(); end = HEAL; F = -1; } else if (mode && now >= end) fix(); if (now > LOOP) now -= LOOP;
      // 금의 끝: 0.15초 만에 뻗고, 돌아올 때는 점점 빨라진다
      if (mode) F = Math.min(FAR, F + dt * FAR / .15); else if (F > 0) { vF += dt * 7; F = Math.max(0, F - vF * dt); if (!F) shake = .25; }
      if (!mode && !F && now > WAVE && now < LOOP - 1) wave += dt; else if (now < WAVE) wave = 0;
      // 버튼: 눌렸다가 튕겨 올라온다. 붙이는 동안에는 금을 다 삼킬 때까지 눌려 있다
      pt += dt; const to = pt < .16 || hold || (!mode && F > 0) ? 1 : 0, h = dt / 6; for (let i = 0; i < 6; i++) { vd += ((to - depth) * (to ? 2600 : 420) - vd * (to ? 80 : 24)) * h; depth += vd * h; } btn.position.z = -.4 * depth;
      // 조각: 금이 지나가면 튀어 어긋나고, 돌아오면 제자리에 맞물린다
      list.forEach((s, i) => { if (!i) return; const r = Math.hypot(s.c.x, s.c.y), to = F > r ? 1 : 0; for (let j = 0; j < 6; j++) { V[i] += ((to - D[i]) * (to ? 700 * s.go : 3200) - V[i] * (to ? 20 : 95)) * h; D[i] += V[i] * h; } if (!to && D[i] < .002) D[i] = V[i] = 0; U.D.value[i] = D[i]; });
      shake *= Math.exp(-dt * 9); U.F.value = F; U.heal.value = mode ? 0 : Math.min(1, F * 2); U.wave.value = wave; U.press.value = clamp(depth); U.look.value.set(ptr.sx * .5, ptr.sy * .3);
      const r = free(), tilt = .44, d = r.tall ? T.frame({ ...r, y: r.y - r.h * .02 }, W, H, .91) : T.frame(r.side || { ...r, x: c.clientWidth * .36, w: c.clientWidth * .62 }, W, H * .93, .88);
      cam.position.set(0, -Math.sin(tilt) * d, Math.cos(tilt) * d); cam.lookAt(0, 0, 0); cam.rotateZ(Math.sin(t * 71) * shake * .012); cam.position.x += Math.sin(t * 83) * shake * .06; cam.position.y += Math.cos(t * 67) * shake * .06; T.draw();
    }, free() { for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, up); T.free(); } };
  } };
