import { gl2, prog, quad, fit, fbo, texCanvas, paper, VS, HEAD, NOISE, ptr, seg } from '../lib.js';
// 첫눈 위에 눌린 글자. 눈이 내려 덮이고, 다시 찍힌다. 커서가 지나가면 자국이 남는다.
export default { id: 'snow', still: 0, tone: '화이트', name: '첫눈', idea: '새해 첫눈 위의 발자국을 다시 눈이 덮음', light: 1,
  html: `<h1 class="hid">AIrony</h1><p class="big">새해 첫 자국</p><p>AI가 남긴 자국을 AI로 덮는 겨울 해커톤.<br>눈 위를 그어 보세요.</p>`, css: `background:#dfe6f2;color:#16233f`, cls: 'lb',
  sub: `.big{font:800 clamp(34px,4.4vw,70px)/1.1 Hahmlet;letter-spacing:-.045em;margin-bottom:10px}p{font-weight:500;font-size:clamp(16px,1.3vw,19px)}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl);
    // r: 눌린 깊이, g: 가장자리로 밀려난 눈
    const S = prog(gl, VS, HEAD + `uniform sampler2D B,M,G;uniform float ar,dt,st,t,on;uniform vec2 a,b,px;${NOISE}
void main(){vec2 o=texture(B,uv).rg;float fl=.035+.5*pow(n(uv*vec2(ar,1.)*30.+vec2(h(vec2(floor(t*3.),1.)),h(vec2(floor(t*3.),2.)))*97.),6.);o*=exp(-dt*fl*2.2);
vec2 q=uv*vec2(ar,1.),e=q-a,f=b-a;float d=length(e-f*clamp(dot(e,f)/max(dot(f,f),1e-6),0.,1.)),w=.02*(1.+.25*fb(q*30.));
float pr=on*smoothstep(w,w*.45,d),ri=on*smoothstep(w*2.1,w*1.1,d)*(1.-pr);
float m=texture(M,uv).r,g=texture(G,uv).r;float ed=fb(q*22.)*.18;pr=max(pr,st*smoothstep(.45+ed,.62+ed,m));ri=max(ri,st*smoothstep(.12,.42,g)*(1.-m)*.8);
o.r=max(o.r,pr*(.86+.14*fb(q*40.)));o.g=max(o.g*(1.-pr),ri*(.5+.7*fb(q*18.)));C=vec4(o,0,1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B;uniform float ar,t;uniform vec2 px;${NOISE}
float H(vec2 u){return texture(B,u).r;}
void main(){vec2 q=uv*vec2(ar,1.),e=px*1.5;float z=H(uv);vec3 N=normalize(vec3(H(uv-vec2(e.x,0))-H(uv+vec2(e.x,0)),H(uv-vec2(0,e.y))-H(uv+vec2(0,e.y)),2.*e.y));
vec3 L=normalize(vec3(-.78,.5,.42));float df=max(dot(N,L),0.);float sh=1.;vec2 s=L.xy/L.z;for(int i=1;i<=18;i++){float k=float(i)/18.;k*=k*.11;vec2 o=L.xy/length(L.xy)*k;float hz=z+k*L.z/length(L.xy);sh=min(sh,1.-smoothstep(0.,.006+k*.1,H(uv+o/vec2(ar,1.))-hz));}
float ao=clamp(1.+(z-(H(uv+vec2(.012/ar,0))+H(uv-vec2(.012/ar,0))+H(uv+vec2(0,.012))+H(uv-vec2(0,.012)))*.25)*26.,.35,1.1);
vec3 sky=vec3(.66,.75,.93),sun=vec3(.86,.76,.64);vec3 col=vec3(.93,.95,.98)*(sky*(.62+.38*N.z)*ao*.92+sun*df*sh*.86);col+=vec3(.12,.2,.38)*(1.-sh)*.12;
vec2 g=floor(gl_FragCoord.xy/1.5);float r=h(g),tw=pow(max(0.,sin(r*400.+t*1.3)),24.);col+=step(.9965,h(g+9.))*tw*sh*1.1;
for(int i=0;i<4;i++){float k=1.+float(i)*.75,sz=.0095/k;vec2 p=q*k*3.2+vec2(sin(t*.35+k*3.)*.25+t*.09*k,t*(.34+.07*k));p.x+=sin(p.y*1.7+k)*.2;vec2 id=floor(p),f=fract(p)-.5;vec2 o=(vec2(h(id+k),h(id+k+5.))-.5)*.7;float d=length(f-o)/(k*3.2);float fl=smoothstep(sz,sz*.25,d)*step(.35,h(id+k*2.));col=mix(col,vec3(1.02),fl*.92);col*=1.-.10*smoothstep(sz*1.6,0.,length(f-o+vec2(-.05,.07)*2.)/(k*3.2))*(1.-fl);}
col*=1.-.16*length(uv-vec2(.35,.6));C=vec4(pow(clamp(col,0.,1.),vec3(.93)),1);}`);
    const E = prog(gl, VS, HEAD + `uniform sampler2D B;uniform float ar;${NOISE}
void main(){vec2 q=uv*vec2(ar,1.),o=texture(B,uv).rg;C=vec4(n(q*1.4+2.)*.10+n(q*3.1+5.)*.035+fb(q*7.)*.008-o.r*.052+o.g*.02+fb(q*46.)*.0016*(1.+3.*o.g+1.5*o.r),0,0,1);}`);
    let Z, A, B, M, G, lx = -9, ly = -9;
    const build = () => { const w = c.width, h = c.height; if (A) { Z.free(); A.free(); B.free(); gl.deleteTexture(M); gl.deleteTexture(G); } Z = fbo(gl, w, h); A = fbo(gl, w, h); B = fbo(gl, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.clearColor(0, 0, 0, 1); gl.clear(16384);
      const mk = bl => paper(w, h, x => { const W = w * .88, H = h * .46; if (bl) x.filter = `blur(${bl}px)`; fillTextFit(x, w, h, W, H); }); M = texCanvas(gl, mk(h * .0035)); G = texCanvas(gl, mk(h * .016)); };
    const fillTextFit = (x, w, h, W, H) => { x.font = '800 300px Hahmlet'; if ('letterSpacing' in x) x.letterSpacing = '-.03em'; const f = Math.min(300 * W / x.measureText('AIrony').width, H * 1.35); x.font = `800 ${f}px Hahmlet`; x.textAlign = 'center'; x.fillText('AIrony', w / 2, h * (h > w ? .4 : .5) + f * .12); };
    return { warm: 1, draw(t, dt) { if (fit(c, 1.5, 1.5e6) || !A) build(); const ar = c.width / c.height, T = t % 17, st = T < 1.4 ? seg(T, .2, 1.2) : 0, x = (ptr.x * .5 + .5) * ar, y = 1 - (.5 - ptr.y * .5) * innerHeight / c.clientHeight; const on = ptr.on && lx > -1 ? 1 : 0;
      S.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, B.w, B.h); S.tex({ B: A.t, M, G }); S.set({ ar, dt, st, t, on: on && (Math.hypot(x - lx, y - ly) > .0008) ? 1 : 0, a: [lx, ly], b: [x, y], px: [1 / c.width, 1 / c.height] }); Q(); [A, B] = [B, A]; if (ptr.on) { lx = x; ly = y; } else lx = -9;
      E.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, Z.f); E.tex({ B: A.t }); E.set({ ar }); Q();
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); D.tex({ B: Z.t }); D.set({ ar, t, px: [1 / c.width, 1 / c.height] }); Q(); } };
  } };
