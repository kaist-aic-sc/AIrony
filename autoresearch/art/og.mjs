// 공유 미리보기 그림 og.png(1200x630)을 첫 화면과 같은 짜임으로 만든다: node autoresearch/art/og.mjs <사이트 폴더> [출력 파일]
// playwright 가 필요하다. 다른 곳에 설치했다면 AR_TOOLS=<node_modules가 있는 폴더>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright'), dir = path.resolve(process.argv[2]), out = process.argv[3] || path.join(dir, 'og.png');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), css = fs.readFileSync(path.join(dir, 'style.css'), 'utf8');
const L = [...html.slice(html.indexOf('<h1>'), html.indexOf('</h1>')).matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
const nose = css.match(/\n\.nose\{position:absolute;overflow:hidden;([^}]*)\}/)[1], up = css.match(/\.bot img\{position:absolute;left:0;top:([-.\d]+%)/)[1];
const v = (re, i = 1) => +nose.match(re)[i], O = /transform-origin:(-?[\d.]+)% ([\d.]+)%/, W = 404, deg = v(/rotate\((-?[\d.]+)deg/); // 로봇의 너비와 코의 기울기
const hole = [(v(/left:([\d.]+)/) + v(O) / 100 * v(/width:([\d.]+)/)) / 100 * W, (v(/top:([\d.]+)/) + v(O, 2) / 100 * v(/height:([\d.]+)/)) / 100 * W * 1288 / 1120]; // 콧구멍의 자리
const words = [...html.slice(html.indexOf('class="play"'), html.indexOf('</section>')).matchAll(/<b( class="bad"[^>]*)?>(?:<span>)?([^<]+)(?:<\/span>)?<\/b>(?=(?:<span class="vh">[^<]*<\/span>)?<\/button>)/g)].map(m => [m[2], !!m[1]]), ask = html.match(/<div class="ask"[^>]*><h2>([^<]+)/)[1];
const wave = (css.match(/\.bad span::after\{[^}]*?background:(url\("data:[^"]+"\))/) || [])[1]; // 틀린 말 밑의 빨간 물결줄
const u = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64');
const page = `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:Big;src:url(${u('fonts/big.woff2', 'font/woff2')})}@font-face{font-family:Plex;font-weight:700;src:url(${u('fonts/head.woff2', 'font/woff2')})}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#fff;color:#000;display:grid;grid-template:138px 92px repeat(3,minmax(0,1fr))/404px minmax(0,1fr);gap:6px;font:700 40px/1.2 Plex;letter-spacing:-.03em;word-break:keep-all}
.n{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.n i{background:#ffd509;display:block;min-height:0}.n svg{width:100%;height:138px;padding:8px 14px;display:block}
.k{grid-area:2/1/6/2;background:#ffd509;position:relative;z-index:1;clip-path:inset(0 -900px 0 0)}.k div{position:absolute;left:0;top:0;width:${W}px;aspect-ratio:1120/1288}.k img{position:absolute;left:0;top:${up};width:100%;height:auto;clip-path:inset(0 1px)}.k i{position:absolute;overflow:hidden;${nose}}.k i::before{content:"";position:absolute;inset:0;background:url(${u('img/nose.webp', 'image/webp')}) 0 0/100% 100%;transform-origin:0 50%;transform:translateX(calc(var(--len) - 97%)) scale(.97)}
.q{background:#0b57cf;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 30px;font-size:46px}.q span{white-space:nowrap}.q small{flex:none;font-size:27px;line-height:1.28;text-align:right;letter-spacing:-.02em}
.w{background:#ffd509;display:grid;place-items:center;font:400 ${wave ? 106 : 119}px/1 Big;letter-spacing:-.02em;padding-bottom:6px;min-height:0}.w span{position:relative}
${wave ? `.bad{padding-bottom:26px}.bad span::after{content:"";position:absolute;left:0;right:0;bottom:-.13em;height:.13em;background:${wave} 0 0/.3em 100% round}` : ''}
</style><div class=n>${L.map(d => `<i><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path fill-rule="evenodd" d="${d}"/></svg></i>`).join('')}</div>
<div class=k><div><img src="${u('img/robot.webp', 'image/webp')}"><i></i></div></div><div class=q><span>${ask}</span><small>KAIST 2박 3일 해커톤<br>2. 2.(화) – 2. 4.(목)</small></div>
${words.map(([w, bad]) => `<div class="w${bad ? ' bad' : ''}"><span>${w}</span></div>`).join('\n')}`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(page); await p.evaluate(() => document.fonts.ready);
// 질문이 한 줄에 들어가게 글자를 줄이고, 코끝이 틀린 말 바로 앞에 닿게 로봇의 높이와 코의 길이를 정한다. 1.04 는 가슴의 명패까지 보이는 높이다
await p.evaluate(() => { const q = document.querySelector('.q'), h = q.firstElementChild; let n = 46; while (n > 28 && (h.offsetHeight > n * 1.6 || h.getBoundingClientRect().right + 24 > q.lastElementChild.getBoundingClientRect().left)) h.style.fontSize = --n + 'px'; });
await p.evaluate(([[x, y], a]) => { const R = e => e.getBoundingClientRect(), k = document.querySelector('.k div'), w = document.querySelector('.bad'), g = document.createRange(); g.selectNodeContents(w); const o = R(k.parentElement), t = R(w), dx = R(g).left - 8 - o.left - x; k.style.top = Math.max(12, Math.min(o.height - 1.04 * k.offsetWidth, t.top + t.height / 2 - o.top - dx * Math.tan(a) - y)) + 'px'; k.style.setProperty('--len', dx / Math.cos(a) + 'px'); }, [hole, deg * Math.PI / 180]);
 await p.waitForTimeout(200); await p.screenshot({ path: out }); await b.close(); console.log(out, words.map(w => w[0]).join(' '), Math.round(fs.statSync(out).size / 1024) + 'KB');
