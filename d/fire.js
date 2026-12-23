import { gl2, prog, quad, fit, fbo, texCanvas, paper, VS, HEAD, NOISE, ptr } from '../lib.js';
// 양쪽에서 번져 온 불이 글자 위에서 만난다. 이전 프레임을 위로 흘려보내는 방식.
const F = `float front(vec2 u,float ar,float k){float e=(fb(vec2(u.x*ar*3.,u.y*4.)+3.)-.5)*.34;return k-min(u.x,1.-u.x)*1.02+e;}`;
export default { id: 'fire', tone: '다크', name: '맞불', idea: '양쪽에서 번진 불이 글자에서 만나는 화면',
  html: `<h1 class="hid">AIrony</h1><p class="big">AI가 만든 문제를<br>AI로 해결하는 해커톤</p>`, cls: 'lb', css: `background:#060403;color:#ece6da;font-family:Hahmlet,serif`,
  sub: `.big{font-weight:800;font-size:clamp(32px,4.2vw,68px);line-height:1.15;letter-spacing:-.04em}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl);
    const S = prog(gl, VS, HEAD + `uniform sampler2D B,M;uniform float t,ar,k,dt,life;uniform vec2 px,mo;${NOISE}${F}
void main(){vec2 q=vec2(uv.x*ar,uv.y);float e=.03;vec2 w=q*4.5-vec2(0,t*1.5);float a=fb(w),bx=fb(w+vec2(e,0)),by=fb(w+vec2(0,e));vec2 cu=vec2(by-a,-(bx-a))/e;
vec2 v=vec2(cu.x*.17,.36+cu.y*.11);v.x+=(n(vec2(t*.6,q.y*2.))-.5)*.12;vec2 b=uv-v*dt*vec2(1./ar,1.);
vec4 o=(texture(B,b)*6.+texture(B,b+vec2(px.x,0))+texture(B,b-vec2(px.x,0))+texture(B,b+vec2(0,px.y))+texture(B,b-vec2(0,px.y)))/10.;
float heat=o.r*exp(-dt*1.6)-dt*(.14+.55*n(q*9.-vec2(0,t*2.6)));
float m=texture(M,uv).r,fr=front(uv,ar,k),hot=smoothstep(0.,.03,fr)*(1.-smoothstep(.1,.42,fr));
float edge=m*(1.-texture(M,uv+vec2(0,px.y*12.)).r*.45-texture(M,uv+vec2(0,px.y*5.)).r*.35);
float src=(m*hot*.9+edge*smoothstep(0.,.1,fr)*life*.85)*smoothstep(.28,.7,n(q*12.+vec2(0,-t*2.))+.18*hot);
float d=length((uv-mo)*vec2(ar,1.));src+=.5*exp(-d*d*900.)*m;heat=max(heat,0.)+src*dt*8.;C=vec4(min(heat,1.6),0,0,1);}`);
    const D = prog(gl, VS, HEAD + `uniform sampler2D B,M,G;uniform float t,ar,k,life;${NOISE}${F}
vec3 bb(float x){x=clamp(x,0.,1.5);return vec3(smoothstep(0.,.55,x)*1.05,pow(smoothstep(.12,1.05,x),1.5)*.86,pow(smoothstep(.55,1.5,x),2.2)*.36);}
void main(){vec2 q=vec2(uv.x*ar,uv.y);float r=texture(B,uv).r,m=texture(M,uv).r,g=texture(G,uv).r,fr=front(uv,ar,k),on=smoothstep(0.,.05,fr),cool=smoothstep(.12,.8,fr),gr=fb(q*26.);
vec3 cold=vec3(.085,.076,.07)*(.7+.6*gr);float cr=smoothstep(.06,0.,abs(fb(q*11.+t*.03)-.47))*n(q*6.+t*.4);
float up=texture(M,uv+vec2(0,.012)).r;
vec3 coal=mix(vec3(1.05,.3,.05)*(.55+.9*fb(q*7.-vec2(0,t*.5))),vec3(1.2,1.1,.96)*(.86+.28*gr),cool)+cr*(1.-cool)*vec3(1.,.55,.12);coal+=m*(1.-up)*vec3(.9,.4,.08)*life*.5;
coal=mix(coal,vec3(.2,.05,.02)+cr*vec3(.9,.25,.04),(1.-life)*cool);
vec3 col=vec3(.02,.014,.011);col=mix(col,mix(cold,coal,on),m);col+=vec3(.55,.13,.02)*g*on*.34*(.75+.25*n(vec2(t*5.,1.)))*mix(1.,.4,cool)*life;
vec3 f=bb(r*1.12);col=col*(1.-min(r*.55,.7))+f;
for(int i=0;i<2;i++){float z=1.+float(i)*.7;vec2 s=q*vec2(15.,11.)*z-vec2(sin(t*.7+q.y*6.+z)*.4,t*(1.7-.4*z));vec2 id=floor(s);float hh=h(id+z);vec2 o=fract(s)-vec2(.2+.6*h(id+3.),.5);o.x+=sin(t*3.+hh*40.)*.08;
col+=step(.9,hh)*smoothstep(.06/z,.0,length(o))*smoothstep(.02,.4,g+r)*step(.02,fr+.1)*vec3(1.8,.7,.14)*(.5+.5*sin(t*9.+hh*90.));}
col=1.-exp(-col*1.35);col+=(h(gl_FragCoord.xy+fract(t))-.5)*.02;C=vec4(max(col,0.),1);}`);
    let A, B, M, G, W, H;
    const build = () => { const w = c.width, h = c.height; if (A) { A.free(); B.free(); gl.deleteTexture(M); gl.deleteTexture(G); } const s = Math.min(1, 1000 / Math.max(w, h)); W = Math.round(w * s); H = Math.round(h * s); A = fbo(gl, W, H); B = fbo(gl, W, H);
      const mk = z => paper(Math.round(w * z), Math.round(h * z), x => { x.scale(z, z); if ('letterSpacing' in x) x.letterSpacing = '-.035em'; x.font = '800 200px Hahmlet'; let f = Math.min(200 * w * .93 / x.measureText('AIrony').width, h * .62); x.font = `800 ${f}px Hahmlet`; if (z < 1) x.filter = `blur(${f * .11 * z}px)`; x.textAlign = 'center'; x.fillText('AIrony', w / 2, h * (h > w ? .42 : .52) + f * .12); }); M = texCanvas(gl, mk(1)); G = texCanvas(gl, mk(.25)); };
    return { warm: 1, draw(t, dt) { if (fit(c, 1.75) || !A) build(); const T = (t + 1.2) % 16, k = T > 15.2 ? -.3 : Math.min(T / 5.2 * .75 - .12, 1.6), life = T < 12.5 ? 1 : Math.max(0, 1 - (T - 12.5) / 2.6), ar = c.width / c.height, n = 2;
      for (let i = 0; i < n; i++) { S.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, W, H); S.tex({ B: A.t, M }); S.set({ t: t - dt * (n - 1 - i) / n, ar, k, dt: dt / n, life, px: [1 / W, 1 / H], mo: ptr.on ? [ptr.x * .5 + .5, ptr.y * .5 + .5] : [9, 9] }); Q(); [A, B] = [B, A]; }
      D.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); D.tex({ B: A.t, M, G }); D.set({ t, ar, k, life }); Q(); } };
  } };
