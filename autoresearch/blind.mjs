// 심사 준비와 집계. 심사위원이 어느 쪽이 새것인지 모르게, 두 사이트의 그림과 글을 이름 없는 폴더 A, B에 섞어 담는다.
//
//   node autoresearch/blind.mjs make <작업 폴더> <새 사이트> <지금 사이트> [hm,hd,pm,pd,tx]
//       질문마다 순서를 바꾼 두 벌을 만들고, 심사(judge.workflow.js)에 넣을 args 를 출력한다
//   node autoresearch/blind.mjs tally <작업 폴더> <심사 결과.json>
//       질문별로 새 사이트가 이긴 수, 비긴 수, 진 수를 센다
//
// 질문: hm 휴대폰 첫 화면, hd 컴퓨터 첫 화면, pm 휴대폰 전체, pd 컴퓨터 전체, tx 글
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { serve } from './serve.mjs';
const LENS = { hm: /^hero-m\.png$/, hd: /^hero-d\.png$/, pm: /^page-m-\d+\.png$/, pd: /^page-d-\d+\.png$/, tx: /^text\.txt$/ };
const [cmd, dir, ...rest] = process.argv.slice(2), work = path.resolve(dir || '.'), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// 휴대폰 화면에 보이는 글을 위에서부터 뽑는다. #는 제목, [ ]는 누르는 것, 글 없이 그림만 있는 단추는 [그림: 설명]
async function text(site, out) {
  const tools = createRequire(process.env.AR_TOOLS ? path.join(process.env.AR_TOOLS, 'x.js') : import.meta.url), { chromium } = tools('playwright');
  const s = await serve(path.resolve(site)), b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), p = await c.newPage();
  await p.goto(s.url); await p.waitForTimeout(400);
  const t = await p.evaluate(() => {
    const lines = []; let line = '';
    const flush = () => { const x = line.replace(/\s+/g, ' ').trim(); if (x) lines.push(x); line = ''; };
    const walk = n => {
      if (n.nodeType === 3) { line += n.data; return; }
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|DIALOG|NOSCRIPT|CANVAS)$/i.test(n.tagName) || n.getAttribute('aria-hidden') === 'true' || n.hidden || n.classList.contains('skip')) return;
      const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const h = /^H([1-6])$/.exec(n.tagName), block = /^(block|flex|grid|list-item|table|table-row|flow-root)$/.test(cs.display), press = n.tagName === 'A' || n.tagName === 'BUTTON';
      if (block || h) flush(); if (h) line += '#'.repeat(+h[1]) + ' ';
      if (press && !n.textContent.trim()) { line += ` [그림: ${n.getAttribute('aria-label') || n.querySelector('img')?.alt || ''}] `; return; }
      if (press) line += ' ['; for (const c of n.childNodes) walk(c); if (press) line += '] ';
      if (block || h) flush(); else if (/flex|grid/.test(getComputedStyle(n.parentNode).display)) line += ' ';
    };
    walk(document.body); flush(); return lines.join('\n');
  });
  fs.writeFileSync(out, t + '\n'); await b.close(); s.close();
}

if (cmd === 'make') {
  const [fresh, now, q = 'hm,hd,pm,pd,tx'] = rest, lenses = q.split(','), here = import.meta.dirname, items = [], truth = {}; let n = 0;
  for (const f of ['shots', 'blind']) fs.rmSync(path.join(work, f), { recursive: true, force: true });
  for (const [k, site] of [['새것', fresh], ['지금', now]]) { const out = path.join(work, 'shots', k); fs.mkdirSync(out, { recursive: true }); if (q !== 'tx') execFileSync(process.execPath, [path.join(here, 'shots.mjs'), site, out], { stdio: 'ignore' }); if (lenses.includes('tx')) await text(site, path.join(out, 'text.txt')); }
  for (const lens of lenses) for (const [a, b] of [['새것', '지금'], ['지금', '새것']]) {
    const id = 'p' + String(++n).padStart(3, '0'), count = { A: a, B: b };
    for (const side of ['A', 'B']) { const from = path.join(work, 'shots', count[side]), to = path.join(work, 'blind', id, side), num = f => +f.replace(/\D/g, ''); fs.mkdirSync(to, { recursive: true }); const files = fs.readdirSync(from).filter(f => LENS[lens].test(f)).sort((x, y) => num(x) - num(y)); files.forEach((f, i) => fs.copyFileSync(path.join(from, f), path.join(to, i + 1 + path.extname(f)))); count[side] = files.length; }
    items.push([id, lens, count.A, count.B]); truth[id] = { lens, A: a, B: b };
  }
  items.sort(() => Math.random() - .5); fs.writeFileSync(path.join(work, 'truth.json'), JSON.stringify(truth)); console.log(JSON.stringify({ root: path.join(work, 'blind'), items }));
} else if (cmd === 'tally') {
  const truth = read(path.join(work, 'truth.json')), r = read(rest[0]), votes = r.votes || r.result.votes, sum = {};
  for (const v of votes) { const t = truth[v.id], w = t[v.winner]; (sum[t.lens] ||= [0, 0, 0])[w === '새것' ? 0 : w ? 2 : 1]++; }
  for (const [k, [w, d, l]] of Object.entries(sum)) console.log(`${k} ${w}승 ${d}무 ${l}패`);
  for (const v of votes) { const t = truth[v.id]; console.log(`\n${t.lens} ${t[v.winner] || '비김'}: ${v.reason}\n  새것에서 고칠 점: ${t.A === '새것' ? v.weakA : v.weakB}`); }
} else console.log('사용법은 이 파일 맨 위에 있습니다.');
