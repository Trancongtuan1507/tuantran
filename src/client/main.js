/* ===== Khung ứng dụng: đăng nhập, menu, điều hướng ===== */
const ICONS = {
  dashboard: 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z',
  lichhen: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm-2 8h14v10H5z',
  hoadon: 'M6 2h12v20l-3-2-3 2-3-2-3 2zm3 5v2h6V7zm0 4v2h6v-2z',
  donthue: 'M12 2a3 3 0 0 0-3 3h2a1 1 0 1 1 1 1 1 1 0 0 0-1 1v1.6L2.6 15A2 2 0 0 0 4 18.5h16a2 2 0 0 0 1.4-3.5L13 8.6V7.8A3 3 0 0 0 12 2zm0 8.8 7.2 5.7H4.8z',
  dothue: 'M9 2 6 4 3 9l3 2v11h12V11l3-2-3-5-3-2a3 3 0 0 1-6 0z',
  khachhang: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 5.5V22h18v-2.5C21 16.5 17 14 12 14z',
  goi: 'M20 7h-3.2A3 3 0 0 0 12 3.6 3 3 0 0 0 7.2 7H4v5h1v9h14v-9h1zM9.5 5a1 1 0 1 1 0 2h-1a1 1 0 0 1 1-2zm5 0a1 1 0 0 1 1 2h-1a1 1 0 0 1 0-2zM11 19H7v-7h4zm6 0h-4v-7h4z',
  danhmuc: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 3.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0z',
  kho: 'M9 2h6v3h-1v2.2a4 4 0 0 1 3 3.8v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a4 4 0 0 1 3-3.8V5H9z',
  tiencong: 'M12 1v2.1A5 5 0 0 0 8 8c0 2.6 2 3.6 4.5 4.3 2 .6 2.5 1 2.5 1.7 0 .8-.9 1.5-2.5 1.5-1.8 0-2.7-.8-2.9-2H7.5c.2 2.3 1.9 3.7 4.5 4V20h2v-2.6c2.3-.4 4-1.8 4-3.9 0-2.7-2.2-3.6-4.6-4.3-1.9-.5-2.4-.9-2.4-1.6 0-.7.8-1.4 2.2-1.4s2.2.7 2.4 1.7h2.1C17.4 6.3 16 5 14 4.6V1z',
  thuchi: 'M3 6h18v12H3zm2 2v8h14V8zm7 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
  baocao: 'M4 20V10h3v10zm6 0V4h3v16zm6 0v-7h3v7z',
  caidat: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9.4 5.5-.1-3-2.4-.6-.7-1.6 1.3-2.1-2.1-2.1-2.1 1.3-1.6-.7L13.5 2h-3l-.6 2.7-1.6.7-2.1-1.3-2.1 2.1 1.3 2.1-.7 1.6-2.7.6v3l2.7.6.7 1.6-1.3 2.1 2.1 2.1 2.1-1.3 1.6.7.6 2.7h3l.6-2.7 1.6-.7 2.1 1.3 2.1-2.1-1.3-2.1.7-1.6z'
};
const icon = (k, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ''}"/></svg>`;
const NAV = [
  ['Vận hành', [['dashboard', 'Tổng quan'], ['lichhen', 'Lịch hẹn'], ['hoadon', 'Hoá đơn'], ['donthue', 'Đơn thuê đồ']]],
  ['Quản lý', [['dothue', 'Kho đồ cho thuê'], ['khachhang', 'Khách hàng'], ['goi', 'Gói & liệu trình'], ['tiencong', 'Thợ & tiền công'], ['kho', 'Kho mỹ phẩm'], ['thuchi', 'Thu chi']]],
  ['Hệ thống', [['danhmuc', 'Dịch vụ & sản phẩm'], ['baocao', 'Báo cáo'], ['caidat', 'Cài đặt']]]
];
const PAGES = {}; // PAGES.key = { title, sub, render() → html, after?() }

