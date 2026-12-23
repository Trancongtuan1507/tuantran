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
