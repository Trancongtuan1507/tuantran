/* ===== Tiện ích chung, trạng thái ứng dụng, gọi API ===== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(+n || 0).toLocaleString('vi-VN');
const money = n => num(n) + ' ₫';
const short = n => { n = +n || 0; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' tỷ' : a >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' tr' : a >= 1e3 ? Math.round(n / 1e3) + 'k' : num(n); };
const parseMoney = s => +String(s ?? '').replace(/[^\d-]/g, '') || 0;
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const dmy = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const nowISO = () => today() + 'T' + nowHM() + ':00';
const t2m = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const m2t = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 9);
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const initials = n => { const p = String(n || '?').trim().split(/\s+/); return (p.length > 1 ? p[p.length - 2][0] + p[p.length - 1][0] : p[0].slice(0, 2)).toUpperCase(); };
const sum = (arr, f) => arr.reduce((s, x) => s + (+(typeof f === 'function' ? f(x) : x[f]) || 0), 0);
const groupBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {});
const csv = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const WEEKDAY = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const weekday = s => WEEKDAY[parseD(s).getDay()];
const PALETTE = ['#db2777', '#7c3aed', '#0891b2', '#ea580c', '#16a34a', '#ca8a04', '#2563eb', '#be123c', '#0d9488', '#9333ea'];
const avatar = (name, color, size = '') => `<span class="av ${size}" style="background:${color || colorOf(name)}">${esc(initials(name))}</span>`;
const colorOf = s => { let h = 0; String(s).split('').forEach(c => h = (h * 31 + c.charCodeAt(0)) | 0); return PALETTE[Math.abs(h) % PALETTE.length]; };
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/* ===== Song ngữ ===== */
const EN = {
  'Tổng quan': 'Dashboard', 'Lịch hẹn': 'Appointments', 'Hoá đơn': 'Invoices', 'Đơn thuê đồ': 'Rentals', 'Kho đồ cho thuê': 'Rental wardrobe',
  'Khách hàng': 'Customers', 'Gói & liệu trình': 'Packages', 'Dịch vụ & sản phẩm': 'Services & products', 'Kho mỹ phẩm': 'Cosmetics stock',
  'Thợ & tiền công': 'Staff & payroll', 'Thu chi': 'Cash book', 'Báo cáo': 'Reports', 'Cài đặt': 'Settings', 'Đăng xuất': 'Log out',
  'Lưu': 'Save', 'Đóng': 'Close', 'Xoá': 'Delete', 'Sửa': 'Edit', 'Huỷ': 'Cancel', 'Thêm': 'Add', 'Tìm...': 'Search...', 'Xuất Excel': 'Export Excel',
  'In': 'Print', 'Hôm nay': 'Today', 'Tổng': 'Total', 'Ghi chú': 'Note', 'Trạng thái': 'Status', 'Ngày': 'Date', 'Khách': 'Customer',
  'Doanh thu': 'Revenue', 'Tiền công': 'Commission', 'Còn nợ': 'Debt', 'Đã thu': 'Paid', 'Thợ': 'Artist', 'Dịch vụ': 'Service',
  'Đặt lịch': 'Book', 'Tạo hoá đơn': 'New invoice', 'Tạo đơn thuê': 'New rental', 'Thêm đồ': 'Add item', 'Thêm khách': 'Add customer',
  'Vận hành': 'Operations', 'Quản lý': 'Management', 'Danh mục': 'Catalog', 'Hệ thống': 'System', 'Đang thuê': 'Rented', 'Quá hạn': 'Overdue',
  'Đã trả': 'Returned', 'Đã đặt': 'Booked', 'Sẵn sàng': 'Available', 'Giặt ủi': 'Laundry', 'Tiền cọc': 'Deposit', 'Ngày lấy': 'Pickup', 'Ngày trả': 'Return',
  'Giao đồ': 'Hand over', 'Nhận trả đồ': 'Receive return', 'Lịch đồ': 'Item calendar', 'Giặt ủi & sửa': 'Laundry & repair', 'Danh sách đồ': 'Items',
  'Đăng nhập': 'Log in', 'Tên đăng nhập': 'Username', 'Mật khẩu': 'Password', 'Kỳ': 'Period', 'Trả lương': 'Pay salary',
  'Lịch makeup hôm nay': "Today's makeup", 'Giao đồ hôm nay': 'Hand over today', 'Nhận lại hôm nay': 'Returns today', 'Đồ quá hạn chưa trả': 'Overdue items',
  'Doanh thu hôm nay': "Today's revenue", 'Doanh thu tháng': 'Monthly revenue', 'Cọc đang giữ': 'Deposits held', 'Sinh nhật 30 ngày tới': 'Birthdays (30 days)',
  'Sự kiện sắp tới': 'Upcoming events', 'Nhắc quay lại': 'Win-back reminders', 'Sắp hết hàng': 'Low stock', 'Đang giặt / sửa': 'In laundry / repair'
};
const t = s => S.lang === 'en' ? (EN[s] || s) : s;

/* ===== Trạng thái ===== */
const S = { user: null, token: null, db: {}, ix: {}, ver: 0, page: 'dashboard', lang: localStorage.getItem('mk_lang') || 'vi', tbl: {}, ui: {}, set: {}, memo: null };
const R = tb => S.db[tb] || [];
const G = (tb, id) => (id && S.ix[tb] && S.ix[tb].get(id)) || null;
function memo(k, f) { if (!S.memo || S.memo.v !== S.ver) S.memo = { v: S.ver }; return k in S.memo ? S.memo[k] : (S.memo[k] = f()); }

