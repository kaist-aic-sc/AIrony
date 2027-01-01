// 고정 평가 장치. 실험하는 동안에는 이 파일을 고치지 않는다(기준이 흔들리면 비교가 무의미해진다).
//
//   node autoresearch/evaluate.mjs <사이트 폴더> [--only facts,layout,axe,behave,states,perf] [--json 결과.json]
//
// 필요한 도구: playwright, axe-core, lighthouse. 다른 곳에 설치했다면 AR_TOOLS=<node_modules가 있는 폴더>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const tools = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url);
const { chromium } = tools('playwright');

const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
const site = path.resolve(args[0] || 'site');
const only = (opt('only') || 'facts,layout,axe,behave,states,perf').split(',');
const { C } = await import(pathToFileURL(path.join(here, '..', 'content.js')));

const fails = [], warns = [], metrics = {};
const fail = (gate, msg) => fails.push(`[${gate}] ${msg}`), warn = (gate, msg) => warns.push(`[${gate}] ${msg}`);
const norm = s => s.replace(/[‘’“”"']/g, '').replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
const tight = s => norm(s).replace(/\s/g, ''), HIDDEN = process.env.AR_HIDDEN ? fs.readFileSync(process.env.AR_HIDDEN, 'utf8').split('\n').map(tight).filter(Boolean) : [];

// ---------- 동시에 여러 실험이 돌아도 화면 그리기가 겹쳐 측정이 흔들리지 않게 자리를 나눠 쓴다 ----------
async function slot(name, n, fn) {
  const base = path.join(os.tmpdir(), 'airony-slots'); fs.mkdirSync(base, { recursive: true });
  const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };
  for (;;) {
    for (let i = 0; i < n; i++) {
      const f = path.join(base, name + i);
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); } catch {
        let p = 0; try { p = +fs.readFileSync(f, 'utf8'); } catch { /* 방금 지워짐 */ }
        if (p && !alive(p)) fs.rmSync(f, { force: true });
        continue;
      }
      try { return await fn(); } finally { fs.rmSync(f, { force: true }); }
    }
    await new Promise(r => setTimeout(r, 400));
  }
}

const srv = await serve(site), URL0 = srv.url;
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: GL });

// 화면을 열고 콘솔 오류, 실패한 요청, 외부 요청을 모은다
async function open(o = {}) {
  const { w = 390, h = 844, mobile = w < 700, reduced = true, js = true, init, config, url = URL0 } = o;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, javaScriptEnabled: js, reducedMotion: reduced ? 'reduce' : 'no-preference', locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(), errs = [], ext = new Set();
  p.on('pageerror', e => errs.push('스크립트 오류: ' + e.message));
  p.on('console', m => m.type() === 'error' && errs.push('콘솔 오류: ' + m.text()));
  p.on('response', r => { if (r.status() >= 400) errs.push(`응답 ${r.status()}: ${r.url()}`); });
  p.on('request', r => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && u.origin !== srv.origin) ext.add(u.host); });
  if (init) await p.addInitScript(init);
  if (config !== undefined) await p.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: config }));
  await p.goto(url, { waitUntil: 'load', timeout: 45000 });
  await p.evaluate(() => document.fonts?.ready).catch(() => {});
  await p.waitForTimeout(js ? 350 : 50);
  return { p, ctx, errs, ext };
}
const text = p => p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.body.innerText + ' ' + [...document.querySelectorAll('[hidden],[role=tabpanel]')].map(x => x.textContent).join(' '); });

