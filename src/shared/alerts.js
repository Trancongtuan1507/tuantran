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
