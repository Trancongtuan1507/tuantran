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

