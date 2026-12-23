import { gl2, prog, fit, texCanvas, paper, ptr } from '../lib.js';
export default { id: 'filings', tone: '다크', name: '철가루', idea: '철가루가 자석에 끌려 글자로 모이는 화면',
  html: `<h1 class="hid">AIrony</h1><p class="big">AI가 만든 문제를<br>AI로 해결하는 해커톤</p><p><span class="mo">커서를 움직여 보세요.</span><span class="to">화면을 문질러 보세요.</span></p>`, css: `background:#0c0d0f;color:#e8e9ea`, cls: 'lb',
  sub: `.big{font:900 clamp(28px,3.4vw,54px)/1.2 "Gothic A1";letter-spacing:-.06em;margin-bottom:10px}p:last-child{width:fit-content;background:#0c0d0f;padding:3px 9px;margin-left:-9px}@media(hover:none){.mo{display:none}}@media(hover:hover){.to{display:none}}`,
  make(c) {
    const gl = gl2(c, { antialias: true }); let M, n, key;
    const P = prog(gl, `#version 300 es
in vec2 p;in vec3 q;uniform sampler2D M;uniform vec2 res,mg;uniform float t,g,al;out float l;out vec2 v;
void main(){vec2 u=q.xy/res;float m=texture(M,u).r;vec2 d=q.xy-mg,D=normalize(vec2(cos(t*.5),sin(t*.5)));float r=length(d)/res.y;
vec2 a=d-D*res.y*.16,b=d+D*res.y*.16;vec2 F=a/pow(length(a)+g,2.)-b/pow(length(b)+g,2.);float an=atan(F.y,F.x);
float A=al*m;float base=an+(q.z-.5)*.5*(1.-m);float tgt=.96+.1*sin(t*.8+q.x*.006+q.y*.01);float df=mod(tgt-base+1.5708,3.14159)-1.5708;float th=base+df*A;
float nr=exp(-r*r*7.);float L=g*mix(.62,.92,A)*(1.+.35*nr)*(.85+.3*q.z),W=g*mix(.13,.27,A);
vec2 e=vec2(cos(th),sin(th)),o=e*p.x*L+vec2(-e.y,e.x)*p.y*W;
float sp=pow(abs(cos(th-.96)),6.);l=mix(.2+.5*sp*(.45+nr*1.4),.85+.4*sp,A);v=p;
gl_Position=vec4((q.xy+o)/res*2.-1.,0,1);}`, `#version 300 es
precision highp float;in float l;in vec2 v;out vec4 C;void main(){float w=1.-pow(abs(v.x),3.);if(abs(v.y)>w)discard;float s=.55+.75*smoothstep(-1.,1.,v.y);C=vec4(vec3(.98,.985,1.)*l*s,1);}`);
    const va = gl.createVertexArray(), qb = gl.createBuffer(), ib = gl.createBuffer(); let loc;
    const build = () => { const w = c.width, h = c.height, d = w / c.clientWidth, g = (h > w ? 6.2 : Math.max(8.5, c.clientWidth / 140)) * d; key = g; if (M) gl.deleteTexture(M); M = texCanvas(gl, paper(w, h, x => { x.font = '900 200px Archivo'; if ('letterSpacing' in x) x.letterSpacing = '-.03em'; const f = Math.min(200 * w * .93 / x.measureText('AIrony').width, h * .7); x.font = `900 ${f}px Archivo`; x.textAlign = 'center'; x.fillText('AIrony', w / 2, (h > w ? h * .4 : Math.max(h * .37, w * .133 + 84 * d)) + f * .22); }));
      const a = []; let j = 0; for (let y = 0; y < h + g; y += g * .87, j++) for (let x = (j % 2) * g / 2; x < w + g; x += g) a.push(x + (Math.random() - .5) * g * .3, y + (Math.random() - .5) * g * .3, Math.random()); n = a.length / 3;
      gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5].map(v => v * 2 * .5)), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      P.use(); loc ??= gl.getAttribLocation(gl.getParameter(gl.CURRENT_PROGRAM), 'q'); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(loc, 1); };
    return { draw(t) { if (fit(c) || !M) build(); const w = c.width, h = c.height, T = t % 12, al = Math.min(1, Math.max(0, T / 2 - .2)) * Math.min(1, Math.max(0, (12 - T) / 1.5)), s = al * al * (3 - 2 * al); P.use(); gl.viewport(0, 0, w, h); gl.clearColor(.047, .051, .059, 1); gl.clear(16384); P.tex({ M });
      const mg = ptr.on ? [(ptr.sx * .5 + .5) * w, (ptr.sy * .5 + .5) * h] : [w * (.5 + .36 * Math.sin(t * .4)), h * (.45 + .3 * Math.sin(t * .63))]; P.set({ res: [w, h], mg, t, g: key, al: s }); gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } };
  } };
