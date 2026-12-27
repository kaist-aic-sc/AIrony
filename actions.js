// 캘린더 선택 창과 공유. 자바스크립트가 꺼져 있으면 '행사 날짜 저장'은 airony.ics 파일로 바로 이어지고 공유 버튼은 숨는다.
//   <a data-cal href="airony.ics">   누르면 <dialog id="cal"> 을 연다
//   <button data-copy="문구">        문구와 페이지 링크를 복사한다
//   <button data-share hidden>       휴대폰 공유 창을 열고, 없으면 소개와 링크를 복사한다
(() => {
  const url = document.querySelector('link[rel=canonical]')?.href || location.href, all = (s, f) => document.querySelectorAll(s).forEach(f), dlg = document.getElementById('cal');
  const say = (b, t) => { b.dataset.was ||= b.textContent; b.style.minWidth = b.getBoundingClientRect().width + 'px'; b.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = b.dataset.was; }, 2200); };
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = Object.assign(document.createElement('textarea'), { value: t }); a.style.cssText = 'position:fixed;opacity:0'; (dlg?.open ? dlg : document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 지원하지 않는 브라우저 */ } a.remove(); return ok; } }
  all('[data-copy],[data-share]', b => b.setAttribute('aria-live', 'polite'));
  if (dlg?.showModal) {
    all('[data-cal]', a => { a.setAttribute('role', 'button'); a.setAttribute('aria-haspopup', 'dialog'); a.addEventListener('click', e => { e.preventDefault(); dlg.showModal(); }); a.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); a.click(); } }); });
    dlg.addEventListener('click', e => { const r = dlg.getBoundingClientRect(); if (e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close(); }); }
  all('[data-copy]', b => b.addEventListener('click', async () => say(b, await copy(`${b.dataset.copy}\n${url}`) ? '복사했습니다' : '복사하지 못했습니다')));
  const intro = 'AIrony, AI가 만든 문제를 AI로 해결하는 KAIST 2박 3일 해커톤. 2027. 2. 2.(화) – 2. 4.(목)';
  all('[data-share]', b => { b.hidden = false; b.addEventListener('click', async () => { if (navigator.share) { try { await navigator.share({ title: document.title, text: intro, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } say(b, await copy(`${intro}\n${url}`) ? '복사했습니다' : '복사하지 못했습니다'); }); });
})();
