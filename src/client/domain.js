/* ===== Nghiệp vụ: tính toán từ dữ liệu (tự ghi nhớ theo phiên bản dữ liệu) ===== */
const ACTIVE_HD = h => h.trangThai !== 'Huỷ';
const staffList = (all = false) => R('NhanVien').filter(n => all || n.trangThai !== 'Nghỉ').sort((a, b) => (a.thuTu || 99) - (b.thuTu || 99) || a.ten.localeCompare(b.ten, 'vi'));
const artists = () => staffList().filter(n => n.vaiTro === 'tho' || /makeup|tóc/i.test(n.chuyenMon || ''));
const staffName = id => (G('NhanVien', id) || {}).ten || '';
const staffColor = id => (G('NhanVien', id) || {}).mau || colorOf(id || '');
const custName = id => (G('KhachHang', id) || {}).ten || '';
const custPhone = id => (G('KhachHang', id) || {}).sdt || '';
const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const svcNames = ids => csv(ids).map(id => (G('DichVu', id) || {}).ten).filter(Boolean).join(', ');
const roleName = r => (ROLES.find(x => x[0] === r) || [r, r])[1];

/* ---------- Khách hàng: tổng chi, điểm, hạng, nợ ---------- */
function custStats() {
  return memo('custStats', () => {
    const m = {};
    const get = id => m[id] || (m[id] = { tongChi: 0, diem: 0, soLan: 0, lanCuoi: '', no: 0, hds: [] });
    R('HoaDon').forEach(h => {
      if (!h.khachId || !ACTIVE_HD(h)) return;
      const s = get(h.khachId);
      s.tongChi += h.doanhThu; s.diem += (h.diemCong || 0) - (h.diemDung || 0); s.soLan++; s.no += h.conNo;
      if (h.ngay > s.lanCuoi) s.lanCuoi = h.ngay;
      s.hds.push(h);
    });
    return m;
  });
}
const cstat = id => custStats()[id] || { tongChi: 0, diem: 0, soLan: 0, lanCuoi: '', no: 0, hds: [] };
function tierOf(tongChi) {
  const list = (S.set.hang || []).slice().sort((a, b) => a.tu - b.tu);
  let r = list[0] || { ten: 'Thành viên', giam: 0, tu: 0 };
  list.forEach(h => { if (tongChi >= h.tu) r = h; });
  return r;
}
const tierBadge = id => { const h = tierOf(cstat(id).tongChi); const i = (S.set.hang || []).findIndex(x => x.ten === h.ten); return `<span class="tier t${i}">${i >= 2 ? '♛ ' : ''}${esc(h.ten)}</span>`; };

/* ---------- Gói / liệu trình của khách ---------- */
function pkgState(g) {
  const used = (g.daDungNgoai || 0) + sum(pkgUses()[g.id] || [], 'sl');
  const con = (g.tongBuoi || 0) - used;
  let tt = 'Còn buổi';
  if (con <= 0) tt = 'Hết buổi';
  else if (g.hanDung && g.hanDung < today()) tt = 'Hết hạn';
  else if (g.hanDung && diffDays(today(), g.hanDung) <= 14) tt = 'Sắp hết hạn';
  return { used, con, tt };
}
function pkgUses() {
  return memo('pkgUses', () => {
    const hd = new Set(R('HoaDon').filter(ACTIVE_HD).map(h => h.id));
    return groupBy(R('HoaDonCT').filter(l => l.loai === 'dunggoi' && hd.has(l.hoaDonId)), l => l.refId);
  });
}
const activePkgs = khachId => R('GoiKhach').filter(g => g.khachId === khachId).filter(g => { const s = pkgState(g); return s.tt === 'Còn buổi' || s.tt === 'Sắp hết hạn'; });

