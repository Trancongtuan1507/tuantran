/* ---- server/tools.js ---- */
/* ============================================================
   NGÂN KIỀU CLOTHING – mã máy chủ
   Lần đầu cài: chọn hàm capQuyen ở ô trên cùng → bấm ▶ Chạy → Cho phép.
   ============================================================ */
/* Chạy 1 lần trong trình soạn Apps Script (chọn capQuyen → ▶ Chạy) để cấp quyền Drive, email, Telegram */
function capQuyen() {
  photoFolder_();
  MailApp.getRemainingDailyQuota();
  try { UrlFetchApp.fetch('https://api.telegram.org', { muteHttpExceptions: true }); } catch (e) { }
  ScriptApp.getProjectTriggers();
  Logger.log('Đã cấp quyền xong: Drive (ảnh đồ), Email, Telegram, Lịch chạy.');
}

/* ---- shared/schema.js ---- */
/* ===== Lược đồ dữ liệu: dùng chung cho Apps Script (Code.gs) và webapp ===== */
// Mỗi bảng = 1 sheet. Dòng 1 là tên trường. Kiểu: s = chữ, n = số, j = JSON.
var SCHEMA = {
  CaiDat:    ['Cài đặt', 'id value'],
  NhanVien:  ['Nhân viên', 'id ten sdt vaiTro chuyenMon mau tenDangNhap matKhauHash kieuCong phanTramCong:n luongCung:n trangThai thuTu:n ghiChu'],
  KhachHang: ['Khách hàng', 'id ma ten sdt cccd ngaySinh gioiTinh diaChi nguon chieuCao:n canNang:n vongNguc:n vongEo:n vongMong:n size ngaySuKien loaiSuKien ghiChu ngayTao'],
  DichVu:    ['Dịch vụ', 'id ten nhom gia:n thoiLuong:n phanTramCong:n chuKyNhac:n moTa trangThai'],
  SanPham:   ['Sản phẩm & vật tư', 'id ma ten loai donVi giaBan:n giaVon:n tonToiThieu:n phanTramCong:n trangThai'],
  KhoPhieu:  ['Phiếu kho', 'id ngay sanPhamId loai soLuong:n donGia:n ghiChu nguoiLap'],
  DoThue:    ['Đồ cho thuê', 'id ma ten loai size mau giaThue:n soNgayGoi:n phiNgayThem:n tienCoc:n giaVon:n ngayNhap trangThai anh anhDs:j ghiChu'],
  GiatUi:    ['Giặt ủi & sửa đồ', 'id doId loai ngayGui ngayHen ngayXong noiLam chiPhi:n trangThai donThueId ghiChu'],
  LichHen:   ['Lịch hẹn', 'id khachId tenKhach sdt ngay gio thoiLuong:n dichVuIds thoId loai diaChi phiDiLai:n trangThai tienCoc:n hoaDonId ghiChu taoLuc nguoiTao'],
  HoaDon:    ['Hoá đơn', 'id ma ngay gio khachId tenKhach sdt lichHenId apHang:n tamTinh:n giamHang:n voucherMa giamVoucher:n diemDung:n giamDiem:n giamKhac:n doanhThu:n tip:n tipThoId daThu:n conNo:n diemCong:n thanhToan:j trangThai lyDoHuy nguoiLap ghiChu taoLuc'],
  HoaDonCT:  ['Hoá đơn chi tiết', 'id hoaDonId ngay loai refId ten sl:n donGia:n giam:n thanhTien:n thoId phanTramCong:n giaTriCong:n tienCong:n'],
  DonThue:   ['Đơn thuê đồ', 'id ma hoaDonId khachId tenKhach sdt ngayLay gioLay ngayTra gioTra ngayGiao ngayTraThucTe trangThai tienCoc:n giayToCoc soGiayTo cocDaNhan:n truCoc:n cocHoan:n phiTre:n phiHuHong:n traDo:j anh:j ghiChu'],
  Goi:       ['Gói dịch vụ', 'id ten dichVuId soBuoi:n gia:n hanDung:n trangThai moTa'],
  GoiKhach:  ['Gói của khách', 'id khachId goiId ten dichVuId tongBuoi:n daDungNgoai:n ngayMua hanDung giaMua:n hoaDonId ghiChu'],
  Voucher:   ['Voucher', 'id ma ten loai giaTri:n toiThieu:n giamToiDa:n hanDung soLuong:n trangThai'],
  ThuChi:    ['Thu chi', 'id ngay loai danhMuc soTien:n phuongThuc nhanVienId ky refId ghiChu nguoiLap'],
  NhatKy:    ['Nhật ký', 'id luc nguoi hanhDong bang refId chiTiet']
};

function schemaFields(t) {
  return SCHEMA[t][1].split(' ').map(function (x) {
    var p = x.split(':');
    return { k: p[0], t: p[1] || 's' };
  });
}

function coerceValue(type, v) {
  if (type === 'n') { if (v === '' || v === null || v === undefined) return 0; var n = Number(v); return isNaN(n) ? 0 : n; }
  if (type === 'j') { if (typeof v !== 'string') return v === undefined ? null : v; if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }
  if (v === null || v === undefined) return '';
  return String(v);
}

var CODE_PREFIX = { HoaDon: 'HD', DonThue: 'DT', KhachHang: 'KH' };

var MODULES = [
  ['dashboard', 'Tổng quan'], ['lichhen', 'Lịch hẹn'], ['hoadon', 'Hoá đơn'], ['donthue', 'Đơn thuê đồ'],
  ['dothue', 'Kho đồ cho thuê'], ['khachhang', 'Khách hàng'], ['goi', 'Gói & liệu trình'], ['danhmuc', 'Dịch vụ & sản phẩm'],
  ['kho', 'Kho mỹ phẩm'], ['tiencong', 'Thợ & tiền công'], ['thuchi', 'Thu chi'], ['baocao', 'Báo cáo'], ['caidat', 'Cài đặt'],
  ['hoadon_sua', 'Sửa hoá đơn ngày cũ'], ['hoadon_huy', 'Huỷ hoá đơn']
];

var ROLES = [['admin', 'Chủ tiệm'], ['quanly', 'Quản lý'], ['letan', 'Lễ tân / Thu ngân'], ['tho', 'Thợ makeup / tư vấn']];

