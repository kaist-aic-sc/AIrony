// 시안별 본문. 같은 내용을 시안마다 다른 제목, 배치, 색으로 짠다.
import { C } from './content.js';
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
  rows: () => `<ul class="t-rows">${m(C.pairs, ([k, p, s]) => `<li><b>${k}</b><p>${p}</p><p>${s}</p></li>`)}</ul>`,
  big: () => `<ul class="t-big">${m(C.pairs, ([k, p, s]) => `<li><b>${k}</b><div><p>${p}</p><p>${s}</p></div></li>`)}</ul>`,
  flip: () => `<ul class="t-flip">${m(C.pairs, ([k, p, s]) => `<li><button aria-pressed="false"><span class="f"><b>${k}</b><i>${p}</i><em>눌러서 해결책 보기</em></span><span class="k"><b>이렇게 풀면</b><i>${s}</i></span></button></li>`)}</ul>`,
  two: () => `<div class="t-two"><div><h3>AI가 만든 문제</h3><ul>${m(C.pairs, x => `<li>${x[1]}</li>`)}</ul></div><div><h3>AI로 푸는 방법</h3><ul>${m(C.pairs, x => `<li>${x[2]}</li>`)}</ul></div></div>`,
};
const jo = {
  cols: () => `<div class="j-cols">${m(C.facts, ([a, b, c]) => `<div><h3>${a}</h3><b>${b}</b><p>${c}</p></div>`)}</div>`,
  nums: () => `<div class="j-nums">${m(C.facts, ([a, b, c, n]) => `<div><strong>${n}</strong><h3>${a}</h3><p>${b.includes(n) ? '' : `<b>${b}</b><br>`}${c}</p></div>`)}</div>`,
  text: () => `<p class="j-text"><b>KAIST 재학생</b>이면 전공과 상관없이 신청할 수 있습니다. 팀은 첫날 현장에서 <b>3~4명</b>으로 만들고, <b>2박 3일</b> 동안 <b>동작하는 데모</b>를 완성합니다. 개발에 쓸 <b>API 크레딧과 GPU</b>, 현업 멘토링은 저희가 준비합니다.</p>`,
  check: () => `<ul class="j-check">${m(C.facts, ([a, b, c]) => `<li><label><input type="checkbox"><span><b>${a === '참가 대상' ? 'KAIST 재학생입니다' : a === '팀 구성' ? '현장에서 팀을 만나고 싶습니다' : a === '결과물' ? '동작하는 데모를 만들겠습니다' : 'API 크레딧과 GPU가 필요합니다'}</b>${c}</span></label></li>`)}</ul>`,
};
const ju = {
  bars: () => `<ul class="g-bars">${m(C.judge, ([a, n]) => `<li style="--v:${n}"><span>${a}</span><b>${n}%</b></li>`)}</ul>`,
  huge: () => `<ul class="g-huge">${m(C.judge, ([a, n]) => `<li><b>${n}</b><span>${a}</span></li>`)}</ul>`,
  stack: () => `<ul class="g-stack">${m(C.judge, ([a, n]) => `<li style="--v:${n}"><b>${n}%</b><span>${a}</span></li>`)}</ul>`,
  rise: () => `<ul class="g-rise">${m([...C.judge].reverse(), ([a, n], i) => `<li style="--v:${n};--i:${i}"><b>${n}%</b><span>${a}</span></li>`)}</ul>`,
};
const pz = () => `<dl class="prize">${m(C.prize, ([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>`;
const pa = {
  names: () => `<div class="p-names"><h3>주관</h3><p>${m(C.host, x => `<span>${x}</span>`)}</p><h3>후원과 협력</h3><p>${m(C.sponsor, x => `<span>${x}</span>`)}</p></div>`,
  grid: () => `<div class="p-grid">${m(C.host, x => `<div><small>주관</small>${x}</div>`)}${m(C.sponsor, x => `<div><small>후원과 협력</small>${x}</div>`)}</div>`,
};
const faq = () => `<div class="faq">${m(C.faq, ([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`)}</div>`;
// h: 주제, 안내, 일정, 심사, 함께, 질문, 마지막 / tone: 구역별 바탕 / v: 배치
export const P = {
  mobius: { h: ['문제를 따라가면<br>답이 나온다', '혼자 와서 팀으로', '2박 3일, 한 바퀴', '무엇을 보나', '함께 돌리는 곳', '자주 묻는 질문', '한 바퀴 돌 사람'], v: ['big', 'cols', 'rows', 'huge', 'names'], tone: 'aabbab', strip: 1 },
  solid: { h: ['돌려 보면 답이 있다', '네 면으로 보는 참가 안내', '사흘의 단면', '심사위원이 보는 네 방향', '함께 깎는 곳', '더 돌려 보기', '다른 쪽에서 봅시다'], v: ['flip', 'cols', 'time', 'stack', 'grid'], tone: 'abacab' },
  switch: { h: ['켠 것도 AI,<br>끄는 것도 AI', '켜기 전에 확인할 것', '사흘 동안 켜 둡니다', '이런 데모에 불이 들어옵니다', '전원을 대는 곳', '궁금하면 켜 보세요', '스위치는 여기 있습니다'], v: ['two', 'text', 'tabs', 'bars', 'names'], tone: 'baabab' },
  snow: { h: ['아무도 밟지 않은<br>문제를 찾습니다', '눈길을 함께 걸을 사람', '2월의 사흘', '어디까지 걸었는지', '함께 눈을 치우는 곳', '길을 잃었다면', '새해 첫 발자국'], v: ['rows', 'text', 'cols', 'rise', 'names'], tone: 'acbacb' },
  domino: { h: ['처음 넘어진 것은<br>무엇이었나', '한 조각씩 맡을 사람', '사흘 동안 이어지는 순서', '끝까지 넘어가야 점수', '옆에 서 있는 곳', '손대기 전에', '첫 조각을 밀어 주세요'], v: ['two', 'nums', 'tiles', 'stack', 'grid'], tone: 'abacba' },
  yarn: { h: ['엉킨 곳을 찾아<br>천천히 당깁니다', '실 끝을 잡을 사람', '사흘을 잇는 실', '매듭을 푸는 솜씨', '함께 잡아 주는 곳', '풀리지 않는 질문', '실 끝은 여기 있어요'], v: ['rows', 'text', 'path', 'bars', 'names'], tone: 'aaabac' },
  lines: { h: ['같은 선, 다른 굵기', '누가 그릴 수 있나', '사흘 치 선', '굵게 볼 것', '나란히 선 곳', '선 사이의 질문', '선을 넘어오세요'], v: ['big', 'cols', 'time', 'bars', 'grid'], tone: 'abaabb' },
  chrome: { h: ['굳은 답부터<br>녹입니다', '틀에 부을 재료', '녹이고, 붓고, 굳히고', '얼마나 단단한가', '불을 지피는 곳', '아직 뜨거운 질문', '굳기 전에 오세요'], v: ['flip', 'nums', 'rows', 'huge', 'names'], tone: 'abacab' },
  stairs: { h: ['제자리걸음이라면<br>계단을 고칩니다', '첫 칸에 설 사람', '사흘 동안 오르는 열두 칸', '한 칸씩 쌓는 점수', '난간을 잡아 주는 곳', '발을 헛디뎠다면', '한 칸만 올라오세요'], v: ['rows', 'nums', 'tiles', 'rise', 'grid'], tone: 'babcab' },
  filings: { h: ['흩어진 문제에<br>방향을 준다', '끌려올 사람', '사흘의 자기장', '어디로 향하는가', '힘을 보태는 곳', '붙지 않는 질문', '끌리면 오세요'], v: ['two', 'cols', 'tabs', 'bars', 'names'], tone: 'ababaa' },
  captcha: { h: ['사람이 풀어야 할<br>문제를 고르세요', '해당하는 항목을 모두 고르세요', '시간표를 확인하세요', '채점 기준', '인증 기관', '로봇도 자주 묻는 질문', '사람이라면 신청하세요'], v: ['flip', 'check', 'cols', 'stack', 'grid'], tone: 'abacab' },
  hand: { h: ['하나 더 많은 것을<br>찾아내는 일', '손을 보탤 사람', '사흘을 꼽아 보면', '네 손가락으로 채점', '손잡은 곳', '손들고 질문', '손 모자랍니다'], v: ['big', 'nums', 'rows', 'huge', 'names'], tone: 'acabab' },
  fire: { h: ['끄지 못한 불에는<br>맞불을 놓는다', '불 앞에 설 사람', '사흘의 불', '무엇이 끝까지 타는가', '장작을 대는 곳', '연기가 걷히면', '불씨를 가져오세요'], v: ['rows', 'text', 'cols', 'huge', 'names'], tone: 'abaaba' },
  posters: { h: ['벽에 붙은<br>문제를 뜯어라', '벽 앞에 모일 사람', '붙이는 순서', '무엇이 눈에 띄나', '풀칠하는 곳', '낙서처럼 묻기', '이 위에 붙이세요'], v: ['big', 'cols', 'tiles', 'stack', 'grid'], tone: 'bacabc' },
  scan: { h: ['원본에 없던 오류를<br>찾습니다', '원본을 가져올 사람', '사흘을 훑으면', '선명한 순서', '전원을 꽂은 곳', '다시 읽기', '다음 장을 넣어 주세요'], v: ['two', 'text', 'time', 'bars', 'names'], tone: 'aababa' },
};
const pick = (o, k) => o[k]();
export function body(id) {
  const p = P[id], [T, J, S, G, A] = p.v, s = (i, n, x) => `<section class="sec ${n} tone-${p.tone[i]}" id="${id}-${n}"><h2>${p.h[i]}</h2>${x}</section>`, win = '<div class="win" aria-hidden="true"></div>';
  const strip = p.strip ? `<div class="strip" aria-hidden="true"><div>${'<span>AI-MADE PROBLEMS</span><span>AI SOLUTIONS</span>'.repeat(6)}</div></div>` : '';
  return s(0, 'theme', `<p class="intro"><b>${C.date}</b><br>${C.intro}</p>${pick(th, T)}`) + s(1, 'join', pick(jo, J)) + strip + s(2, 'plan', pick(sch, S)) + win + s(3, 'judge', pick(ju, G) + pz()) + s(4, 'with', pick(pa, A)) + s(5, 'ask', faq())
    + `<section class="end"><h2>${p.h[6]}</h2><p>신청 기간 ${C.apply}</p><a class="cta" id="${id}-apply" href="#${id}" data-stay>참가 신청하기</a></section><footer><b>AIrony</b><span>AI Solutions for AI-made Problems</span><span>${C.date}</span><span>${C.place}</span></footer>`;
}
export const nav = id => `<nav class="top"><b>AIrony</b><span class="mn"><a href="#${id}" data-to="${id}-theme">주제</a><a href="#${id}" data-to="${id}-plan">일정</a><a href="#${id}" data-to="${id}-judge">심사</a><a href="#${id}" data-to="${id}-ask">질문</a></span><a class="ap" href="#${id}" data-to="${id}-apply">참가 신청</a></nav>`;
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
