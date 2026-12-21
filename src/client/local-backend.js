/* ===== Chế độ demo: khi không chạy trong Google Apps Script, dữ liệu lưu ở trình duyệt (localStorage) ===== */
var LOCAL = (function () {
  var KEY = 'mkshop_demo_db_v1';
  var mem = {}, cache = {};
  var store = (function () {
    try { var k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
    catch (e) { return { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } }; }
  })();
  var db = null;
  function loadDb() {
    if (db) return db;
    try { db = JSON.parse(store.getItem(KEY) || 'null'); } catch (e) { db = null; }
    if (!db) db = {};
    Object.keys(SCHEMA).forEach(function (t) { if (!db[t]) db[t] = []; });
    return db;
  }
  function saveDb() { try { store.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('Không lưu được dữ liệu demo', e); } }
  function simpleHash(s) {
    var h1 = 0x811c9dc5, h2 = 0x1234567;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 2654435761); }
    return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  var A = {
    rows: function (t) { return loadDb()[t]; },
    dirty: function () {}, append: function () {}, rewrite: function () {},
    flush: function () { saveDb(); },
    hash: simpleHash,
    uid: function () { return Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 9); },
    now: function () { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); },
    cacheGet: function (k) { return store.getItem('mkc_' + k); },
    cachePut: function (k, v) { store.setItem('mkc_' + k, v); },
    cacheDel: function (k) { store.removeItem('mkc_' + k); },
    lock: function (fn) { return fn(); },
    savePhoto: function (dataUrl) { return dataUrl; }
  };
  var core = createCore(A);
  return {
    call: function (fn, args) {
      if (fn === 'demoReset') { db = null; store.removeItem(KEY); return true; }
      if (fn === 'demoIsEmpty') { return !loadDb().NhanVien.length; }
      if (fn === 'demoInstall') {
        // args[0] = { table: rows[] } – nạp dữ liệu mẫu, tự băm mật khẩu cho tài khoản demo
        db = null; store.removeItem(KEY); loadDb();
        var data = args[0];
        Object.keys(data).forEach(function (t) {
          db[t] = data[t].map(function (r) {
            var row = core.blank(t);
            for (var k in r) row[k] = r[k];
            if (t === 'NhanVien' && r.matKhau) { row.matKhauHash = core.hashPw(row.id, r.matKhau); }
            delete row.matKhau;
            return row;
          });
        });
        saveDb();
        return true;
      }
      return core.call(fn, args);
    }
  };
})();
