(function (BAN) {
  'use strict';
  const D = document, $ = (q, g = D) => g.querySelector(q), ui = () => window.BMP?.ui, chu = k => window.BMP.chu(k === 'dong' ? k : 'vo_' + k), A = window.A2HS, nho = {get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* cửa sổ riêng tư */ } }};
  const q = new URLSearchParams(location.search), moSan = q.get('sheet') === 'install'; if (q.has('sheet')) { q.delete('sheet'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); }

  /* ----- cài về máy ----- */
  let moi_may = null, reg = null, moi = false, dangDoi = false; const coCai = () => !!moi_may || !!A?.apple && !A.installed;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); moi_may = e; gan(); }); addEventListener('appinstalled', () => { moi_may = null; gan(); });
  async function caiDat() { if (moi_may) { const m = moi_may; moi_may = null; try { await m.prompt(); await m.userChoice; } catch { /* người chơi bỏ qua */ } gan(); } else bang(); }
  /** Bảng từng bước, dùng chung thẻ của game. Chữ và số bước theo đúng đời iOS. */
  function bang() {
    if ($('#vo-lop') || !A) return; const l = D.createElement('div'), truoc = D.activeElement, nn = D.documentElement.lang; l.id = 'vo-lop';
    l.innerHTML = `<section class="the giua" role="dialog" aria-modal="true" aria-label="${chu('cai')}"><div class="bang"><h2 class="chu"><span class="hoa">${chu('cai_ngan')}</span></h2></div><button class="nut x" aria-label="${chu('dong')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg></button><div class="cuon" tabindex="-1" style="outline:0"><div class="vo-dau"><img src="icon-192.png" alt=""><p>${chu('cai_loi')}</p></div><ol>${A.steps(nn).map(b => `<li><span>${b.svg}</span><div>${b.text}${b.more ? `<small>${b.more}</small>` : ''}</div></li>`).join('')}</ol></div></section>`;
    const dong = () => { l.remove(); removeEventListener('keydown', phim, true); truoc?.focus?.({preventScroll: true}); }, phim = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); dong(); } };
    l.addEventListener('click', e => { if (e.target === l || e.target.closest('.x')) dong(); }); addEventListener('keydown', phim, true); $('#app').append(l); $('.cuon', l).focus({preventScroll: true});
  }
  /** Nút nhỏ trên trang chính và một dòng trong Cài đặt. Game vẽ lại phần nào thì gắn lại phần đó. */
  function gan() {
    const co = coCai(), ban = $('#nha .ban'), cai = $('.the.cai-dat .cuon'), a = $('.vo-nut'), b = $('.vo-dong'); if (!co) { a?.remove(); b?.remove(); return; }
    if (ban && !a) { const n = D.createElement('button'); n.className = 'nut vo-nut'; n.innerHTML = `<img src="icon-192.png" alt=""><span>${chu('cai')}</span>`; n.onclick = caiDat; ban.prepend(n); }
    if (cai && !b) { const n = D.createElement('button'); n.className = 'cai vo-dong'; n.innerHTML = `<img src="icon-192.png" alt=""><span>${chu('cai')}</span><span class="di"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`; n.onclick = caiDat; const d = $('[data-v="day"]', cai); d ? d.before(n) : cai.append(n); }
  }

  /* ----- mất mạng vẫn chơi, bản mới tự đổi ----- */
  // Mỗi bản nằm trọn trong một kho riêng nên mã và tranh không bao giờ lẫn hai đời. Bản mới tải xong thì đứng đợi; tới lúc nghỉ mới đổi, trong quán chỉ báo một câu.
  const yen = () => ui()?.man === 'nha' && !ui().the && !D.hidden && !$('#vo-lop,.qc-doi,.quang-cao-thu,#mo-dau,#chon-chu');
  function baoMoi() { if (moi) return; moi = true; let daBao = false; const h = setInterval(() => { if (dangDoi) return clearInterval(h); if (yen()) return doi(); if (!daBao && ui()?.man === 'choi' && !ui().the && !D.hidden && !window.BMP.day?.dang) { daBao = true; ui().bao(chu('co_moi')); } }, 1200); }
  /** Đổi sang bản mới. vao = true: mở lại thì vào thẳng quán, dùng ở chỗ nghỉ giữa hai ngày bán hàng. Chưa có bản mới, hoặc vừa đổi xong chưa tới một phút, thì trả về false. */
  function doi(vao = false) {
    if (!moi || dangDoi || Date.now() - (+nho.get('bmp.doi') || 0) < 60000) return false; dangDoi = true; try { window.BMP?.luu?.(); } catch { /* ván cũ vẫn còn bản lưu trước */ } nho.set('bmp.doi', Date.now()); nho.set('bmp.vao', vao ? '1' : null); nho.set('bmp.cu', BAN);
    let roi = false; const lai = () => { if (!roi) { roi = true; location.reload(); } }, w = reg?.waiting; if (!w) return lai(), true; w.addEventListener('statechange', () => { if (w.state === 'activated') lai(); }); navigator.serviceWorker.addEventListener('controllerchange', lai); setTimeout(lai, 4000); w.postMessage('doi'); return true;
  }
  /** Lời và phông của thứ tiếng đang dùng được tải trước khi sw.js nhận việc: cất thêm vào kho để mất mạng vẫn đúng thứ tiếng. */
  async function giuTieng() { try { const u = [...new Set(performance.getEntriesByType('resource').map(r => r.name.split('?')[0]).filter(x => /\/loi\/|\/font\/l_/.test(x)))]; for (const n of (await caches.keys()).filter(x => x.startsWith('bmp-'))) { const c = await caches.open(n); for (const x of u) if (!await c.match(x)) { const r = await fetch(x); if (r.ok && r.status === 200) await c.put(x, r); } } } catch { /* kho bị chặn */ } }
  async function giuBan() {
    const sw = navigator.serviceWorker; if (!sw) return; let nhoLuc = Date.now(); const cho = () => { if (reg.waiting && reg.active) baoMoi(); };
    try { reg = await sw.register('sw.js', {updateViaCache: 'none'}); } catch { /* trình duyệt không cho */ } if (!reg) return;
    cho(); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') cho(); }); }); sw.ready.then(() => { D.documentElement.dataset.kept = '1'; giuTieng(); new MutationObserver(() => setTimeout(giuTieng, 3000)).observe(D.documentElement, {attributeFilter: ['lang']}); });
    const hoi = () => { if (D.hidden || moi || Date.now() - nhoLuc < 60000) return; nhoLuc = Date.now(); reg.update().catch(() => {}); }; D.addEventListener('visibilitychange', hoi); for (const e of ['pageshow', 'focus', 'online']) addEventListener(e, hoi); setInterval(hoi, 1200000);
  }
  function mung() { const cu = nho.get('bmp.cu'); nho.set('bmp.cu', null); if (nho.get('bmp.vao')) { nho.set('bmp.vao', null); $('#nut-choi')?.click(); } else if (cu && cu !== BAN) { const b = D.createElement('div'); b.className = 'vo-bao'; b.setAttribute('role', 'status'); b.textContent = chu('da_moi'); $('#app').append(b); setTimeout(() => b.remove(), 3200); } }

  /* ----- đếm lượt chơi ----- */
  /** Báo cho /dem.js hai việc: đã bấm Chơi (một lần mỗi lần mở trang) và đã bán xong bao nhiêu ngày, cộng mọi quán. Chỉ đọc trạng thái của game. Không có /dem.js thì không làm gì. */
  function demLuot() {
    const soNgay = () => { const S = window.BMP.S; return [S, ...Object.values(S?.khac || {})].reduce((t, v) => t + (v?.ngay ? v.ngay.so - (v.ngay.pha === 'nghi' ? 0 : 1) : 0), 0); }, dem = (ten, so) => { try { window.dem?.(ten, so); } catch { /* chỉ là số đếm */ } };
    let choi = !!nho.get('bmp.vao'), xong = soNgay(); setInterval(() => { const dang = ui()?.man === 'choi', n = soNgay(); if (dang && !choi) { choi = true; dem('play_start'); } if (dang && n > xong) dem('day_done', {day: n}); xong = n; }, 1000);
  }

  window.VO = {ban: BAN, get moi() { return moi; }, doi, get coCai() { return coCai(); }, caiDat};
  const h = setInterval(() => { if ($('#tai') || !ui()) return; clearInterval(h); new MutationObserver(gan).observe($('#app'), {childList: true, subtree: true}); gan(); demLuot(); mung(); if (moSan && coCai()) caiDat(); const g = () => setTimeout(() => $('#mo-dau,#chon-chu') ? g() : giuBan(), 1500); g(); }, 120);
})("0.2.2 web 2026-12-27T19:53+07:00");