// 0 = không thấy, 1 = chỉ xem, 2 = xem & sửa
var DEFAULT_PERMS = {
  quanly: { dashboard: 2, lichhen: 2, hoadon: 2, donthue: 2, dothue: 2, khachhang: 2, goi: 2, danhmuc: 2, kho: 2, tiencong: 2, thuchi: 2, baocao: 2, caidat: 1, hoadon_sua: 2, hoadon_huy: 2, chiCuaMinh: false },
  letan:  { dashboard: 1, lichhen: 2, hoadon: 2, donthue: 2, dothue: 2, khachhang: 2, goi: 2, danhmuc: 1, kho: 1, tiencong: 0, thuchi: 0, baocao: 0, caidat: 0, hoadon_sua: 0, hoadon_huy: 0, chiCuaMinh: false },
  tho:    { dashboard: 1, lichhen: 1, hoadon: 1, donthue: 0, dothue: 1, khachhang: 1, goi: 0, danhmuc: 0, kho: 0, tiencong: 1, thuchi: 0, baocao: 0, caidat: 0, hoadon_sua: 0, hoadon_huy: 0, chiCuaMinh: true }
};

// Bảng nào cần quyền module nào để xem (bảng không có trong danh sách = dữ liệu tham chiếu, ai cũng xem)
var TABLE_READ = {
  LichHen: ['lichhen', 'dashboard'],
  HoaDon: ['hoadon', 'donthue', 'baocao', 'tiencong', 'khachhang', 'dashboard'],
  HoaDonCT: ['hoadon', 'donthue', 'baocao', 'tiencong', 'khachhang', 'dashboard'],
  DonThue: ['donthue', 'hoadon', 'dothue', 'dashboard', 'baocao', 'khachhang'],
  KhachHang: ['khachhang', 'lichhen', 'hoadon', 'donthue', 'goi'],
  GoiKhach: ['goi', 'hoadon', 'khachhang', 'dashboard'],
  GiatUi: ['dothue', 'donthue', 'dashboard'],
  KhoPhieu: ['kho', 'baocao', 'dashboard'],
  ThuChi: ['thuchi', 'baocao', 'tiencong'],
  NhatKy: ['caidat']
};
// Bảng nào cần quyền "sửa" ở module nào để ghi
var TABLE_WRITE = {
  LichHen: ['lichhen'], HoaDon: ['hoadon', 'donthue'], HoaDonCT: ['hoadon', 'donthue'], DonThue: ['donthue', 'hoadon'],
  KhachHang: ['khachhang', 'hoadon', 'lichhen', 'donthue'], GoiKhach: ['goi', 'hoadon'], DoThue: ['dothue', 'donthue'],
  GiatUi: ['dothue', 'donthue'], KhoPhieu: ['kho'], SanPham: ['danhmuc', 'kho'], DichVu: ['danhmuc'], Goi: ['danhmuc'],
  Voucher: ['danhmuc'], ThuChi: ['thuchi', 'tiencong', 'dothue'], CaiDat: ['caidat'], NhanVien: ['caidat', 'tiencong']
};

var DEFAULT_SETTINGS = {
  tenTiem: 'Ngân Kiều Clothing',
  diaChi: '12 Nguyễn Trãi, Quận 1, TP.HCM',
  sdt: '0909 000 000',
  gioMo: '05:00',
  gioDong: '21:00',
  mucTieuThang: 150000000,
  demGiat: 1,
  tuDongGiat: true,
  phanTramTre: 20,
  congThue: 0,
  congDiLai: 100,
  diemMoi: 10000,
  giaTriDiem: 100,
  hang: [
    { ten: 'Thành viên', tu: 0, giam: 0 },
    { ten: 'Bạc', tu: 5000000, giam: 3 },
    { ten: 'Vàng', tu: 15000000, giam: 5 },
    { ten: 'Kim cương', tu: 30000000, giam: 8 }
  ],
  phuongThuc: 'Tiền mặt,Chuyển khoản,Thẻ,Ví điện tử',
  loaiDo: 'Váy cưới,Áo dài cưới,Áo dài,Đầm dạ hội,Đầm dự tiệc,Áo cưới truyền thống,Vest nam,Phụ kiện',
  nhomDichVu: 'Makeup cô dâu,Makeup dự tiệc,Makeup kỷ yếu,Makeup chụp ảnh,Làm tóc,Chăm sóc da,Khác',
  nguonKhach: 'Facebook,TikTok,Zalo,Instagram,Người quen giới thiệu,Vãng lai',
  danhMucChi: 'Mặt bằng,Điện nước,Quảng cáo,Lương thợ,Giặt ủi,Sửa đồ,Nhập đồ mới,Mỹ phẩm & vật tư,Hoàn tiền khách,Khác',
  danhMucThu: 'Thu khác,Thanh lý đồ,Góp vốn',
  dieuKhoan: '1. Khách kiểm tra đồ khi nhận; sau khi rời tiệm, tiệm không chịu trách nhiệm về hư hỏng phát sinh.\n2. Trả đồ đúng hạn; trễ hạn tính phí theo ngày như trên phiếu.\n3. Đồ bị bẩn nặng, rách, cháy, mất phụ kiện sẽ trừ vào tiền cọc theo mức độ.\n4. Mất đồ bồi thường theo giá trị món đồ.\n5. Tiền cọc hoàn lại ngay khi trả đồ đầy đủ, nguyên vẹn.',
  loiCamOn: 'Cảm ơn quý khách! Hẹn gặp lại ♥',
  phanQuyen: DEFAULT_PERMS,
  thongBaoBat: false,
  emailThongBao: '',
  gioThongBao: '7,12,17',
  tgToken: '',
  tgChatId: ''
};

/* ---- shared/core.js ---- */
/* ===== Lõi xử lý phía máy chủ: đăng nhập, phân quyền, đọc/ghi dữ liệu =====
 * Dùng chung: Apps Script truyền vào bộ chuyển đổi Google Sheets,
 * bản demo trong trình duyệt truyền vào bộ chuyển đổi localStorage.
 * Bộ chuyển đổi A cần có: rows(t), dirty(t,row), append(t,row), rewrite(t), flush(),
 * hash(s), uid(), now(), cacheGet(k), cachePut(k,v,sec), cacheDel(k), lock(fn)
 */