function showLogin(msg) {
  S.user = null; S.token = null;
  document.body.className = 'login-page';
  const demo = !IS_GAS;
  $('#app').innerHTML = `<div class="login">
    <div class="login-card">
      <div class="login-logo"><img src="${LOGO_LG}" alt="Ngân Kiều Clothing"><b>Ngân Kiều Clothing</b><small>Makeup & Cho thuê đồ</small></div>
      ${msg ? `<div class="alert">${esc(msg)}</div>` : ''}
      <label class="fld"><span>${t('Tên đăng nhập')}</span><input class="inp" id="lu" autocomplete="username" value="${demo ? 'admin' : ''}" autofocus></label>
      <label class="fld"><span>${t('Mật khẩu')}</span><input class="inp" id="lp" type="password" autocomplete="current-password" value="${demo ? '123456' : ''}"></label>
      <button class="btn pri block" id="lbtn">${t('Đăng nhập')}</button>
      ${demo ? `<div class="demo-box"><b>Bản dùng thử</b> – dữ liệu mẫu lưu ngay trên trình duyệt này. Đăng nhập nhanh theo vai trò:
        <div class="demo-roles"><button class="btn sm" data-u="admin">Chủ tiệm</button><button class="btn sm" data-u="letan">Lễ tân</button><button class="btn sm" data-u="mai">Thợ makeup</button></div>
        <small>Mật khẩu tất cả tài khoản demo: 123456</small></div>` : ''}
      ${isIOS() && !isStandalone() ? `<button class="btn block" data-act="installApp">📲 Cài app ra màn hình chính</button>` : ''}
      <div class="lang-row"><a href="#" data-lang="vi" class="${S.lang === 'vi' ? 'on' : ''}">Tiếng Việt</a> · <a href="#" data-lang="en" class="${S.lang === 'en' ? 'on' : ''}">English</a></div>
    </div></div>`;
  const go = async () => {
    const lb = $('#lbtn'); if (lb.disabled) return;
    const old = lb.textContent; lb.disabled = true; lb.textContent = t('Đang đăng nhập…');
    try {
      const r = await api('login', $('#lu').value, $('#lp').value, true);
      S.token = r.token; S.user = r.user; setToken(r.token);
      if (r.data) useData(r.data); else await loadAll();
      S.page = S.user.vaiTro === 'tho' ? 'lichhen' : 'dashboard'; renderShell(); bootAlerts();
    } catch (e) { lb.disabled = false; lb.textContent = old; fail(e); }
  };
  $('#lbtn').onclick = go;
  $('#lp').onkeydown = e => { if (e.key === 'Enter') go(); };
  $$('[data-u]').forEach(b => b.onclick = () => { $('#lu').value = b.dataset.u; $('#lp').value = '123456'; go(); });
}
const LOGO_SM = '__LOGO_SM__', LOGO_LG = '__LOGO_LG__', BUILD = '__BUILD__';
const logoSVG = () => `<img class="logo" src="${LOGO_SM}" alt="Ngân Kiều Clothing">`;

async function loadAll() {
  useData(await api('loadAll', S.token));
}
function useData(r) {
  S.db = r.tables; S.user = r.user; reindex();
}

