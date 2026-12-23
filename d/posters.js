import { gl2, prog, quad, fit, texCanvas, paper, fillText, VS, HEAD, NOISE } from '../lib.js';
export default { id: 'posters', tone: '흑백 혼합', name: '찢어진 포스터', idea: '포스터가 찢어지면서 다음 포스터가 나오는 화면',
  html: `<h1 class="hid">AIrony</h1>`, css: `background:#111;color:#fff`, cls: 'lb', sub: ``, bare: 1,
  make(c) {
    const gl = gl2(c), Q = quad(gl); let X = [], key;
    const P = prog(gl, VS, HEAD + `uniform sampler2D a,b,d;uniform float t,ar;uniform vec3 s;${NOISE}
float G(float u){return u<0.?mix(-.35,.18,smoothstep(-1.,0.,u)):mix(.18,1.75,smoothstep(0.,1.,u));}
// 뜯긴 정도: 양수면 남아 있는 종이
float cv(vec2 q,float j,float g){float an=h(vec2(j,1.))*1.2-.6;vec2 e=vec2(cos(an),sin(an))*(h(vec2(j,2.))>.5?1.:-1.);float x=dot(q-vec2(ar,1.)*.5,e)/ar+.5;float st=fb(vec2(dot(q,e)*2.2,dot(q,vec2(-e.y,e.x))*5.)+j*9.),fi=fb(q*26.+j)*.05+fb(q*90.)*.018;return x+st*.62-.1-g-fi;}
vec3 pap(sampler2D T,vec2 q,float j,float c0){vec2 e=vec2(.004,0);float w=fb(q*vec2(3.,2.2)+j*5.),wr=(fb(q*vec2(3.,2.2)+e+j*5.)-fb(q*vec2(3.,2.2)-e+j*5.)+fb(q*vec2(3.,2.2)+e.yx+j*5.)-fb(q*vec2(3.,2.2)-e.yx+j*5.));float cr=pow(1.-abs(2.*n(q*vec2(4.,3.)+j*3.+w*2.)-1.),22.);vec2 u=q/vec2(ar,1.)+vec2(wr)*.12;vec3 k=texture(T,u).rgb;k*=1.+wr*9.;k+=cr*.05;k*=.93+.12*fb(q*60.);return k;}
void main(){vec2 q=uv*vec2(ar,1.);float J=floor(t),f=fract(t);vec3 col=pap(d,q,J+2.,1.);
for(int i=1;i>=0;i--){float j=J+float(i),g=G(f-float(i));float v=cv(q,j,g),lift=.012+.02*smoothstep(0.,1.,f)*float(1-i);
float sh=cv(q+vec2(.012,-.018)*-1.*(1.+lift*30.),j,g);col*=1.-.55*smoothstep(-.035,.03,sh)*step(v,0.);
float fib=smoothstep(.0,.004,v)*(1.-smoothstep(.018,.03,v+.02*fb(q*40.)));vec3 k=i==0?pap(a,q,j,v):pap(b,q,j,v);k=mix(k,vec3(.88,.86,.82)*(.82+.3*fb(q*70.)),fib);k*=1.+.35*exp(-pow((v-.05)*22.,2.));col=mix(col,k,smoothstep(0.,.003,v));}
col*=1.05-.3*length(uv-.5);C=vec4(col,1);}`);
    const F = '400 $px "Gasoek One"', E = '900 $px Archivo';
    const art = [
      ['#101010', '#f3f0e9', (x, w, h) => { fillText(x, 'AI가 만든', F, w * .04, h * .07, w * .92, h * .34); fillText(x, '문제', F, w * .04, h * .46, w * .92, h * .47); }],
      ['#f0ede6', '#101010', (x, w, h) => { fillText(x, 'AIrony', E, w * .035, h * .12, w * .93, h * .6); fillText(x, '2027. 2. 2. – 2. 4.', '700 $px "Gothic A1"', w * .04, h * .84, w * (h > w ? .5 : .35), h * .06, false); }],
      ['#d62b14', '#fff3ea', (x, w, h) => { fillText(x, 'AI로 찾은', F, w * .04, h * .07, w * .92, h * .34); fillText(x, '답', F, w * .04, h * .46, w * .92, h * .47); }],
      ['#101010', '#f0ede6', (x, w, h) => { for (let i = 0; i < 5; i++) fillText(x, 'AI SOLUTIONS FOR AI-MADE PROBLEMS', E, w * .03, h * (.05 + i * .186), w * .94, h * .15); }]];
    return { draw(t) { fit(c, 1.75, 2e6); const w = c.width, h = c.height, k = w + 'x' + h; if (k !== key) { key = k; X.forEach(x => gl.deleteTexture(x)); X = art.map(([b, f, d]) => texCanvas(gl, paper(w, h, (x, w, h) => { const n = 60 * h / c.clientHeight; x.translate(0, n); d(x, w, h - n); }, b, f))); }
      const u = t / 4.2 + .02, j = Math.floor(u), f = u - j, v = j + Math.min(1, Math.max(0, (f - .3) / .7)); P.use(); gl.viewport(0, 0, w, h); P.tex({ a: X[j % 4], b: X[(j + 1) % 4], d: X[(j + 2) % 4] }); P.set({ t: Math.min(v, j + .9999), ar: w / h }); Q(); } };
  } };
