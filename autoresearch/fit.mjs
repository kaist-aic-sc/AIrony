// 휴대폰에서 주소창이 보일 때도 첫 화면의 문장(완성안에서는 버튼과 안내까지)이 다 보이는지 잰다: AR_TOOLS=<폴더> node autoresearch/fit.mjs <사이트 폴더>
// shots.mjs 의 휴대폰 그림은 높이가 844px 라서 실제로 보이는 화면보다 길다. 아이폰의 높이는 Playwright 기기 목록에서 가져왔다
import path from 'node:path'; import { createRequire } from 'node:module'; import { serve } from './serve.mjs';
const { chromium } = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url)('playwright');
const SIZES = [[360, 640, '갤럭시'], [360, 732, '갤럭시, 픽셀 9'], [375, 629, '아이폰 13 미니'], [390, 651, '아이폰 17e'], [390, 664, '아이폰 14'], [393, 659, '아이폰 16'], [402, 681, '아이폰 17'], [412, 740, '화면이 큰 안드로이드'], [430, 739, '아이폰 16 플러스'], [440, 763, '아이폰 17 프로 맥스'], [768, 954, '아이패드']];
const b = await chromium.launch(), s = await serve(path.resolve(process.argv[2] || 'site')); let bad = 0;
const rows = await Promise.all(SIZES.map(async ([w, h, name]) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await p.goto(s.url); await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => ({ end: Math.max(...[...document.querySelectorAll('[data-hit],.info .act,.info .act *')].map(e => e.getBoundingClientRect().bottom)), wide: document.documentElement.scrollWidth - innerWidth })); await p.close();
  const over = Math.round(r.end - h), ok = over <= 4 && r.wide <= 0; if (!ok) bad++;
  return `${ok ? '통과' : '넘침'}  ${w}x${h} ${name}: 끝 ${Math.round(r.end)}px${over > 0 ? `, 화면보다 ${over}px 아래` : ''}`;
}));
console.log(rows.join('\n')); await b.close(); s.close(); process.exit(bad ? 1 : 0);