/* ---------- Tồn kho mỹ phẩm / vật tư ---------- */
function stockOf() {
  return memo('stock', () => {
    const m = {};
    R('SanPham').forEach(p => m[p.id] = { nhap: 0, xuat: 0, ban: 0, kk: 0, ton: 0 });
    R('KhoPhieu').forEach(k => {
      const s = m[k.sanPhamId]; if (!s) return;
      if (k.loai === 'Nhập') s.nhap += k.soLuong; else if (k.loai === 'Xuất dùng') s.xuat += k.soLuong; else if (k.loai === 'Kiểm kê') s.kk += k.soLuong;
    });
    const hd = new Set(R('HoaDon').filter(ACTIVE_HD).map(h => h.id));
    R('HoaDonCT').forEach(l => { if (l.loai === 'sanpham' && hd.has(l.hoaDonId) && m[l.refId]) m[l.refId].ban += l.sl; });
    Object.values(m).forEach(s => s.ton = s.nhap - s.xuat - s.ban + s.kk);
    return m;
  });
}
const stockState = p => { const s = (stockOf()[p.id] || {}).ton || 0; return s <= 0 ? 'Hết hàng' : s <= (p.tonToiThieu || 0) ? 'Sắp hết' : 'Đủ hàng'; };

/* ---------- Đồ cho thuê: lịch đặt, trạng thái, còn trống ---------- */
function rentalOf(don) {
  if (don.trangThai === 'Đang thuê' && don.ngayTra < today()) return 'Quá hạn';
  return don.trangThai;
}
function bookings() {
  return memo('bookings', () => {
    const byItem = {};
    const donByHd = new Map(R('DonThue').map(d => [d.hoaDonId, d]));
    R('HoaDonCT').forEach(l => {
      if (l.loai !== 'thue') return;
      const d = donByHd.get(l.hoaDonId);
      if (!d || d.trangThai === 'Huỷ') return;
      (byItem[l.refId] = byItem[l.refId] || []).push({ doId: l.refId, don: d, line: l, tu: d.ngayLay, den: d.trangThai === 'Đã trả' ? (d.ngayTraThucTe || d.ngayTra) : (d.trangThai === 'Đang thuê' && d.ngayTra < today() ? today() : d.ngayTra) });
    });
    return byItem;
  });
}
const itemsOfDon = don => R('HoaDonCT').filter(l => l.hoaDonId === don.hoaDonId && l.loai === 'thue');
function itemStatus(it) {
  const live = (bookings()[it.id] || []).find(b => b.don.trangThai === 'Đang thuê');
  if (live) return live.don.ngayTra < today() ? 'Quá hạn' : 'Đang cho thuê';
  return it.trangThai || 'Sẵn sàng';
}
/** Kiểm tra trùng lịch món đồ trong khoảng [tu, den] (đã tính ngày đệm giặt) */
function itemConflicts(doId, tu, den, exceptDonId) {
  const buf = +S.set.demGiat || 0;
  return (bookings()[doId] || []).filter(b => b.don.id !== exceptDonId && (b.don.trangThai === 'Đã đặt' || b.don.trangThai === 'Đang thuê'))
    .filter(b => addDays(b.tu, -buf) <= den && addDays(b.den, buf) >= tu);
}
function itemAvailability(it, tu, den, exceptDonId) {
  if (['Hỏng', 'Mất', 'Ngừng cho thuê'].includes(it.trangThai)) return { ok: false, why: 'Đồ đang ' + it.trangThai.toLowerCase() };
  const c = itemConflicts(it.id, tu, den, exceptDonId);
  if (c.length) return { ok: false, why: 'Trùng đơn ' + c.map(b => b.don.ma + ' (' + dm(b.tu) + '–' + dm(b.den) + ')').join(', ') };
  if (it.trangThai === 'Giặt ủi' || it.trangThai === 'Sửa chữa') {
    const g = R('GiatUi').find(x => x.doId === it.id && x.trangThai !== 'Xong');
    if (g && g.ngayHen && g.ngayHen >= tu) return { ok: true, warn: 'Đang ' + it.trangThai.toLowerCase() + ', hẹn xong ' + dm(g.ngayHen) };
  }
  return { ok: true };
}
function rentalPrice(it, soNgay) {
  const goi = Math.max(1, it.soNgayGoi || 1);
  return (it.giaThue || 0) + Math.max(0, soNgay - goi) * (it.phiNgayThem || 0);
}
const lateFeePerDay = it => it.phiNgayThem || Math.round((it.giaThue || 0) * (+S.set.phanTramTre || 0) / 100);
function itemStats() {
  return memo('itemStats', () => {
    const m = {};
    Object.entries(bookings()).forEach(([id, list]) => {
      const done = list.filter(b => b.don.trangThai !== 'Huỷ');
      m[id] = { luot: done.length, doanhThu: sum(done, b => b.line.thanhTien), ngay: sum(done, b => Math.max(1, diffDays(b.tu, b.den))), cuoi: done.reduce((s, b) => b.tu > s ? b.tu : s, '') };
    });
    return m;
  });
}

