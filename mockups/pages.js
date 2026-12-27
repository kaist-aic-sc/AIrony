// 시안별 본문. 내용과 제목은 모두 같고, 배치와 색만 시안마다 다르다.
import { C } from '../content.js';
const m = (a, f) => a.map(f).join('');
const dayAll = f => m(C.days, f);
const sch = {
  cols: () => `<div class="s-cols">${dayAll(([d, w, n, r]) => `<article><h3>${d}<small>${w}요일, ${n}</small></h3><ol>${m(r, ([t, a, b]) => `<li><time>${t}</time><p>${a}${b ? `<small>${b}</small>` : ''}</p></li>`)}</ol></article>`)}</div>`,
  rows: () => `<div class="s-rows">${dayAll(([d, w, n, r]) => `<article><h3>${d}<small>${w}요일<br>${n}</small></h3><ol>${m(r, ([t, a, b]) => `<li><time>${t}</time><b>${a}</b><span>${b}</span></li>`)}</ol></article>`)}</div>`,
  time: () => `<div class="s-time">${dayAll(([d, w, n, r], i) => `<article><h3>${d}<small>${w}요일, ${n}</small></h3><ol>${m(r, ([t, a, b], j) => { const s = +t.slice(0, 2), e = r[j + 1] ? +r[j + 1][0].slice(0, 2) : i < 2 ? 24 : 18; return `<li style="--s:${s - 10};--l:${e - s}"><time>${t}</time><b>${a}</b>${b ? `<small>${b}</small>` : ''}</li>`; })}</ol></article>`)}</div>`,
  tabs: () => `<div class="s-tabs"><div class="tb" role="tablist">${dayAll(([d, w], i) => `<button role="tab" aria-selected="${!i}" data-tab="${i}">${d}<small>${w}</small></button>`)}</div>${dayAll(([d, w, n, r], i) => `<article role="tabpanel"${i ? ' hidden' : ''}><h3>${n}</h3><ol>${m(r, ([t, a, b]) => `<li><time>${t}</time><b>${a}</b><span>${b}</span></li>`)}</ol></article>`)}</div>`,
  path: () => `<div class="s-path"><svg class="thread" aria-hidden="true" preserveAspectRatio="none"><path/></svg>${dayAll(([d, w, n, r]) => `<article><h3>${d}<small>${w}요일, ${n}</small></h3><ol>${m(r, ([t, a, b]) => `<li><time>${t}</time><b>${a}</b><small>${b}</small></li>`)}</ol></article>`)}</div>`,
  tiles: () => `<div class="s-tiles">${dayAll(([d, w, n, r]) => `<article><h3>${d}<small>${w}요일, ${n}</small></h3><ol>${m(r, ([t, a, b], i) => `<li style="--i:${i}"><time>${t}</time><b>${a}</b><small>${b}</small></li>`)}</ol></article>`)}</div>`,
};
const th = {
  rows: () => `<ul class="t-rows">${m(C.pairs, ([k, p, s]) => `<li><b>${k}</b><p><small class="q">문제 예시</small>${p}</p><p><small>해결 예시</small>${s}</p></li>`)}</ul>`,
  big: () => `<ul class="t-big">${m(C.pairs, ([k, p, s]) => `<li><b>${k}</b><div><p><small class="q">문제 예시</small>${p}</p><p><small>해결 예시</small>${s}</p></div></li>`)}</ul>`,
  flip: () => `<ul class="t-flip">${m(C.pairs, ([k, p, s]) => `<li><button aria-pressed="false"><span class="f"><b>${k}</b><i>${p}</i><em>해결 예시 보기</em></span><span class="k"><b>해결 예시</b><i>${s}</i></span></button></li>`)}</ul>`,
  two: () => `<ul class="t-two">${m(C.pairs, ([k, p, s]) => `<li><p><small>${k}</small>${p}</p><p><small>해결 예시</small>${s}</p></li>`)}</ul>`,
};
const full = (b, n) => n === '40명' ? `${b} ${n}` : b;
const jo = {
  cols: () => `<div class="j-cols">${m(C.facts, ([a, b, c, n]) => `<div><h3>${a}</h3><b>${full(b, n)}</b><p>${c}</p></div>`)}</div>`,
  nums: () => `<div class="j-nums">${m(C.facts, ([a, b, c, n]) => `<div><h3>${n === '40명' ? '모집 인원' : a}</h3><strong>${n.replace(/(\d)([가-힣]+)$/, '$1<i>$2</i>')}</strong><p>${b.endsWith(n) ? b.slice(0, -n.length).replace(/^(팀당|동작하는) $/, '') : `<b>${b}</b><br>`}${c}</p></div>`)}</div>`, // 큰 글자(n)와 같은 말은 밑에서 되풀이하지 않는다
  text: () => `<p class="j-text"><span><b>KAIST 재학생 40명</b>을 모집합니다. 전공과 학년은 상관없습니다.</span> <span>첫날 현장에서 <b>3~4명</b>씩 팀을 만들고, <b>동작하는 데모</b>를 <b>2박 3일</b> 동안 개발합니다.</span> <span><b>API 크레딧과 GPU</b>, 현업 멘토링을 제공합니다.</span></p>`,
  check: () => `<ul class="j-check">${m(C.facts, ([a, b, c, n]) => `<li><div><small>${a}</small><b>${full(b, n)}</b><p>${c}</p></div></li>`)}</ul>`,
};
const ju = {
  bars: () => `<ul class="g-bars">${m(C.judge, ([a, n]) => `<li style="--v:${n}"><span>${a}</span><b>${n}%</b></li>`)}</ul>`,
  huge: () => `<ul class="g-huge">${m(C.judge, ([a, n]) => `<li><b>${n}</b><span>${a}</span></li>`)}</ul>`,
  stack: () => `<ul class="g-stack">${m(C.judge, ([a, n]) => `<li style="--v:${n}"><b>${n}%</b><span>${a}</span></li>`)}</ul>`,
  rise: () => `<ul class="g-rise">${m([...C.judge].reverse(), ([a, n], i) => `<li style="--v:${n};--i:${i}"><b>${n}%</b><span>${a}</span></li>`)}</ul>`,
};
const pz = () => `<dl class="prize">${m(C.prize, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>`;
const pa = {
  names: () => `<div class="p-names"><h3>주관</h3><p>${m(C.host, x => `<span>${x}</span>`)}</p><h3>후원</h3><p>${m(C.sponsor, x => `<span>${x}</span>`)}</p></div>`,
  grid: () => `<div class="p-grid"><h3>주관</h3>${m(C.host, x => `<div>${x}</div>`)}</div><div class="p-grid"><h3>후원</h3>${m(C.sponsor, x => `<div>${x}</div>`)}</div>`,
};
const faq = () => `<div class="faq">${m(C.faq, ([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`)}</div>`;
// 구역 제목. 모든 시안이 같이 쓴다. 시안 콘셉트에 맞춘 비유는 넣지 않는다.
const H = ['해커톤 주제', '참가 안내', '일정', '심사 기준', '주관 및 후원', '자주 묻는 질문', '2월 2일에 만나요'];
// tone: 구역별 바탕 / v: 배치
export const P = {
  mobius: { v: ['big', 'cols', 'rows', 'huge', 'names'], tone: 'aabbab', strip: 1 },
  solid: { v: ['flip', 'cols', 'time', 'stack', 'grid'], tone: 'abacab' },
  switch: { v: ['two', 'text', 'tabs', 'bars', 'names'], tone: 'baabab' },
  snow: { v: ['rows', 'text', 'cols', 'rise', 'names'], tone: 'acbacb' },
  domino: { v: ['two', 'nums', 'tiles', 'stack', 'grid'], tone: 'abacba' },
  yarn: { v: ['rows', 'text', 'path', 'bars', 'names'], tone: 'aaabac' },
  lines: { v: ['big', 'cols', 'time', 'bars', 'grid'], tone: 'abaabb' },
  chrome: { v: ['flip', 'nums', 'rows', 'huge', 'names'], tone: 'abacab' },
  stairs: { v: ['rows', 'nums', 'tiles', 'rise', 'grid'], tone: 'babcab' },
  filings: { v: ['two', 'cols', 'tabs', 'bars', 'names'], tone: 'ababaa' },
  captcha: { v: ['flip', 'check', 'cols', 'stack', 'grid'], tone: 'abacab' },
  hand: { v: ['big', 'nums', 'rows', 'huge', 'names'], tone: 'acabab' },
  fire: { v: ['rows', 'text', 'cols', 'huge', 'names'], tone: 'abaaba' },
  posters: { v: ['big', 'cols', 'tiles', 'stack', 'grid'], tone: 'bacabc' },
  scan: { v: ['two', 'text', 'time', 'bars', 'names'], tone: 'aababa' },
  pencil: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  // 초안
  pencil0: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  ext: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  crack: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  zipper: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  vacuum: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  plug: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
  bricks: { v: ['two', 'cols', 'rows', 'bars', 'names'], tone: 'abaaba' },
};
const pick = (o, k) => o[k]();
export function body(id) {
  const p = P[id], [T, J, S, G, A] = p.v, s = (i, n, x) => `<section class="sec ${n} tone-${p.tone[i]}" id="${id}-${n}"><h2>${H[i]}</h2>${x}</section>`, win = '<div class="win" aria-hidden="true"></div>';
  const strip = p.strip ? `<div class="strip" aria-hidden="true"><div>${'<span>AI-MADE PROBLEMS</span><span>AI SOLUTIONS</span>'.repeat(6)}</div></div>` : '';
  return s(0, 'theme', `<p class="intro">${C.intro}</p>${pick(th, T)}`) + s(1, 'join', pick(jo, J)) + strip + s(2, 'plan', pick(sch, S)) + win + s(3, 'judge', pick(ju, G) + pz()) + s(4, 'with', pick(pa, A)) + s(5, 'ask', faq())
    + `<section class="end"><div class="pic" aria-hidden="true"></div><h2>${H[6]}</h2><p>신청 기간 ${C.apply}</p><a class="cta" id="${id}-apply" href="#${id}" data-stay>참가 신청하기</a></section><footer><b role="img" aria-label="AIrony">${logo}</b><span>AI Solutions for AI-made Problems</span><span>${C.date}</span><span>${C.place}</span></footer>`;
}
// 이름. I 위아래에 가로획을 그려 넣어 소문자 l 로 보이지 않게 한다(AI + irony)
const logo = 'A<i><s>I</s></i>rony';
// 첫 화면 글. 모든 시안이 같은 내용을 같은 순서로 보여 준다: 이름, 한 줄 소개, 날짜와 대상, 신청 버튼.
// named: 그림이 이름을 보여 주는 시안. 이름은 화면 읽기 프로그램과 WebGL 이 없는 화면에만 글자로 남긴다.
export const hero = d => `${d.tip ? `<p class="tip">${d.tip}</p>` : ''}${d.box || ''}<div class="t"><h1${d.named ? ' class="hid"' : ''} aria-label="AIrony">${logo}</h1><p class="ln">AI가 만든 문제를<br>AI로 해결하는 해커톤</p><div class="go"><p><b>${C.date}</b><br>KAIST 재학생 대상</p><a class="cta" href="#${d.id}" data-to="${d.id}-apply">참가 신청</a></div></div>`;
// 메뉴. 넓은 화면에서는 첫 화면 위에 있고, 휴대폰에서는 첫 화면을 비우고 아래로 내릴 때 위에 붙는다.
export const nav = d => `<nav class="top">${d.named ? `<b role="img" aria-label="AIrony">${logo}</b>` : ''}<span class="mn"><a href="#${d.id}" data-to="${d.id}-theme">주제</a><a href="#${d.id}" data-to="${d.id}-plan">일정</a><a href="#${d.id}" data-to="${d.id}-judge">심사</a><a href="#${d.id}" data-to="${d.id}-ask">질문</a></span><a class="ap" href="#${d.id}" data-to="${d.id}-apply">참가 신청</a></nav>`;
export function wire(el) {
  const off = [];
  el.addEventListener('click', e => { const a = e.target.closest('[data-to],[data-stay]'); if (a) { e.preventDefault(); if (a.dataset.to) document.getElementById(a.dataset.to).scrollIntoView({ behavior: 'smooth' }); }
    const f = e.target.closest('.t-flip button'); if (f) f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') !== 'true');
    const t = e.target.closest('[data-tab]'); if (t) { const w = t.closest('.s-tabs'); w.querySelectorAll('[role=tab]').forEach(x => x.setAttribute('aria-selected', x === t)); w.querySelectorAll('article').forEach((x, i) => x.hidden = i != t.dataset.tab); } });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: el.querySelector('.pg'), threshold: .18 });
  el.querySelectorAll('.sec h2,.s-tiles li,.g-bars li,.g-stack,.g-rise li,.t-rows li,.t-big li,.t-flip li,.s-cols article,.s-rows article').forEach(x => io.observe(x)); off.push(() => io.disconnect());
  const sv = el.querySelector('.thread'); if (sv && el.id === 's-yarn') { const pg = el.querySelector('.pg'), w = sv.parentNode, p = sv.firstElementChild; let L = 0;
    const lay = () => { const R = w.getBoundingClientRect(), li = [...w.querySelectorAll('li')]; const wide = R.width > 600; let d = `M ${-R.left - 60} 30`, px = wide ? 0 : 8, py = 30; li.forEach((x, i) => { const r = x.getBoundingClientRect(), X = r.left - R.left - 24 + (i % 2 ? -8 : 4), Y = r.top - R.top + 17, k = (Y - py) * .5; d += i ? ` C ${px} ${py + k}, ${X} ${Y - k}, ${X} ${Y}` : ` C ${px} 30, ${X} ${Y - 90}, ${X} ${Y}`; px = X; py = Y; if (wide && i % 4 === 2) { d += ` c 0 40, -46 42, -46 14 c 0 -26, 46 -22, 46 22`; py += 36; } }); d += ` C ${px} ${py + 120}, ${px + 74} ${R.height}, ${px + 126} ${R.height + 90}`; sv.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); p.setAttribute('d', d); L = p.getTotalLength(); p.style.strokeDasharray = L; upd(); };
    const upd = () => { const R = w.getBoundingClientRect(), k = Math.min(1, Math.max(0, (pg.clientHeight * .72 - R.top) / R.height)); p.style.strokeDashoffset = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : L * (1 - k); }; pg.addEventListener('scroll', upd, { passive: true }); const ro = new ResizeObserver(lay); ro.observe(w); off.push(() => ro.disconnect()); }
  return () => off.forEach(f => f());
}