// ---------- 1. 사실 ----------
// content.js 의 확정 내용이 빠짐없이 들어 있는지, 없는 내용을 지어내지 않았는지
// 주제는 해커톤 당일까지 비공개다. 짐작하게 하는 낱말은 여기에도 적지 말고, 저장소 밖 파일에 한 줄에 하나씩 적어 AR_HIDDEN 으로 알려 준다
function facts(raw, where) {
  const t = tight(raw), has = (label, re) => { if (!(typeof re === 'string' ? t.includes(tight(re)) : re.test(t))) fail('사실', `${where}: ${label} 없음`); };
  has('연도', /2027/); has('시작일', /2[.월]2[.일]/); has('종료일', /2[.월]4[.일]|[-~]4일/); has('요일', /\(화\)|화요일|화-목|화~목/); has('기간', /2박3일/);
  has('대상', /KAIST재학생/); has('인원', /40명/); has('팀 인원', /3[~-]4명/); has('현장 팀 구성', /현장/); has('개인 신청', /개인/);
  has('결과물', /데모/); has('API 크레딧', /API크레딧/); has('GPU', /GPU/); has('멘토링', /멘토링/); has('전공 무관', /전공/); has('기숙사', /기숙사/);
  for (const [d, , , rows] of C.days) for (const [tm, name, sub] of rows) { has(`일정 ${d} ${tm} ${name}`, new RegExp(`${tm}.{0,14}${tight(name)}|${tight(name)}.{0,14}${tm}`)); if (/\d/.test(sub)) has(`일정 ${d} ${sub}`, sub); }
  for (const [a, n] of C.judge) { const i = t.indexOf(tight(a) ), j = new RegExp(`(${tight(a)}.{0,60}${n}%?)|(${n}%?.{0,60}${tight(a)})`); if (i < 0 || !j.test(t)) fail('사실', `${where}: 심사 기준 ${a} ${n} 없음`); }
  has('주제는 당일에 공개한다는 안내', /주제는해커톤당일[^.]{0,30}공개합니다/); has('슬로건', tight(C.motto.join('')));
  const hide = ['해결예시', '문제예시', '주제예시', ...HIDDEN];
  const hint = t.match(new RegExp(`.{0,12}(${hide.join('|')}).{0,12}`)); if (hint) fail('비공개', `${where}: 주제를 짐작하게 하는 표현이 남아 있음 (${hint[0]})`);
  for (const x of C.host) has(`주관 ${x}`, x);
  for (const [q] of C.faq) has(`질문 "${q}"`, q);
  if (/후원사\d|loremipsum|\bTODO\b|\bTBD\b|undefined|NaN|\[object/i.test(t)) fail('사실', `${where}: 임시 문구가 남아 있음 (${t.match(/.{0,12}(후원사\d|loremipsum|TODO|TBD|undefined|NaN|\[object).{0,12}/i)?.[0]})`);
}
// 비공개로 둔 항목은 아직 정해지지 않았다고 밝혀야 하고, 금액이나 건물 이름이 나오면 안 된다
function secrets(raw, where) {
  const t = norm(raw);
  for (const k of ['장소', '신청', '시상']) if (!new RegExp(`${k}[^.]{0,40}(추후|공개|확정|정해지|미정|안내|준비)|(추후|공개|확정|정해지|미정)[^.]{0,40}${k}`).test(t)) fail('비공개', `${where}: '${k}'이(가) 아직 공개 전이라는 안내가 없음`);
  const bad = t.match(/\d[\d,]*\s*(만\s*원|원\b|달러|USD|KRW)|₩\s*\d|총상금|상금\s*\d|\b[NEWS]\d{1,2}(-\d)?\s*(동|건물|호|층)|강당|학술문화관|창의학습관|스포츠컴플렉스/g);
  if (bad) fail('비공개', `${where}: 공개 전이거나 확인되지 않은 정보로 보이는 표현 ${JSON.stringify(bad)}`);
}
// 본문의 숫자가 모두 content.js 에서 온 것인지. 실시간 값(D-day 등)은 data-live 로 표시한다
async function numbers(p) {
  const src = JSON.stringify(C) + ' 2027 2 3 4 1 0 50 100'; const ok = new Set((src.match(/\d+/g) || []).map(Number));
  const found = await p.evaluate(() => { const o = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.closest('script,style,noscript,[data-live],[aria-hidden=true]')) continue; for (const m of w.currentNode.data.matchAll(/\d+/g)) o.push([+m[0], w.currentNode.data.trim().slice(0, 50)]); } return o; });
  const odd = found.filter(([n]) => !ok.has(n)); if (odd.length) fail('사실', `자료에 없는 숫자: ${odd.slice(0, 6).map(([n, s]) => `${n} ("${s}")`).join(', ')}`);
}
async function runFacts() {
  const a = await open({ w: 1280, h: 800 }); const ta = await text(a.p); facts(ta, '일반'); secrets(ta, '일반'); await numbers(a.p); metrics.chars = ta.length; metrics.later = (norm(ta).match(/추후/g) || []).length;
  if (a.errs.length) fail('오류', a.errs.slice(0, 4).join(' / '));
  metrics.externalHosts = [...a.ext]; if (a.ext.size) warn('외부', `외부 주소에 의존: ${[...a.ext].join(', ')}`);
  const head = await a.p.evaluate(() => { const g = s => document.querySelector(s), c = (s, k = 'content') => g(s)?.getAttribute(k) || ''; return { title: document.title, lang: document.documentElement.lang, desc: c('meta[name=description]'), ogt: c('meta[property="og:title"]'), ogd: c('meta[property="og:description"]'), ogi: c('meta[property="og:image"]'), ogu: c('meta[property="og:url"]'), canon: c('link[rel=canonical]', 'href'), tw: c('meta[name="twitter:card"]'), theme: c('meta[name=theme-color]'), icon: !!g('link[rel~=icon]'), touch: !!g('link[rel=apple-touch-icon]'), h1: document.querySelectorAll('h1').length, robots: c('meta[name=robots]'), hs: [...document.querySelectorAll('h1,h2,h3,h4')].map(h => +h.tagName[1]) }; });
  if (head.lang !== 'ko') fail('검색·공유', 'html lang 이 ko 가 아님'); if (head.h1 !== 1) fail('검색·공유', `h1 이 ${head.h1}개`);
  for (const [k, n] of [['title', '제목'], ['desc', '설명'], ['ogt', 'og:title'], ['ogd', 'og:description'], ['ogi', 'og:image'], ['ogu', 'og:url'], ['canon', 'canonical'], ['tw', 'twitter:card'], ['theme', 'theme-color'], ['icon', '파비콘'], ['touch', 'apple-touch-icon']]) if (!head[k]) fail('검색·공유', `${n} 없음`);
  if (/noindex/.test(head.robots)) fail('검색·공유', 'noindex 가 걸려 있음'); if (head.ogi && !/^https:\/\//.test(head.ogi)) fail('검색·공유', 'og:image 는 https 절대 주소여야 함');
  if (head.ogi) { const f = path.join(site, path.basename(new URL(head.ogi, URL0).pathname)); if (!fs.existsSync(f)) fail('검색·공유', `og:image 파일이 없음: ${path.basename(f)}`); else { const kb = fs.statSync(f).size / 1024, d = size(f); metrics.ogKB = Math.round(kb); if (kb > 600) fail('검색·공유', `og:image 가 ${Math.round(kb)}KB (600KB 이하)`); if (d && (d[0] !== 1200 || d[1] !== 630)) fail('검색·공유', `og:image 크기 ${d.join('x')} (1200x630)`); } }
  head.hs.reduce((q, h) => { if (h > q + 1) fail('구조', `제목 단계를 건너뜀 h${q} → h${h}`); return h; }, 0);
  await a.ctx.close();
  const b = await open({ w: 390, h: 844, js: false }); const tb = await b.p.locator('body').evaluate(x => x.innerText).catch(() => ''); const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&(ndash|#8211);/g, '–');
  facts(html, '자바스크립트 없이'); secrets(html, '자바스크립트 없이'); if (tb.length < ta.length * .55) fail('자바스크립트 없이', `보이는 글이 ${tb.length}자뿐 (평소 ${ta.length}자)`); await b.ctx.close();
}
function size(f) { const b = fs.readFileSync(f); if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)]; if (b[0] === 0xff) { let i = 2; while (i < b.length) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } } return null; }

