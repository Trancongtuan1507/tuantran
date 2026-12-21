/* ===== 8 báo cáo ===== */
const REPORTS = [['dt', 'Doanh thu'], ['dv', 'Dịch vụ makeup'], ['tho', 'Thợ'], ['kh', 'Khách hàng'], ['do', 'Đồ cho thuê'], ['kho', 'Kho mỹ phẩm'], ['ll', 'Lãi lỗ'], ['no', 'Công nợ & tiền cọc']];
PAGES.baocao = {
  title: 'Báo cáo',
  sub: () => 'Doanh thu, dịch vụ, thợ, khách, đồ cho thuê, kho, lãi lỗ, công nợ',
  render() {
    const r = curTab('bcT', 'dt');
    const [a, b] = getPeriod('bcP');
    const hd = R('HoaDon').filter(h => ACTIVE_HD(h) && h.ngay >= a && h.ngay <= b);
    const ids = new Set(hd.map(h => h.id));
    const lines = R('HoaDonCT').filter(l => ids.has(l.hoaDonId));
    const body = { dt: rpRevenue, dv: rpService, tho: rpStaff, kh: rpCust, do: rpItems, kho: rpStock, ll: rpPL, no: rpDebt }[r](a, b, hd, lines);
    return `<div class="rp-nav">${REPORTS.map(([k, l], i) => `<button class="rp-b ${r === k ? 'on' : ''}" data-tab="bcT:${k}"><em>${i + 1}</em>${esc(l)}</button>`).join('')}</div>
      ${!['kho', 'no'].includes(r) ? `<div class="cal-tools">${periodPicker('bcP')}<span class="muted small">${dmy(a)} – ${dmy(b)}</span></div>` : ''}${body}`;
  }
};
const LINE_GROUP = l => l.loai === 'thue' ? 'Thuê đồ' : l.loai === 'sanpham' ? 'Bán sản phẩm' : l.loai === 'goi' ? 'Bán gói' : l.loai === 'phi' ? (/trễ|hỏng|mất|bẩn/i.test(l.ten) ? 'Phí trễ / hư hỏng' : 'Phụ phí (đi lại, ngoài giờ...)') : 'Dịch vụ makeup';
function rpRevenue(a, b, hd, lines) {
  const nd = diffDays(a, b) + 1, byMonth = nd > 62;
  const keyOf = d => byMonth ? d.slice(0, 7) : d;
  const g = groupBy(hd, h => keyOf(h.ngay));
  const keys = []; let d = a;
  while (d <= b && keys.length < 400) { const k = keyOf(d); if (!keys.includes(k)) keys.push(k); d = addDays(d, 1); }
  const chart = barChart(keys.map(k => ({ l: byMonth ? 'T' + +k.slice(5) : k.slice(8), t: byMonth ? 'Tháng ' + k.slice(5) + '/' + k.slice(0, 4) : dmy(k), v: sum(g[k] || [], 'doanhThu') })), { h: 200 });
  const disc = sum(hd, h => h.giamHang + h.giamVoucher + h.giamDiem + h.giamKhac);
  const grp = Object.entries(groupBy(lines, LINE_GROUP)).map(([k, v]) => ({ id: k, k, n: sum(v, 'sl'), v: sum(v, 'thanhTien') })).sort((x, y) => y.v - x.v);
  const pays = {};
  hd.forEach(h => (h.thanhToan || []).forEach(p => pays[p.pt] = (pays[p.pt] || 0) + p.soTien));
  const tot = sum(grp, 'v');
  return `<div class="kpis">${kpi('Doanh thu', money(sum(hd, 'doanhThu')), hd.length + ' hoá đơn', 'k1')}${kpi('Giảm giá đã cho', money(disc), 'Hạng, voucher, điểm, giảm khác', 'k4')}${kpi('Tip cho thợ', money(sum(hd, 'tip')), '', 'k3')}${kpi('Giá trị TB / HĐ', money(hd.length ? sum(hd, 'doanhThu') / hd.length : 0), '', 'k2')}</div>
    ${card('Doanh thu theo ' + (byMonth ? 'tháng' : 'ngày'), chart)}
    <div class="two">${card('Cơ cấu doanh thu (trước giảm giá)', table({ id: 'rpg', rows: grp, noPage: true, noTools: true, cols: [{ k: 'k', l: 'Nhóm' }, { k: 'n', l: 'Số lượng', a: 'r', f: 'num' }, { k: 'v', l: 'Tiền', a: 'r', f: 'money', sum: true }, { k: 'p', l: 'Tỷ trọng', v: x => tot ? x.v / tot * 100 : 0, r: x => `${meter(x.v, tot)} ${Math.round(tot ? x.v / tot * 100 : 0)}%` }] }))}
    ${card('Theo hình thức thanh toán', Object.entries(pays).sort((x, y) => y[1] - x[1]).map(([k, v]) => `<div class="bar-row"><span>${esc(k)}</span>${meter(v, Math.max(...Object.values(pays)))}<b>${short(v)}</b></div>`).join('') || '<div class="empty">Chưa có</div>', '', 'side-card')}</div>`;
}
function rpService(a, b, hd, lines) {
  const m = {};
  lines.filter(l => ['dichvu', 'dunggoi'].includes(l.loai)).forEach(l => {
    const id = l.loai === 'dunggoi' ? (G('GoiKhach', l.refId) || {}).dichVuId : l.refId;
    const d = G('DichVu', id) || { ten: l.ten, nhom: '' };
    const x = m[id] || (m[id] = { id, ten: d.ten, nhom: d.nhom, luot: 0, dt: 0, goi: 0, cong: 0 });
    x.luot += l.sl; x.dt += l.thanhTien; x.cong += l.tienCong; if (l.loai === 'dunggoi') x.goi += l.sl;
  });
  const rows = Object.values(m), max = Math.max(1, ...rows.map(r => r.dt));
  const byNhom = Object.entries(groupBy(rows, r => r.nhom || 'Khác')).map(([k, v]) => ({ k, v: sum(v, 'dt'), n: sum(v, 'luot') })).sort((x, y) => y.v - x.v);
  return `<div class="two">${card('Theo dịch vụ', table({ id: 'rpdv', rows, sort: 'dt', noPage: true, exportName: 'BC_DichVu', cols: [{ k: 'ten', l: 'Dịch vụ' }, { k: 'nhom', l: 'Nhóm' }, { k: 'luot', l: 'Lượt', a: 'r', f: 'num', sum: true }, { k: 'goi', l: 'Trong đó dùng gói', a: 'r', f: 'num' }, { k: 'dt', l: 'Doanh thu', a: 'r', f: 'money', sum: true, r: x => `${meter(x.dt, max)} ${money(x.dt)}` }, { k: 'cong', l: 'Tiền công', a: 'r', f: 'money', sum: true }] }))}
    ${card('Theo nhóm', byNhom.map(x => `<div class="bar-row"><span>${esc(x.k)} <small class="muted">${x.n} lượt</small></span>${meter(x.v, byNhom[0].v)}<b>${short(x.v)}</b></div>`).join('') || '<div class="empty">Chưa có</div>', '', 'side-card')}</div>`;
}
function rpStaff(a, b) {
  const rows = payroll(a, b), appts = R('LichHen').filter(x => x.ngay >= a && x.ngay <= b);
  return card('Hiệu suất thợ', table({
    id: 'rptho', rows, sort: 'lamRa', noPage: true, exportName: 'BC_Tho', cols: [{ k: 'ten', l: 'Thợ', v: r => r.nv.ten }, { k: 'lich', l: 'Lịch hẹn', a: 'r', f: 'num', v: r => appts.filter(x => x.thoId === r.id && x.trangThai !== 'Huỷ').length },
      { k: 'kd', l: 'Khách không đến', a: 'r', f: 'num', v: r => appts.filter(x => x.thoId === r.id && x.trangThai === 'Không đến').length }, { k: 'tannoi', l: 'Makeup tận nơi', a: 'r', f: 'num', v: r => appts.filter(x => x.thoId === r.id && x.loai === 'Makeup tận nơi' && x.trangThai !== 'Huỷ').length },
      { k: 'luot', l: 'Lượt DV', a: 'r', f: 'num', sum: true }, { k: 'lamRa', l: 'Doanh thu làm ra', a: 'r', f: 'money', sum: true }, { k: 'tb', l: 'TB / lượt', a: 'r', f: 'money', v: r => r.luot ? r.lamRa / r.luot : 0 },
      { k: 'tienCong', l: 'Tiền công', a: 'r', f: 'money', sum: true }, { k: 'tip', l: 'Tip', a: 'r', f: 'money', sum: true }]
  }));
}
function rpCust(a, b, hd) {
  const by = groupBy(hd.filter(h => h.khachId), h => h.khachId);
  const top = Object.entries(by).map(([id, v]) => ({ id, ten: custName(id), n: v.length, v: sum(v, 'doanhThu') })).sort((x, y) => y.v - x.v);
  const newC = R('KhachHang').filter(k => k.ngayTao >= a && k.ngayTao <= b);
  const src = Object.entries(groupBy(newC, k => k.nguon || 'Không rõ')).map(([k, v]) => ({ k, n: v.length })).sort((x, y) => y.n - x.n);
  const returning = top.filter(x => R('HoaDon').some(h => ACTIVE_HD(h) && h.khachId === x.id && h.ngay < a)).length;
  const tiers = Object.entries(groupBy(R('KhachHang'), k => tierOf(cstat(k.id).tongChi).ten)).map(([k, v]) => ({ k, n: v.length }));
  return `<div class="kpis">${kpi('Khách mua trong kỳ', num(top.length), `${returning} khách cũ quay lại`, 'k1')}${kpi('Khách mới', num(newC.length), '', 'k3')}${kpi('Khách lẻ (không lưu)', num(hd.filter(h => !h.khachId).length) + ' HĐ', '', 'k2')}${kpi('Tỉ lệ quay lại', top.length ? Math.round(returning / top.length * 100) + '%' : '–', '', 'k4')}</div>
    <div class="two">${card('Khách chi nhiều nhất', table({ id: 'rpkh', rows: top, sort: 'v', pageSize: 15, exportName: 'BC_KhachHang', onRow: id => viewCust(id), cols: [{ k: 'ten', l: 'Khách hàng' }, { k: 'hang', l: 'Hạng', v: x => tierOf(cstat(x.id).tongChi).ten }, { k: 'n', l: 'Số HĐ', a: 'r', f: 'num' }, { k: 'v', l: 'Chi trong kỳ', a: 'r', f: 'money', sum: true }] }))}
    <div>${card('Khách mới theo nguồn', src.map(x => `<div class="bar-row"><span>${esc(x.k)}</span>${meter(x.n, src[0].n)}<b>${x.n}</b></div>`).join('') || '<div class="empty">Chưa có</div>', '', 'side-card')}${card('Khách theo hạng (toàn bộ)', tiers.map(x => `<div class="bar-row"><span>${esc(x.k)}</span>${meter(x.n, R('KhachHang').length)}<b>${x.n}</b></div>`).join(''), '', 'side-card')}</div></div>`;
}
function rpItems(a, b) {
  const nd = diffDays(a, b) + 1;
  const rows = R('DoThue').map(it => {
    const bk = (bookings()[it.id] || []).filter(x => x.don.trangThai !== 'Huỷ' && x.tu <= b && x.den >= a);
    const days = sum(bk, x => diffDays(x.tu < a ? a : x.tu, x.den > b ? b : x.den) + 1);
    const all = itemStats()[it.id] || { doanhThu: 0, luot: 0 };
    return { id: it.id, ma: it.ma, ten: it.ten, loai: it.loai, luot: bk.length, ngay: days, cs: Math.min(100, days / nd * 100), dt: sum(bk, x => x.line.thanhTien), hv: it.giaVon ? all.doanhThu / it.giaVon * 100 : 0, cuoi: all.cuoi || '' };
  });
  const byLoai = Object.entries(groupBy(rows, r => r.loai)).map(([k, v]) => ({ k, dt: sum(v, 'dt'), luot: sum(v, 'luot'), n: v.length })).sort((x, y) => y.dt - x.dt);
  const idle = rows.filter(r => !r.luot).length;
  return `<div class="kpis">${kpi('Doanh thu thuê đồ', money(sum(rows, 'dt')), sum(rows, 'luot') + ' lượt thuê', 'k1')}${kpi('Công suất TB', Math.round(rows.length ? sum(rows, 'cs') / rows.length : 0) + '%', 'Số ngày được thuê / số ngày trong kỳ', 'k2')}${kpi('Món không ai thuê', num(idle), 'Cân nhắc giảm giá / thanh lý', 'k4')}${kpi('Phí trễ & hư hỏng', money(sum(R('DonThue').filter(d => d.ngayTraThucTe >= a && d.ngayTraThucTe <= b), d => d.phiTre + d.phiHuHong)), '', 'k3')}</div>
    <div class="two">${card('Hiệu quả từng món', table({ id: 'rpdo', rows, sort: 'dt', pageSize: 15, exportName: 'BC_DoChoThue', onRow: id => viewItem(id), cols: [{ k: 'ma', l: 'Mã' }, { k: 'ten', l: 'Tên' }, { k: 'loai', l: 'Loại' }, { k: 'luot', l: 'Lượt', a: 'r', f: 'num', sum: true }, { k: 'ngay', l: 'Ngày thuê', a: 'r', f: 'num' }, { k: 'cs', l: 'Công suất', a: 'r', r: x => `${meter(x.cs, 100)} ${Math.round(x.cs)}%` }, { k: 'dt', l: 'Doanh thu', a: 'r', f: 'money', sum: true }, { k: 'hv', l: 'Hoàn vốn (luỹ kế)', a: 'r', f: 'pct' }, { k: 'cuoi', l: 'Lần thuê cuối', f: 'date' }] }))}
    ${card('Theo loại đồ', byLoai.map(x => `<div class="bar-row"><span>${esc(x.k)} <small class="muted">${x.luot} lượt · ${x.n} món</small></span>${meter(x.dt, byLoai[0].dt || 1)}<b>${short(x.dt)}</b></div>`).join(''), '', 'side-card')}</div>`;
}
function rpStock() {
  const st = stockOf(), rows = R('SanPham').map(p => Object.assign({ id: p.id, ten: p.ten, loai: p.loai, dv: p.donVi, gv: p.giaVon, min: p.tonToiThieu, tt: stockState(p) }, st[p.id]));
  const ago = addDays(today(), -30), used = {};
  R('KhoPhieu').filter(k => k.loai === 'Xuất dùng' && k.ngay >= ago).forEach(k => used[k.sanPhamId] = (used[k.sanPhamId] || 0) + k.soLuong);
  return `<div class="kpis">${kpi('Giá trị tồn kho', money(sum(rows, r => Math.max(0, r.ton) * r.gv)), '', 'k1')}${kpi('Sắp hết / hết hàng', num(rows.filter(r => r.tt !== 'Đủ hàng').length), '', 'k4')}${kpi('Vật tư dùng 30 ngày', money(sum(rows, r => (used[r.id] || 0) * r.gv)), 'Theo giá vốn', 'k3')}</div>` + card('Tồn kho & tiêu hao', table({ id: 'rpkho', rows, sort: 'ton', sortDir: 1, noPage: true, exportName: 'BC_Kho', rowCls: r => r.tt === 'Hết hàng' ? 'late' : '', cols: [{ k: 'ten', l: 'Sản phẩm' }, { k: 'loai', l: 'Loại' }, { k: 'nhap', l: 'Nhập', a: 'r', f: 'num' }, { k: 'xuat', l: 'Xuất dùng', a: 'r', f: 'num' }, { k: 'ban', l: 'Bán', a: 'r', f: 'num' }, { k: 'ton', l: 'Tồn', a: 'r', f: 'num' }, { k: 'u30', l: 'Dùng 30 ngày', a: 'r', f: 'num', v: r => used[r.id] || 0 }, { k: 'gt', l: 'Giá trị tồn', a: 'r', f: 'money', v: r => Math.max(0, r.ton) * r.gv, sum: true }, { k: 'tt', l: 'Tình trạng', r: r => badge(r.tt) }] }));
}
function rpPL(a, b, hd, lines) {
  const dt = sum(hd, 'doanhThu');
  const cogs = sum(lines.filter(l => l.loai === 'sanpham'), l => l.sl * ((G('SanPham', l.refId) || {}).giaVon || 0));
  const tc = R('ThuChi').filter(x => x.ngay >= a && x.ngay <= b);
  const thu = sum(tc.filter(x => x.loai === 'Thu'), 'soTien');
  const chiCats = Object.entries(groupBy(tc.filter(x => x.loai === 'Chi'), x => x.danhMuc)).map(([k, v]) => [k, sum(v, 'soTien')]).sort((x, y) => y[1] - x[1]);
  const chi = sum(chiCats, x => x[1]);
  const pr = payroll(a, b), accrued = sum(pr, 'tong'), paid = sum(pr, 'daTra');
  const loi = dt + thu - cogs - chi;
  const row = (l, v, cls = '') => `<div class="kv ${cls}"><span>${l}</span><b>${v < 0 ? '−' + money(-v) : money(v)}</b></div>`;
  return `<div class="two">${card('Kết quả kinh doanh', `${row('Doanh thu bán hàng', dt)}${row('Thu khác', thu)}${row('Giá vốn sản phẩm đã bán', -cogs)}<div class="sec-t">Chi phí (sổ thu chi)</div>${chiCats.map(([k, v]) => row('&nbsp;&nbsp;' + esc(k), -v)).join('') || '<div class="empty sm">Chưa ghi khoản chi</div>'}${row('Tổng chi phí', -chi, 'em')}${row('LỢI NHUẬN', loi, 'em big-l ' + (loi >= 0 ? 'ok' : 'warn'))}
      <p class="muted small">Lợi nhuận tính theo tiền đã chi thực tế. Tiền cọc thế chân không tính là doanh thu. Tiền công thợ chỉ tính khi đã "Trả lương" (ghi vào sổ thu chi).</p>`)}
    ${card('Lưu ý chi phí nhân sự', `${row('Tiền công + lương + tip phải trả trong kỳ', accrued)}${row('Đã trả (đã nằm trong chi phí)', paid)}${row('Chưa trả', accrued - paid, accrued - paid > 0 ? 'warn' : '')}<p class="muted small">Nếu còn lương chưa trả, lợi nhuận thực tế sẽ thấp hơn: <b>${money(loi - (accrued - paid))}</b></p>`, '', 'side-card')}</div>`;
}
function rpDebt() {
  const debt = R('HoaDon').filter(h => ACTIVE_HD(h) && h.conNo > 0);
  const held = R('DonThue').filter(d => d.trangThai === 'Đang thuê');
  return `<div class="kpis">${kpi('Khách còn nợ', money(sum(debt, 'conNo')), debt.length + ' hoá đơn', 'k4')}${kpi('Cọc tiền đang giữ', money(sum(held, 'cocDaNhan')), held.length + ' đơn đang thuê', 'k1')}${kpi('Giấy tờ đang giữ', num(held.filter(d => d.giayToCoc && d.giayToCoc !== 'Không giữ giấy tờ').length), 'Trả lại khi khách trả đồ', 'k2')}</div>
    ${card('Hoá đơn còn nợ', table({ id: 'rpno', rows: debt, sort: 'ngay', noPage: true, exportName: 'BC_CongNo', onRow: id => viewInvoice(id), cols: [{ k: 'ma', l: 'Số HĐ' }, { k: 'ngay', l: 'Ngày', f: 'date' }, { k: 'kh', l: 'Khách', v: h => custName(h.khachId) || h.tenKhach }, { k: 'sdt', l: 'SĐT', v: h => (G('KhachHang', h.khachId) || {}).sdt || h.sdt }, { k: 'doanhThu', l: 'Tổng', a: 'r', f: 'money' }, { k: 'daThu', l: 'Đã thu', a: 'r', f: 'money' }, { k: 'conNo', l: 'Còn nợ', a: 'r', f: 'money', sum: true }, { k: 'tuoi', l: 'Số ngày nợ', a: 'r', f: 'num', v: h => diffDays(h.ngay, today()) }] }))}
    ${card('Tiền cọc & giấy tờ đang giữ', table({ id: 'rpcoc', rows: held, sort: 'ngayTra', sortDir: 1, noPage: true, exportName: 'BC_TienCoc', onRow: id => viewRental(id), cols: [{ k: 'ma', l: 'Đơn' }, { k: 'kh', l: 'Khách', v: d => custName(d.khachId) || d.tenKhach }, { k: 'sdt', l: 'SĐT' }, { k: 'ngayLay', l: 'Ngày lấy', f: 'date' }, { k: 'ngayTra', l: 'Hẹn trả', f: 'date' }, { k: 'cocDaNhan', l: 'Cọc tiền', a: 'r', f: 'money', sum: true }, { k: 'giayToCoc', l: 'Giấy tờ' }, { k: 'tt', l: 'Trạng thái', v: d => rentalOf(d), r: d => badge(rentalOf(d)) }] }))}`;
}
