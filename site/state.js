// config.js 에 적힌 내용을 화면에 반영한다. 신청 전 / 접수 예정 / 접수 중 / 마감을 시각에 맞춰 스스로 바꾼다.
//   data-apply="status"  신청 안내 문장
//   data-apply="link"    접수 중일 때만 보이는 신청 링크(<a hidden>)
//   data-apply="wait"    접수 중이 아닐 때 보이는 요소(예: 캘린더에 추가)
//   data-apply="notify"  접수 전이고 알림 양식(notifyUrl)이 있을 때만 보이는 링크(<a hidden>)
//   data-contact         문의처(contact)가 있을 때만 보이는 구역. 안의 <dd> 에 링크가 들어간다
//   data-fill="place" | "prize"  정해지면 채워지는 자리
//   data-sponsors        후원사가 있을 때만 보이는 구역. 안의 <ul> 에 이름이 들어간다
//   data-dday            행사까지 남은 날
(() => {
  const c = window.AIRONY || {}, $ = (s, f) => document.querySelectorAll(s).forEach(f), now = Date.now();
  const at = s => { const t = Date.parse(s || ''); return Number.isNaN(t) ? null : t; }, open = at(c.applyOpens), close = at(c.applyCloses);
  const say = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return `${p.month}월 ${p.day}일(${p.weekday}) ${p.hour}:${p.minute}`; };
  const url = /^https?:\/\//.test(c.applyUrl || '') ? c.applyUrl : '';
  const state = close !== null && now >= close ? 'closed' : open !== null && now < open ? 'soon' : url ? 'open' : 'before';
  const text = { before: '', /* 비어 있으면 index.html 에 적힌 안내(새 홈페이지 링크)를 그대로 둔다 */ soon: open !== null ? `${say(open)}부터 신청을 받습니다.` : '', open: close !== null ? `${say(close)}까지 신청할 수 있습니다.` : '지금 신청할 수 있습니다.', closed: '신청이 마감되었습니다.' }[state];
  document.documentElement.dataset.state = state;
  if (text) $('[data-apply=status]', e => { e.textContent = text; });
  $('[data-apply=link]', e => { e.hidden = state !== 'open'; if (state === 'open') { e.href = url; e.target = '_blank'; e.rel = 'noopener'; } });
  $('[data-apply=wait]', e => { e.hidden = state === 'open'; });
  const web = u => /^https?:\/\//.test(u || ''), early = state === 'before' || state === 'soon';
  $('[data-apply=notify]', e => { e.hidden = !(early && web(c.notifyUrl)); if (!e.hidden) { e.href = c.notifyUrl; e.target = '_blank'; e.rel = 'noopener'; } });
  if (c.contact) $('[data-contact]', e => { e.hidden = false; const a = Object.assign(document.createElement('a'), { textContent: c.contact.replace(/^https?:\/\//, ''), href: web(c.contact) ? c.contact : 'mailto:' + c.contact }); e.querySelector('dd').replaceChildren(a); });
  for (const k of ['place', 'prize']) if (c[k]) $(`[data-fill=${k}]`, e => { e.textContent = c[k]; });
  const sp = (c.sponsors || []).filter(Boolean); $('[data-sponsors]', e => { e.hidden = !sp.length; e.querySelector('ul').replaceChildren(...sp.map(n => Object.assign(document.createElement('li'), { textContent: n }))); });
  // 서울 날짜 기준으로 센다
  const day = t => Math.floor((t + 9 * 36e5) / 864e5), left = day(Date.parse('2027-02-02T00:00:00+09:00')) - day(now);
  $('[data-dday]', e => { e.textContent = left > 0 ? `D-${left}` : left === 0 ? 'D-DAY' : left >= -2 ? '진행 중' : '종료'; });
})();