// ---------- 2. 화면 깨짐 ----------
// 모바일 에뮬레이션은 내용이 넘치면 innerWidth 도 같이 커진다. 그래서 정한 화면 폭(W)을 직접 받아 비교한다
const probe = W => {
  const out = { over: document.documentElement.scrollWidth - W, cut: [], hit: [], tap: [], small: [] };
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''));
  const seen = e => { if (e.closest('.skip')) return false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; if (x.getAttribute('aria-hidden') === 'true') return false; if (s.clipPath === 'inset(50%)' || s.clip === 'rect(0px, 0px, 0px, 0px)') return false; if (x !== document.body && x !== document.documentElement && /auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1) return false; } return true; };
  const pinned = e => { for (let x = e; x; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };
  document.querySelectorAll('details').forEach(d => { d.open = true; });
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), T = [];
  while (w.nextNode()) { const n = w.currentNode, p = n.parentElement; if (!n.data.trim() || p.closest('script,style,noscript,svg,option') || !seen(p)) continue; const r = document.createRange(); r.selectNodeContents(n); const fs = parseFloat(getComputedStyle(p).fontSize); if (fs < 12.9) out.small.push(`${n.data.trim().slice(0, 20)} ${fs}px`);
    for (const b of r.getClientRects()) { if (b.width < 2 || b.height < 2) continue; if (b.left < -1.5 || b.right > W + 1.5) out.cut.push(`"${n.data.trim().slice(0, 24)}" ${Math.round(b.left)}~${Math.round(b.right)}/${W}`);
      for (let x = p; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const q = x.getBoundingClientRect(); if ((/hidden|clip/.test(s.overflowX) && (b.left < q.left - 2 || b.right > q.right + 2)) || (/hidden|clip/.test(s.overflowY) && (b.top < q.top - b.height * .3 || b.bottom > q.bottom + b.height * .3))) { out.cut.push(`"${n.data.trim().slice(0, 24)}" 이(가) ${name(x)} 밖으로 잘림`); break; } } }
      if (!pinned(p)) T.push({ p, s: n.data.trim().slice(0, 18), l: b.left, r: b.right, t: b.top + b.height * .22, b: b.bottom - b.height * .22 }); } }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], c = T[j]; if (a.p === c.p || a.p.contains(c.p) || c.p.contains(a.p)) continue; const x = Math.min(a.r, c.r) - Math.max(a.l, c.l), y = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (x > 3 && y > 2 && x * y > .12 * Math.min((a.r - a.l) * (a.b - a.t), (c.r - c.l) * (c.b - c.t))) out.hit.push(`"${a.s}" ↔ "${c.s}"`); }
  for (const e of document.querySelectorAll('a[href],button,summary,input,select,[role=button],[role=tab],[role=slider]')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); if (!r.width) continue; const lab = e.labels?.[0]?.getBoundingClientRect(), h = Math.max(r.height, lab?.height || 0), wd = Math.max(r.width, lab?.width || 0); const inline = getComputedStyle(e).display === 'inline' && e.closest('p,li,dd'); if (!inline && (h < 43.5 || wd < 43.5)) out.tap.push(`${name(e)} "${(e.textContent || e.ariaLabel || '').trim().slice(0, 14)}" ${Math.round(wd)}x${Math.round(h)}`); }
  for (const k of ['cut', 'hit', 'tap', 'small']) out[k] = [...new Set(out[k])]; return out;
};
async function runLayout() {
  const sizes = [[320, 640], [360, 740], [390, 844], [430, 932], [600, 900], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300], [844, 390]];
  await pool(sizes, 3, async ([w, h]) => {
    const { p, ctx, errs } = await open({ w, h, mobile: w < 900 }); const r = await p.evaluate(probe, w), at = `${w}x${h}`;
    if (r.over > 1) fail('화면', `${at}: 가로 스크롤 ${r.over}px`); if (r.cut.length) fail('화면', `${at}: 글자가 잘림 ${r.cut.slice(0, 3).join(', ')}${r.cut.length > 3 ? ` 외 ${r.cut.length - 3}` : ''}`);
    if (r.hit.length) fail('화면', `${at}: 글자가 겹침 ${r.hit.slice(0, 3).join(', ')}${r.hit.length > 3 ? ` 외 ${r.hit.length - 3}` : ''}`);
    if (w < 900 && r.tap.length) fail('화면', `${at}: 누르는 영역이 44px보다 작음 ${r.tap.slice(0, 4).join(', ')}`); if (r.small.length) fail('화면', `${at}: 13px보다 작은 글자 ${r.small.slice(0, 4).join(', ')}`);
    if (errs.length) fail('오류', `${at}: ${errs.slice(0, 2).join(' / ')}`);
    // 첫 화면에서 스크롤 없이 확인되는 정보
    if ((w === 390 && h === 844) || (w === 1440 && h === 900)) { const v = await p.evaluate(() => { const H = innerHeight, o = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode; if (!n.data.trim() || n.parentElement.closest('script,style,noscript,[aria-hidden=true]')) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width && b.bottom <= H + 1 && b.top >= 0 && getComputedStyle(n.parentElement).visibility !== 'hidden') o.push(n.data.trim()); } return o.join(' '); }); const t = tight(v), miss = [['이름', /AIrony/i], ['해커톤', /해커톤/], ['날짜', /2[.월]2/], ['대상', /KAIST/], ['재학생', /재학생/], ['주제', /AI가만든문제|AI-madeProblems/]].filter(([, re]) => !re.test(t)).map(x => x[0]); metrics[`firstView_${w}`] = 6 - miss.length; if (miss.length) fail('첫 화면', `${at}: 스크롤 없이 보여야 할 정보가 없음 — ${miss.join(', ')}`); }
    await ctx.close();
  });
  // 글자 크기 200%
  const z = await open({ w: 1280, h: 900, init: () => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }) }); const r = await z.p.evaluate(probe, 1280); if (r.over > 1) warn('화면', `글자 200%: 가로 스크롤 ${r.over}px`); if (r.hit.length) warn('화면', `글자 200%: 겹침 ${r.hit.slice(0, 2).join(', ')}`); await z.ctx.close();
}
async function pool(list, n, fn) { const q = list.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

// ---------- 3. 접근성 ----------
async function runAxe() {
  const src = fs.readFileSync(tools.resolve('axe-core/axe.min.js'), 'utf8'); let review = 0;
  await pool([[390, 844], [1440, 900]], 2, async ([w, h]) => {
    const { p, ctx } = await open({ w, h }); await p.evaluate(src); const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
    for (const v of r.violations) fail('접근성', `${w}px ${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`);
    review += r.incomplete.reduce((s, x) => s + x.nodes.length, 0); await ctx.close();
  }); metrics.axeReview = review;
}

// ---------- 4. 동작 ----------
async function runBehave() {
  await Promise.all([
    (async () => { // 키보드와 링크
      const { p, ctx } = await open({ w: 1280, h: 800 });
      const L = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({ h: a.getAttribute('href'), t: a.textContent.trim().slice(0, 20), b: a.target, r: a.rel, ok: a.getAttribute('href').startsWith('#') ? a.getAttribute('href') === '#' ? false : !!document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) : true })));
      for (const l of L) { if (!l.ok) fail('동작', `연결이 끊긴 링크 ${l.h} "${l.t}"`); if (/^(javascript:|$)/.test(l.h)) fail('동작', `빈 링크 "${l.t}"`); if (l.b === '_blank' && !/noopener/.test(l.r)) warn('동작', `새 창 링크에 noopener 없음 "${l.t}"`); if (!/^(#|https?:|mailto:|tel:|data:)/.test(l.h) && !fs.existsSync(path.join(site, l.h.split(/[?#]/)[0]))) fail('동작', `없는 파일로 가는 링크 ${l.h}`); }
      const n = await p.evaluate(() => document.querySelectorAll('a[href],button:not([disabled]),summary,input,select,[tabindex="0"]').length); const bad = new Set(); let last = '', stuck = 0;
      for (let i = 0; i < Math.min(n + 2, 70); i++) { await p.keyboard.press('Tab'); const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e), q = getComputedStyle(e, '::after'); return { k: e.tagName + (e.id || '') + (e.textContent || '').trim().slice(0, 16), v: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none' || (q.outlineStyle !== 'none' && parseFloat(q.outlineWidth) >= 2) }; }); if (!f) continue; if (!f.v) bad.add(f.k); stuck = f.k === last ? stuck + 1 : 0; last = f.k; if (stuck > 3) { fail('동작', `키보드 이동이 "${f.k}"에서 멈춤`); break; } }
      if (bad.size) fail('접근성', `키보드 초점 표시가 없음: ${[...bad].slice(0, 4).join(', ')}`);
      await ctx.close(); })(),
    (async () => { // 일정 파일
      const ics = fs.readdirSync(site).filter(f => f.endsWith('.ics')); if (!ics.length) return warn('동작', '캘린더 파일(.ics) 없음');
      const s = fs.readFileSync(path.join(site, ics[0]), 'utf8'); for (const [n, re] of [['시작일', /DTSTART[^:\n]*:20270202/], ['종료일', /DTEND[^:\n]*:(20270205\r?\n|20270204T)/], ['제목', /SUMMARY[^:\n]*:.*AIrony/], ['고유값', /UID:/], ['작성 시각', /DTSTAMP:\d{8}T\d{6}Z/]]) if (!re.test(s)) fail('동작', `캘린더 파일에 ${n} 이상`); if (!/\r\n/.test(s)) fail('동작', '캘린더 파일 줄바꿈이 CRLF가 아님'); })(),
    (async () => { // 움직임 줄이기: 끝없이 도는 애니메이션과 반복 그리기가 없어야 한다
      const { p, ctx } = await open({ w: 390, h: 844, init: COUNT }); await p.waitForTimeout(500); const a = await p.evaluate(() => __n()); await p.waitForTimeout(1000); const b = await p.evaluate(() => __n()); const inf = await p.evaluate(() => document.getAnimations().filter(x => x.playState === 'running' && x.effect?.getComputedTiming().iterations === Infinity).length); if (inf) fail('접근성', `움직임 줄이기 설정에서 끝없는 애니메이션 ${inf}개`); if (b.draw - a.draw > 3) fail('접근성', `움직임 줄이기 설정에서도 계속 그림 (1초에 ${b.draw - a.draw}번)`); await ctx.close(); })(),
    (async () => { // 첫 화면이 안 보일 때는 그리기를 멈춰야 배터리를 아낀다. 내려간 자리의 그림이 한 번 움직이고 멈출 때까지 6초 기다렸다가 센다
      const { p, ctx } = await open({ w: 390, h: 844, reduced: false, init: COUNT }); const mid = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map(x => { const r = x.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY, getComputedStyle(x).position]; }); const H = document.documentElement.scrollHeight; for (let y = innerHeight * 1.5; y < H - innerHeight; y += 200) if (!c.some(([t, b, q]) => q !== 'fixed' && b > y - 100 && t < y + innerHeight + 100)) return y; return null; });
      if (mid !== null) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), mid); await p.waitForTimeout(6000); const a = await p.evaluate(() => __n()); await p.waitForTimeout(1000); const b = await p.evaluate(() => __n()); metrics.idleDraws = b.draw - a.draw; if (b.draw - a.draw > 2) fail('성능', `안 보이는 화면을 계속 그림 (1초에 ${b.draw - a.draw}번)`); } await ctx.close(); })(),
    (async () => { // WebGL 을 쓸 수 없는 휴대폰
      const { p, ctx, errs } = await open({ w: 390, h: 844, init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...r) { return /webgl/.test(k) ? null : g.call(this, k, ...r); }; } }); if (errs.length) fail('WebGL 없이', errs.slice(0, 2).join(' / ')); const v = await p.evaluate(() => { const H = innerHeight; return [...document.querySelectorAll('h1,h1 *,main img,header img,svg,picture')].some(e => { const r = e.getBoundingClientRect(); return r.width > 80 && r.height > 20 && r.top < H && getComputedStyle(e).visibility !== 'hidden'; }); }); if (!v) fail('WebGL 없이', '첫 화면에 보이는 제목이나 그림이 없음'); await ctx.close(); })(),
  ]);
}
const COUNT = () => { let draw = 0; for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) if (C) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = C.prototype[k]; if (f) C.prototype[k] = function (...a) { draw++; return f.apply(this, a); }; } const T = self.CanvasRenderingContext2D?.prototype; if (T) for (const k of ['clearRect', 'fillRect', 'drawImage']) { const f = T[k]; T[k] = function (...a) { draw++; return f.apply(this, a); }; } self.__n = () => ({ draw }); };