/* ---------- Hoá đơn: tính tổng ---------- */
function voucherCheck(code, base, exceptHdId) {
  if (!code) return { giam: 0 };
  const v = R('Voucher').find(x => x.ma.toUpperCase() === code.toUpperCase());
  if (!v) return { err: 'Mã voucher không tồn tại' };
  if (v.trangThai === 'Ngừng') return { err: 'Voucher đã ngừng' };
  if (v.hanDung && v.hanDung < today()) return { err: 'Voucher đã hết hạn' };
  const used = R('HoaDon').filter(h => ACTIVE_HD(h) && h.id !== exceptHdId && (h.voucherMa || '').toUpperCase() === v.ma.toUpperCase()).length;
  if (v.soLuong && used >= v.soLuong) return { err: 'Voucher đã dùng hết lượt' };
  if (base < (v.toiThieu || 0)) return { err: 'Đơn tối thiểu ' + money(v.toiThieu) };
  let g = v.loai === '%' ? Math.round(base * v.giaTri / 100) : v.giaTri;
  if (v.loai === '%' && v.giamToiDa) g = Math.min(g, v.giamToiDa);
  return { giam: Math.min(g, base), v };
}
function lineCommission(l) {
  const nv = G('NhanVien', l.thoId);
  if (!nv) return { pct: 0 };
  if (nv.kieuCong === 'rieng' && ['dichvu', 'dunggoi'].includes(l.loai)) return { pct: nv.phanTramCong || 0 };
  if (l.loai === 'dichvu') return { pct: (G('DichVu', l.refId) || {}).phanTramCong || 0 };
  if (l.loai === 'dunggoi') { const g = G('GoiKhach', l.refId); return { pct: (G('DichVu', g && g.dichVuId) || {}).phanTramCong || 0 }; }
  if (l.loai === 'sanpham') return { pct: (G('SanPham', l.refId) || {}).phanTramCong || 0 };
  if (l.loai === 'thue') return { pct: +S.set.congThue || 0 };
  if (l.loai === 'phi' && /đi lại|tận nơi/i.test(l.ten)) return { pct: +S.set.congDiLai || 0 };
  return { pct: 0 };
}
function calcLine(l) {
  l.thanhTien = Math.max(0, Math.round((l.sl || 0) * (l.donGia || 0) - (l.giam || 0)));
  if (l.loai === 'dunggoi') { const g = G('GoiKhach', l.refId); l.giaTriCong = g && g.tongBuoi ? Math.round(g.giaMua / g.tongBuoi * l.sl) : 0; }
  else l.giaTriCong = l.thanhTien;
  if (!l.thoId) { l.phanTramCong = 0; l.tienCong = 0; return l; }
  l.tienCong = Math.round(l.giaTriCong * (l.phanTramCong || 0) / 100);
  return l;
}
function calcInvoice(h, lines) {
  lines.forEach(calcLine);
  h.tamTinh = sum(lines, 'thanhTien');
  const base = sum(lines.filter(l => ['dichvu', 'sanpham', 'thue'].includes(l.loai)), 'thanhTien');
  const tier = h.khachId ? tierOf(cstat(h.khachId).tongChi - (h._oldDoanhThu || 0)) : { giam: 0 };
  h.giamHang = h.apHang && h.khachId ? Math.round(base * (tier.giam || 0) / 100) : 0;
  const vc = voucherCheck(h.voucherMa, base, h.id);
  h._voucherErr = vc.err || '';
  h.giamVoucher = vc.err ? 0 : vc.giam;
  h.giamDiem = Math.round((h.diemDung || 0) * (+S.set.giaTriDiem || 0));
  h.doanhThu = Math.max(0, h.tamTinh - h.giamHang - h.giamVoucher - h.giamDiem - (h.giamKhac || 0));
  h.diemCong = h.khachId && S.set.diemMoi ? Math.floor(h.doanhThu / S.set.diemMoi) : 0;
  h.daThu = sum(h.thanhToan || [], 'soTien');
  h.conNo = Math.max(0, h.doanhThu + (h.tip || 0) - h.daThu);
  if (h.trangThai !== 'Huỷ') h.trangThai = h.conNo > 0 ? 'Còn nợ' : 'Đã thu đủ';
  return h;
}
const linesOf = hdId => R('HoaDonCT').filter(l => l.hoaDonId === hdId);
const LOAI_LINE = { dichvu: 'Dịch vụ', sanpham: 'Sản phẩm', thue: 'Thuê đồ', goi: 'Bán gói', dunggoi: 'Dùng gói', phi: 'Phụ phí' };

