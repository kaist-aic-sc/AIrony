// config.js 에 적힌 내용을 화면에 반영한다. 신청 전 / 접수 예정 / 접수 중 / 마감을 시각에 맞춰 스스로 바꾼다.
//   data-apply="status"  신청 안내 문장
//   data-apply="when"    같은 문장이지만 신청 기간이 정해진 뒤에만 보이는 요소(<span hidden>)
//   data-apply="link"    접수 중일 때만 보이는 신청 링크(<a hidden>)
//   data-apply="wait"    접수 중이 아닐 때 보이는 요소(예: 행사 날짜 저장)
//   data-apply="notify"  접수 전이고 알림 양식(notifyUrl)이 있을 때만 보이는 링크(<a hidden>)
//   data-contact         문의처(contact)가 있을 때만 보이는 구역. 안의 <dd> 에 링크가 들어간다
//   data-fill="place"    장소가 정해지면 채워지는 <dd>. 첫 줄은 크게, 둘째 줄부터는 작게 나온다
//   data-fill="prize"    시상 내역이 정해지면 보이는 <dl>. data-later="prize" 는 그때 사라지는 문장
//   data-sponsors        후원사가 있을 때만 보이는 구역. 안의 <ul> 에 이름이 들어간다
(() => {
  const c = window.AIRONY || {}, $ = (s, f) => document.querySelectorAll(s).forEach(f);
  // 잘못 적힌 값은 화면에 내보내지 않고, 무엇이 틀렸는지 브라우저 콘솔에 적는다
  const bad = (k, why) => { console.error(`config.js 의 ${k}: ${why}`); return NaN; };
  const at = k => { const s = String(c[k] || '').trim(); return !s ? null : /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/.test(s) && !Number.isNaN(Date.parse(s)) ? Date.parse(/T[\d:.]+$/.test(s) ? s + '+09:00' : s) : bad(k, `'${s}'은 읽을 수 없는 시각입니다. 'YYYY-MM-DDTHH:MM:00+09:00'처럼 적어 주세요.`); };
  const link = k => { const s = String(c[k] || '').trim(), u = /^https?:\/\//.test(s) ? s : 'https://' + s; if (!s) return ''; if (/^https?:\/\/[^\s/]+\.[^\s]+$/.test(u)) return u; bad(k, `'${s}'은 주소가 아닙니다. https:// 로 시작하는 주소를 적어 주세요.`); return ''; };
  const url = link('applyUrl'), bell = link('notifyUrl'), span = [at('applyOpens'), at('applyCloses')], late = span.every(Boolean) && span[1] <= span[0], wrong = late || span.some(Number.isNaN), [open, close] = wrong ? [null, null] : span;
  if (late) bad('applyCloses', '신청 마감이 신청 시작보다 빠르거나 같습니다.');
  if (!url && !wrong && span.some(Boolean)) bad('applyUrl', '신청 기간은 적혀 있는데 신청서 주소가 비어 있어 신청 버튼이 나오지 않습니다.');
  const say = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return `${p.month}월\u00a0${p.day}일\u2060(${p.weekday})\u00a0${p.hour}:${p.minute}`; };   // 날짜 한가운데에서 줄이 바뀌지 않게 붙인다
  // 페이지를 열어 둔 채로 시작이나 마감 시각이 지나도 화면이 따라 바뀐다
  const run = () => {
    const now = Date.now(), state = close !== null && now >= close ? 'closed' : open !== null && now < open ? 'soon' : url && !wrong ? 'open' : 'before';
    const when = open !== null || close !== null ? `${open !== null ? say(open) + '부터 ' : ''}${close !== null ? say(close) + '까지 ' : ''}신청을\u00a0받습니다.` : '신청 기간은 추후 이\u00a0페이지에서 공개합니다.';
    const text = { before: when, soon: when, open: close !== null ? `${say(close)}까지 신청할\u00a0수\u00a0있습니다.` : '지금 신청할\u00a0수\u00a0있습니다.', closed: '신청이 마감되었습니다.' }[state];
    if (document.documentElement.dataset.state === state) return;
    document.documentElement.dataset.state = state;
    $('[data-apply=status]', e => { e.textContent = text; });
    $('[data-apply=when]', e => { e.textContent = text; e.hidden = state === 'before' && open === null && close === null; });
    $('[data-apply=link]', e => { e.hidden = state !== 'open'; if (state === 'open') { e.href = url; e.target = '_blank'; e.rel = 'noopener'; } });
    $('[data-apply=wait]', e => { e.hidden = state === 'open'; });
    $('[data-apply=notify]', e => { e.hidden = !((state === 'before' || state === 'soon') && bell); if (!e.hidden) { e.href = bell; e.target = '_blank'; e.rel = 'noopener'; } });
  };
  run(); setInterval(run, 30000); document.addEventListener('visibilitychange', run);
  const ask = String(c.contact || '').trim(), mail = /^[^\s@/]+@[^\s@/]+$/.test(ask), to = mail ? 'mailto:' + ask : link('contact');
  if (to) $('[data-contact]', e => { e.hidden = false; e.querySelector('dd').replaceChildren(Object.assign(document.createElement('a'), { textContent: ask.replace(/^https?:\/\//, ''), href: to })); });
  const el = (t, s) => Object.assign(document.createElement(t), { textContent: s }), list = v => [].concat(v || []).filter(Boolean), place = list(c.place), prize = list(c.prize);
  if (place.length) $('[data-fill=place]', e => e.replaceWith(...place.map(s => el('dd', s))));
  if (prize.length) { $('[data-later=prize]', e => e.remove()); $('[data-fill=prize]', e => { e.hidden = false; e.replaceChildren(...prize.map(x => { const [t, ...d] = list(x), v = el('div', ''); v.append(el('dt', d.length ? t : '시상'), ...(d.length ? d : [t]).map(s => el('dd', s))); return v; })); }); }
  const sp = list(c.sponsors); $('[data-sponsors]', e => { e.hidden = !sp.length; e.querySelector('ul').replaceChildren(...sp.map(n => el('li', n))); });
})();
