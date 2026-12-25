// config.js 에 적힌 내용을 화면에 반영한다. 신청 전 / 접수 예정 / 접수 중 / 마감을 시각에 맞춰 스스로 바꾼다.
//   data-apply="status"  신청 안내 문장
//   data-apply="link"    접수 중일 때만 보이는 신청 링크(<a hidden>)
//   data-apply="wait"    접수 중이 아닐 때 보이는 요소(예: 캘린더에 추가)
//   data-apply="notify"  접수 전이고 알림 양식(notifyUrl)이 있을 때만 보이는 링크(<a hidden>)
//   data-contact         문의처(contact)가 있을 때만 보이는 구역. 안의 <dd> 에 링크가 들어간다
//   data-fill="place"    장소가 정해지면 채워지는 <dd>. 첫 줄은 크게, 둘째 줄부터는 작게 나온다
//   data-fill="prize"    시상 내역이 정해지면 보이는 <dl>. data-later="prize" 는 그때 사라지는 문장
//   data-sponsors        후원사가 있을 때만 보이는 구역. 안의 <ul> 에 이름이 들어간다
(() => {
  const c = window.AIRONY || {}, $ = (s, f) => document.querySelectorAll(s).forEach(f);
  const at = s => { const t = Date.parse(s || ''); return Number.isNaN(t) ? null : t; }, open = at(c.applyOpens), close = at(c.applyCloses);
  const say = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return `${p.month}월\u00a0${p.day}일\u2060(${p.weekday})\u00a0${p.hour}:${p.minute}`; };   // 날짜 한가운데에서 줄이 바뀌지 않게 붙인다
  const url = /^https?:\/\//.test(c.applyUrl || '') ? c.applyUrl : '';
  const web = u => /^https?:\/\//.test(u || '');
  // 페이지를 열어 둔 채로 시작이나 마감 시각이 지나도 화면이 따라 바뀐다
  const run = () => {
    const now = Date.now(), state = close !== null && now >= close ? 'closed' : open !== null && now < open ? 'soon' : url ? 'open' : 'before';
    const text = { before: '신청 기간은 추후 이\u00a0페이지에서 공개합니다.', soon: open !== null ? `${say(open)}부터 ${close !== null ? `${say(close)}까지 ` : ''}신청을 받습니다.` : '', open: close !== null ? `${say(close)}까지 신청할\u00a0수\u00a0있습니다.` : '지금 신청할\u00a0수\u00a0있습니다.', closed: '신청이 마감되었습니다.' }[state];
    if (document.documentElement.dataset.state === state) return;
    document.documentElement.dataset.state = state;
    $('[data-apply=status]', e => { e.textContent = text; });
    $('[data-apply=link]', e => { e.hidden = state !== 'open'; if (state === 'open') { e.href = url; e.target = '_blank'; e.rel = 'noopener'; } });
    $('[data-apply=wait]', e => { e.hidden = state === 'open'; });
    $('[data-apply=notify]', e => { e.hidden = !((state === 'before' || state === 'soon') && web(c.notifyUrl)); if (!e.hidden) { e.href = c.notifyUrl; e.target = '_blank'; e.rel = 'noopener'; } });
  };
  run(); setInterval(run, 30000); document.addEventListener('visibilitychange', run);
  if (c.contact) $('[data-contact]', e => { e.hidden = false; const a = Object.assign(document.createElement('a'), { textContent: c.contact.replace(/^https?:\/\//, ''), href: web(c.contact) ? c.contact : 'mailto:' + c.contact }); e.querySelector('dd').replaceChildren(a); });
  const el = (t, s) => Object.assign(document.createElement(t), { textContent: s }), list = v => [].concat(v || []).filter(Boolean), place = list(c.place), prize = list(c.prize);
  if (place.length) $('[data-fill=place]', e => e.replaceWith(...place.map(s => el('dd', s))));
  if (prize.length) { $('[data-later=prize]', e => e.remove()); $('[data-fill=prize]', e => { e.hidden = false; e.replaceChildren(...prize.map(x => { const [t, ...d] = list(x), v = el('div', ''); v.append(el('dt', d.length ? t : '시상'), ...(d.length ? d : [t]).map(s => el('dd', s))); return v; })); }); }
  const sp = list(c.sponsors); $('[data-sponsors]', e => { e.hidden = !sp.length; e.querySelector('ul').replaceChildren(...sp.map(n => el('li', n))); });
})();