function createCore(A) {
  var TOKEN_TTL = 21600; // 6 giờ, tự gia hạn mỗi lần dùng

  function settingsMap() {
    var m = {};
    A.rows('CaiDat').forEach(function (r) { m[r.id] = r.value; });
    return m;
  }
  function perms() {
    var raw = settingsMap().phanQuyen, p = null;
    try { p = raw ? JSON.parse(raw) : null; } catch (e) { p = null; }
    return p || DEFAULT_PERMS;
  }
  function level(role, mod) {
    if (role === 'admin') return 2;
    var p = perms()[role] || {};
    return +p[mod] || 0;
  }
  function ownOnly(role) {
    if (role === 'admin') return false;
    var p = perms()[role] || {};
    return !!p.chiCuaMinh;
  }
  function hashPw(id, pw) { return A.hash('mk$' + id + '$' + pw); }
  function pub(u) { return { id: u.id, ten: u.ten, vaiTro: u.vaiTro, mau: u.mau }; }
  function clone(o) { var c = {}; for (var k in o) c[k] = o[k]; return c; }

  /* Phiên đăng nhập: giữ 60 ngày (bộ nhớ đệm + lưu bền trong ScriptProperties nếu có) */
  var KEEP_MS = 60 * 864e5;
  function tokGet(t) {
    var id = A.cacheGet('tk_' + t);
    if (id || !A.propGet) return id;
    var v = A.propGet('tk_' + t);
    if (!v) return null;
    var p = String(v).split('|');
    if (+p[1] < Date.now()) { A.propDel('tk_' + t); return null; }
    if (+p[1] - Date.now() < KEEP_MS - 864e5) A.propPut('tk_' + t, p[0] + '|' + (Date.now() + KEEP_MS));
    return p[0];
  }
  function tokPut(t, id) {
    A.cachePut('tk_' + t, id, TOKEN_TTL);
    if (A.propPut) A.propPut('tk_' + t, id + '|' + (Date.now() + KEEP_MS));
  }
  function tokDel(t) { A.cacheDel('tk_' + t); if (A.propDel) A.propDel('tk_' + t); }
  function tokSweep() {
    if (!A.propAll) return;
    var all = A.propAll(), now = Date.now();
    Object.keys(all).forEach(function (k) { if (k.indexOf('tk_') === 0 && +String(all[k]).split('|')[1] < now) A.propDel(k); });
  }

  function sessionUser(token) {
    var id = token && tokGet(token);
    if (!id) throw new Error('AUTH: Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
    var u = A.rows('NhanVien').filter(function (r) { return r.id === id; })[0];
    if (!u || u.trangThai === 'Nghỉ') throw new Error('AUTH: Tài khoản không còn hoạt động.');
    A.cachePut('tk_' + token, id, TOKEN_TTL);
    return u;
  }

  function log(u, action, table, refId, detail, now) {
    var row = { id: A.uid(), luc: A.now(), nguoi: u ? u.ten : '', hanhDong: action, bang: table || '', refId: refId || '', chiTiet: String(detail || '').slice(0, 500) };
    if (A.log) { A.log(row, now); return; }
    A.rows('NhatKy').push(row);
    A.append('NhatKy', row);
  }

  function blank(t) {
    var r = {};
    schemaFields(t).forEach(function (f) { r[f.k] = f.t === 'n' ? 0 : (f.t === 'j' ? null : ''); });
    return r;
  }
  function coerceRow(t, row) {
    schemaFields(t).forEach(function (f) { if (row[f.k] !== undefined) row[f.k] = coerceValue(f.t, row[f.k]); });
    for (var k in row) if (!schemaFields(t).some(function (f) { return f.k === k; })) delete row[k];
    return row;
  }
  function nextCode(t) {
    var pre = CODE_PREFIX[t], max = 0;
    A.rows(t).forEach(function (r) {
      var m = String(r.ma || '').match(new RegExp('^' + pre + '(\\d+)$'));
      if (m) max = Math.max(max, +m[1]);
    });
    var s = String(max + 1);
    while (s.length < 5) s = '0' + s;
    return pre + s;
  }
  function label(t, r) { return r.ma || r.ten || r.tenKhach || r.danhMuc || r.id; }

  function guard(u, t, ex, inc, ctx, today) {
    var role = u.vaiTro;
    if (t === 'HoaDon' && ex) {
      if (ex.trangThai === 'Huỷ' && inc.trangThai !== 'Huỷ') throw new Error('Hoá đơn ' + ex.ma + ' đã huỷ, không thể sửa.');
      if (inc.trangThai === 'Huỷ' && ex.trangThai !== 'Huỷ') {
        if (level(role, 'hoadon_huy') < 2) throw new Error('Bạn không có quyền huỷ hoá đơn.');
        if (!inc.lyDoHuy) throw new Error('Cần nhập lý do huỷ hoá đơn.');
      } else if (ex.ngay < today && level(role, 'hoadon_sua') < 2 && ctx !== 'traDo' && ctx !== 'giaoDo') {
        throw new Error('Hoá đơn ' + ex.ma + ' thuộc ngày trước. Chỉ quản lý được sửa.');
      }
    }
    if (t === 'NhanVien') {
      var roleChanged = ex ? (inc.vaiTro !== undefined && inc.vaiTro !== ex.vaiTro) || (inc.tenDangNhap !== undefined && inc.tenDangNhap !== ex.tenDangNhap) : !!inc.tenDangNhap;
      if (roleChanged && level(role, 'caidat') < 2) throw new Error('Chỉ chủ tiệm được đổi vai trò / tài khoản đăng nhập.');
      if (inc.tenDangNhap) {
        var dup = A.rows('NhanVien').some(function (r) { return r.id !== inc.id && r.tenDangNhap && r.tenDangNhap.toLowerCase() === String(inc.tenDangNhap).toLowerCase(); });
        if (dup) throw new Error('Tên đăng nhập "' + inc.tenDangNhap + '" đã có người dùng.');
      }
      if (ex && ex.vaiTro === 'admin' && inc.vaiTro && inc.vaiTro !== 'admin' && role !== 'admin') throw new Error('Không thể đổi vai trò chủ tiệm.');
    }
    if (t === 'LichHen' && ownOnly(role) && inc.thoId && inc.thoId !== u.id) throw new Error('Bạn chỉ được sửa lịch của mình.');
  }

  var api = {
    /* full = trả luôn dữ liệu để khỏi phải gọi máy chủ lần hai */
    login: function (username, password, full) {
      username = String(username || '').trim().toLowerCase();
      var u = A.rows('NhanVien').filter(function (r) { return r.tenDangNhap && r.tenDangNhap.toLowerCase() === username; })[0];
      if (!u || u.matKhauHash !== hashPw(u.id, password)) throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
      if (u.trangThai === 'Nghỉ') throw new Error('Tài khoản đã ngừng hoạt động.');
      var token = A.uid() + A.uid() + A.uid();
      try { tokSweep(); } catch (e) { }
      tokPut(token, u.id);
      var res = { token: token, user: pub(u) };
      if (full) res.data = api.loadAll(token);
      if (A.log) { try { log(u, 'Đăng nhập', 'NhanVien', u.id, '', true); } catch (e) { } }
      else A.lock(function () { log(u, 'Đăng nhập', 'NhanVien', u.id, ''); A.flush(); });
      return res;
    },
    session: function (token) { return { user: pub(sessionUser(token)) }; },
    logout: function (token) { if (token) tokDel(token); return true; },

    loadAll: function (token) {
      var u = sessionUser(token), role = u.vaiTro, out = {};
      Object.keys(SCHEMA).forEach(function (t) {
        var need = TABLE_READ[t];
        if (need && !need.some(function (m) { return level(role, m) >= 1; })) { out[t] = []; return; }
        var list = A.rows(t);
        if (t === 'NhatKy') list = list.slice(-600).reverse();
        out[t] = list.map(clone);
      });
      out.NhanVien.forEach(function (r) { r.coTaiKhoan = !!r.matKhauHash; delete r.matKhauHash; });
      if (role !== 'admin') out.CaiDat = out.CaiDat.map(function (r) { return r.id === 'tgToken' ? { id: r.id, value: r.value ? '•••' : '' } : r; });
      if (ownOnly(role)) {
        var me = u.id;
        out.LichHen = out.LichHen.filter(function (r) { return r.thoId === me; });
        out.HoaDonCT = out.HoaDonCT.filter(function (r) { return r.thoId === me; });
        var hdIds = {};
        out.HoaDonCT.forEach(function (r) { hdIds[r.hoaDonId] = 1; });
        out.HoaDon = out.HoaDon.filter(function (r) { return hdIds[r.id] || r.tipThoId === me; });
        out.ThuChi = out.ThuChi.filter(function (r) { return r.nhanVienId === me; });
        var kh = {};
        out.LichHen.forEach(function (r) { kh[r.khachId] = 1; });
        out.HoaDon.forEach(function (r) { kh[r.khachId] = 1; });
        out.KhachHang = out.KhachHang.filter(function (r) { return kh[r.id]; });
        out.GoiKhach = out.GoiKhach.filter(function (r) { return kh[r.khachId]; });
        out.DonThue = out.DonThue.filter(function (r) { return hdIds[r.hoaDonId]; });
      }
      return { tables: out, user: pub(u), serverTime: A.now() };
    },

    batch: function (token, ops) {
      return A.lock(function () {
        var u = sessionUser(token), res = { saved: [], removed: [] }, today = A.now().slice(0, 10);
        (ops || []).forEach(function (op) {
          var t = op.table;
          if (!SCHEMA[t] || t === 'NhatKy') throw new Error('Bảng không hợp lệ: ' + t);
          var mods = TABLE_WRITE[t] || ['caidat'];
          if (!mods.some(function (m) { return level(u.vaiTro, m) >= 2; })) throw new Error('Bạn không có quyền sửa: ' + SCHEMA[t][0]);
          var list = A.rows(t);
          if (op.op === 'remove') {
            if (t === 'HoaDon' || t === 'DonThue') throw new Error('Không xoá được chứng từ, hãy dùng chức năng Huỷ.');
            for (var i = 0; i < list.length; i++) {
              if (list[i].id === op.id) {
                if (t !== 'HoaDonCT') log(u, 'Xoá', t, op.id, label(t, list[i]));
                list.splice(i, 1);
                A.rewrite(t);
                res.removed.push({ table: t, id: op.id });
                break;
              }
            }
            return;
          }
          var inc = clone(op.row || {});
          delete inc.matKhauHash; delete inc.coTaiKhoan;
          var ex = inc.id ? list.filter(function (r) { return r.id === inc.id; })[0] : null;
          guard(u, t, ex, inc, op.ctx, today);
          var row;
          if (ex) {
            var before = ex.trangThai;
            for (var k in inc) ex[k] = inc[k];
            coerceRow(t, ex);
            row = ex;
            A.dirty(t, row);
            if (t === 'HoaDon' && row.trangThai === 'Huỷ' && before !== 'Huỷ') log(u, 'Huỷ hoá đơn', t, row.id, row.ma + ' – ' + row.lyDoHuy);
            else if (t !== 'HoaDonCT') log(u, 'Sửa', t, row.id, label(t, row) + (op.ctx ? ' (' + op.ctx + ')' : ''));
          } else {
            row = blank(t);
            for (var k2 in inc) row[k2] = inc[k2];
            if (!row.id) row.id = A.uid();
            if (row.ma === 'AUTO' && CODE_PREFIX[t]) row.ma = nextCode(t);
            coerceRow(t, row);
            list.push(row);
            A.append(t, row);
            if (t !== 'HoaDonCT' && !op.silent) log(u, 'Thêm', t, row.id, label(t, row));
          }
          var outRow = clone(row);
          if (t === 'NhanVien') { outRow.coTaiKhoan = !!row.matKhauHash; delete outRow.matKhauHash; }
          res.saved.push({ table: t, row: outRow });
        });
        A.flush();
        return res;
      });
    },

    /* Lưu ảnh chụp đồ (lúc giao / lúc trả). Bản Sheets: lưu vào Google Drive; bản demo: giữ ngay trong dữ liệu. */
    uploadPhoto: function (token, dataUrl, name, priv) {
      var u = sessionUser(token);
      if (level(u.vaiTro, 'donthue') < 2 && level(u.vaiTro, 'dothue') < 2) throw new Error('Bạn không có quyền thêm ảnh đồ.');
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(dataUrl))) throw new Error('Ảnh không hợp lệ.');
      if (String(dataUrl).length > 4e6) throw new Error('Ảnh quá lớn.');
      return A.savePhoto(String(dataUrl), String(name || 'anh').replace(/[^\w.-]+/g, '_').slice(0, 80), !!priv);
    },
    /* Ảnh riêng tư (CCCD): chỉ người đăng nhập có quyền xem đơn thuê mới tải được */
    photoData: function (token, id) {
      var u = sessionUser(token);
      if (level(u.vaiTro, 'donthue') < 1 && level(u.vaiTro, 'khachhang') < 1) throw new Error('Bạn không có quyền xem giấy tờ khách.');
      if (!A.photoData) throw new Error('Không có ảnh.');
      return A.photoData(String(id).replace(/[^\w-]/g, ''));
    },
    /* Bật / tắt / gửi thử thông báo nhắc việc (email + Telegram) – chỉ chủ tiệm */
    notify: function (token, action) {
      var u = sessionUser(token);
      if (level(u.vaiTro, 'caidat') < 2) throw new Error('Chỉ chủ tiệm được cài thông báo.');
      if (!A.notify) throw new Error('Thông báo email / Telegram chỉ chạy trên bản Google Sheets.');
      return A.notify(action);
    },

    setPassword: function (token, staffId, pw) {
      return A.lock(function () {
        var u = sessionUser(token);
        if (staffId !== u.id && level(u.vaiTro, 'caidat') < 2) throw new Error('Chỉ chủ tiệm được đặt mật khẩu cho người khác.');
        if (!pw || String(pw).length < 4) throw new Error('Mật khẩu tối thiểu 4 ký tự.');
        var s = A.rows('NhanVien').filter(function (r) { return r.id === staffId; })[0];
        if (!s) throw new Error('Không tìm thấy nhân viên.');
        if (!s.tenDangNhap) throw new Error('Nhân viên chưa có tên đăng nhập.');
        s.matKhauHash = hashPw(s.id, pw);
        A.dirty('NhanVien', s);
        log(u, 'Đặt mật khẩu', 'NhanVien', s.id, s.ten);
        A.flush();
        return true;
      });
    }
  };

  return {
    call: function (fn, args) {
      if (!api.hasOwnProperty(fn)) throw new Error('Không có chức năng: ' + fn);
      return api[fn].apply(null, args || []);
    },
    hashPw: hashPw,
    blank: blank
  };
}