function renderShell() {
  document.body.className = '';
  const navHTML = NAV.map(([g, items]) => {
    const vis = items.filter(([k]) => lv(k) >= 1);
    if (!vis.length) return '';
    return `<div class="nav-g"><div class="nav-gt">${t(g)}</div>${vis.map(([k, l]) => `<a href="#${k}" class="nav-a" data-page="${k}">${icon(k)}<span>${t(l)}</span>${navBadge(k)}</a>`).join('')}</div>`;
  }).join('');
  $('#app').innerHTML = `<div class="shell">
    <aside class="side" id="side"><div class="brand">${logoSVG()}<div><b>${esc(S.set.tenTiem)}</b><small>Makeup & Cho thuê đồ</small></div></div><nav>${navHTML}</nav>
      <div class="side-foot">${IS_GAS ? '' : '<span class="demo-tag">Bản dùng thử</span>'}</div></aside>
    <div class="scrim" id="scrim"></div>
    <main class="main"><header class="top"><button class="icon-btn burger" id="burger" aria-label="Menu">☰</button><div class="top-t"><h1 id="ptitle"></h1><small id="psub"></small></div><span class="sp"></span>${bellHTML()}
      <div class="top-r"><button class="btn sm ghost" id="langBtn">${S.lang === 'vi' ? 'EN' : 'VI'}</button><button class="user-chip" id="userBtn">${avatar(S.user.ten, S.user.mau)}<span><b>${esc(S.user.ten)}</b><small>${esc(roleName(S.user.vaiTro))}</small></span></button></div></header>
      <section class="content" id="content"></section></main>
    <nav class="tabbar" id="tabbar">${tabbarHTML()}</nav></div>`;
  $('#burger').onclick = () => document.body.classList.toggle('nav-open');
  $('#scrim').onclick = () => document.body.classList.remove('nav-open');
  $('#langBtn').onclick = () => { S.lang = S.lang === 'vi' ? 'en' : 'vi'; localStorage.setItem('mk_lang', S.lang); renderShell(); };
  $('#userBtn').onclick = userMenu;
  render();
}
/* ===== Thanh điều hướng dưới (điện thoại) ===== */
const TAB_KEYS = ['dashboard', 'lichhen', 'donthue', 'dothue', 'hoadon', 'khachhang', 'tiencong'];
function tabbarHTML() {
  const vis = TAB_KEYS.filter(k => lv(k) >= 1).slice(0, 2), vis2 = TAB_KEYS.filter(k => lv(k) >= 1 && !vis.includes(k)).slice(0, 1);
  const lbl = { dashboard: 'Tổng quan', lichhen: 'Lịch hẹn', donthue: 'Đơn thuê', dothue: 'Kho đồ', hoadon: 'Hoá đơn', khachhang: 'Khách', tiencong: 'Tiền công' };
  const a = k => `<a href="#${k}" class="tb-a" data-page="${k}">${icon(k)}<span>${t(lbl[k])}</span>${navBadge(k)}</a>`;
  const canNew = quickItems().length;
  return vis.map(a).join('') + (canNew ? `<button class="tb-fab" data-act="quickNew" aria-label="Tạo mới"><svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg></button>` : '') + vis2.map(a).join('') + `<button class="tb-a" data-act="moreMenu"><svg class="ico" viewBox="0 0 24 24"><path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/></svg><span>${t('Thêm')}</span></button>`;
}
function quickItems() {
  return [
    ['donthue', 'Đơn thuê đồ', 'Cho thuê váy, áo dài…', () => openInvoice({ rental: true })],
    ['lichhen', 'Lịch makeup', 'Đặt lịch cho khách', () => openAppt({})],
    ['hoadon', 'Hoá đơn', 'Bán dịch vụ, mỹ phẩm', () => openInvoice()],
    ['khachhang', 'Khách hàng', 'Thêm khách mới', () => editCust({})]
  ].filter(x => canEdit(x[0]));
}
ACT.quickNew = () => {
  const list = quickItems();
  const m = modal({ title: 'Tạo mới', size: 'sm', cls: 'sheet', body: `<div class="qn">${list.map((x, i) => `<button class="qn-b q${i}" data-i="${i}"><span class="qn-ic">${icon(x[0])}</span><b>${esc(t(x[1]))}</b><small>${esc(x[2])}</small></button>`).join('')}</div>` });
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { m.close(); list[+b.dataset.i][3](); });
};
ACT.moreMenu = () => {
  const items = NAV.flatMap(g => g[1]).filter(([k]) => lv(k) >= 1);
  const m = modal({
    title: esc(S.set.tenTiem), size: 'sm', cls: 'sheet',
    body: `<div class="mm-user">${avatar(S.user.ten, S.user.mau, 'lg')}<div class="grow"><b>${esc(S.user.ten)}</b><small>${esc(roleName(S.user.vaiTro))}</small></div><button class="btn sm" id="mmAcc">${t('Tài khoản')}</button></div>
      <div class="mm-grid">${items.map(([k, l]) => `<a href="#${k}" class="mm-a ${S.page === k ? 'on' : ''}" data-page="${k}"><span class="mm-ic c-${k}">${icon(k)}</span><span>${esc(t(l))}</span>${navBadge(k)}</a>`).join('')}</div>
      <div class="mm-foot">${isStandalone() ? '' : '<button class="btn sm" data-act="installApp">📲 Cài app ra màn hình chính</button>'}<button class="btn sm ghost" id="mmLang">${S.lang === 'vi' ? 'English' : 'Tiếng Việt'}</button></div><div class="mm-ver">Phiên bản ${BUILD}</div>`
  });
  m.querySelectorAll('[data-page]').forEach(a => a.addEventListener('click', () => m.close()));
  m.querySelector('#mmAcc').onclick = () => { m.close(); userMenu(); };
  m.querySelector('#mmLang').onclick = () => { m.close(); S.lang = S.lang === 'vi' ? 'en' : 'vi'; localStorage.setItem('mk_lang', S.lang); renderShell(); };
};
function navBadge(k) {
  if (k === 'donthue') { const n = R('DonThue').filter(d => rentalOf(d) === 'Quá hạn').length; return n ? `<em class="nb r">${n}</em>` : ''; }
  if (k === 'lichhen') { const n = R('LichHen').filter(x => x.ngay === today() && !['Huỷ', 'Không đến', 'Hoàn thành'].includes(x.trangThai)).length; return n ? `<em class="nb">${n}</em>` : ''; }
  return '';
}
function userMenu() {
  const m = modal({
    title: 'Tài khoản', size: 'sm',
    body: `<div class="row gap">${avatar(S.user.ten, S.user.mau, 'lg')}<div><b>${esc(S.user.ten)}</b><div class="muted">${esc(roleName(S.user.vaiTro))}</div></div></div>
      <div class="stack mt"><button class="btn" id="umPw">Đổi mật khẩu</button><button class="btn" id="umReload">Tải lại dữ liệu</button><button class="btn ghost-danger" id="umOut">${t('Đăng xuất')}</button></div>`
  });
  m.querySelector('#umOut').onclick = async () => { m.close(); try { await api('logout', S.token); } catch (e) { } setToken(''); showLogin(); };
  m.querySelector('#umReload').onclick = async () => { m.close(); try { await loadAll(); renderShell(); toast('Đã tải lại'); } catch (e) { fail(e); } };
  m.querySelector('#umPw').onclick = () => { m.close(); changePassword(S.user.id); };
}
function changePassword(staffId) {
  const f = [{ k: 'p1', l: 'Mật khẩu mới', type: 'password', req: true, af: true }, { k: 'p2', l: 'Nhập lại', type: 'password', req: true }];
  editModal({ title: 'Đặt mật khẩu – ' + esc(staffName(staffId)), size: 'sm', fields: f, onSave: async v => { if (v.p1 !== v.p2) throw new Error('Hai mật khẩu không khớp'); await api('setPassword', S.token, staffId, v.p1); } });
}

