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
  // Mở lại trang khi có mạng là sw.js đưa luôn bản mới. Phần này lo cho trang đang mở sẵn: hỏi bản mới, đợi lúc nghỉ mới đổi, trong quán chỉ báo một câu; và nhờ sw.js cất dần tệp để mất mạng vẫn chơi được.
  // Thẻ quà ngày tự hiện mà người chơi chưa chạm gì thì vẫn đổi được: mở lại thẻ hiện lại y như cũ.
  let daCham = false; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { daCham = true; }, {capture: true, once: true});
  const yen = () => ui()?.man === 'nha' && !(ui().the && daCham) && !D.hidden && !$('#vo-lop,.qc-doi,.quang-cao-thu,#mo-dau,#chon-chu');
  function baoMoi() { if (moi) return; moi = true; let daBao = false; const h = setInterval(() => { if (dangDoi) return clearInterval(h); if (yen()) return doi(); if (!daBao && ui()?.man === 'choi' && !ui().the && !D.hidden && !window.BMP.day?.dang) { daBao = true; ui().bao(chu('co_moi')); } }, 1200); }
  /** Đổi sang bản mới. vao = true: mở lại thì vào thẳng quán, dùng ở chỗ nghỉ giữa hai ngày bán hàng. Chưa có bản mới, hoặc vừa đổi xong chưa tới một phút, thì trả về false. */
  function doi(vao = false) {
    if (!moi || dangDoi || Date.now() - (+nho.get('bmp.doi') || 0) < 60000) return false; dangDoi = true; try { window.BMP?.luu?.(); } catch { /* ván cũ vẫn còn bản lưu trước */ } nho.set('bmp.doi', Date.now()); nho.set('bmp.vao', vao ? '1' : null); nho.set('bmp.cu', BAN);
    location.reload(); return true;
  }
  /** Gửi sw.js một câu, đợi trả lời. */
  const nhan = (m, lau = 30000) => new Promise(x => { const w = reg?.active, k = new MessageChannel(); if (!w) return x({}); const h = setTimeout(() => x({}), lau); k.port1.onmessage = e => { clearTimeout(h); x(e.data || {}); }; w.postMessage(m, [k.port2]); });
  const gocTrang = new URL('./', location.href).href.split(/[?#]/)[0], daDung = () => [...new Set(performance.getEntriesByType('resource').map(r => r.name.split(/[?#]/)[0]).filter(x => x.startsWith(gocTrang)).map(x => x.slice(gocTrang.length)))];
  let hoiLuc = 0, dangGiu = false; const hoi = async () => { hoiLuc = Date.now(); const {ban} = await nhan({v: 'hoi'}); if (ban && ban !== BAN) baoMoi(); return ban; };
  /** Cất dần cho tới khi đủ. Không tiến thêm được thì nghỉ, lần quay lại trang sau cất tiếp. */
  async function giuDan() { if (dangGiu || moi || D.documentElement.dataset.kept) return; dangGiu = true; for (let im = 0, truoc = 1e9; im < 3 && !moi;) { const {con = -1} = await nhan({v: 'giu', ban: BAN, them: daDung()}); if (!con) { D.documentElement.dataset.kept = '1'; break; } if (con < 0 || con >= truoc) { im++; await new Promise(r => setTimeout(r, 4000)); } else im = 0; if (con > 0) truoc = con; } dangGiu = false; }
  /** Lần đầu vào chơi, tệp vừa tải còn trong kho đệm của trang: chép thẳng sang kho. Safari để kho đệm của sw.js riêng, không chép thì phải tải lại hơn 10 MB. */
  async function chepSan() {
    try { const d = await (await fetch('tep.json?b=' + encodeURIComponent(BAN))).json(); if (d.ban !== BAN) return; const k = await caches.open('bmp.kho'), hang = daDung().filter(f => d.t[f]);
      await Promise.all([1, 2, 3, 4].map(async () => { while (hang.length) { const f = hang.shift(), r = await fetch(f, {cache: 'force-cache'}); if (!r.ok) continue; const b = await r.blob(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join(''); if (h === d.t[f][1]) await k.put(`${gocTrang}${f}?h=${h}`, new Response(b, {headers: {'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream'}})); } }));
    } catch { /* kho bị chặn: sw.js tự tải */ }
  }
  async function giuBan() {
    const sw = navigator.serviceWorker; if (!sw) return; if (!sw.controller) await chepSan(); try { reg = await sw.register('sw.js', {updateViaCache: 'none'}); await sw.ready; } catch { return; /* trình duyệt không cho */ }
    if (reg.waiting) reg.waiting.postMessage('doi'); reg.active?.postMessage({v: 'toi', ban: BAN}); await hoi(); giuDan();
    const lai = () => { if (D.hidden || moi || Date.now() - hoiLuc < 60000) return; hoi().then(giuDan); }; D.addEventListener('visibilitychange', lai); for (const e of ['pageshow', 'focus', 'online']) addEventListener(e, lai); setInterval(lai, 1200000);
  }
  function mung() { const cu = nho.get('bmp.cu'); nho.set('bmp.cu', null); if (nho.get('bmp.vao')) { nho.set('bmp.vao', null); $('#nut-choi')?.click(); } else if (cu && cu !== BAN) { const b = D.createElement('div'); b.className = 'vo-bao'; b.setAttribute('role', 'status'); b.textContent = chu('da_moi'); $('#app').append(b); setTimeout(() => b.remove(), 3200); } }

  /* ----- đếm lượt chơi ----- */
  /** Báo cho /dem.js hai việc: đã bấm Chơi (một lần mỗi lần mở trang) và đã bán xong bao nhiêu ngày, cộng mọi quán. Chỉ đọc trạng thái của game. Không có /dem.js thì không làm gì. */
  function demLuot() {
    const soNgay = () => { const S = window.BMP.S; return [S, ...Object.values(S?.khac || {})].reduce((t, v) => t + (v?.ngay ? v.ngay.so - (v.ngay.pha === 'nghi' ? 0 : 1) : 0), 0); }, dem = (ten, so) => { try { window.dem?.(ten, so); } catch { /* chỉ là số đếm */ } };
    let choi = !!nho.get('bmp.vao'), xong = soNgay(); setInterval(() => { const dang = ui()?.man === 'choi', n = soNgay(); if (dang && !choi) { choi = true; dem('play_start'); } if (dang && n > xong) dem('day_done', {day: n}); xong = n; }, 1000);
  }

  window.VO = {ban: BAN, get moi() { return moi; }, doi, hoi, get coCai() { return coCai(); }, caiDat};
  const h = setInterval(() => { if ($('#tai') || !ui()) return; clearInterval(h); new MutationObserver(gan).observe($('#app'), {childList: true, subtree: true}); gan(); demLuot(); mung(); if (moSan && coCai()) caiDat(); const g = () => setTimeout(() => $('#mo-dau,#chon-chu') ? g() : giuBan(), 1500); g(); }, 120);
})("0.4.1 web 2026-12-28T08:34+07:00");
