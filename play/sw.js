// Cất game trong máy: mất mạng vẫn chơi được, mà mở lại trang (F5) khi có mạng là luôn ra bản mới. Nguồn chung, dùng cho mọi game web của studio.
// Cách chạy:
//   - Mỗi lần mở trang thì hỏi ban.txt trước (vài chục chữ, không qua kho đệm nào). Trùng bản đang cất thì mở ngay bản đang cất. Khác thì lấy index.html và tep.json của bản mới rồi mở luôn bản mới.
//   - Mạng chậm quá CHO_HOI mà máy đã có một bản thì mở bản đó, hỏi tiếp ở phía sau; vo.js sẽ báo khi có bản mới.
//   - Tệp cất theo mã băm của nội dung, nên bản mới chỉ tải những tệp đã đổi, và mã với tranh không bao giờ lẫn hai đời. Tải dở thì lần sau tải tiếp, không làm lại từ đầu.
// Máy chủ phải có: ban.txt (tên bản), tep.json ({ban, trang: mã băm của index.html, t: {"đường tệp": [cỡ, mã băm, 1 nếu cất sẵn]}}), do lệnh dựng viết ra.
'use strict';
const TEN = 'bmp', CHO_HOI = 2500, CHO_LAY = 5000, G = new URL('./', location).href, SO = TEN + '.so', KHO = TEN + '.kho';
/** Tệp phụ: mất mạng mà chưa cất thì trả lời trống, game tự bỏ qua. */
const PHU = /^(cho|truyen|chon|giong|loi)\/|^font\/l_/, NGOAI = /^quang-cao-thu\//;

/* ---------- sổ: đang ở bản nào, mỗi bản có những tệp gì, trang nào đang mở bản nào ---------- */
const nho = {ds: new Map()}, mo = async t => nho[t] ||= await caches.open(t), khoa = (loai, b = '') => `${G}_so/${loai}/${encodeURIComponent(b)}`, doc = async k => (await mo(SO)).match(k), ghi = async (k, x, kieu = 'text/plain') => (await mo(SO)).put(k, new Response(x, {headers: {'Content-Type': kieu}}));
const nay = async () => nho.nay ??= await (await doc(khoa('nay')))?.text() ?? '', khach = async () => nho.khach ??= await (await doc(khoa('khach')))?.json() ?? {};
const ds = async b => { if (b && !nho.ds.has(b)) { const r = await doc(khoa('ds', b)); if (r) nho.ds.set(b, (await r.json()).t); } return nho.ds.get(b); };
const dangMo = async () => (await clients.matchAll({includeUncontrolled: true})).map(c => c.id), ngu = t => new Promise(r => setTimeout(r, t));
const bam = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');

/* ---------- hỏi bản mới ---------- */
let dangHoi = null, dangNhan = false;
/** Trả tên bản mới nhất đã ghi trọn vào sổ. Mất mạng, hay máy chủ đang đổi dở, thì báo hỏng và giữ nguyên bản cũ. */
const hoi = () => dangHoi ||= (async () => { const r = await fetch(`${G}ban.txt?${Date.now()}`, {cache: 'no-store'}), b = r.ok ? (await r.text()).trim() : ''; if (!b || b.length > 90 || b.includes('<')) throw Error('ban.txt'); if (b !== await nay()) await nhan(b); return b; })().finally(() => { dangHoi = null; dangNhan = false; });
async function nhan(b) {
  dangNhan = true; const [x, y] = await Promise.all(['tep.json', ''].map(f => fetch(`${G}${f}?b=${encodeURIComponent(b)}`, {cache: 'no-store'}))), chu = await x.text(), html = await y.arrayBuffer(), d = JSON.parse(chu); if (!x.ok || !y.ok || d.ban !== b || d.trang !== await bam(html)) throw Error('bản chưa trọn');
  await Promise.all([ghi(khoa('ds', b), chu, 'application/json'), ghi(khoa('trang', b), html, 'text/html; charset=utf-8')]);
  const cu = await nay(); if (cu) { const m = await khach(); for (const id of await dangMo()) m[id] ||= cu; await ghi(khoa('khach'), JSON.stringify(m)); }      // trang đang mở vẫn là bản cũ
  await ghi(khoa('nay'), b); nho.nay = b;
}

