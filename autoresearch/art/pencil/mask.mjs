// 멈춘 첫 화면에서 글씨가 지워진 모양을 play.js 로 그려 꺼낸다. 움직임이 끝난 장면과 멈춘 그림이 똑같아야 해서 같은 코드를 쓴다
//   node autoresearch/art/pencil/mask.mjs <출력.png>      playwright 가 필요하다. 다른 곳에 설치했다면 AR_TOOLS=<node_modules가 있는 폴더>
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { serve } from '../../serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright'), dir = fileURLToPath(new URL('../../..', import.meta.url)), srv = await serve(dir), b = await chromium.launch(), p = await b.newPage();
const js = fs.readFileSync(path.join(dir, 'play.js'), 'utf8'), line = 'io.observe(word);'; if (js.split(line).length !== 2) throw new Error('play.js 에서 꺼낼 자리를 찾지 못했습니다: ' + line);
await p.route('**/play.js', r => r.fulfill({ contentType: 'text/javascript', body: js.replace(line, 'fresh(); show(1); window.__mask = mask.toDataURL("image/png");') })); await p.goto(srv.url);
const u = await (await p.waitForFunction(() => window.__mask)).jsonValue(); fs.writeFileSync(process.argv[2], Buffer.from(u.split(',')[1], 'base64')); await b.close(); srv.close();