function go(page) { S.page = page; location.hash = page; document.body.classList.remove('nav-open'); render(); }
function render() {
  if (!S.user) return;
  const c = $('#content'); if (!c) return;
  if (lv(S.page) < 1) S.page = NAV.flatMap(g => g[1]).map(x => x[0]).find(k => lv(k) >= 1) || 'dashboard';
  const P = PAGES[S.page];
  updateBell();
  $$('.tb-a[data-page]').forEach(a => a.classList.toggle('on', a.dataset.page === S.page));
  document.body.dataset.page = S.page;
  $$('.nav-a').forEach(a => { a.classList.toggle('on', a.dataset.page === S.page); const k = a.dataset.page; const b = a.querySelector('.nb'); const nb = navBadge(k); if (b) b.outerHTML = nb || ''; else if (nb) a.insertAdjacentHTML('beforeend', nb); });
  $('#ptitle').textContent = t(P.title);
  $('#psub').textContent = P.sub ? P.sub() : '';
  const scroll = c.scrollTop;
  try { c.innerHTML = P.render(); if (P.after) P.after(c); } catch (e) { console.error(e); c.innerHTML = `<div class="alert">Lỗi hiển thị: ${esc(e.message)}</div>`; }
  c.scrollTop = scroll;
}
window.addEventListener('hashchange', () => { const k = location.hash.slice(1); if (PAGES[k] && k !== S.page) { S.page = k; render(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('[data-page]:not(body)');
  if (a) { e.preventDefault(); go(a.dataset.page); }
  const l = e.target.closest('[data-lang]');
  if (l) { e.preventDefault(); S.lang = l.dataset.lang; localStorage.setItem('mk_lang', S.lang); showLogin(); }
  const tab = e.target.closest('[data-tab]');
  if (tab) { const [k, v] = tab.dataset.tab.split(':'); S.ui[k] = v; render(); }
});
const tabs = (key, list, def) => { const cur = S.ui[key] || def || list[0][0]; return `<div class="tabs">${list.map(([v, l, n]) => `<button class="tab ${cur === v ? 'on' : ''}" data-tab="${key}:${v}">${esc(t(l))}${n !== undefined && n !== '' ? ` <em>${n}</em>` : ''}</button>`).join('')}</div>`; };
const curTab = (key, def) => S.ui[key] || def;
const kpi = (label, value, sub = '', cls = '', ic = '') => `<div class="kpi ${cls}">${ic ? `<span class="kpi-ic">${icon(ic)}</span>` : ''}<div class="kpi-l">${esc(t(label))}</div><div class="kpi-v">${value}</div>${sub ? `<div class="kpi-s">${sub}</div>` : ''}</div>`;
const card = (title, body, extra = '', cls = '') => `<div class="card ${cls}">${title ? `<div class="card-h"><h3>${title}</h3>${extra}</div>` : ''}${body}</div>`;

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () => framed || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || (isIOS() && window.innerHeight >= screen.height - 80);
/* Màn hình cài app: logo phủ kín phần trên để iPhone lấy làm biểu tượng, kèm hướng dẫn */
ACT.installApp = async () => {
  $$('.modal-wrap').forEach(w => w.close());
  if (IS_GAS) {
    let id = '';
    try { id = ((await api('appUrl')) || '').split('/s/')[1].split('/')[0]; } catch (e) { }
    const link = LAUNCHER + '/tuantran/' + (id ? '?app=' + encodeURIComponent(id) : '');
    const m = modal({ title: '📲 Cài app Ngân Kiều', size: 'sm', cls: 'sheet', body: `<div class="login-logo"><img src="${LOGO_LG}" alt=""></div>
      <ol class="inst-ol"><li>Bấm nút bên dưới để mở <b>trang cài app Ngân Kiều</b> (mở bằng <b>Safari</b> trên iPhone, <b>Chrome</b> trên Android).</li><li>Ở trang đó bấm <b>Chia sẻ ⬆︎ → Thêm vào MH chính → Thêm</b> (Android: <b>⋮ → Cài đặt ứng dụng</b>).</li><li>Mở app từ biểu tượng logo Ngân Kiều – chạy toàn màn hình, không còn thanh Safari.</li></ol>
      <a class="btn pri block" href="${esc(link)}" target="_blank" rel="noopener">Mở trang cài app</a><p class="muted sm-t">Link: ${esc(link)}</p>` });
    return m;
  }
  const ov = document.createElement('div'); ov.className = 'inst';
  ov.innerHTML = `<div class="inst-logo"><img src="${LOGO_LG}" alt="Ngân Kiều Clothing"></div>
    <div class="inst-txt"><b>Cài Ngân Kiều ra màn hình chính</b>
      ${isIOS() ? `<ol><li>Bấm nút <b>Chia sẻ</b> <span class="sh">⬆︎</span> của Safari</li><li>Chọn <b>Thêm vào MH chính</b> (bật <b>Mở dưới dạng ứng dụng web</b> nếu có)</li><li>Bấm <b>Thêm</b> – biểu tượng logo Ngân Kiều hiện ngoài màn hình</li></ol>`
      : `<ol><li>Bấm <b>⋮</b> của Chrome</li><li>Chọn <b>Thêm vào màn hình chính</b> / <b>Cài đặt ứng dụng</b></li></ol>`}
      <button class="btn" data-x="close">Xong</button></div>`;
  ov.addEventListener('click', e => { if (e.target.closest('[data-x=close]')) ov.parentNode.removeChild(ov); });
  document.body.appendChild(ov);
};
/* iPhone mở từ màn hình chính (chế độ app): chừa chỗ thanh home ở đáy */
(function () {
  const ios = /iPhone|iPod/.test(navigator.userAgent);
  const fit = () => { if (ios && !framed && (navigator.standalone === true || window.innerHeight >= screen.height - 80)) document.documentElement.classList.add('ios-app'); };
  fit(); window.addEventListener('resize', fit);
})();
async function boot() {
  let tk = null; try { tk = localStorage.getItem('mk_token'); } catch (e) { }
  const asked = askLauncher().then(l => { if (l && l.standalone) document.documentElement.classList.add('ios-app'); return l; });
  const ln = tk ? null : await asked; /* đã có mã đăng nhập thì khỏi chờ */
  if (!tk && ln && ln.token) tk = ln.token;
  if (!tk) tk = await urlToken();
  tellTop({ nk: 'ready' });
  /* báo chiều cao thật cho trang khởi động để nó giấu thanh thông báo của Google */
  const sz = () => tellTop({ nk: 'size', h: window.innerHeight });
  sz(); setTimeout(sz, 800); setTimeout(sz, 2500); window.addEventListener('resize', sz);
  if (!IS_GAS) {
    try { if (await api('demoIsEmpty')) { await api('demoInstall', buildSeed()); } } catch (e) { fail(e); }
  }
  if (tk) {
    try { S.token = tk; await loadAll(); const h = location.hash.slice(1); S.page = PAGES[h] ? h : (S.user.vaiTro === 'tho' ? 'lichhen' : 'dashboard'); renderShell(); bootAlerts(); return; }
    catch (e) { /* mã hết hạn đã được xoá trong api(); lỗi mạng thì giữ lại */ }
  }
  showLogin();
}