// ---------- 5. 신청 상태 ----------
// config.js 만 바꿔서 접수 전 / 접수 중 / 마감이 제대로 바뀌는지
async function runStates() {
  if (!fs.existsSync(path.join(site, 'config.js'))) return fail('상태', 'config.js 가 없음');
  const src = fs.readFileSync(path.join(site, 'config.js'), 'utf8'); const keys = ['applyUrl', 'applyOpens', 'applyCloses', 'place', 'prize', 'sponsors']; for (const k of keys) if (!src.includes(k)) fail('상태', `config.js 에 ${k} 항목이 없음`);
  const cfg = o => `window.AIRONY=${JSON.stringify({ applyUrl: '', applyOpens: '', applyCloses: '', place: '', prize: '', sponsors: [], ...o })};`; const H = 36e5, iso = d => new Date(Date.now() + d * 24 * H).toISOString(); const link = 'https://example.com/form';
  await pool([
    ['접수 전', {}, async p => { const n = await p.locator(`a[href="${link}"]`).count(); if (n) fail('상태', '접수 전인데 신청 링크가 있음'); }],
    ['접수 예정', { applyUrl: link, applyOpens: iso(3), applyCloses: iso(10) }, async p => { if (await p.locator(`a[href="${link}"]:visible`).count()) fail('상태', '접수 시작 전인데 신청 링크가 열려 있음'); }],
    ['접수 중', { applyUrl: link, applyOpens: iso(-1), applyCloses: iso(5) }, async (p, t) => { if (!await p.locator(`a[href="${link}"]:visible`).count()) fail('상태', '접수 중인데 신청 링크가 없음'); if (/신청\s*기간[^.]{0,12}추후/.test(t)) fail('상태', '접수 중인데 신청 기간이 추후 공개로 나옴'); }],
    ['마감', { applyUrl: link, applyOpens: iso(-9), applyCloses: iso(-1) }, async (p, t) => { if (await p.locator(`a[href="${link}"]:visible`).count()) fail('상태', '마감됐는데 신청 링크가 열려 있음'); if (!/마감|종료/.test(t)) fail('상태', '마감 안내가 없음'); }],
    ['정보 공개', { place: '시험용 장소', prize: '시험용 시상 내역', sponsors: ['시험용 후원사 가', '시험용 후원사 나'] }, async (p, t) => { for (const x of ['시험용 장소', '시험용 시상 내역', '시험용 후원사 가', '시험용 후원사 나']) if (!t.includes(x)) fail('상태', `config.js 에 적은 "${x}"이(가) 화면에 안 나옴`); }],
  ], 3, async ([n, o, check]) => { for (const w of n === '접수 중' ? [390, 1280] : [390]) { const { p, ctx, errs } = await open({ w, h: 844, config: cfg(o) }); const t = await text(p); await check(p, t); if (errs.length) fail('상태', `${n}: ${errs[0]}`); const r = await p.evaluate(probe, w); if (r.over > 1 || r.cut.length || r.hit.length) fail('상태', `${n} ${w}px: 화면이 깨짐 ${[...r.cut, ...r.hit].slice(0, 2).join(', ')}`); await ctx.close(); } });
}

