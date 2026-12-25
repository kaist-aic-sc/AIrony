// 시안 목록에 쓰는 그림을 다시 찍는다. 시안의 첫 화면을 고친 뒤에 돌린다.
//
//   node autoresearch/thumbs.mjs [시안,시안]     노트북 thumb/<시안>.jpg 960x600, 휴대폰 thumb/<시안>-m.jpg 540x944
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright');
// 찍는 순간(초). 노트북, 휴대폰 순서. 화면은 움직이므로 글자가 가장 잘 읽히는 때를 고른다
const AT = { mobius: [2.5, 2.5], solid: [2.5, 2.5], switch: [4, 4], snow: [5, 5], domino: [4.5, 4.5], yarn: [5, 5], lines: [2.5, 2.5], chrome: [3.4, 3.4], stairs: [2.5, 2.5], filings: [4, 4], captcha: [2.5, 2.5], hand: [2.5, 2.5], fire: [2.5, 2.5], posters: [1.5, 1.5], scan: [1.6, 1.6], pencil: [1.41, 1.41] };
const root = fileURLToPath(new URL('..', import.meta.url)), ids = process.argv[2]?.split(',') ?? Object.keys(AT), srv = await serve(root), jobs = ids.flatMap(id => [[id, 0], [id, 1]]);
await Promise.all([0, 1, 2].map(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (let j; (j = jobs.shift());) {
    const [id, m] = j, w = m ? 360 : 1440, h = m ? 629 : 900, c = await b.newContext({ viewport: { width: w, height: h + 56 }, isMobile: !!m, hasTouch: !!m, deviceScaleFactor: m ? 3 : 1 }), p = await c.newPage();
    await p.goto(`${srv.url}#${id}`); await p.waitForSelector('body[data-ready]', { timeout: 60000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.evaluate(t => window.__shot(t), AT[id][m]); await p.waitForTimeout(500);
    const png = (await p.screenshot({ clip: { x: 0, y: 0, width: w, height: h } })).toString('base64');
    // 크게 찍어서 줄여야 글자 가장자리가 곱다
    const jpg = await p.evaluate(async ([s, W, H]) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = await createImageBitmap(i, { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' }), c = new OffscreenCanvas(W, H); c.getContext('2d').drawImage(k, 0, 0); const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: .82 })).arrayBuffer()); let o = ''; for (const x of u) o += String.fromCharCode(x); return btoa(o); }, [png, m ? 540 : 960, m ? 944 : 600]);
    const f = `thumb/${id}${m ? '-m' : ''}.jpg`; fs.writeFileSync(path.join(root, f), Buffer.from(jpg, 'base64')); console.log(f, (Buffer.byteLength(jpg, 'base64') / 1024).toFixed(0) + 'KB'); await c.close();
  }
  await b.close();
}));
srv.close();
