// 심사용 캡처. 심사위원이 같은 조건의 그림만 보고 비교하도록 항상 같은 크기와 순간을 찍는다.
//
//   node autoresearch/shots.mjs <사이트 폴더> <저장할 폴더> [--only hero,page]
//
// 첫 화면 움직임: 페이지가 window.__still(k) (k = 0~1) 를 제공하면 그 순간을 그려 0, 0.5, 1 세 장면을 찍는다.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';
const tools = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url);
const { chromium } = tools('playwright');
const [site, out, , o] = process.argv.slice(2), only = (o || 'hero,page').split(','); fs.mkdirSync(out, { recursive: true });
const srv = await serve(path.resolve(site)), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async (w, h) => { const m = w < 700, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 2 : 1, reducedMotion: 'reduce', locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), p = await c.newPage(); await p.goto(srv.url, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); return p; };
// 여러 장을 한 장으로 붙인다
const join = async (file, imgs, w, cols, gap = 12) => { const p = await b.newPage({ viewport: { width: cols * w + (cols - 1) * gap, height: 100 } }); await p.setContent(`<body style="margin:0;background:#808080;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px;align-items:start">${imgs.map(i => `<img style="width:${w}px;display:block" src="data:image/png;base64,${i.toString('base64')}">`).join('')}</body>`); await p.waitForFunction(() => [...document.images].every(i => i.complete)); await p.screenshot({ path: path.join(out, file), fullPage: true }); await p.close(); };
async function hero(w, h, file, width, cols) {
  const p = await open(w, h), has = await p.evaluate(() => typeof window.__still === 'function'), im = [];
  for (const k of has ? [0, .5, 1] : [0]) { if (has) { await p.evaluate(k => window.__still(k), k); await p.waitForTimeout(250); } im.push(await p.screenshot()); }
  fs.writeFileSync(path.join(out, file.replace('.png', '-0.png')), im[0]); await join(file, im, width, cols); await p.context().close();
}
async function page(w, h, tile, width, cols, file) {
  const p = await open(w, h); // 스크롤로 나타나는 요소가 있으면 모두 지나가며 깨운다
  await p.evaluate(async () => { document.querySelectorAll('details').forEach((d, i) => { d.open = i === 0; }); for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 40)); } scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(400);
  const H = await p.evaluate(() => document.documentElement.scrollHeight), full = await p.screenshot({ fullPage: true }); fs.writeFileSync(path.join(out, file + '-full.png'), full);
  const im = []; for (let y = 0; y < H; y += tile) im.push(await p.screenshot({ fullPage: true, clip: { x: 0, y, width: w, height: Math.min(tile, H - y) } }));
  let n = 1; for (let i = 0; i < im.length; i += cols) await join(`${file}-${n++}.png`, im.slice(i, i + cols), width, cols); console.log(file, `${w}x${H}`, `${n - 1}장`); await p.context().close();
}
const jobs = []; if (only.includes('hero')) jobs.push(hero(1440, 900, 'hero-d.png', 1200, 1), hero(390, 844, 'hero-m.png', 480, 3)); await Promise.all(jobs);
if (only.includes('page')) await Promise.all([page(1440, 900, 1700, 1440, 1, 'page-d'), page(390, 844, 1500, 390, 4, 'page-m')]);
await b.close(); srv.close();