// 눌러도 아무 일이 없는 버튼이나 제자리로 가는 링크가 없어야 한다
async function runClicks() {
  const src = fs.existsSync(path.join(site, 'config.js')) ? fs.readFileSync(path.join(site, 'config.js'), 'utf8') : ''; const iso = d => new Date(Date.now() + d * 864e5).toISOString(), link = 'https://example.com/form';
  const more = o => src + `\nObject.assign(window.AIRONY,${JSON.stringify(o)});`;
  await pool([['접수 전', {}], ['접수 중', { applyUrl: link, applyOpens: iso(-1), applyCloses: iso(5) }], ['마감', { applyUrl: link, applyOpens: iso(-9), applyCloses: iso(-1) }]], 3, async ([state, o]) => {
    const { p, ctx } = await open({ w: 390, h: 844, config: more(o), init: () => { window.__hit = 0; const f = () => { window.__hit++; }; const arm = () => { new MutationObserver(f).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); addEventListener('scroll', f, true); }; document.readyState === 'loading' ? addEventListener('DOMContentLoaded', arm) : arm(); try { Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { f(); } }); } catch { /* 지원하지 않는 환경 */ } } });
    p.on('popup', x => x.close().catch(() => {})); await p.route(u => new URL(u).origin !== srv.origin, r => r.abort());
    const n = await p.locator('button,[role=button],summary,a[href^="#"]').count();
    for (let i = 0; i < Math.min(n, 60); i++) {
      const e = p.locator('button,[role=button],summary,a[href^="#"]').nth(i); if (!await e.isVisible().catch(() => false)) continue; if (await e.evaluate(x => x.matches('.skip') || !!x.closest('dialog')).catch(() => true)) continue;
      const label = (await e.evaluate(x => (x.textContent.trim() || x.ariaLabel || x.tagName).slice(0, 18)).catch(() => '')); const anchor = await e.evaluate(x => x.tagName === 'A' ? !!document.getElementById(decodeURIComponent(x.getAttribute('href').slice(1)))?.contains(x) : null);
      await e.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(60); const y = await p.evaluate(() => { window.__hit = 0; return scrollY; });
      try { await e.click({ timeout: 1500 }); } catch { fail('동작', `${state}: "${label}"을(를) 누를 수 없음 (다른 요소에 가려졌거나 움직임)`); continue; }
      await p.waitForTimeout(140); const s = await p.evaluate(() => ({ hit: window.__hit, y: scrollY })); if (anchor === true ? Math.abs(s.y - y) < 600 : anchor === null && !s.hit) fail('동작', `${state}: 눌러도 아무 일이 없는 "${label}"`);
      await p.keyboard.press('Escape').catch(() => {});
    } await ctx.close();
  });
}

