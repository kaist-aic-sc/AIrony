// one/ 의 공유 미리보기 그림 og.png(1200x630)와 홈 화면 아이콘 touch.png(180x180)를 다시 만든다. 첫 화면을 그대로 찍고 메뉴와 버튼만 뺀다
//   node autoresearch/art/og-one.mjs [폴더=one]      playwright 가 필요하다. 다른 곳에 설치했다면 AR_TOOLS=<node_modules가 있는 폴더>
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { serve } from '../serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright'), root = fileURLToPath(new URL('../..', import.meta.url)), dir = process.argv[2] ?? 'one';
const srv = await serve(root), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`${srv.url}${dir}/`); await p.addStyleTag({ content: '.top,.act,.skip{display:none!important}.hero{--w:calc(100vw - 2*var(--m))!important;--t:46px!important;--m:44px;min-height:630px!important;padding-bottom:36px!important}.info{font-size:36px!important;padding-top:0!important}' });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: path.join(root, dir, 'og.png') });
const q = await b.newPage({ viewport: { width: 180, height: 180 } }); await q.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${fs.readFileSync(path.join(root, dir, 'icon.svg'), 'utf8')}`); await q.screenshot({ path: path.join(root, dir, 'touch.png') });
await b.close(); srv.close(); for (const f of ['og.png', 'touch.png']) console.log(dir + '/' + f, Math.round(fs.statSync(path.join(root, dir, f)).size / 1024) + 'KB');