/* ---- shared/alerts.js ---- */
/* ===== Thông báo nhắc việc: dùng chung cho chuông trong app và email/Telegram từ máy chủ =====
 * tables: { DonThue, HoaDonCT, DoThue, GiatUi, LichHen, KhachHang } (mảng dòng)
 * td: 'yyyy-mm-dd' hôm nay, nowMin: số phút từ 0h
 * Trả về mảng { lv: 'r'|'o'|'b', loai, tieuDe, moTa, gio, donId, khachId, sdt, ten, nhan }
 */
function alertAddDays(d, n) {
  var p = String(d).split('-'), x = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return x.getUTCFullYear() + '-' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + x.getUTCDate()).slice(-2);
}
function alertDiff(a, b) {
  var pa = String(a).split('-'), pb = String(b).split('-');
  return Math.round((Date.UTC(+pb[0], +pb[1] - 1, +pb[2]) - Date.UTC(+pa[0], +pa[1] - 1, +pa[2])) / 864e5);
}
function alertDm(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : ''; }
function alertMin(hm) { var p = String(hm || '').split(':'); return p.length > 1 ? (+p[0]) * 60 + (+p[1]) : null; }

function buildAlerts(tables, td, nowMin) {
  var out = [], mai = alertAddDays(td, 1);
  var T = function (k) { return tables[k] || []; };
  var doById = {}, khById = {};
  T('DoThue').forEach(function (d) { doById[d.id] = d; });
  T('KhachHang').forEach(function (k) { khById[k.id] = k; });
  var itemsOf = function (don) {
    return T('HoaDonCT').filter(function (l) { return l.hoaDonId === don.hoaDonId && l.loai === 'thue'; })
      .map(function (l) { var d = doById[l.refId] || {}; return (d.ma ? d.ma + ' ' : '') + (d.ten || l.ten); });
  };
  var base = function (don) {
    var k = khById[don.khachId] || {};
    return { donId: don.id, khachId: don.khachId, ten: k.ten || don.tenKhach || 'Khách lẻ', sdt: don.sdt || k.sdt || '', ma: don.ma, mon: itemsOf(don) };
  };
  T('DonThue').forEach(function (don) {
    var a;
    if (don.trangThai === 'Đang thuê') {
      var late = alertDiff(don.ngayTra, td), m = alertMin(don.gioTra);
      if (late > 0) a = { lv: 'r', loai: 'quaHan', tieuDe: 'Quá hạn trả ' + late + ' ngày', gio: alertDm(don.ngayTra) + ' ' + (don.gioTra || ''), sx: 0 };
      else if (don.ngayTra === td) a = { lv: m !== null && nowMin > m ? 'r' : 'o', loai: 'traHomNay', tieuDe: m !== null && nowMin > m ? 'Đã quá giờ trả hôm nay' : 'Hạn trả đồ hôm nay', gio: don.gioTra || '', sx: 1 };
      else if (don.ngayTra === mai) a = { lv: 'b', loai: 'traMai', tieuDe: 'Ngày mai đến hạn trả', gio: 'Mai ' + (don.gioTra || ''), sx: 4 };
      if (a) a.nhan = 'Nhận đồ';
    } else if (don.trangThai === 'Đã đặt') {
      if (don.ngayLay < td) a = { lv: 'r', loai: 'treGiao', tieuDe: 'Trễ giao đồ ' + alertDiff(don.ngayLay, td) + ' ngày', gio: alertDm(don.ngayLay), sx: 0 };
      else if (don.ngayLay === td) a = { lv: 'o', loai: 'giaoHomNay', tieuDe: 'Giao đồ hôm nay', gio: don.gioLay || '', sx: 2 };
      else if (don.ngayLay === mai) a = { lv: 'b', loai: 'giaoMai', tieuDe: 'Ngày mai giao đồ – chuẩn bị, ủi đồ', gio: 'Mai ' + (don.gioLay || ''), sx: 5 };
      if (a) a.nhan = 'Giao đồ';
    }
    if (a) { var b = base(don); for (var k in b) a[k] = b[k]; a.moTa = b.ten + ' · ' + b.mon.join(', '); out.push(a); }
  });
  T('GiatUi').forEach(function (g) {
    if (g.trangThai === 'Xong' || !g.ngayHen || g.ngayHen > td) return;
    var d = doById[g.doId] || {};
    out.push({ lv: g.ngayHen < td ? 'r' : 'o', loai: 'giat', tieuDe: (g.ngayHen < td ? 'Giặt/sửa trễ hẹn' : 'Hẹn lấy đồ giặt/sửa hôm nay'), moTa: (d.ma || '') + ' ' + (d.ten || '') + ' · ' + (g.noiLam || ''), gio: alertDm(g.ngayHen), doId: g.doId, sx: 3 });
  });
  T('LichHen').forEach(function (l) {
    if (l.ngay !== td || l.trangThai !== 'Đã đặt') return;
    var m = alertMin(l.gio); if (m === null || m - nowMin > 120 || m - nowMin < -30) return;
    var k = khById[l.khachId] || {};
    out.push({ lv: m < nowMin ? 'r' : 'o', loai: 'lich', tieuDe: m < nowMin ? 'Khách makeup chưa đến' : 'Lịch makeup sắp tới', moTa: (k.ten || l.tenKhach || '') + (l.loai === 'Makeup tận nơi' ? ' · tận nơi ' + (l.diaChi || '') : ''), gio: l.gio, lichId: l.id, khachId: l.khachId, sdt: l.sdt || k.sdt || '', ten: k.ten || l.tenKhach, sx: 1 });
  });
  var rank = { r: 0, o: 1, b: 2 };
  return out.sort(function (a, b) { return rank[a.lv] - rank[b.lv] || a.sx - b.sx || String(a.gio).localeCompare(String(b.gio)); });
}