// ---------- 6. 성능 (Lighthouse 모바일) ----------
async function runPerf() {
  const lh = (await import(pathToFileURL(tools.resolve('lighthouse')))).default; const port = 9300 + process.pid % 600; const b = await chromium.launch({ args: [...GL, `--remote-debugging-port=${port}`] });
  try { const runs = []; for (let i = 0; i < 2; i++) { const r = await lh(URL0, { port, logLevel: 'silent', output: 'json', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }); runs.push(r.lhr); }
    const g = l => ({ perf: Math.round(l.categories.performance.score * 100), a11y: Math.round(l.categories.accessibility.score * 100), bp: Math.round(l.categories['best-practices'].score * 100), seo: Math.round(l.categories.seo.score * 100), lcp: Math.round(l.audits['largest-contentful-paint'].numericValue), fcp: Math.round(l.audits['first-contentful-paint'].numericValue), tbt: Math.round(l.audits['total-blocking-time'].numericValue), cls: +l.audits['cumulative-layout-shift'].numericValue.toFixed(3), kb: Math.round(l.audits['total-byte-weight'].numericValue / 1024), bad: Object.values(l.audits).filter(a => a.score !== null && a.score < .9 && a.scoreDisplayMode === 'binary').map(a => a.id) });
    const best = runs.map(g).sort((x, y) => y.perf - x.perf)[0]; Object.assign(metrics, best); // 다른 작업이 겹쳐 느려진 쪽을 버린다
    if (best.a11y < 100) fail('성능', `Lighthouse 접근성 ${best.a11y}`); if (best.seo < 100) fail('성능', `Lighthouse 검색 ${best.seo}`); if (best.perf < 90) fail('성능', `Lighthouse 성능 ${best.perf} (90 이상)`); if (best.cls > .05) fail('성능', `화면 밀림 ${best.cls}`); if (best.kb > 1200) fail('성능', `전송량 ${best.kb}KB (1200KB 이하)`);
  } finally { await b.close(); }
}

