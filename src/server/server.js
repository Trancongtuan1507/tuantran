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
