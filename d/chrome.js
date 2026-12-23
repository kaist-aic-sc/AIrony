import { gl2, prog, quad, fit, texFloat, sdf, paper, VS, HEAD, NOISE, ptr } from '../lib.js';
export default { id: 'chrome', tone: '다크', name: '녹는 글자', idea: '녹았다가 다시 굳는 금속 글자',
  html: `<h1 class="hid">AIrony</h1><p class="big">AI가 만든 문제를<br>AI로 해결하는 해커톤</p>`, css: `background:#08090a;color:#e9ecee`, cls: 'rb',
  sub: `.big{font:700 clamp(26px,2.9vw,46px)/1.25 "Gothic A1";letter-spacing:-.045em}`,
  make(c) {
    const gl = gl2(c), Q = quad(gl); let X, key;
    const P = prog(gl, VS, HEAD + `uniform sampler2D X;uniform float ar,t,melt,yb,sz;uniform vec2 m;${NOISE}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float am(float x){float a=n(vec2(x*9.,3.)),b=n(vec2(x*21.,8.));return pow(smoothstep(.45,1.,a*.65+b*.45),1.4);}
float f(vec2 p){vec2 q=p;q+=(vec2(n(p*4.+vec2(0,t*.25)),n(p*4.+9.-vec2(0,t*.2)))-.5)*.035*melt;float A=am(q.x)*melt*.42;float b=yb;if(q.y<b){float s=clamp((b-q.y)/max(A,.001),0.,1.);q.y=min(b,q.y+A);q.y-=0.;}
vec2 u=vec2(q.x/ar,q.y);float d=texture(X,u).r;d+=.012*smoothstep(yb,yb-.4,p.y)*melt;
for(int i=0;i<7;i++){float k=float(i),x=(.12+.76*h(vec2(k,3.)))*ar,a=am(x),cy=fract(t*.13+h(vec2(k,7.)));float y=yb-a*.42*melt-cy*cy*.8;float r=.016*(1.-.3*cy)*melt*smoothstep(0.,.1,cy);d=sm(d,length((p-vec2(x,y))*vec2(1.,.75))-r+step(ar,1.)*.12*smoothstep(.27,.19,y),.05);}
return d;}
float H(vec2 p){float r=.1*sz,d=clamp(-f(p)/r,0.,1.);return sqrt(1.-(1.-d)*(1.-d))*r;}
vec3 env(vec3 r){float y=r.y+.12*sin(r.x*3.+t*.25)+.05*sin(r.x*9.-t*.4);vec3 c=mix(vec3(.015,.018,.022),vec3(.30,.33,.36),smoothstep(-.2,-.95,y));c=mix(c,vec3(.96,.98,1.),smoothstep(.02,.07,y)*smoothstep(.62,.2,y));c=mix(c,vec3(.10,.12,.14),smoothstep(.55,.75,y));c+=vec3(1.1)*smoothstep(.06,.0,abs(y-.86))*.8;c+=vec3(1.)*smoothstep(.05,.02,abs(r.x*.8+r.y*.5-.62-.1*m.x));c+=vec3(1.,.36,.12)*smoothstep(.16,.0,abs(y+.42))*.55;return c;}
void main(){vec2 p=vec2(uv.x*ar,uv.y);float d=f(p),e=.0042;vec3 bg=vec3(.03,.034,.038)*(1.2-length(uv-vec2(.5,.6)));
float sh=smoothstep(.1,-.02,f(p+vec2(-.018,.03)));bg*=1.-.75*sh;vec3 col=bg;
float a=smoothstep(.0015,-.0015,d);if(a>0.){vec3 N=normalize(vec3(H(p-vec2(e,0))-H(p+vec2(e,0)),H(p-vec2(0,e))-H(p+vec2(0,e)),2.*e*.85));vec2 w=(vec2(fb(p*3.+t*.05),fb(p*3.+5.))-.5)*.22;N=normalize(N+vec3(w,0));vec3 V=normalize(vec3((uv-.5-m*.12)*vec2(ar,1.)*.55,-1.6));vec3 r=reflect(V,N);col=mix(col,env(r)*(.72+.4*pow(1.-N.z,2.)),a);}
col+=(h(gl_FragCoord.xy)-.5)*.012;C=vec4(pow(max(col,0.),vec3(.8)),1);}`);
    return { draw(t) { fit(c, 1.75, 1.7e6); const ar = c.width / c.height, tall = ar < 1, k = ar.toFixed(3); if (k !== key) { key = k; if (X) gl.deleteTexture(X); const h = tall ? 640 : 460, w = Math.round(h * ar); let y; const K = paper(w, h, x => { x.font = '400 200px "Bagel Fat One"'; const f = Math.min(200 * w * .9 / x.measureText('AIrony').width, h * .74); x.font = `400 ${f}px "Bagel Fat One"`; x.textAlign = 'center'; const by = h * (tall ? .4 : .46) + f * .16; x.fillText('AIrony', w / 2, by); y = 1 - (by - f * .045) / h; X = f / h; }); this.sz = X; X = texFloat(gl, w, h, sdf(K)); this.yb = y; }
      const melt = .5 - .5 * Math.cos(Math.min(1, Math.max(0, ((t + 1.5) % 13 - 1.5) / 11)) * Math.PI * 2); P.use(); gl.viewport(0, 0, c.width, c.height); P.tex({ X }); P.set({ ar, t, melt, yb: this.yb, sz: this.sz, m: [ptr.sx, ptr.sy] }); Q(); } };
  } };