/* Tin nhắn nhắc khách (dán vào Zalo / SMS) */
function remindText(a, shop) {
  var mon = (a.mon || []).join(', ');
  var chao = 'Chào chị ' + (a.ten || '') + ', ' + (shop || 'tiệm') + ' xin nhắc: ';
  if (a.loai === 'quaHan') return chao + 'đơn thuê ' + a.ma + ' (' + mon + ') đã quá hạn trả từ ' + a.gio.trim() + '. Chị sắp xếp mang đồ trả giúp tiệm trong hôm nay nhé, phí trễ hạn sẽ tính theo quy định. Cảm ơn chị!';
  if (a.loai === 'traHomNay') return chao + 'hôm nay là hạn trả đồ đơn ' + a.ma + ' (' + mon + ')' + (a.gio ? ' trước ' + a.gio : '') + '. Chị nhớ mang theo đủ phụ kiện để nhận lại cọc nhé. Cảm ơn chị!';
  if (a.loai === 'traMai') return chao + 'ngày mai (' + a.gio.replace('Mai ', '') + ') là hạn trả đồ đơn ' + a.ma + ' (' + mon + '). Chị nhớ mang trả đúng hẹn để nhận lại cọc nhé. Cảm ơn chị!';
  if (a.loai === 'giaoMai' || a.loai === 'giaoHomNay' || a.loai === 'treGiao') return chao + 'đồ thuê đơn ' + a.ma + ' (' + mon + ') đã sẵn sàng, hẹn chị nhận ' + (a.loai === 'giaoMai' ? 'ngày mai ' : 'hôm nay ') + a.gio.replace('Mai ', '') + '. Chị nhớ mang theo giấy tờ đặt cọc nhé!';
  if (a.loai === 'nhacTra') return chao + 'đơn thuê ' + a.ma + ' (' + mon + ') hẹn trả lúc ' + a.gio + '. Chị nhớ mang trả đúng hẹn kèm đủ phụ kiện để nhận lại cọc nhé. Cảm ơn chị!';
  if (a.loai === 'nhacLay') return chao + 'đồ thuê đơn ' + a.ma + ' (' + mon + ') hẹn chị nhận lúc ' + a.gio + '. Chị nhớ mang theo giấy tờ đặt cọc nhé!';
  if (a.loai === 'lich') return chao + 'chị có lịch makeup hôm nay lúc ' + a.gio + '. Tiệm đã chuẩn bị sẵn sàng, chị đến đúng giờ giúp tiệm nhé!';
  return chao;
}

