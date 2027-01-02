// 홈페이지의 공유 미리보기 그림 og.png(1200x630)와 홈 화면 아이콘 touch.png(180x180)를 다시 만든다. 첫 화면을 미리보기 비율에 맞춰 다시 놓고 찍는다
// 그림이 달라졌으면 그 그림을 부르는 페이지에서 주소 뒤의 숫자(og.png?v=2)를 하나 올린다. 주소가 그대로면 카카오톡이 전에 저장한 그림을 계속 보여 준다
//   node autoresearch/art/pencil/og.mjs      playwright 가 필요하다. 다른 곳에 설치했다면 AR_TOOLS=<node_modules가 있는 폴더>
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { serve } from '../../serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright'), dir = fileURLToPath(new URL('../../..', import.meta.url));
const PNG = ['og.png', 'touch.png'], read = f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f)) : Buffer.alloc(0), old = PNG.map(read);
const srv = await serve(dir), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await p.goto(srv.url); await p.addStyleTag({ content: `nav,.act,.skip{display:none!important}.top{position:absolute!important;inset:0 0 auto;height:auto!important;padding:34px 44px 0!important;background:none!important;border:0!important}.top .logo{translate:none!important}.top .logo svg{height:58px!important;width:auto!important}
.hero{--k:10.9px!important;height:630px;min-height:0!important;padding:0 44px 44px!important;margin:0!important}.hero h1{display:block!important}.hero .w{--u:39.5px!important}.hero .ln+.ln{margin:.3em 0 0!important;text-align:right}.info{position:absolute;left:46px;bottom:46px;background:none!important;padding:0!important;margin:0!important;font-size:28px!important;line-height:1.5!important;display:block!important;width:max-content}.info p{display:block!important}` });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: path.join(dir, 'og.png') });
const q = await b.newPage({ viewport: { width: 180, height: 180 } }); await q.setContent(`<style>body{margin:0;background:#f4f3ef}svg{display:block;width:150px;height:150px;margin:15px}</style>${fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8')}`); await q.screenshot({ path: path.join(dir, 'touch.png') });
await b.close(); srv.close();
PNG.forEach((f, i) => {
  const now = read(f), same = now.equals(old[i]), hit = []; if (!same) for (const h of ['index.html', 'pencil/index.html', 'mockups/index.html']) { const p = path.join(dir, h), t = fs.readFileSync(p, 'utf8'), n = t.replaceAll(new RegExp(`(?<=["/])${f.replace('.', '\\.')}\\?v=(\\d+)`, 'g'), (_, v) => `${f}?v=${+v + 1}`); if (n !== t) { fs.writeFileSync(p, n); hit.push(h); } }
  console.log(f, Math.round(now.length / 1024) + 'KB', same ? '그대로' : `바뀜. 숫자를 올린 곳: ${hit.join(', ') || '없음'}`);
});
