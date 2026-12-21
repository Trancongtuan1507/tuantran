/* ---- shared/schema.js ---- */
/* ===== Lược đồ dữ liệu: dùng chung cho Apps Script (Code.gs) và webapp ===== */
// Mỗi bảng = 1 sheet. Dòng 1 là tên trường. Kiểu: s = chữ, n = số, j = JSON.
var SCHEMA = {
  CaiDat:    ['Cài đặt', 'id value'],
  NhanVien:  ['Nhân viên', 'id ten sdt vaiTro chuyenMon mau tenDangNhap matKhauHash kieuCong phanTramCong:n luongCung:n trangThai thuTu:n ghiChu'],
  KhachHang: ['Khách hàng', 'id ma ten sdt ngaySinh gioiTinh diaChi nguon chieuCao:n canNang:n vongNguc:n vongEo:n vongMong:n size ngaySuKien loaiSuKien ghiChu ngayTao'],
  DichVu:    ['Dịch vụ', 'id ten nhom gia:n thoiLuong:n phanTramCong:n chuKyNhac:n moTa trangThai'],
  SanPham:   ['Sản phẩm & vật tư', 'id ma ten loai donVi giaBan:n giaVon:n tonToiThieu:n phanTramCong:n trangThai'],
  KhoPhieu:  ['Phiếu kho', 'id ngay sanPhamId loai soLuong:n donGia:n ghiChu nguoiLap'],
  DoThue:    ['Đồ cho thuê', 'id ma ten loai size mau giaThue:n soNgayGoi:n phiNgayThem:n tienCoc:n giaVon:n ngayNhap trangThai anh ghiChu'],
  GiatUi:    ['Giặt ủi & sửa đồ', 'id doId loai ngayGui ngayHen ngayXong noiLam chiPhi:n trangThai donThueId ghiChu'],
  LichHen:   ['Lịch hẹn', 'id khachId tenKhach sdt ngay gio thoiLuong:n dichVuIds thoId loai diaChi phiDiLai:n trangThai tienCoc:n hoaDonId ghiChu taoLuc nguoiTao'],
  HoaDon:    ['Hoá đơn', 'id ma ngay gio khachId tenKhach sdt lichHenId apHang:n tamTinh:n giamHang:n voucherMa giamVoucher:n diemDung:n giamDiem:n giamKhac:n doanhThu:n tip:n tipThoId daThu:n conNo:n diemCong:n thanhToan:j trangThai lyDoHuy nguoiLap ghiChu taoLuc'],
  HoaDonCT:  ['Hoá đơn chi tiết', 'id hoaDonId ngay loai refId ten sl:n donGia:n giam:n thanhTien:n thoId phanTramCong:n giaTriCong:n tienCong:n'],
  DonThue:   ['Đơn thuê đồ', 'id ma hoaDonId khachId tenKhach sdt ngayLay gioLay ngayTra gioTra ngayGiao ngayTraThucTe trangThai tienCoc:n giayToCoc cocDaNhan:n truCoc:n cocHoan:n phiTre:n phiHuHong:n traDo:j ghiChu'],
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
  phanQuyen: DEFAULT_PERMS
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

  function sessionUser(token) {
    var id = token && A.cacheGet('tk_' + token);
    if (!id) throw new Error('AUTH: Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
    var u = A.rows('NhanVien').filter(function (r) { return r.id === id; })[0];
    if (!u || u.trangThai === 'Nghỉ') throw new Error('AUTH: Tài khoản không còn hoạt động.');
    A.cachePut('tk_' + token, id, TOKEN_TTL);
    return u;
  }

  function log(u, action, table, refId, detail) {
    var row = { id: A.uid(), luc: A.now(), nguoi: u ? u.ten : '', hanhDong: action, bang: table || '', refId: refId || '', chiTiet: String(detail || '').slice(0, 500) };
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
    login: function (username, password) {
      username = String(username || '').trim().toLowerCase();
      var u = A.rows('NhanVien').filter(function (r) { return r.tenDangNhap && r.tenDangNhap.toLowerCase() === username; })[0];
      if (!u || u.matKhauHash !== hashPw(u.id, password)) throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
      if (u.trangThai === 'Nghỉ') throw new Error('Tài khoản đã ngừng hoạt động.');
      var token = A.uid() + A.uid() + A.uid();
      A.cachePut('tk_' + token, u.id, TOKEN_TTL);
      log(u, 'Đăng nhập', 'NhanVien', u.id, '');
      A.flush();
      return { token: token, user: pub(u) };
    },
    session: function (token) { return { user: pub(sessionUser(token)) }; },
    logout: function (token) { if (token) A.cacheDel('tk_' + token); return true; },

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

/* ---- server/server.js ---- */
/* ===== Google Apps Script: webapp + Google Sheets làm cơ sở dữ liệu ===== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Quản lý tiệm Makeup & Cho thuê đồ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('💄 Tiệm Makeup')
    .addItem('Khởi tạo / cập nhật cấu trúc sheet', 'setup')
    .addItem('Đặt lại mật khẩu admin = 123456', 'resetAdminPassword')
    .addToUi();
}

/** Điểm vào duy nhất cho webapp: trả về chuỗi JSON {data} hoặc {error}. */
function apiCall(fn, argsJson) {
  try {
    var core = createCore(SheetsAdapter_());
    var data = core.call(fn, JSON.parse(argsJson || '[]'));
    return JSON.stringify({ data: data });
  } catch (e) {
    return JSON.stringify({ error: String(e && e.message || e) });
  }
}

function SheetsAdapter_() {
  var ss = SpreadsheetApp.getActive();
  var tz = Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh';
  var C = {};

  function ensureCols(sh, n) {
    var have = sh.getMaxColumns();
    if (have < n) sh.insertColumnsAfter(have, n - have);
  }

  function ensureRows(sh, n) {
    var have = sh.getMaxRows();
    if (have < n) sh.insertRowsAfter(have, Math.max(n - have, 200));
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
    var sh = ensureSheet(t);
    var data = sh.getDataRange().getValues();
    var head = data[0].map(String);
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
        if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
        r[k] = coerceValue(types[k], v);
      }
      rows.push(r);
      pos.set(r, i + 1);
    }
    C[t] = { sh: sh, head: head, types: types, rows: rows, pos: pos, dirty: new Set(), appended: [], rewrite: false };
    return C[t];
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
    flush: function () {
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
    lock: function (fn) {
      var lock = LockService.getScriptLock();
      lock.waitLock(25000);
      try { return fn(); } finally { lock.releaseLock(); }
    }
  };
}

/** Chạy 1 lần: tạo đủ các sheet, cài đặt mặc định và tài khoản admin / 123456. */
function setup() {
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
  try { SpreadsheetApp.getUi().alert('Đã khởi tạo xong! Tài khoản: admin / 123456 (nhớ đổi mật khẩu).'); } catch (e) {}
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