/* ---------- Kỳ thời gian ---------- */
function periodRange(key, from, to) {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  switch (key) {
    case 'today': return [today(), today()];
    case 'yesterday': return [addDays(today(), -1), addDays(today(), -1)];
    case '7d': return [addDays(today(), -6), today()];
    case '30d': return [addDays(today(), -29), today()];
    case 'month': return [ymd(new Date(y, m, 1)), ymd(new Date(y, m + 1, 0))];
    case 'lastmonth': return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))];
    case 'year': return [y + '-01-01', y + '-12-31'];
    default: return [from || today(), to || today()];
  }
}
const PERIODS = [['today', 'Hôm nay'], ['yesterday', 'Hôm qua'], ['7d', '7 ngày'], ['30d', '30 ngày'], ['month', 'Tháng này'], ['lastmonth', 'Tháng trước'], ['year', 'Năm nay'], ['custom', 'Tuỳ chọn']];
function periodPicker(key) {
  const st = S.ui[key] || (S.ui[key] = { p: 'month' });
  const [a, b] = periodRange(st.p, st.a, st.b);
  return `<div class="period"><select class="inp sm" data-period="${key}">${optHTML(PERIODS.map(p => [p[0], p[1]]), st.p)}</select>
    <input type="date" class="inp sm" data-pa="${key}" value="${a}" ${st.p !== 'custom' ? 'disabled' : ''}><span>→</span><input type="date" class="inp sm" data-pb="${key}" value="${b}" ${st.p !== 'custom' ? 'disabled' : ''}></div>`;
}
const getPeriod = key => { const st = S.ui[key] || (S.ui[key] = { p: 'month' }); return periodRange(st.p, st.a, st.b); };
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.period) { const st = S.ui[el.dataset.period]; st.p = el.value; if (st.p === 'custom') { const [a, b] = periodRange('month'); st.a = st.a || a; st.b = st.b || b; } render(); }
  else if (el.dataset.pa) { S.ui[el.dataset.pa].a = el.value; render(); }
  else if (el.dataset.pb) { S.ui[el.dataset.pb].b = el.value; render(); }
});

/* ---------- Tiền công thợ ---------- */
function monthsIn(a, b) {
  const da = parseD(a), db = parseD(b);
  const endOfB = new Date(db.getFullYear(), db.getMonth() + 1, 0).getDate();
  if (da.getDate() === 1 && db.getDate() === endOfB) return (db.getFullYear() - da.getFullYear()) * 12 + db.getMonth() - da.getMonth() + 1;
  return Math.round((diffDays(a, b) + 1) / 30 * 10) / 10;
}
function payroll(a, b) {
  const hd = new Map(R('HoaDon').filter(ACTIVE_HD).map(h => [h.id, h]));
  const key = a + '~' + b, mo = monthsIn(a, b);
  return staffList(true).filter(n => n.vaiTro !== 'admin' || R('HoaDonCT').some(l => l.thoId === n.id)).map(n => {
    const lines = R('HoaDonCT').filter(l => l.thoId === n.id && hd.has(l.hoaDonId) && l.ngay >= a && l.ngay <= b);
    const tip = sum(R('HoaDon').filter(h => ACTIVE_HD(h) && h.tipThoId === n.id && h.ngay >= a && h.ngay <= b), 'tip');
    const luong = Math.round((n.luongCung || 0) * mo);
    const daTra = sum(R('ThuChi').filter(x => x.loai === 'Chi' && x.nhanVienId === n.id && (x.ky ? x.ky === key : (x.ngay >= a && x.ngay <= b))), 'soTien');
    const tienCong = sum(lines, 'tienCong');
    const tong = tienCong + tip + luong;
    return { id: n.id, nv: n, lines, luot: sum(lines.filter(l => ['dichvu', 'dunggoi'].includes(l.loai)), 'sl'), lamRa: sum(lines, 'giaTriCong'), tienCong, tip, luong, tong, daTra, con: tong - daTra, mo, key };
  }).filter(r => r.nv.trangThai !== 'Nghỉ' || r.tong || r.daTra);
}