/* Bản tin gửi email / Telegram cho chủ tiệm */
function alertsDigest(list, shop, td) {
  if (!list.length) return '';
  var icon = { r: '🔴', o: '🟠', b: '🔵' };
  return '🔔 ' + shop + ' – nhắc việc ' + alertDm(td) + '\n\n' + list.map(function (a) {
    return icon[a.lv] + ' ' + a.tieuDe + (a.gio ? ' (' + String(a.gio).trim() + ')' : '') + '\n    ' + a.moTa + (a.sdt ? ' · ☎ ' + a.sdt : '');
  }).join('\n') + '\n\nMở app để xử lý.';
}

/* ---- server/server.js ---- */
/* ===== Google Apps Script: webapp + Google Sheets làm cơ sở dữ liệu ===== */

var TZ_ = 'Asia/Ho_Chi_Minh';
var ICON_URL_ = 'https://raw.githubusercontent.com/trancongtuan1507/tuantran/claude/busy-cannon-syr8kw/assets/icon-180.png';

function doGet() {
  autoSetup_();
  var out = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Ngân Kiều')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  // Cho phép "Thêm vào màn hình chính" mở như app (không thanh địa chỉ Safari / Chrome)
  ['apple-mobile-web-app-capable', 'mobile-web-app-capable'].forEach(function (k) { try { out.addMetaTag(k, 'yes'); } catch (e) {} });
  try { out.setFaviconUrl(ICON_URL_); } catch (e) {}
  return out;
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('👗 Ngân Kiều Clothing')
    .addItem('Khởi tạo / cập nhật cấu trúc sheet', 'setup')
    .addItem('Đặt lại mật khẩu admin = 123456', 'resetAdminPassword')
    .addToUi();
}

/** Điểm vào duy nhất cho webapp: trả về chuỗi JSON {data} hoặc {error}. */
function apiCall(fn, argsJson) {
  try {
    if (fn === 'appUrl') return JSON.stringify({ data: ScriptApp.getService().getUrl() });
    var core = createCore(SheetsAdapter_());
    var data = core.call(fn, JSON.parse(argsJson || '[]'));
    return JSON.stringify({ data: data });
  } catch (e) {
    return JSON.stringify({ error: String(e && e.message || e) });
  }
}

