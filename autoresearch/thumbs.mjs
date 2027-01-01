// 시안 목록에 쓰는 그림을 다시 찍는다. 시안의 첫 화면을 고친 뒤에 돌린다.
//
//   node autoresearch/thumbs.mjs [시안,시안]     노트북 mockups/thumb/<시안>.jpg 960x600, 휴대폰은 <시안>-m.jpg 540x944
//   완성안은 pencil-site(지금 홈페이지), one 이라고 적는다. 목록에서 크게 보여서 1920x1000, 1080x1822 로 찍는다. 휴대폰 것은 제목이 끝나는 658 까지만 자른다
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright');
// 찍는 순간(초). 노트북, 휴대폰 순서. 화면은 움직이므로 글자가 가장 잘 읽히는 때를 고른다
const AT = { mobius: [2.5, 2.5], solid: [2.5, 2.5], switch: [4, 4], snow: [5, 5], domino: [4.5, 4.5], yarn: [5, 5], lines: [2.5, 2.5], chrome: [3.4, 3.4], stairs: [2.5, 2.5], filings: [4, 4], captcha: [2.5, 2.5], hand: [2.5, 2.5], fire: [2.5, 2.5], posters: [1.5, 1.5], scan: [1.6, 1.6], pencil: [1.41, 1.41],
  pencil0: [1.5, 1.5], ext: [1.5, 1.5], crack: [1.5, 1.5], zipper: [1.4, 1.4], vacuum: [1.5, 1.5], plug: [1.6, 1.6], bricks: [1.2, 1.2],
  // mockups/draft/ 의 페이지는 초 대신 진행 정도: 0 은 처음, 1 은 다 고친 뒤. 셋째 값은 열고 나서 기다릴 시간(ms)
  block: [0, 0], pieces: [0, 0], strip: [0, 0], box: [1, 1, 4500], photos: [1, 1], photos2: [1, 1], letters: [1, 1], letters2: [1, 1], wrong: [1, 1], wrong2: [1, 1], wrong3: [1, 1],
  tiles: [0, 0], 'tiles-pink': [0, 0], 'tiles-orange': [0, 0], 'tiles-mint': [0, 0], tiles2: [0, 0], king: [0, 0], king2: [0, 0], robot: [0, 0], robot2: [0, 0], robot3: [0, 0], robot4: [0, 0], bent: [0, 0, 2500], one: [0, 0], 'pencil-site': [0, 0] }, SITE = { one: 'one/', 'pencil-site': '' };
const root = fileURLToPath(new URL('..', import.meta.url)), ids = process.argv[2]?.split(',') ?? Object.keys(AT), srv = await serve(root), jobs = ids.flatMap(id => [[id, 0], [id, 1]]);
await Promise.all([0, 1, 2].map(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (let j; (j = jobs.shift());) {
    const [id, m] = j, one = id in SITE, w = m ? (one ? 390 : 360) : 1440, h = one ? (m ? (id === 'one' ? 844 : 640) : 750) : m ? 629 : 900, c = await b.newContext({ viewport: { width: w, height: one ? h : h + 56 }, isMobile: !!m, hasTouch: !!m, deviceScaleFactor: m || one ? 3 : 1, reducedMotion: one ? 'reduce' : null }), p = await c.newPage();
    await p.goto(srv.url + (one ? SITE[id] : 'mockups/#' + id)); if (!one) await p.waitForSelector('body[data-ready]', { timeout: 60000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const f = p.frames()[1]; if (f) { await f.waitForLoadState(); await f.evaluate(() => document.fonts.ready); await p.waitForTimeout(AT[id][2] ?? 400); }
    if (!one) await p.evaluate(t => window.__shot(t), AT[id][m]); await p.waitForTimeout(f ? 1200 : 500);
    const png = (await p.screenshot({ clip: { x: 0, y: 0, width: w, height: one && m ? 658 : h }, fullPage: true })).toString('base64');
    // 크게 찍어서 줄여야 글자 가장자리가 곱다
    const jpg = await p.evaluate(async ([s, W, H]) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = await createImageBitmap(i, { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' }), c = new OffscreenCanvas(W, H); c.getContext('2d').drawImage(k, 0, 0); const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: .82 })).arrayBuffer()); let o = ''; for (const x of u) o += String.fromCharCode(x); return btoa(o); }, [png, ...(one ? (m ? [1080, 1822] : [1920, 1000]) : m ? [540, 944] : [960, 600])]);
    const o = `mockups/thumb/${id}${m ? '-m' : ''}.jpg`; fs.writeFileSync(path.join(root, o), Buffer.from(jpg, 'base64')); console.log(o, (Buffer.byteLength(jpg, 'base64') / 1024).toFixed(0) + 'KB'); await c.close();
  }
  await b.close();
}));
srv.close();