/* ---------- lấy một tệp đúng đời ---------- */
const o = (f, ma) => `${G}${f}?h=${ma}`, dangTai = new Map(), KIEU = {js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', mp4: 'video/mp4', woff2: 'font/woff2', webmanifest: 'application/manifest+json'}, kieu = f => KIEU[f.split('.').pop()] || 'application/octet-stream';
/** Kho của đời sw.js trước (tên "TEN-..."): tệp nào còn đúng nội dung thì dùng lại, khỏi tải. */
async function khoCu(f, ma) {
  if (!nho.cu) { const l = []; for (const n of (await caches.keys()).filter(n => n.startsWith(TEN + '-'))) { const c = await caches.open(n); l.push([(await c.keys()).length, c]); } nho.cu = l.sort((a, b) => b[0] - a[0]).map(x => x[1]); }
  for (const c of nho.cu) { const r = await c.match(G + f, {ignoreVary: true}); if (r) { const b = await r.blob(); if (!ma || await bam(await b.arrayBuffer()) === ma) return b; } }
}
/** Đã có trang nào do sw.js đời này đưa ra chưa. Chưa có thì trang đang mở là của đời trước, phải trả đúng tệp trong kho của nó. */
const daMoi = async () => nho.moi ??= !!await doc(khoa('moi')), ghiMoi = async () => { if (!await daMoi()) { nho.moi = true; await ghi(khoa('moi'), '1'); } };
/** Tải về, so mã băm rồi mới cất. Lần đầu cho dùng kho đệm của trình duyệt, lệch thì hỏi thẳng máy chủ. */
function tai(f, [, ma]) {
  const k = o(f, ma); if (!dangTai.has(k)) dangTai.set(k, (async () => { let b = await khoCu(f, ma).catch(() => null), dung = !!b; for (const cache of ['default', 'reload']) if (!dung) { const r = await fetch(G + f, {cache}); if (!r.ok) throw Error(`${r.status} ${f}`); b = await r.blob(); dung = await bam(await b.arrayBuffer()) === ma; }
    if (dung) await (await mo(KHO)).put(k, new Response(b, {headers: {'Content-Type': kieu(f)}})).catch(() => {}); return {b, dung}; })().finally(() => dangTai.delete(k))); return dangTai.get(k);
}
/** iPhone chỉ phát nhạc khi được trả từng khúc. */
function tra(r, b, f) { const h = {'Content-Type': kieu(f)}, m = /bytes=(\d+)-(\d*)/.exec(r.headers.get('range') || ''); if (!m) return new Response(b, {headers: h}); const a = +m[1], z = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return new Response(b.slice(a, z + 1), {status: 206, headers: {...h, 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes'}}); }

/* ---------- trả lời trang ---------- */
async function moTrang(e) {
  const cu = await nay(), h = hoi(); let b = cu; e.waitUntil(h.catch(() => {}));
  try { b = await (cu ? Promise.race([h, ngu(CHO_HOI).then(() => dangNhan ? ngu(CHO_LAY) : 0).then(() => cu)]) : h); } catch { /* mất mạng: mở bản đang cất */ }
  const r = b && await doc(khoa('trang', b)); if (!r) return fetch(e.request); await ghiMoi(); if (e.resultingClientId) (await khach())[e.resultingClientId] = b; return r;
}
async function traTep(e, f) {
  const r = e.request, m = (await khach())[e.clientId]; if (!m && !await daMoi()) { const b = await khoCu(f).catch(() => null); if (b) return tra(r, b, f); }
  const t = (await ds(m || await nay()))?.[f]; if (!t) return fetch(r).catch(x => { return PHU.test(f) ? new Response(null, {status: 204}) : Response.error(); });
  const c = await (await mo(KHO)).match(o(f, t[1])); if (c) return r.headers.has('range') ? tra(r, await c.blob(), f) : c;
  try { return tra(r, (await tai(f, t)).b, f); } catch (x) { return PHU.test(f) ? new Response(null, {status: 204}) : Response.error(); }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (u.pathname === '/dem.js') return e.respondWith(fetch(r).catch(() => new Response('', {headers: {'Content-Type': 'text/javascript'}}))); if (r.method !== 'GET' || !u.href.startsWith(G)) return;
  const f = decodeURIComponent(u.href.slice(G.length).split(/[?#]/)[0]); if (NGOAI.test(f)) return; e.respondWith(r.mode === 'navigate' ? moTrang(e) : traTep(e, f));
});

/* ---------- cài, cất dần, dọn ---------- */
// Cài thì chỉ ghi sổ, xong trong một hai giây rồi nhận việc ngay: trang đang mở vẫn được trả đúng tệp đời của nó, còn F5 thì ra bản mới. Tệp cất dần theo lời trang (câu 'giu'), trang tắt giữa chừng thì lần sau cất tiếp.
self.addEventListener('install', e => e.waitUntil((async () => { await hoi(); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/** Cất thêm trong khoảng ba giây, trả số tệp còn thiếu. them: tệp trang đã dùng trước khi sw.js nhận việc. */
async function giu({ban, them = []}) {
  const t = await ds(ban); if (!t) return {con: -1}; const co = new Set((await (await mo(KHO)).keys()).map(r => r.url)), can = new Set(them), con = Object.entries(t).filter(([f, x]) => (x[2] || can.has(f)) && !co.has(new URL(o(f, x[1])).href)), hang = [...con], het = Date.now() + 3000; let hong = 0, xong = 0;
  await Promise.all([1, 2, 3, 4, 5].map(async () => { while (hang.length && Date.now() < het && hong < 4) { const [f, x] = hang.shift(); await tai(f, x).then(y => y.dung ? xong++ : hong++, () => hong++); } })); if (xong === con.length) await don(ban); return {con: con.length - xong, hong};
}
/** Đủ bản mới rồi và không còn trang nào mở bản cũ thì bỏ tệp cũ. */
async function don(b) {
  if (b !== await nay()) return; const m = await khach(), song = new Set(await dangMo()); for (const id of Object.keys(m)) if (!song.has(id)) delete m[id]; await ghi(khoa('khach'), JSON.stringify(m)); if (Object.values(m).some(x => x !== b)) return;
  const t = await ds(b), dung = new Set(Object.entries(t).map(([f, x]) => new URL(o(f, x[1])).href)), k = await mo(KHO), s = await mo(SO), giuLai = new Set([khoa('nay'), khoa('khach'), khoa('moi'), khoa('ds', b), khoa('trang', b)]);
  await Promise.all([...(await k.keys()).filter(r => !dung.has(r.url)).map(r => k.delete(r)), ...(await s.keys()).filter(r => !giuLai.has(r.url)).map(r => s.delete(r)), ...(await caches.keys()).filter(n => n.startsWith(TEN + '-')).map(n => caches.delete(n))]); nho.cu = [];
}
self.addEventListener('message', e => {
  const m = e.data, dap = p => e.waitUntil(p.then(x => e.ports[0]?.postMessage(x), () => e.ports[0]?.postMessage({})));
  if (m === 'doi') return self.skipWaiting(); if (m?.v === 'hoi') dap(hoi().then(ban => ({ban}))); if (m?.v === 'giu') dap(giu(m));
  if (m?.v === 'toi' && e.source?.id) e.waitUntil((async () => { await ghiMoi(); const k = await khach(); if ((k[e.source.id] || await nay()) !== m.ban) { k[e.source.id] = m.ban; await ghi(khoa('khach'), JSON.stringify(k)); } })());
});