function SheetsAdapter_() {
  var ss = SpreadsheetApp.getActive();
  var tz = TZ_;
  var C = {}, LOGS = [], SHEETS = null;
  /* lấy danh sách sheet một lần cho cả lượt gọi */
  function sheetOf(name) {
    if (!SHEETS) { SHEETS = {}; ss.getSheets().forEach(function (s) { SHEETS[s.getName()] = s; }); }
    return SHEETS[name] || null;
  }

  function ensureCols(sh, n) {
    var have = sh.getMaxColumns();
    if (have < n) sh.insertColumnsAfter(have, n - have);
  }

  function ensureRows(sh, n) {
    var have = sh.getMaxRows();
    if (have < n) {
      var add = Math.max(n - have, 200);
      sh.insertRowsAfter(have, add);
      sh.getRange(have + 1, 1, add, sh.getMaxColumns()).setNumberFormat('@'); /* giữ dạng chữ: SĐT không mất số 0, giờ không bị đổi */
    }
  }

  function ensureSheet(t) {
    var name = SCHEMA[t][0];
    var sh = ss.getSheetByName(name);
    var fields = schemaFields(t).map(function (f) { return f.k; });
    if (!sh) {
      sh = ss.insertSheet(name);
      ensureCols(sh, fields.length);
      sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
      sh.getRange(1, 1, 1, fields.length).setValues([fields]).setFontWeight('bold').setBackground('#fce4ec');
      sh.setFrozenRows(1);
      return sh;
    }
    var lastCol = Math.max(sh.getLastColumn(), 1);
    var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
    var missing = fields.filter(function (k) { return head.indexOf(k) < 0; });
    if (missing.length) {
      var start = head[0] === '' && head.length === 1 ? 1 : head.length + 1;
      ensureCols(sh, start + missing.length - 1);
      sh.getRange(1, start, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#fce4ec');
      sh.getRange(1, start, sh.getMaxRows(), missing.length).setNumberFormat('@');
    }
    return sh;
  }

  function load(t) {
    if (C[t]) return C[t];
    /* đọc thẳng dữ liệu; chỉ kiểm tra / sửa cấu trúc khi thấy thiếu cột */
    var sh = sheetOf(SCHEMA[t][0]);
    var read = function () {
      var last = t === 'NhatKy' ? sh.getLastRow() : 0;
      if (last <= 700) return sh.getDataRange().getValues();
      /* nhật ký dài dần theo thời gian → chỉ đọc 600 dòng cuối */
      var w = sh.getLastColumn();
      return sh.getRange(1, 1, 1, w).getValues().concat(sh.getRange(last - 599, 1, 600, w).getValues());
    };
    var data = sh ? read() : null, head = data ? data[0].map(String) : [];
    if (!sh || schemaFields(t).some(function (f) { return head.indexOf(f.k) < 0; })) {
      sh = ensureSheet(t); SHEETS = null; data = read(); head = data[0].map(String);
    }
    var types = {};
    schemaFields(t).forEach(function (f) { types[f.k] = f.t; });
    var rows = [], pos = new Map();
    for (var i = 1; i < data.length; i++) {
      if (data[i].join('') === '') continue;
      var r = {};
      for (var c = 0; c < head.length; c++) {
        var k = head[c];
        if (!types[k]) continue;
        var v = data[i][c];
        if (v instanceof Date) v = Utilities.formatDate(v, tz, /^gio/.test(k) ? 'HH:mm' : (k === 'luc' || k === 'taoLuc') ? "yyyy-MM-dd'T'HH:mm:ss" : 'yyyy-MM-dd');
        r[k] = coerceValue(types[k], v);
      }
      rows.push(r);
      pos.set(r, i + 1);
    }
    C[t] = { sh: sh, head: head, types: types, rows: rows, pos: pos, dirty: new Set(), appended: [], rewrite: false };
    return C[t];
  }

  var LOG_HEAD = null;
  function logCells(sh, r) {
    if (!LOG_HEAD) LOG_HEAD = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
    return LOG_HEAD.map(function (k) { return r[k] === undefined || r[k] === null ? '' : String(r[k]); });
  }

  function toCells(c, r) {
    return c.head.map(function (k) {
      var ty = c.types[k];
      if (!ty) return '';
      var v = r[k];
      if (ty === 'j') return v === null || v === undefined ? '' : JSON.stringify(v);
      if (v === null || v === undefined) return '';
      return String(v);
    });
  }

  return {
    rows: function (t) { return load(t).rows; },
    dirty: function (t, r) { load(t).dirty.add(r); },
    append: function (t, r) { load(t).appended.push(r); },
    rewrite: function (t) { load(t).rewrite = true; },
    /* ghi nhật ký không cần đọc sheet nhật ký; now = ghi ngay, không chờ khoá */
    log: function (r, now) {
      if (!now) { LOGS.push(r); return; }
      var sh = sheetOf(SCHEMA.NhatKy[0]) || ensureSheet('NhatKy');
      sh.appendRow(logCells(sh, r));
    },
    flush: function () {
      if (LOGS.length) {
        var ls = sheetOf(SCHEMA.NhatKy[0]) || ensureSheet('NhatKy'), cells = LOGS.map(function (r) { return logCells(ls, r); }), at = ls.getLastRow() + 1;
        ensureRows(ls, at + cells.length - 1);
        ls.getRange(at, 1, cells.length, cells[0].length).setValues(cells);
        LOGS = [];
      }
      Object.keys(C).forEach(function (t) {
        var c = C[t];
        if (c.rewrite) {
          var last = c.sh.getLastRow();
          if (last > 1) c.sh.getRange(2, 1, last - 1, c.head.length).clearContent();
          ensureRows(c.sh, c.rows.length + 1);
          if (c.rows.length) c.sh.getRange(2, 1, c.rows.length, c.head.length).setValues(c.rows.map(function (r) { return toCells(c, r); }));
        } else {
          c.dirty.forEach(function (r) {
            var p = c.pos.get(r);
            if (p) c.sh.getRange(p, 1, 1, c.head.length).setValues([toCells(c, r)]);
          });
          if (c.appended.length) {
            var start = c.sh.getLastRow() + 1;
            ensureRows(c.sh, start + c.appended.length - 1);
            c.sh.getRange(start, 1, c.appended.length, c.head.length).setValues(c.appended.map(function (r) { return toCells(c, r); }));
          }
        }
        delete C[t];
      });
      SpreadsheetApp.flush();
    },
    hash: function (s) {
      return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
        .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    },
    uid: function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); },
    now: function () { return Utilities.formatDate(new Date(), tz, "yyyy-MM-dd'T'HH:mm:ss"); },
    cacheGet: function (k) { return CacheService.getScriptCache().get(k); },
    cachePut: function (k, v, s) { CacheService.getScriptCache().put(k, v, s); },
    cacheDel: function (k) { CacheService.getScriptCache().remove(k); },
    propGet: function (k) { return PropertiesService.getScriptProperties().getProperty(k); },
    propPut: function (k, v) { PropertiesService.getScriptProperties().setProperty(k, v); },
    propDel: function (k) { PropertiesService.getScriptProperties().deleteProperty(k); },
    propAll: function () { return PropertiesService.getScriptProperties().getProperties(); },
    lock: function (fn) {
      var lock = LockService.getScriptLock();
      lock.waitLock(25000);
      try { return fn(); } finally { lock.releaseLock(); }
    },
    savePhoto: function (dataUrl, name, priv) {
      var m = dataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
      var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name || 'anh.jpg');
      var file;
      try { file = photoFolder_().createFile(blob); }
      catch (e) { throw new Error('Chưa cấp quyền Google Drive để lưu ảnh. Chủ tiệm mở Apps Script, chọn hàm capQuyen rồi bấm ▶ Chạy và cho phép (' + e.message + ')'); }
      if (priv) return 'drive:' + file.getId(); /* CCCD: không chia sẻ link, app tải qua photoData */
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
      catch (e) { try { file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch (e2) { } }
      return 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w1200';
    },
    photoData: function (id) {
      var f = DriveApp.getFileById(id), folder = photoFolder_().getId(), ok = false, it = f.getParents();
      while (it.hasNext()) if (it.next().getId() === folder) ok = true;
      if (!ok) throw new Error('Ảnh không thuộc thư mục ảnh của tiệm.');
      var b = f.getBlob();
      return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
    },
    notify: function (action) {
      var has = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'notifyJob'; });
      if (action === 'on' && !has.length) ScriptApp.newTrigger('notifyJob').timeBased().everyHours(1).create();
      if (action === 'off') has.forEach(function (t) { ScriptApp.deleteTrigger(t); });
      if (action === 'test') return notifySend_(true);
      return { on: action === 'on' || (action !== 'off' && has.length > 0) };
    }
  };
}