function parseSettings() {
  const m = {};
  R('CaiDat').forEach(r => m[r.id] = r.value);
  const out = {};
  Object.keys(DEFAULT_SETTINGS).forEach(k => {
    const d = DEFAULT_SETTINGS[k], v = m[k];
    if (v === undefined || v === '') { out[k] = d; return; }
    if (typeof d === 'number') out[k] = +v || 0;
    else if (typeof d === 'boolean') out[k] = v === true || v === 'true';
    else if (typeof d === 'object') { try { out[k] = JSON.parse(v); } catch (e) { out[k] = d; } }
    else out[k] = v;
  });
  return out;
}
function reindex() {
  S.ix = {};
  Object.keys(S.db).forEach(tb => { S.ix[tb] = new Map(S.db[tb].map(r => [r.id, r])); });
  S.set = parseSettings();
  S.ver++;
}
function applyResult(res) {
  (res.saved || []).forEach(({ table, row }) => {
    const arr = S.db[table] || (S.db[table] = []);
    const i = arr.findIndex(r => r.id === row.id);
    if (i >= 0) arr[i] = row; else arr.push(row);
  });
  (res.removed || []).forEach(({ table, id }) => { S.db[table] = (S.db[table] || []).filter(r => r.id !== id); });
  reindex();
}

/* ===== Phân quyền phía giao diện (máy chủ vẫn kiểm tra lại) ===== */
function lv(mod) {
  if (!S.user) return 0;
  if (S.user.vaiTro === 'admin') return 2;
  const p = (S.set.phanQuyen || DEFAULT_PERMS)[S.user.vaiTro] || {};
  return +p[mod] || 0;
}
const canEdit = mod => lv(mod) >= 2;
const ownOnly = () => S.user && S.user.vaiTro !== 'admin' && !!(((S.set.phanQuyen || DEFAULT_PERMS)[S.user.vaiTro] || {}).chiCuaMinh);

/* ===== API ===== */
let busyCount = 0;
function busy(on) { busyCount += on ? 1 : -1; document.body.classList.toggle('busy', busyCount > 0); }
const IS_GAS = !!(window.google && google.script && google.script.run);
function api(fn, ...args) {
  busy(true);
  const p = IS_GAS
    ? new Promise((res, rej) => google.script.run
      .withSuccessHandler(r => { const o = JSON.parse(r); o.error ? rej(new Error(o.error)) : res(o.data); })
      .withFailureHandler(e => rej(e instanceof Error ? e : new Error(String(e && e.message || e))))
      .apiCall(fn, JSON.stringify(args)))
    : new Promise((res, rej) => setTimeout(() => { try { res(JSON.parse(JSON.stringify(LOCAL.call(fn, args)))); } catch (e) { rej(e); } }, 80));
  return p.catch(e => {
    if (String(e.message).startsWith('AUTH:')) { setToken(''); setTimeout(() => showLogin(e.message.replace('AUTH: ', '')), 0); }
    throw new Error(String(e.message).replace(/^AUTH: /, ''));
  }).finally(() => busy(false));
}
async function batch(ops) { const res = await api('batch', S.token, ops); applyResult(res); return res; }
async function saveRow(table, row, ctx) { const r = await batch([{ op: 'save', table, row, ctx }]); return r.saved[0].row; }
async function removeRow(table, id) { return batch([{ op: 'remove', table, id }]); }

/* Trang khởi động (GitHub Pages) giữ đăng nhập khi mở như app trên điện thoại */
const LAUNCHER = 'https://trancongtuan1507.github.io';
const framed = (() => { try { return window.top !== window; } catch (e) { return true; } })();
function tellTop(msg) { if (framed) try { window.top.postMessage(msg, LAUNCHER); } catch (e) { } }
function setToken(t) {
  try { if (t) localStorage.setItem('mk_token', t); else localStorage.removeItem('mk_token'); } catch (e) { }
  tellTop({ nk: 'token', token: t || '' });
  /* Safari trên iPhone hay xoá bộ nhớ của khung Google → ghi kèm mã đăng nhập lên địa chỉ trang để mở lại không phải đăng nhập */
  try { if (IS_GAS && google.script.history) google.script.history.replace(null, t ? { k: t } : {}, ''); } catch (e) { }
}
function urlToken() {
  if (!IS_GAS || !google.script.url) return Promise.resolve(null);
  return new Promise(res => { try { google.script.url.getLocation(l => res((l && l.parameter && l.parameter.k) || null)); } catch (e) { res(null); } setTimeout(() => res(null), 1500); });
}
function askLauncher() {
  if (!framed) return Promise.resolve(null);
  return new Promise(res => {
    const on = e => { if (e.origin === LAUNCHER && e.data && e.data.nk === 'launcher') { window.removeEventListener('message', on); res(e.data); } };
    window.addEventListener('message', on);
    try { window.top.postMessage({ nk: 'hello' }, LAUNCHER); } catch (e) { res(null); }
    setTimeout(() => { window.removeEventListener('message', on); res(null); }, 800);
  });
}
