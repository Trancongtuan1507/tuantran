/* ===== Hoá đơn & thanh toán (gồm cả thuê đồ, bán gói, dùng gói, phụ phí) ===== */
PAGES.hoadon = {
  title: 'Hoá đơn',
  sub: () => 'Thanh toán makeup, thuê đồ, sản phẩm, gói dịch vụ và công nợ',
  render() {
    const [a, b] = getPeriod('hdP');
    const st = S.ui.hdS || '';
    const all = R('HoaDon').filter(h => h.ngay >= a && h.ngay <= b);
    const act = all.filter(ACTIVE_HD);
    const rows = all.filter(h => !st || h.trangThai === st).sort((x, y) => (y.ngay + y.gio).localeCompare(x.ngay + x.gio));
    const nd = Math.max(1, diffDays(a, b) + 1);
    const [pa, pb] = [addDays(a, -nd), addDays(a, -1)];
    const prev = sum(R('HoaDon').filter(h => ACTIVE_HD(h) && h.ngay >= pa && h.ngay <= pb), 'doanhThu');
    const dt = sum(act, 'doanhThu');
    const pct = prev ? Math.round((dt - prev) / prev * 100) : null;
    return `<div class="kpis">
      ${kpi('Doanh thu', money(dt), pct === null ? '' : `<span class="${pct >= 0 ? 'up' : 'down'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}%</span> so với kỳ trước`, 'k1', 'hoadon')}
      ${kpi('Số hoá đơn', num(act.length), act.length ? 'Trung bình ' + money(dt / act.length) : '', 'k2', 'baocao')}
      ${kpi('Tiền tip', money(sum(act, 'tip')), 'Thợ nhận trực tiếp', 'k3', 'tiencong')}
      ${kpi('Còn nợ', money(sum(act, 'conNo')), act.filter(h => h.conNo > 0).length + ' hoá đơn', 'k4', 'thuchi')}
    </div>
    ${table({
      id: 'hd', rows, sort: null, pageSize: 15, exportName: 'HoaDon', onRow: id => viewInvoice(id),
      tools: `${periodPicker('hdP')}<select class="inp sm" id="hdS">${optHTML([['', 'Mọi trạng thái'], 'Đã thu đủ', 'Còn nợ', 'Huỷ'], st)}</select>${canEdit('hoadon') ? `<button class="btn pri sm" data-act="newInv">＋ ${t('Tạo hoá đơn')}</button>` : ''}`,
      rowCls: h => h.trangThai === 'Huỷ' ? 'cancel' : '',
      card: h => { const n = custName(h.khachId) || h.tenKhach || 'Khách lẻ'; return { img: avatar(n, null), title: esc(n), sub: esc(linesOf(h.id).map(l => l.ten).join(', ')), meta: `${dm(h.ngay)} ${esc(h.gio)} · ${esc(h.ma)}`, amt: money(h.doanhThu), tag: h.conNo ? `<span class="badge o">Nợ ${short(h.conNo)}</span>` : badge(h.trangThai) }; },
      cols: [
        { k: 'ma', l: 'Số HĐ', r: h => `<b>${esc(h.ma)}</b>` },
        { k: 'ngay', l: 'Ngày giờ', v: h => h.ngay + ' ' + h.gio, r: h => `${dmy(h.ngay)} <span class="muted">${esc(h.gio)}</span>`, x: h => dmy(h.ngay) + ' ' + h.gio },
        { k: 'tenKhach', l: 'Khách', v: h => custName(h.khachId) || h.tenKhach || 'Khách lẻ', r: h => { const n = custName(h.khachId) || h.tenKhach || 'Khách lẻ'; return `<span class="row gap-s">${avatar(n, null, 'sm')}${esc(n)}</span>`; } },
        { k: 'nd', l: 'Nội dung', v: h => linesOf(h.id).map(l => l.ten).join(', '), r: h => `<span class="clip">${esc(linesOf(h.id).map(l => (l.loai === 'thue' ? '👗 ' : '') + l.ten).join(', '))}</span>` },
        { k: 'tho', l: 'Thợ', v: h => [...new Set(linesOf(h.id).map(l => staffName(l.thoId)).filter(Boolean))].join(', ') },
        { k: 'doanhThu', l: 'Doanh thu', f: 'money', a: 'r', sum: true },
        { k: 'tip', l: 'Tip', f: 'money', a: 'r', sum: true, zero: '' },
        { k: 'daThu', l: 'Đã thu', f: 'money', a: 'r', sum: true },
        { k: 'conNo', l: 'Còn nợ', f: 'money', a: 'r', sum: true, zero: '–' },
        { k: 'trangThai', l: 'Trạng thái', r: h => badge(h.trangThai) }
      ]
    })}`;
  },
  after(c) { const s = $('#hdS', c); if (s) s.onchange = () => { S.ui.hdS = s.value; render(); }; }
};
ACT.newInv = () => openInvoice();
ACT.hdMenu = el => viewInvoice(el.dataset.id);

/* ---------- Xem hoá đơn ---------- */
function viewInvoice(id) {
  const h = G('HoaDon', id); if (!h) return;
  const lines = linesOf(id), don = R('DonThue').find(d => d.hoaDonId === id);
  const kn = custName(h.khachId) || h.tenKhach || 'Khách lẻ';
  const canFix = canEdit('hoadon') && h.trangThai !== 'Huỷ' && (h.ngay >= today() || lv('hoadon_sua') >= 2);
  const row = (l, v, cls = '') => `<div class="kv ${cls}"><span>${l}</span><b>${v}</b></div>`;
  const tong = (h.doanhThu || 0) + (h.tip || 0);
  const m = modal({
    title: `🧾 Hoá đơn ${esc(h.ma)}`, size: 'md',
    body: `<div class="inv-head"><div class="row gap">${avatar(kn, null, 'lg')}<div><b>${esc(kn)}</b><div class="muted">${dmy(h.ngay)} ${esc(h.gio)} · ${esc(h.ma)}${h.khachId ? ' · ' + tierBadge(h.khachId) : ''}</div></div></div><div class="r"><div class="big pri-t">${money(tong)}</div>${badge(h.trangThai)}</div></div>
      ${h.trangThai === 'Huỷ' ? `<div class="alert">Đã huỷ: ${esc(h.lyDoHuy)}</div>` : ''}
      <div class="sec-t">Dịch vụ & sản phẩm</div>
      ${lines.map(l => `<div class="kv"><span>${esc(l.ten)} ${l.sl > 1 ? '× ' + l.sl : ''}<br><small class="muted">${LOAI_LINE[l.loai] || ''}${l.thoId ? ' · ' + esc(staffName(l.thoId)) + (l.tienCong ? ' · công ' + money(l.tienCong) : '') : ''}${l.giam ? ' · giảm ' + money(l.giam) : ''}</small></span><b>${money(l.thanhTien)}</b></div>`).join('')}
      ${don ? `<div class="note-box">👗 Đơn thuê <a href="#" data-act="openRental" data-id="${don.id}"><b>${esc(don.ma)}</b></a>: lấy ${dmy(don.ngayLay)} → trả ${dmy(don.ngayTra)} · ${badge(rentalOf(don))} · cọc ${money(don.tienCoc)}</div>` : ''}
      <div class="sec-t">Thanh toán</div>
      ${h.giamHang ? row('Giảm giá hạng', '−' + money(h.giamHang)) : ''}${h.giamVoucher ? row('Voucher ' + esc(h.voucherMa), '−' + money(h.giamVoucher)) : ''}
      ${h.giamDiem ? row(`Dùng ${num(h.diemDung)} điểm`, '−' + money(h.giamDiem)) : ''}${h.giamKhac ? row('Giảm khác', '−' + money(h.giamKhac)) : ''}
      ${h.tip ? row('Tip', money(h.tip) + ' · ' + esc(staffName(h.tipThoId))) : ''}
      ${row('Tổng tiền', money(tong), 'em')}
      ${(h.thanhToan || []).filter(p => p.soTien).map(p => row(esc(p.pt), money(p.soTien))).join('')}
      ${h.conNo ? row('Còn nợ', money(h.conNo), 'warn') : ''}
      ${h.ghiChu ? `<div class="note-box">${esc(h.ghiChu)}</div>` : ''}`,
    foot: `${lv('hoadon_huy') >= 2 && h.trangThai !== 'Huỷ' ? '<button class="btn ghost-danger" data-x="cancel">Huỷ HĐ</button>' : ''}<button class="btn" data-x="print">🖨 ${t('In')}</button>
      ${h.conNo > 0 && canEdit('hoadon') ? '<button class="btn" data-x="pay">💵 Thu nợ</button>' : ''}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>${canFix ? `<button class="btn pri" data-x="edit">✎ ${t('Sửa')}</button>` : ''}`
  });
  m.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'print') printInvoice(id);
    if (x.dataset.x === 'edit') { m.close(); openInvoice({ id }); }
    if (x.dataset.x === 'pay') { m.close(); collectDebt(id); }
    if (x.dataset.x === 'cancel') {
      const why = await confirmBox(`Huỷ hoá đơn <b>${esc(h.ma)}</b>? Doanh thu, điểm, tiền công sẽ không tính nữa.`, { danger: true, ok: 'Huỷ hoá đơn', input: 'Lý do huỷ' });
      if (!why) return;
      try { await cancelInvoice(id, why); m.close(); toast('Đã huỷ hoá đơn'); render(); } catch (err) { fail(err); }
    }
  });
}
async function cancelInvoice(id, why) {
  const h = G('HoaDon', id);
  const ops = [{ op: 'save', table: 'HoaDon', row: { id, trangThai: 'Huỷ', lyDoHuy: why } }];
  const don = R('DonThue').find(d => d.hoaDonId === id);
  if (don && don.trangThai !== 'Đã trả') ops.push({ op: 'save', table: 'DonThue', row: { id: don.id, trangThai: 'Huỷ', ghiChu: (don.ghiChu ? don.ghiChu + ' | ' : '') + 'Huỷ cùng HĐ: ' + why } });
  R('GoiKhach').filter(g => g.hoaDonId === id && pkgState(g).used === 0).forEach(g => ops.push({ op: 'remove', table: 'GoiKhach', id: g.id }));
  await batch(ops);
  if (h.daThu > 0) toast(`Khách đã trả ${money(h.daThu)} – nhớ ghi khoản hoàn tiền trong Thu chi nếu có hoàn`, 'warn');
}
function collectDebt(id) {
  const h = G('HoaDon', id);
  const f = [{ k: 'pt', l: 'Phương thức', type: 'select', opts: csv(S.set.phuongThuc) }, { k: 'soTien', l: 'Số tiền thu', type: 'money', def: h.conNo, req: true, af: true }];
  editModal({
    title: 'Thu nợ ' + esc(h.ma), size: 'sm', fields: f, onSave: async v => {
      const tt = (h.thanhToan || []).concat([{ pt: v.pt, soTien: v.soTien, ngay: today() }]);
      const hh = Object.assign({}, h, { thanhToan: tt });
      calcInvoice(hh, linesOf(id).map(l => ({ ...l })));
      await saveRow('HoaDon', { id, thanhToan: tt, daThu: hh.daThu, conNo: hh.conNo, trangThai: hh.trangThai }, 'giaoDo');
    }
  });
}
/* Một bill duy nhất cho mọi đơn. Có thuê đồ thì in kèm ngày lấy/trả, cọc, điều khoản và chỗ ký. */
function printInvoice(id) {
  const h = G('HoaDon', id); if (!h) return;
  const lines = linesOf(id), s = S.set, don = R('DonThue').find(d => d.hoaDonId === id), k = G('KhachHang', h.khachId) || {};
  const kn = k.ten || h.tenKhach || 'Khách lẻ', sdt = h.sdt || k.sdt;
  const tr = (a, b) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`;
  const giam = [['Giảm hạng thành viên', h.giamHang], ['Voucher ' + esc(h.voucherMa || ''), h.giamVoucher], ['Dùng điểm', h.giamDiem], ['Giảm giá', h.giamKhac]].filter(x => x[1]);
  const giayTo = don && don.giayToCoc && don.giayToCoc !== 'Không giữ giấy tờ' ? don.giayToCoc + (don.soGiayTo ? ' (số cuối ' + String(don.soGiayTo).slice(-4) + ')' : '') : '';
  const lineSub = l => { const it = l.loai === 'thue' && G('DoThue', l.refId); return [it && [it.ma, it.size && 'size ' + it.size, it.mau].filter(Boolean).join(' · '), l.sl > 1 && `${l.sl} × ${num(l.donGia)}`, l.giam && 'giảm ' + num(l.giam)].filter(Boolean).map(x => `<br><span class="muted">${esc(x)}</span>`).join(''); };
  printHTML(`<h1>${esc(s.tenTiem)}</h1><div class="c muted">${[s.diaChi, s.sdt && 'ĐT: ' + s.sdt].filter(Boolean).map(esc).join('<br>')}</div><div class="line"></div>
    <h2>HOÁ ĐƠN ${esc(h.ma)}</h2><div class="c muted">${dmy(h.ngay)} ${esc(h.gio)}</div>
    <div>Khách: <b>${esc(kn)}</b>${sdt ? ' – ' + esc(sdt) : ''}</div>
    ${don ? `<div>Lấy đồ: <b>${dmy(don.ngayLay)} ${esc(don.gioLay)}</b><br>Trả đồ: <b>${dmy(don.ngayTra)} ${esc(don.gioTra)}</b></div>` : ''}<div class="line"></div>
    <table>${lines.map(l => tr(esc(l.ten) + lineSub(l), num(l.thanhTien))).join('')}${giam.map(x => tr(x[0], '−' + num(x[1]))).join('')}${h.tip ? tr('Tip', num(h.tip)) : ''}</table>
    <div class="line"></div><table>${tr('<b>TỔNG TIỀN</b>', `<span class="big">${num((h.doanhThu || 0) + (h.tip || 0))}</span>`)}${(h.thanhToan || []).filter(p => p.soTien).map(p => tr(esc(p.pt), num(p.soTien))).join('')}${h.conNo ? tr('<b>Còn nợ</b>', `<b>${num(h.conNo)}</b>`) : ''}</table>
    ${don ? `<div class="line"></div><table>${tr('Tiền cọc (hoàn khi trả đồ)', `<b>${num(don.trangThai === 'Đã đặt' ? don.tienCoc : don.cocDaNhan)}</b>`)}${giayTo ? tr('Giữ giấy tờ', esc(giayTo)) : ''}</table>
      ${s.dieuKhoan ? `<pre class="muted">${esc(s.dieuKhoan)}</pre>` : ''}<div class="sign"><div><b>Khách thuê</b></div><div><b>Nhân viên</b></div></div>` : ''}
    <div class="line"></div><div class="c">${esc(s.loiCamOn)}</div>`);
}

/* ---------- Soạn hoá đơn ---------- */
function newInvoice() {
  return { id: uid(), ma: 'AUTO', ngay: today(), gio: nowHM(), khachId: '', tenKhach: '', sdt: '', lichHenId: '', apHang: 1, voucherMa: '', diemDung: 0, giamKhac: 0, tip: 0, tipThoId: '', thanhToan: [{ pt: csv(S.set.phuongThuc)[0] || 'Tiền mặt', soTien: 0 }], trangThai: 'Còn nợ', ghiChu: '', nguoiLap: S.user.ten, taoLuc: nowISO() };
}
function newDon(h, tu) {
  const a = tu || addDays(today(), 1);
  return { id: uid(), ma: 'AUTO', hoaDonId: h.id, khachId: h.khachId, tenKhach: h.tenKhach, sdt: h.sdt, ngayLay: a, gioLay: '09:00', ngayTra: addDays(a, 1), gioTra: '18:00', trangThai: 'Đã đặt', tienCoc: 0, giayToCoc: 'CCCD', cocDaNhan: 0, truCoc: 0, cocHoan: 0, phiTre: 0, phiHuHong: 0, traDo: null, ghiChu: '' };
}
function mkLine(E, loai, refId, ten, donGia, extra = {}) {
  const l = Object.assign({ id: uid(), hoaDonId: E.h.id, ngay: E.h.ngay, loai, refId, ten, sl: 1, donGia, giam: 0, thoId: '', phanTramCong: 0 }, extra);
  l.phanTramCong = lineCommission(l).pct;
  return l;
}

/**
 * opts: { id } sửa HĐ | { lichHenId } thanh toán từ lịch hẹn | { rental: true, doId, ngayLay, khachId } tạo đơn thuê
 */
function openInvoice(opts = {}) {
  if (!canEdit('hoadon') && !canEdit('donthue')) { toast('Bạn không có quyền tạo hoá đơn', 'err'); return; }
  const src = opts.id ? G('HoaDon', opts.id) : null;
  const E = { h: src ? JSON.parse(JSON.stringify(src)) : newInvoice(), lines: src ? linesOf(src.id).map(l => ({ ...l })) : [], removed: [], don: null, payAuto: !src, cocAuto: true, src };
  if (src) {
    E.h._oldDoanhThu = src.doanhThu;
    const d = R('DonThue').find(x => x.hoaDonId === src.id);
    if (d) { E.don = { ...d }; E.cocAuto = false; delete PH['cccd_' + d.id]; }
  }
  if (opts.khachId) setCust(E, opts.khachId);
  if (opts.lichHenId) {
    const lh = G('LichHen', opts.lichHenId);
    E.h.lichHenId = lh.id;
    if (lh.khachId) setCust(E, lh.khachId); else { E.h.tenKhach = lh.tenKhach; E.h.sdt = lh.sdt; }
    csv(lh.dichVuIds).forEach(sid => {
      const dv = G('DichVu', sid); if (!dv) return;
      const pk = lh.khachId && activePkgs(lh.khachId).find(g => g.dichVuId === sid);
      if (pk) E.lines.push(mkLine(E, 'dunggoi', pk.id, '(gói) ' + dv.ten, 0, { thoId: lh.thoId }));
      else E.lines.push(mkLine(E, 'dichvu', sid, dv.ten, dv.gia, { thoId: lh.thoId }));
    });
    E.lines.forEach(l => l.phanTramCong = lineCommission(l).pct);
    if (lh.phiDiLai) E.lines.push(mkLine(E, 'phi', '', 'Phí đi lại makeup tận nơi', lh.phiDiLai, { thoId: lh.thoId, phanTramCong: +S.set.congDiLai || 0 }));
    if (lh.tienCoc) { E.h.thanhToan = [{ pt: 'Cọc lịch hẹn', soTien: lh.tienCoc }, { pt: csv(S.set.phuongThuc)[0], soTien: 0 }]; }
  }
  if (opts.rental) {
    E.don = newDon(E.h, opts.ngayLay);
    if (opts.doId) addRentalItem(E, G('DoThue', opts.doId));
  }

  const isRentLocked = () => E.don && (E.don.trangThai === 'Đã trả' || E.don.trangThai === 'Huỷ');
  const m = modal({
    title: src ? `✎ Sửa hoá đơn ${esc(src.ma)}` : (opts.rental ? '👗 Tạo đơn thuê đồ' : '🧾 Tạo hoá đơn'), size: 'xl', cls: 'inv-modal',
    body: `<div class="inv"><div class="inv-l">
        <div class="grid g3"><div class="full" id="ivCust"></div>
</div>
        <label class="fld"><span>Thêm dịch vụ / sản phẩm / đồ cho thuê / gói</span><div class="row gap-s"><span class="grow ac-host"><input class="inp" id="ivAdd" placeholder="Gõ tên, mã đồ, size... Enter để thêm"></span><button class="btn" id="ivFee">＋ Phụ phí</button></div></label>
        <div id="ivRent"></div><div id="ivLines"></div>
      </div><div class="inv-r" id="ivTot"></div></div>`,
    foot: `<span class="muted" id="ivMsg"></span><span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn" id="ivSavePrint">Lưu & In</button><button class="btn pri" id="ivSave">${opts.rental || (src && R('DonThue').some(d => d.hoaDonId === src.id)) ? 'Lưu đơn' : 'Lưu hoá đơn'}</button>`
  });

  /* --- khách hàng --- */
  function drawCust() {
    const box = $('#ivCust', m), k = G('KhachHang', E.h.khachId);
    if (k) {
      const s = cstat(k.id), pk = activePkgs(k.id), pts = availPoints();
      box.innerHTML = `<div class="cust-chip">${avatar(k.ten, null)}<div class="grow"><b>${esc(k.ten)}</b> <span class="muted">${esc(k.sdt)}</span><div class="chips">${tierBadge(k.id)}<span class="chip">◆ ${num(pts)} điểm</span>${s.no ? `<span class="chip warn">Nợ cũ ${money(s.no - (src && src.khachId === k.id ? src.conNo : 0))}</span>` : ''}${pk.length ? `<span class="chip info">${pk.length} gói còn buổi</span>` : ''}${k.ngaySuKien && k.ngaySuKien >= today() ? `<span class="chip">💍 ${esc(k.loaiSuKien || 'Sự kiện')} ${dmy(k.ngaySuKien)}</span>` : ''}</div></div><button class="icon-btn" id="ivCustX" title="Bỏ chọn">×</button></div>`;
      $('#ivCustX', m).onclick = () => { E.h.khachId = ''; E.h.diemDung = 0; drawCust(); recalc(); };
    } else {
      box.innerHTML = `<label class="fld"><span>Khách hàng</span><div class="row gap-s"><span class="grow ac-host"><input class="inp" id="ivKh" placeholder="Tìm tên / số điện thoại khách..."></span><button class="btn" id="ivKhNew" title="Thêm khách mới">＋ Khách mới</button></div></label>
        <details class="more" ${E.h.tenKhach || E.h.sdt ? 'open' : ''}><summary>Khách lẻ, không lưu hồ sơ</summary><div class="grid g2"><label class="fld"><span>Tên</span><input class="inp" id="ivTen" value="${esc(E.h.tenKhach)}"></label><label class="fld"><span>Số điện thoại</span><input class="inp" id="ivSdt" inputmode="tel" value="${esc(E.h.sdt)}"></label></div></details>`;
      attachAC($('#ivKh', m), q => searchCust(q), it => { setCust(E, it.id); drawCust(); drawLines(); recalc(); });
      $('#ivKhNew', m).onclick = () => quickCustomer($('#ivKh', m).value, k2 => { setCust(E, k2.id); drawCust(); recalc(); });
      $('#ivTen', m).oninput = e => E.h.tenKhach = e.target.value;
      $('#ivSdt', m).oninput = e => E.h.sdt = e.target.value;
    }
  }
  function availPoints() {
    if (!E.h.khachId) return 0;
    let p = cstat(E.h.khachId).diem;
    if (src && src.khachId === E.h.khachId) p += (src.diemDung || 0) - (src.diemCong || 0);
    return Math.max(0, p);
  }

  /* --- tìm món để thêm --- */
  function searchItems(q) {
    const n = norm(q), out = [];
    const hit = s => !n || norm(s).includes(n);
    if (E.h.khachId) activePkgs(E.h.khachId).forEach(g => { const s = pkgState(g); if (hit(g.ten + ' gói')) out.push({ id: g.id, kind: 'dunggoi', html: `<b>Dùng gói: ${esc(g.ten)}</b> <small>còn ${s.con}/${g.tongBuoi} buổi · HSD ${dmy(g.hanDung)}</small>` }); });
    R('DichVu').filter(d => d.trangThai !== 'Ngừng' && hit(d.ten + ' ' + d.nhom)).forEach(d => out.push({ id: d.id, kind: 'dichvu', html: `<b>${esc(d.ten)}</b> <small>${esc(d.nhom)} · ${money(d.gia)} · ${d.thoiLuong}′</small>` }));
    if (n) {
      const dd = E.don || newDon(E.h);
      R('DoThue').filter(d => !['Mất', 'Ngừng cho thuê'].includes(d.trangThai) && hit(d.ma + ' ' + d.ten + ' ' + d.loai + ' size ' + d.size + ' ' + d.mau)).slice(0, 20).forEach(d => {
        const av = itemAvailability(d, dd.ngayLay, dd.ngayTra, E.don && E.don.id);
        out.push({ id: d.id, kind: 'thue', html: `${itemThumb(d, 'sm')} <b>${esc(d.ma)} · ${esc(d.ten)}</b> <small>${esc(d.loai)} · size ${esc(d.size)} · ${esc(d.mau)} · ${money(d.giaThue)}</small> ${av.ok ? (av.warn ? `<span class="badge o">${esc(av.warn)}</span>` : '<span class="badge g">Trống lịch</span>') : `<span class="badge r">${esc(av.why)}</span>`}` });
      });
      R('SanPham').filter(p => p.loai === 'Bán lẻ' && p.trangThai !== 'Ngừng' && hit(p.ma + ' ' + p.ten)).forEach(p => out.push({ id: p.id, kind: 'sanpham', html: `<b>${esc(p.ten)}</b> <small>Sản phẩm · ${money(p.giaBan)} · tồn ${num((stockOf()[p.id] || {}).ton)}</small>` }));
    }
    R('Goi').filter(g => g.trangThai !== 'Ngừng' && hit(g.ten + ' gói')).forEach(g => out.push({ id: g.id, kind: 'goi', html: `<b>Bán gói: ${esc(g.ten)}</b> <small>${g.soBuoi} buổi · ${money(g.gia)}</small>` }));
    return out;
  }
  attachAC($('#ivAdd', m), searchItems, it => {
    if (it.kind === 'thue') { if (isRentLocked()) return toast('Đơn thuê đã kết thúc, không thêm đồ được', 'err'); if (!E.don) E.don = newDon(E.h); addRentalItem(E, G('DoThue', it.id)); drawRent(); }
    else if (it.kind === 'dichvu') { const d = G('DichVu', it.id); E.lines.push(mkLine(E, 'dichvu', d.id, d.ten, d.gia)); }
    else if (it.kind === 'sanpham') { const p = G('SanPham', it.id); E.lines.push(mkLine(E, 'sanpham', p.id, p.ten, p.giaBan)); }
    else if (it.kind === 'goi') { const g = G('Goi', it.id); E.lines.push(mkLine(E, 'goi', g.id, 'Gói ' + g.ten, g.gia)); }
    else if (it.kind === 'dunggoi') { const g = G('GoiKhach', it.id); E.lines.push(mkLine(E, 'dunggoi', g.id, '(gói) ' + g.ten, 0)); }
    drawLines(); recalc();
  });
  $('#ivFee', m).onclick = () => { E.lines.push(mkLine(E, 'phi', '', 'Phụ phí', 0)); drawLines(); recalc(); const ins = $$('[data-lf="ten"]', m); if (ins.length) ins[ins.length - 1].select(); };
  const bindDate = () => { $('#ivNgay', m).onchange = e => { E.h.ngay = e.target.value; E.lines.forEach(l => l.ngay = E.h.ngay); };
  $('#ivGio', m).onchange = e => E.h.gio = e.target.value; };

  /* --- phần thuê đồ --- */
  function drawRent() {
    const box = $('#ivRent', m);
    if (!E.don || !E.lines.some(l => l.loai === 'thue')) { box.innerHTML = ''; return; }
    const d = E.don, lock = isRentLocked(), gave = d.trangThai !== 'Đã đặt';
    if (!d.soGiayTo && E.h.khachId) d.soGiayTo = (G('KhachHang', E.h.khachId) || {}).cccd || '';
    box.innerHTML = `<div class="rent-box"><div class="rent-h">👗 Thuê đồ ${d.ma !== 'AUTO' ? `<b>${esc(d.ma)}</b>` : ''} ${badge(rentalOf(d))}<span class="sp"></span><small class="muted">${rentDays(d)} ngày</small></div>
      <div class="grid g4">
        <label class="fld"><span>Ngày lấy</span><input type="date" class="inp" data-rf="ngayLay" value="${d.ngayLay}" ${gave || lock ? 'disabled' : ''}></label>
        <label class="fld"><span>Giờ lấy</span><input type="time" class="inp" data-rf="gioLay" value="${d.gioLay}" ${lock ? 'disabled' : ''}></label>
        <label class="fld"><span>Ngày trả</span><input type="date" class="inp" data-rf="ngayTra" value="${d.ngayTra}" ${lock ? 'disabled' : ''}></label>
        <label class="fld"><span>Giờ trả</span><input type="time" class="inp" data-rf="gioTra" value="${d.gioTra}" ${lock ? 'disabled' : ''}></label>
        <label class="fld"><span>Tiền cọc thế chân</span><input class="inp money" data-rf="tienCoc" value="${num(d.tienCoc)}" ${gave || lock ? 'disabled' : ''}></label>
        <label class="fld"><span>Giấy tờ giữ lại</span><input class="inp" data-rf="giayToCoc" value="${esc(d.giayToCoc)}" list="dlGT" ${lock ? 'disabled' : ''}><datalist id="dlGT"><option value="CCCD"><option value="Bằng lái xe"><option value="Không giữ giấy tờ"></datalist></label>
        <label class="fld full"><span>Số CCCD / giấy tờ</span><input class="inp" data-rf="soGiayTo" inputmode="numeric" placeholder="VD: 079301001234" value="${esc(d.soGiayTo || '')}" ${lock ? 'disabled' : ''}></label>
        <div class="fld full"><span>Ảnh CCCD mặt trước & sau</span>${cccdStrip(d, { edit: !lock })}</div>
      </div></div>`;
    $$('[data-rf]', box).forEach(inp => inp.onchange = () => {
      const k = inp.dataset.rf;
      d[k] = k === 'tienCoc' ? parseMoney(inp.value) : inp.value;
      if (k === 'tienCoc') E.cocAuto = false;
      if (k === 'ngayLay' && d.ngayTra < d.ngayLay) d.ngayTra = d.ngayLay;
      if (k === 'ngayTra' && d.ngayTra < d.ngayLay) { d.ngayTra = d.ngayLay; toast('Ngày trả phải sau ngày lấy', 'err'); }
      if (k === 'ngayLay' || k === 'ngayTra') { repriceRental(E); drawRent(); drawLines(); recalc(); }
    });
  }

  /* --- các dòng --- */
  function drawLines() {
    const box = $('#ivLines', m);
    if (!E.lines.length) { box.innerHTML = `<div class="empty-lines">Chưa có dịch vụ nào. Tìm và thêm ở ô phía trên.</div>`; return; }
    const staff = staffList();
    box.innerHTML = E.lines.map((l, i) => {
      const it = l.loai === 'thue' ? G('DoThue', l.refId) : null;
      const av = it && E.don && !isRentLocked() ? itemAvailability(it, E.don.ngayLay, E.don.ngayTra, E.don.id) : null;
      const locked = l.loai === 'thue' && isRentLocked();
      return `<div class="line-it ${l.loai}" data-li="${i}">
        <div class="li-top">${l.loai === 'phi' ? `<input class="inp sm grow" data-lf="ten" value="${esc(l.ten)}">` : `${it ? itemThumb(it, 'sm') : ''}<div class="grow"><b>${esc(l.ten)}</b> <small class="muted">${LOAI_LINE[l.loai]}${it ? ` · ${esc(it.ma)} · size ${esc(it.size)} · ${esc(it.mau)}` : ''}</small>${av ? (av.ok ? (av.warn ? ` <span class="badge o">${esc(av.warn)}</span>` : '') : ` <span class="badge r">⚠ ${esc(av.why)}</span>`) : ''}</div>`}
          <b class="lt" data-lt="${i}">${money(l.thanhTien)}</b>${locked ? '' : `<button class="icon-btn" data-ldel="${i}" title="Bỏ">✕</button>`}</div>
        <div class="li-f">
          ${l.loai === 'thue' ? '' : `<label>SL<input class="inp sm" type="number" min="1" data-lf="sl" value="${l.sl}" ${locked ? 'disabled' : ''}></label>`}
          <label>Đơn giá<input class="inp sm money" data-lf="donGia" value="${num(l.donGia)}" ${l.loai === 'dunggoi' || locked ? 'disabled' : ''}></label>
          <label>Giảm<input class="inp sm money" data-lf="giam" value="${num(l.giam)}" ${locked ? 'disabled' : ''}></label>
          ${(() => { const tv = l.loai === 'thue' || l.loai === 'sanpham';
            const tho = `<label class="w">${tv ? 'Người tư vấn' : 'Thợ'}<select class="inp sm" data-lf="thoId"><option value="">—</option>${optHTML(staff.map(n => [n.id, n.ten]), l.thoId)}</select></label>`;
            const pc = `<label>% công<input class="inp sm" type="number" data-lf="phanTramCong" value="${l.phanTramCong || 0}"></label>`;
            return (tv ? '' : tho) + `<details class="more w"><summary>${tv ? 'Người tư vấn, hoa hồng' : 'Tiền công thợ'}</summary><div class="li-x">${tv ? tho : ''}${pc}</div></details>`; })()}
        </div></div>`;
    }).join('');
    $$('[data-lf]', box).forEach(inp => {
      const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(ev, () => {
        const i = +inp.closest('[data-li]').dataset.li, l = E.lines[i], k = inp.dataset.lf;
        if (k === 'ten') l.ten = inp.value;
        else if (k === 'thoId') { l.thoId = inp.value; l.phanTramCong = lineCommission(l).pct; const pc = inp.closest('.li-f').querySelector('[data-lf=phanTramCong]'); pc.value = l.phanTramCong; }
        else if (k === 'donGia' || k === 'giam') l[k] = parseMoney(inp.value);
        else l[k] = +inp.value || 0;
        if (k === 'ten' && /đi lại|tận nơi/i.test(l.ten) && l.thoId) { l.phanTramCong = lineCommission(l).pct; }
        recalc();
      });
    });
    $$('[data-ldel]', box).forEach(b => b.onclick = () => {
      const l = E.lines.splice(+b.dataset.ldel, 1)[0];
      if (src && linesOf(src.id).some(x => x.id === l.id)) E.removed.push(l.id);
      if (l.loai === 'thue') { if (E.cocAuto && E.don) E.don.tienCoc = sum(E.lines.filter(x => x.loai === 'thue'), x => (G('DoThue', x.refId) || {}).tienCoc); drawRent(); }
      drawLines(); recalc();
    });
  }

  /* --- tổng tiền & thanh toán --- */
  const methods = () => [...new Set(csv(S.set.phuongThuc).concat(['Cọc lịch hẹn', 'Trừ cọc']))];
  $('#ivTot', m).innerHTML = `
    <div class="kv em big-l"><span>Tổng tiền</span><b id="tCan" class="pri-t"></b></div>
    <div id="tGiam" class="tgiam"></div>
    <div id="tPays"></div>
    <div class="kv" id="tNoR"><span>Còn nợ</span><b id="tNo"></b></div>
    <button class="btn sm ghost" id="tAddPay">＋ Chia nhiều cách trả</button>
    <details class="more" ${E.h.voucherMa || E.h.diemDung || E.h.giamKhac || E.h.tip ? 'open' : ''}><summary>Giảm giá, điểm, tip</summary>
    <div class="kv"><label class="chk"><input type="checkbox" id="tApHang" ${E.h.apHang ? 'checked' : ''}> Giảm theo hạng <small id="tHangL" class="muted"></small></label></div>
    <div class="kv"><span>Giảm khác</span><input class="inp sm w-120 money" id="tGK" value="${num(E.h.giamKhac)}"></div>
    <div class="kv"><span>Mã voucher</span><input class="inp sm w-120 up" id="tVc" value="${esc(E.h.voucherMa)}"></div><small id="tVcMsg" class="vmsg"></small>
    <div class="kv"><span>Dùng điểm <small class="muted" id="tDiemMax"></small></span><input class="inp sm w-120" type="number" min="0" id="tDiem" value="${E.h.diemDung || 0}"></div>
    <div class="kv"><span>Tip cho thợ</span><input class="inp sm w-120 money" id="tTip" value="${num(E.h.tip)}"></div>
    <div class="kv" id="tTipR"><span>Thợ nhận tip</span><select class="inp sm" id="tTipTho"><option value="">— chọn thợ —</option>${optHTML(staffList().map(n => [n.id, n.ten]), E.h.tipThoId)}</select></div></details>
    <details class="more" ${E.h.ghiChu ? 'open' : ''}><summary>Ghi chú, ngày giờ hoá đơn</summary>
    <label class="fld"><span>Ghi chú</span><textarea class="inp" rows="2" id="tNote">${esc(E.h.ghiChu)}</textarea></label>
    <div class="grid g2 mt-s"><label class="fld"><span>Ngày hoá đơn</span><input type="date" class="inp" id="ivNgay" value="${E.h.ngay}"></label>
      <label class="fld"><span>Giờ</span><input type="time" class="inp" id="ivGio" value="${E.h.gio}"></label></div></details>`;
  bindDate();
  function drawPays() {
    $('#tPays', m).innerHTML = (E.h.thanhToan || []).map((p, i) => `<div class="pay-row"><select class="inp sm" data-pm="${i}">${optHTML(methods(), p.pt)}</select><input class="inp sm money" data-pv="${i}" value="${num(p.soTien)}"><button class="icon-btn" data-pd="${i}">×</button></div>`).join('');
    $$('[data-pm]', m).forEach(s => s.onchange = () => { E.h.thanhToan[+s.dataset.pm].pt = s.value; });
    $$('[data-pv]', m).forEach(s => s.oninput = () => { E.h.thanhToan[+s.dataset.pv].soTien = parseMoney(s.value); E.payAuto = false; recalc(); });
    $$('[data-pd]', m).forEach(b => b.onclick = () => { E.h.thanhToan.splice(+b.dataset.pd, 1); E.payAuto = false; drawPays(); recalc(); });
  }
  $('#tAddPay', m).onclick = () => { E.payAuto = false; E.h.thanhToan.push({ pt: methods()[1] || 'Chuyển khoản', soTien: Math.max(0, E.h.conNo || 0) }); drawPays(); recalc(); };
  $('#tApHang', m).onchange = e => { E.h.apHang = e.target.checked ? 1 : 0; recalc(); };
  $('#tVc', m).oninput = e => { E.h.voucherMa = e.target.value.trim().toUpperCase(); recalc(); };
  $('#tDiem', m).oninput = e => { E.h.diemDung = Math.max(0, Math.min(+e.target.value || 0, availPoints())); recalc(); };
  $('#tGK', m).oninput = e => { E.h.giamKhac = parseMoney(e.target.value); recalc(); };
  $('#tTip', m).oninput = e => { E.h.tip = parseMoney(e.target.value); if (!E.h.tipThoId) { const th = E.lines.find(l => l.thoId); if (th) { E.h.tipThoId = th.thoId; $('#tTipTho', m).value = th.thoId; } } recalc(); };
  $('#tTipTho', m).onchange = e => E.h.tipThoId = e.target.value;
  $('#tNote', m).oninput = e => E.h.ghiChu = e.target.value;

  function recalc() {
    const h = E.h;
    if (E.payAuto && h.thanhToan.length) {
      calcInvoice(h, E.lines);
      const other = sum(h.thanhToan.slice(0, -1), 'soTien');
      h.thanhToan[h.thanhToan.length - 1].soTien = Math.max(0, h.doanhThu + (h.tip || 0) - other);
      const last = $(`[data-pv="${h.thanhToan.length - 1}"]`, m); if (last) last.value = num(h.thanhToan[h.thanhToan.length - 1].soTien);
    }
    calcInvoice(h, E.lines);
    const tier = h.khachId ? tierOf(cstat(h.khachId).tongChi - (h._oldDoanhThu || 0)) : null;
    const gg = [[tier ? 'hạng ' + tier.ten : 'hạng', h.giamHang], ['voucher', h.giamVoucher], ['điểm', h.giamDiem], ['khác', h.giamKhac]].filter(x => x[1]);
    $('#tGiam', m).textContent = gg.length ? 'Đã giảm ' + gg.map(x => money(x[1]) + ' (' + x[0] + ')').join(', ') : '';
    $('#tHangL', m).textContent = tier ? `(${tier.giam}% hạng ${tier.ten})` : '(chưa chọn khách)';
    $('#tVcMsg', m).textContent = h.voucherMa ? (h._voucherErr || ('✓ Giảm ' + money(h.giamVoucher))) : '';
    $('#tVcMsg', m).className = 'vmsg ' + (h._voucherErr ? 'err' : 'ok');
    $('#tDiemMax', m).textContent = h.khachId ? `(còn ${num(availPoints())} · 1 điểm = ${num(S.set.giaTriDiem)}₫)` : '';
    $('#tCan', m).textContent = money(h.doanhThu + (h.tip || 0));
    $('#tNoR', m).hidden = !h.conNo; $('#tTipR', m).hidden = !h.tip;
    $('#tNo', m).innerHTML = h.conNo ? `<span class="warn-t">${money(h.conNo)}</span>` : '–';
    E.lines.forEach((l, i) => { const el = $(`[data-lt="${i}"]`, m); if (el) el.textContent = money(l.thanhTien); });
    $('#ivMsg', m).textContent = h.diemCong ? `Khách được cộng ${num(h.diemCong)} điểm` : '';
  }

  drawCust(); drawRent(); drawLines(); drawPays(); recalc();
  if (innerWidth > 820) setTimeout(() => (E.h.khachId || src ? $('#ivAdd', m) : ($('#ivKh', m) || $('#ivAdd', m))).focus(), 50);

  const doSave = async (andPrint) => {
    try {
      await phIdle();
      const id = await saveInvoice(E);
      if (!id) return;
      m.close(); toast('Đã lưu hoá đơn'); render();
      if (andPrint) printInvoice(id);
    } catch (e) { fail(e); }
  };
  $('#ivSave', m).onclick = () => doSave(false);
  $('#ivSavePrint', m).onclick = () => doSave(true);
}
function rentDays(d) { return Math.max(1, diffDays(d.ngayLay, d.ngayTra)); }
function addRentalItem(E, it) {
  if (!it) return;
  if (E.lines.some(l => l.loai === 'thue' && l.refId === it.id)) { toast('Món này đã có trong đơn', 'warn'); return; }
  const l = mkLine(E, 'thue', it.id, it.ten, rentalPrice(it, rentDays(E.don)));
  E.lines.push(l);
  if (E.cocAuto) E.don.tienCoc = sum(E.lines.filter(x => x.loai === 'thue'), x => (G('DoThue', x.refId) || {}).tienCoc);
}
function repriceRental(E) {
  E.lines.filter(l => l.loai === 'thue').forEach(l => { const it = G('DoThue', l.refId); if (it) l.donGia = rentalPrice(it, rentDays(E.don)); });
}
function setCust(E, id) {
  const k = G('KhachHang', id); if (!k) return;
  E.h.khachId = k.id; E.h.tenKhach = k.ten; E.h.sdt = k.sdt;
  if (E.don) { E.don.khachId = k.id; E.don.tenKhach = k.ten; E.don.sdt = k.sdt; }
}
function searchCust(q) {
  const n = norm(q);
  return R('KhachHang').filter(k => !n || norm(k.ten + ' ' + k.sdt + ' ' + k.ma).includes(n)).slice(0, 12)
    .map(k => ({ id: k.id, label: k.ten, html: `<b>${esc(k.ten)}</b> <small>${esc(k.sdt)} · ${esc(tierOf(cstat(k.id).tongChi).ten)}</small>` }));
}

async function saveInvoice(E) {
  const h = E.h, lines = E.lines;
  if (!lines.length) { toast('Hoá đơn chưa có dịch vụ / sản phẩm nào', 'err'); return null; }
  if (!h.khachId && lines.some(l => l.loai === 'goi')) { toast('Bán gói cần chọn khách hàng', 'err'); return null; }
  const rentLines = lines.filter(l => l.loai === 'thue');
  if (rentLines.length && !h.khachId && !h.tenKhach) { toast('Thuê đồ cần thông tin khách (chọn khách hoặc nhập tên khách lẻ)', 'err'); return null; }
  if (h.voucherMa && h._voucherErr) { toast('Voucher: ' + h._voucherErr, 'err'); return null; }
  if (rentLines.length && E.don && !['Đã trả', 'Huỷ'].includes(E.don.trangThai)) {
    const bad = rentLines.map(l => ({ l, av: itemAvailability(G('DoThue', l.refId) || {}, E.don.ngayLay, E.don.ngayTra, E.don.id) })).filter(x => !x.av.ok);
    if (bad.length && !await confirmBox('Có món bị trùng lịch:<br>' + bad.map(x => `• <b>${esc(x.l.ten)}</b>: ${esc(x.av.why)}`).join('<br>') + '<br><br>Vẫn lưu?', { danger: true, ok: 'Vẫn lưu' })) return null;
  }
  calcInvoice(h, lines);
  if (h.thanhToan) h.thanhToan = h.thanhToan.filter(p => p.soTien > 0);
  calcInvoice(h, lines);
  const isNew = !E.src;
  const hRow = Object.assign({}, h); delete hRow._oldDoanhThu; delete hRow._voucherErr;
  const ops = [{ op: 'save', table: 'HoaDon', row: hRow }];
  lines.forEach(l => { l.hoaDonId = h.id; l.ngay = h.ngay; ops.push({ op: 'save', table: 'HoaDonCT', row: l }); });
  E.removed.forEach(id => ops.push({ op: 'remove', table: 'HoaDonCT', id }));
  // gói khách mua
  lines.filter(l => l.loai === 'goi').forEach(l => {
    const g = G('Goi', l.refId); if (!g) return;
    for (let i = 0; i < (l.sl || 1); i++) {
      const gid = 'gk' + l.id + i;
      if (G('GoiKhach', gid)) continue;
      ops.push({ op: 'save', table: 'GoiKhach', row: { id: gid, khachId: h.khachId, goiId: g.id, ten: g.ten, dichVuId: g.dichVuId, tongBuoi: g.soBuoi, daDungNgoai: 0, ngayMua: h.ngay, hanDung: g.hanDung ? addDays(h.ngay, g.hanDung) : '', giaMua: Math.round(l.thanhTien / (l.sl || 1)), hoaDonId: h.id } });
    }
  });
  // đơn thuê
  if (E.don) {
    if (rentLines.length) {
      Object.assign(E.don, { hoaDonId: h.id, khachId: h.khachId, tenKhach: h.khachId ? custName(h.khachId) : h.tenKhach, sdt: h.khachId ? (G('KhachHang', h.khachId) || {}).sdt : h.sdt });
      E.don.anh = withCccd(E.don.anh, E.don);
      ops.push({ op: 'save', table: 'DonThue', row: E.don });
      ops.push(...cccdToCustomer(h.khachId, E.don.soGiayTo));
    } else if (E.src && R('DonThue').some(d => d.id === E.don.id) && E.don.trangThai === 'Đã đặt') {
      ops.push({ op: 'save', table: 'DonThue', row: { id: E.don.id, trangThai: 'Huỷ', ghiChu: 'Đã bỏ hết đồ khỏi hoá đơn' } });
    }
  }
  if (isNew && h.lichHenId) ops.push({ op: 'save', table: 'LichHen', row: { id: h.lichHenId, hoaDonId: h.id, trangThai: 'Hoàn thành' } });
  const res = await batch(ops);
  const saved = res.saved.find(x => x.table === 'HoaDon').row;
  if (!isNew && E.src.ngay < today()) toast('Đã ghi nhật ký sửa hoá đơn ngày cũ', 'warn');
  return saved.id;
}

/* ---------- Thêm khách nhanh ---------- */
function quickCustomer(text, cb) {
  const isPhone = /^[\d\s+]+$/.test(text || '');
  editModal({
    title: '＋ Khách hàng mới', size: 'sm',
    fields: [{ k: 'ten', l: 'Họ tên', req: true, def: isPhone ? '' : text, af: true }, { k: 'sdt', l: 'Số điện thoại', def: isPhone ? text : '' }, { k: 'ngaySinh', l: 'Ngày sinh', type: 'date' }, { k: 'nguon', l: 'Biết tiệm qua', type: 'select', blank: '—', opts: csv(S.set.nguonKhach) }],
    onSave: async v => {
      if (v.sdt && R('KhachHang').some(k => k.sdt && k.sdt.replace(/\D/g, '') === v.sdt.replace(/\D/g, ''))) throw new Error('Số điện thoại đã có trong danh sách khách');
      const k = await saveRow('KhachHang', Object.assign(v, { id: uid(), ma: 'AUTO', ngayTao: today() }));
      cb(k);
    }
  });
}