/* ===== Ảnh đồ: thư mục Google Drive nằm cạnh file Sheet ===== */
function photoFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('photoFolder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(SpreadsheetApp.getActive().getName() + ' – Ảnh đồ thuê');
  props.setProperty('photoFolder', f.getId());
  return f;
}

/* ===== Thông báo nhắc việc: chạy mỗi giờ, gửi vào các giờ cài trong Cài đặt ===== */
function notifyJob() {
  var tz = TZ_;
  var hour = +Utilities.formatDate(new Date(), tz, 'H');
  var set = notifySettings_();
  var hours = String(set.gioThongBao || '').split(/[^0-9]+/).filter(String).map(Number);
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
  /* lịch chạy mỗi giờ có thể lệch → giờ trước chưa gửi thì gửi bù */
  var due = [hour, hour - 1].filter(function (h) { return h >= 0 && hours.indexOf(h) >= 0 && !props.getProperty('sent_' + day + h); });
  if (!due.length) return;
  notifySend_(false);
  due.forEach(function (h) { props.setProperty('sent_' + day + h, '1'); });
  var all = props.getProperties(), cut = Utilities.formatDate(new Date(Date.now() - 3 * 864e5), tz, 'yyyyMMdd');
  Object.keys(all).forEach(function (k) { if (k.indexOf('sent_') === 0 && k.slice(5, 13) < cut) props.deleteProperty(k); });
}
function notifySettings_() {
  var A = SheetsAdapter_(), m = {};
  A.rows('CaiDat').forEach(function (r) { m[r.id] = r.value; });
  return m;
}
function notifySend_(test) {
  var A = SheetsAdapter_(), set = notifySettings_(), tz = TZ_;
  var now = new Date(), td = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  var nowMin = (+Utilities.formatDate(now, tz, 'H')) * 60 + (+Utilities.formatDate(now, tz, 'm'));
  var tables = {};
  ['DonThue', 'HoaDonCT', 'DoThue', 'GiatUi', 'LichHen', 'KhachHang'].forEach(function (t) { tables[t] = A.rows(t); });
  var list = buildAlerts(tables, td, nowMin).filter(function (a) { return a.loai !== 'lich'; });
  var shop = set.tenTiem || 'Tiệm';
  var text = alertsDigest(list, shop, td);
  if (!text) { if (!test) return { sent: 0 }; text = '✅ ' + shop + ': hôm nay không có việc cần nhắc. (Tin nhắn thử)'; }
  var sent = [];
  var emails = String(set.emailThongBao || '').split(/[,;\s]+/).filter(function (e) { return /@/.test(e); });
  if (emails.length) {
    MailApp.sendEmail(emails.join(','), '🔔 ' + shop + ': ' + (list.length ? list.length + ' việc cần làm' : 'nhắc việc'), text);
    sent.push('email');
  }
  if (set.tgToken && set.tgChatId) {
    var tr = UrlFetchApp.fetch('https://api.telegram.org/bot' + set.tgToken + '/sendMessage', { method: 'post', payload: { chat_id: set.tgChatId, text: text.slice(0, 4000) }, muteHttpExceptions: true });
    if (tr.getResponseCode() === 200) sent.push('Telegram');
    else if (test) throw new Error('Telegram báo lỗi (kiểm tra Token / Chat ID): ' + tr.getContentText().slice(0, 200));
  }
  if (test && !sent.length) throw new Error('Chưa nhập email hoặc Telegram để nhận thông báo.');
  return { sent: list.length, kenh: sent };
}

/** Lần đầu mở web app: tự tạo sheet + tài khoản admin nếu chưa có (không cần chạy setup bằng tay). */
function autoSetup_() {
  var ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName(SCHEMA.CaiDat[0]) && ss.getSheetByName(SCHEMA.NhanVien[0])) return;
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { if (!ss.getSheetByName(SCHEMA.CaiDat[0]) || !ss.getSheetByName(SCHEMA.NhanVien[0])) setup(true); } finally { lock.releaseLock(); }
}

/** Tạo đủ các sheet, cài đặt mặc định và tài khoản admin / 123456. Chạy lại an toàn: không xoá dữ liệu. */
function setup(silent) {
  var A = SheetsAdapter_();
  var core = createCore(A);
  Object.keys(SCHEMA).forEach(function (t) { A.rows(t); });
  var st = A.rows('CaiDat');
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (st.some(function (r) { return r.id === k; })) return;
    var v = DEFAULT_SETTINGS[k];
    var row = { id: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v) };
    st.push(row); A.append('CaiDat', row);
  });
  var nv = A.rows('NhanVien');
  if (!nv.some(function (r) { return r.vaiTro === 'admin'; })) {
    var admin = core.blank('NhanVien');
    admin.id = A.uid(); admin.ten = 'Chủ tiệm'; admin.vaiTro = 'admin'; admin.tenDangNhap = 'admin';
    admin.trangThai = 'Đang làm'; admin.mau = '#be185d'; admin.kieuCong = 'dichvu';
    admin.matKhauHash = core.hashPw(admin.id, '123456');
    nv.push(admin); A.append('NhanVien', admin);
  }
  A.flush();
  var s1 = SpreadsheetApp.getActive().getSheets()[0];
  if (s1 && s1.getName().match(/^(Sheet|Trang tính)\s*1$/) && s1.getLastRow() === 0) SpreadsheetApp.getActive().deleteSheet(s1);
  if (silent !== true) { try { SpreadsheetApp.getUi().alert('Đã khởi tạo xong! Tài khoản: admin / 123456 (nhớ đổi mật khẩu).'); } catch (e) {} }
}

function resetAdminPassword() {
  var A = SheetsAdapter_();
  var core = createCore(A);
  var admin = A.rows('NhanVien').filter(function (r) { return r.vaiTro === 'admin'; })[0];
  if (!admin) return setup();
  if (!admin.tenDangNhap) admin.tenDangNhap = 'admin';
  admin.matKhauHash = core.hashPw(admin.id, '123456');
  admin.trangThai = 'Đang làm';
  A.dirty('NhanVien', admin);
  A.flush();
  try { SpreadsheetApp.getUi().alert('Mật khẩu của "' + admin.tenDangNhap + '" đã đặt lại thành 123456'); } catch (e) {}
}

