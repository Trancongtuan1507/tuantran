/* ===== Dòng tiền: một cách tính duy nhất cho Tổng quan và Thu chi =====
 * Tiền vào = tiền khách thực trả theo NGÀY TRẢ + cọc đặt lịch + phần trừ vào cọc khi nhận đồ + phiếu thu.
 * Tiền ra  = phiếu chi (gồm lương, hoàn tiền khách).
 * Cọc thế chân đang giữ là tiền của khách nên theo dõi riêng, không tính vào tiền vào.
 */
function cashEntries(a, b) {
  const out = [], put = (ngay, vao, nhom, so, pt, ten, act, id) => { if (so && ngay >= a && ngay <= b) out.push({ id: act + id + out.length, ngay, vao, nhom, so, pt, ten, act, ref: id }); };
  const thue = new Set(R('DonThue').map(d => d.hoaDonId));
  R('HoaDon').forEach(h => {
    const ten = `${h.ma} · ${custName(h.khachId) || h.tenKhach || 'Khách lẻ'}`, lh = h.lichHenId && G('LichHen', h.lichHenId);
    const nhom = h.trangThai === 'Huỷ' ? 'Đơn đã huỷ (đã thu)' : thue.has(h.id) ? 'Đơn có thuê đồ' : 'Makeup & bán hàng';
    (h.thanhToan || []).forEach(p => {
      if (p.pt === 'Cọc lịch hẹn' && lh && lh.tienCoc) return; /* đã tính lúc khách đặt lịch */
      put(p.ngay || h.ngay, true, p.pt === 'Trừ cọc' ? 'Trừ vào cọc của khách' : nhom, +p.soTien || 0, p.pt, ten, 'hd', h.id);
    });
  });
  R('LichHen').forEach(x => put(String(x.taoLuc || '').slice(0, 10) || x.ngay, true, 'Cọc đặt lịch', +x.tienCoc || 0, '', custName(x.khachId) || x.tenKhach || 'Khách lẻ', 'lh', x.id));
  R('ThuChi').forEach(x => put(x.ngay, x.loai === 'Thu', x.danhMuc || 'Khác', +x.soTien || 0, x.phuongThuc, x.ghiChu || x.danhMuc, 'tc', x.id));
  return out;
}
function cashFlow(a, b) {
  const ds = cashEntries(a, b), vao = sum(ds.filter(x => x.vao), 'so'), ra = sum(ds.filter(x => !x.vao), 'so');
  const nhom = v => Object.entries(groupBy(ds.filter(x => x.vao === v), x => x.nhom)).map(([k, l]) => ({ k, v: sum(l, 'so') })).sort((x, y) => y.v - x.v);
  return { ds, vao, ra, con: vao - ra, nhomVao: nhom(true), nhomRa: nhom(false) };
}
/* Kỳ trước tương ứng: tháng này tới hôm nay ↔ cùng số ngày của tháng trước */
function prevRange(p, a, b) {
  const D = parseD(a), last = (y, m) => new Date(y, m + 1, 0).getDate(), y = D.getFullYear(), m = D.getMonth();
  if (p === 'month') return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m - 1, Math.min(+b.slice(8), last(y, m - 1))))];
  if (p === 'lastmonth') return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))];
  if (p === 'year') { const B = parseD(b); return [(y - 1) + '-01-01', ymd(new Date(y - 1, B.getMonth(), Math.min(B.getDate(), last(y - 1, B.getMonth()))))]; }
  const n = diffDays(a, b) + 1; return [addDays(a, -n), addDays(a, -1)];
}
/* ▲▼ so với kỳ trước; goodUp = tăng là tốt */
function deltaTag(v, old, goodUp = true) {
  if (!old) return '';
  const p = Math.round((v - old) / Math.abs(old) * 100); if (!p) return '<span class="dl">bằng kỳ trước</span>';
  return `<span class="dl ${(p > 0) === goodUp ? 'up' : 'down'}">${p > 0 ? '▲' : '▼'} ${Math.min(999, Math.abs(p))}%</span>`;
}
const signed = v => (v < 0 ? '−' : '') + money(Math.abs(v));
/* Biểu đồ: cột lên = tiền vào, cột xuống = tiền ra, cùng một thang đo */
function flowChart(ds, a, b) {
  const byM = diffDays(a, b) > 45, key = d => byM ? d.slice(0, 7) : d, keys = [];
  for (let d = a; d <= b && keys.length < 400; d = addDays(d, 1)) if (keys[keys.length - 1] !== key(d)) keys.push(key(d));
  if (keys.length < 2) return '';
  const g = groupBy(ds, x => key(x.ngay)), data = keys.map(k => ({ k, v: sum((g[k] || []).filter(x => x.vao), 'so'), r: sum((g[k] || []).filter(x => !x.vao), 'so') }));
  const mv = Math.max(...data.map(d => d.v)), mr = Math.max(...data.map(d => d.r)); if (!(mv + mr)) return '';
  const H = 170, up = mv ? Math.max(mv / (mv + mr), .12) * H : 0, dn = mr ? H - up : 0, k = Math.min(mv ? up / mv : 1e9, mr ? dn / mr : 1e9), every = Math.ceil(keys.length / 8);
  return `<div class="fc-lg"><span><i class="in"></i>Tiền vào</span><span><i class="out"></i>Tiền ra</span></div><div class="fc">${data.map((d, i) => {
    const l = byM ? 'T' + +d.k.slice(5) : +d.k.slice(8);
    return `<div class="fc-c ${i < keys.length / 3 ? 'l' : i > keys.length * 2 / 3 ? 'r' : ''}" tabindex="0"><div class="fc-u" style="height:${up}px"><i class="in" style="height:${d.v * k}px"></i></div><div class="fc-d" style="height:${dn}px"><i class="out" style="height:${d.r * k}px"></i></div><small>${i % every === 0 ? l : ''}</small>
      <div class="fc-tip"><b>${byM ? 'Tháng ' + d.k.slice(5) + '/' + d.k.slice(0, 4) : weekday(d.k) + ' ' + dm(d.k)}</b>Vào ${money(d.v)}<br>Ra ${money(d.r)}<br>Còn ${signed(d.v - d.r)}</div></div>`; }).join('')}</div>`;
}
function cashRows(l, tot, vao) {
  return l.length ? l.map(x => `<button class="cr" data-act="cashView" data-id="${vao ? 1 : 0}|${esc(x.k)}"><span class="cr-l">${esc(x.k)}</span><b>${money(x.v)}</b><span class="cr-m ${vao ? 'in' : 'out'}"><i style="width:${Math.max(1, x.v / tot * 100)}%"></i></span><small>${Math.round(x.v / tot * 100)}%</small></button>`).join('') : `<div class="empty sm">Chưa có khoản ${vao ? 'thu' : 'chi'} nào</div>`;
}
/* Bấm một nhóm → xem từng khoản */
ACT.cashView = el => {
  const [v, ...n] = el.dataset.id.split('|'), nhom = n.join('|'), [a, b] = dashRange();
  const ds = cashEntries(a, b).filter(x => x.vao === (v === '1') && x.nhom === nhom).sort((x, y) => y.ngay.localeCompare(x.ngay));
  const m = modal({ title: esc(nhom), size: 'md', body: `<div class="kv em big-l"><span>${ds.length} khoản · ${dm(a)} → ${dm(b)}</span><b>${money(sum(ds, 'so'))}</b></div>${ds.slice(0, 200).map((x, i) => `<div class="kv click" data-i="${i}"><span><b>${esc(x.ten)}</b><br><small class="muted">${dmy(x.ngay)}${x.pt ? ' · ' + esc(x.pt) : ''}</small></span><b>${money(x.so)}</b></div>`).join('')}${ds.length > 200 ? '<p class="muted">Chỉ hiện 200 khoản mới nhất.</p>' : ''}` });
  m.addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (!r) return; const x = ds[+r.dataset.i];
    if (x.act === 'hd' && lv('hoadon')) viewInvoice(x.ref); else if (x.act === 'lh' && lv('lichhen')) viewAppt(x.ref); else if (x.act === 'tc' && canEdit('thuchi')) editCash(G('ThuChi', x.ref)); });
};
const dashRange = () => { const [a, b] = periodRange(S.ui.dbP || 'month'); return [a, b > today() ? today() : b]; };