const t0 = Date.now(), RUN = { facts: runFacts, layout: runLayout, axe: runAxe, behave: () => Promise.all([runBehave(), runClicks()]), states: runStates, perf: runPerf };
try {
  if (only.includes('facts') && !HIDDEN.length) warn('비공개', '주제를 짐작하게 하는 낱말은 보지 않았습니다. 낱말을 적은 파일을 AR_HIDDEN 으로 알려 주세요');
  await slot('render', 2, () => Promise.all(only.filter(k => k !== 'perf').map(k => RUN[k]().catch(e => fail(k, `평가 중 오류: ${e.message.split('\n')[0]}`)))));
  if (only.includes('perf')) await slot('perf', 1, () => RUN.perf().catch(e => fail('성능', `평가 중 오류: ${e.message.split('\n')[0]}`)));
} finally { await browser.close(); srv.close(); }
const result = { site: path.basename(site), pass: !fails.length, fails, warns, metrics, seconds: Math.round((Date.now() - t0) / 1000) };
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(result, null, 1));
console.log(`${result.pass ? '통과' : `탈락 ${fails.length}건`}  (${result.seconds}초)`); for (const f of fails) console.log('  ✗ ' + f); for (const w of warns) console.log('  · ' + w); console.log('  ' + JSON.stringify(metrics));
process.exit(result.pass ? 0 : 1);
