/* ===== Đơn thuê đồ: giao đồ, nhận trả, tiền cọc, phí trễ / hư hỏng ===== */
PAGES.donthue = {
  title: 'Đơn thuê đồ',
  sub: () => 'Lịch giao – nhận đồ, tiền cọc thế chân, trễ hạn và hư hỏng',
  render() {
    const all = R('DonThue');
    const td = today();
    const cnt = s => all.filter(d => rentalOf(d) === s).length;
    const tab = curTab('dtT', 'run');
    const filt = {
      run: d => ['Đã đặt', 'Đang thuê'].includes(d.trangThai),
      giao: d => d.trangThai === 'Đã đặt', dang: d => rentalOf(d) === 'Đang thuê', qua: d => rentalOf(d) === 'Quá hạn',
      tra: d => d.trangThai === 'Đã trả', huy: d => d.trangThai === 'Huỷ', all: () => true
    }[tab];
    const rows = all.filter(filt).sort((a, b) => tab === 'tra' || tab === 'all' || tab === 'huy' ? b.ngayLay.localeCompare(a.ngayLay) : (a.trangThai === 'Đã đặt' ? a.ngayLay : a.ngayTra).localeCompare(b.trangThai === 'Đã đặt' ? b.ngayLay : b.ngayTra));
    const held = all.filter(d => d.trangThai === 'Đang thuê');
    return `<div class="kpis">
      ${kpi('Giao đồ hôm nay', num(all.filter(d => d.trangThai === 'Đã đặt' && d.ngayLay === td).length), 'Ngày mai: ' + all.filter(d => d.trangThai === 'Đã đặt' && d.ngayLay === addDays(td, 1)).length + ' đơn', 'k1', 'donthue')}
      ${kpi('Nhận lại hôm nay', num(all.filter(d => d.trangThai === 'Đang thuê' && d.ngayTra === td).length), 'Đang cho thuê: ' + held.length + ' đơn', 'k2', 'dothue')}
      ${kpi('Quá hạn chưa trả', num(cnt('Quá hạn')), cnt('Quá hạn') ? '<span class="down">Cần liên hệ khách</span>' : 'Không có', 'k4', 'lichhen')}
      ${kpi('Cọc đang giữ', money(sum(held, 'cocDaNhan')), held.filter(d => d.giayToCoc && d.giayToCoc !== 'Không giữ giấy tờ').length + ' bộ giấy tờ', 'k3', 'thuchi')}
    </div>
    ${tabs('dtT', [['run', 'Đang xử lý', all.filter(d => ['Đã đặt', 'Đang thuê'].includes(d.trangThai)).length], ['giao', 'Chờ giao', cnt('Đã đặt')], ['dang', 'Đang thuê', cnt('Đang thuê')], ['qua', 'Quá hạn', cnt('Quá hạn')], ['tra', 'Đã trả'], ['huy', 'Huỷ'], ['all', 'Tất cả']], 'run')}
    ${table({
      id: 'dt' + tab, rows, pageSize: 15, exportName: 'DonThue', onRow: id => viewRental(id),
      tools: canEdit('donthue') ? `<button class="btn pri sm" data-act="newRental">＋ ${t('Tạo đơn thuê')}</button>` : '',
      rowCls: d => rentalOf(d) === 'Quá hạn' ? 'late' : d.trangThai === 'Huỷ' ? 'cancel' : '',
      cols: [
        { k: 'ma', l: 'Mã đơn', r: d => `<b>${esc(d.ma)}</b>` },
        { k: 'tenKhach', l: 'Khách', v: d => custName(d.khachId) || d.tenKhach, r: d => `<b>${esc(custName(d.khachId) || d.tenKhach)}</b><br><small class="muted">${esc(d.sdt || '')}</small>` },
        { k: 'do', l: 'Đồ thuê', v: d => itemsOfDon(d).map(l => l.ten).join(', '), r: d => `<span class="clip">${itemsOfDon(d).map(l => { const it = G('DoThue', l.refId); return `<span class="tag">${esc(it ? it.ma : '')}</span> ${esc(l.ten)}`; }).join('<br>')}</span>` },
        { k: 'ngayLay', l: 'Ngày lấy', r: d => `${dmy(d.ngayLay)} <small class="muted">${esc(d.gioLay)}</small>${d.trangThai === 'Đã đặt' && d.ngayLay === td ? ' <span class="badge o">Hôm nay</span>' : ''}`, x: d => dmy(d.ngayLay) },
        { k: 'ngayTra', l: 'Ngày trả', r: d => `${dmy(d.ngayTra)} <small class="muted">${esc(d.gioTra)}</small>${rentalOf(d) === 'Quá hạn' ? ` <span class="badge r">trễ ${diffDays(d.ngayTra, td)} ngày</span>` : ''}${d.ngayTraThucTe ? `<br><small class="muted">thực tế ${dmy(d.ngayTraThucTe)}</small>` : ''}`, x: d => dmy(d.ngayTra) },
        { k: 'tienThue', l: 'Tiền thuê', a: 'r', f: 'money', v: d => (G('HoaDon', d.hoaDonId) || {}).doanhThu || 0, sum: true },
        { k: 'conNo', l: 'Khách còn nợ', a: 'r', f: 'money', zero: '–', v: d => (G('HoaDon', d.hoaDonId) || {}).conNo || 0, sum: true },
        { k: 'tienCoc', l: 'Cọc', a: 'r', v: d => d.tienCoc, r: d => `${money(d.tienCoc)}${d.giayToCoc ? `<br><small class="muted">${esc(d.giayToCoc)}</small>` : ''}`, x: d => d.tienCoc },
        { k: 'trangThai', l: 'Trạng thái', v: d => rentalOf(d), r: d => badge(rentalOf(d)) },
        { k: 'act', l: '', sort: false, x: false, r: d => !canEdit('donthue') ? '' : d.trangThai === 'Đã đặt' ? `<button class="btn sm pri" data-act="giaoDo" data-id="${d.id}">${t('Giao đồ')}</button>` : d.trangThai === 'Đang thuê' ? `<button class="btn sm pri" data-act="nhanDo" data-id="${d.id}">${t('Nhận trả đồ')}</button>` : '' }
      ]
    })}`;
  }
};
ACT.newRental = () => openInvoice({ rental: true });
ACT.giaoDo = el => handOver(el.dataset.id);
ACT.nhanDo = el => receiveReturn(el.dataset.id);
ACT.openRental = el => { $$('.modal-wrap').forEach(w => w.close()); viewRental(el.dataset.id); };

function viewRental(id) {
  const d = G('DonThue', id); if (!d) return;
  const h = G('HoaDon', d.hoaDonId) || {}, lines = itemsOfDon(d), st = rentalOf(d);
  const tra = d.traDo || [];
  const m = modal({
    title: `👗 Đơn thuê ${esc(d.ma)}`, size: 'md',
    body: `<div class="inv-head"><div class="row gap">${avatar(custName(d.khachId) || d.tenKhach, null, 'lg')}<div><b>${esc(custName(d.khachId) || d.tenKhach)}</b><div class="muted">${esc(d.sdt || '')}${d.khachId ? ' · ' + tierBadge(d.khachId) : ''}</div></div></div><div class="r">${badge(st)}<div class="muted">HĐ <a href="#" data-x="inv">${esc(h.ma || '')}</a></div></div></div>
      <div class="timeline-mini">
        <div class="${d.trangThai !== 'Huỷ' ? 'ok' : ''}"><b>Đặt</b><small>${dmy(h.ngay)}</small></div>
        <div class="${['Đang thuê', 'Đã trả'].includes(d.trangThai) ? 'ok' : ''}"><b>Lấy đồ</b><small>${dmy(d.ngayGiao || d.ngayLay)} ${esc(d.gioLay)}</small></div>
        <div class="${d.trangThai === 'Đã trả' ? 'ok' : st === 'Quá hạn' ? 'bad' : ''}"><b>Trả đồ</b><small>${dmy(d.ngayTraThucTe || d.ngayTra)} ${esc(d.gioTra)}</small></div>
      </div>
      <div class="sec-t">Đồ thuê (${lines.length})</div>
      ${lines.map(l => { const it = G('DoThue', l.refId) || {}; const r = tra.find(x => x.doId === l.refId); return `<div class="kv"><span class="row gap-s">${itemThumb(it, 'sm')}<span><b>${esc(it.ma || '')}</b> ${esc(l.ten)}<br><small class="muted">${esc(it.loai || '')} · size ${esc(it.size || '')} · ${esc(it.mau || '')}${r ? ` · trả: <b>${esc(r.tinhTrang)}</b>${r.phi ? ' – phí ' + money(r.phi) : ''}` : ''}</small></span></span><b>${money(l.thanhTien)}</b></div>`; }).join('')}
      <div class="sec-t">🪪 Giấy tờ khách</div>
      <div class="kv"><span>Giữ lại</span><b>${esc(d.giayToCoc || '–')}${d.soGiayTo ? ' · số ' + esc(d.soGiayTo) : ''}</b></div>
      ${photoStrip('cccdv_' + d.id, photosOf(d, 'cccd'), { edit: false, empty: 'Chưa chụp CCCD' })}
      <div class="sec-t row">📷 Ảnh tình trạng đồ – trước & sau<span class="sp"></span>${canEdit('donthue') && d.trangThai !== 'Huỷ' ? `<button class="btn sm" data-x="photos">Chụp / thêm ảnh</button>` : ''}</div>
      ${beforeAfter(d)}
      <div class="sec-t">Tiền</div>
      <div class="kv"><span>Tiền thuê (HĐ)</span><b>${money(h.doanhThu)}</b></div>
      <div class="kv"><span>Khách đã trả</span><b>${money(h.daThu)}</b></div>
      ${h.conNo ? `<div class="kv warn"><span>Khách còn nợ</span><b>${money(h.conNo)}</b></div>` : ''}
      <div class="kv"><span>Cọc thế chân</span><b>${money(d.tienCoc)}${d.giayToCoc ? ' + ' + esc(d.giayToCoc) : ''}</b></div>
      ${d.trangThai !== 'Đã đặt' ? `<div class="kv"><span>Cọc đã nhận</span><b>${money(d.cocDaNhan)}</b></div>` : ''}
      ${d.trangThai === 'Đã trả' ? `${d.phiTre ? `<div class="kv"><span>Phí trễ hạn</span><b>${money(d.phiTre)}</b></div>` : ''}${d.phiHuHong ? `<div class="kv"><span>Phí hư hỏng / mất</span><b>${money(d.phiHuHong)}</b></div>` : ''}<div class="kv"><span>Trừ vào cọc</span><b>${money(d.truCoc)}</b></div><div class="kv em"><span>Đã hoàn cọc</span><b>${money(d.cocHoan)}</b></div>` : ''}
      ${d.ghiChu ? `<div class="note-box">${esc(d.ghiChu)}</div>` : ''}`,
    foot: `<button class="btn" data-x="print">🖨 In phiếu thuê</button>${canEdit('donthue') && ['Đã đặt', 'Đang thuê'].includes(d.trangThai) ? '<button class="btn" data-x="edit">✎ Sửa / gia hạn</button>' : ''}${canEdit('donthue') && d.trangThai === 'Đã đặt' && lv('hoadon_huy') >= 2 ? '<button class="btn ghost-danger" data-x="cancel">Huỷ đơn</button>' : ''}
      ${['Đã đặt', 'Đang thuê'].includes(d.trangThai) && (d.sdt || custPhone(d.khachId)) ? '<button class="btn" data-x="msg">💬 Nhắn khách</button>' : ''}
      <span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>
      ${canEdit('donthue') && d.trangThai === 'Đã đặt' ? `<button class="btn pri" data-x="give">${t('Giao đồ')}</button>` : ''}${canEdit('donthue') && d.trangThai === 'Đang thuê' ? `<button class="btn pri" data-x="back">${t('Nhận trả đồ')}</button>` : ''}`
  });
  m.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    e.preventDefault();
    const a = x.dataset.x;
    if (a === 'print') printContract(id);
    if (a === 'photos') { m.close(); editPhotos(id); }
    if (a === 'msg') { const al = buildAlerts(S.db, today(), nowMinutes()).find(x => x.donId === id); remindCustomer(al || alertForDon(d)); }
    if (a === 'inv') { m.close(); viewInvoice(d.hoaDonId); }
    if (a === 'edit') { m.close(); openInvoice({ id: d.hoaDonId }); }
    if (a === 'give') { m.close(); handOver(id); }
    if (a === 'back') { m.close(); receiveReturn(id); }
    if (a === 'cancel') {
      const why = await confirmBox(`Huỷ đơn thuê <b>${esc(d.ma)}</b> và hoá đơn ${esc(h.ma)}?`, { danger: true, ok: 'Huỷ đơn', input: 'Lý do huỷ' });
      if (!why) return;
      try { await cancelInvoice(d.hoaDonId, why); m.close(); toast('Đã huỷ đơn'); render(); } catch (err) { fail(err); }
    }
  });
}
const itemThumb = (it, size = '') => it && it.anh ? `<img class="thumb ${size}" src="${esc(it.anh)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'thumb ph ${size}',textContent:'👗'}))">` : `<span class="thumb ph ${size}">${it && it.loai === 'Vest nam' ? '🤵' : it && it.loai === 'Phụ kiện' ? '💎' : '👗'}</span>`;

/* ---------- Giao đồ: nhận cọc ---------- */
function handOver(id) {
  delete PH['cccd_' + id];
  const d = G('DonThue', id), h = G('HoaDon', d.hoaDonId) || {};
  const lines = itemsOfDon(d);
  const warn = lines.map(l => G('DoThue', l.refId)).filter(it => it && ['Giặt ủi', 'Sửa chữa', 'Hỏng'].includes(it.trangThai));
  const f = [
    { type: 'html', full: true, html: `<div class="note-box">Giao <b>${lines.length} món</b> cho <b>${esc(custName(d.khachId) || d.tenKhach)}</b> · hẹn trả <b>${dmy(d.ngayTra)} ${esc(d.gioTra)}</b>${warn.length ? `<br><span class="warn-t">⚠ ${warn.map(it => esc(it.ma) + ' đang ' + it.trangThai.toLowerCase()).join(', ')}</span>` : ''}</div>` },
    { k: 'cocDaNhan', l: 'Tiền cọc nhận', type: 'money', def: d.tienCoc, af: true },
    { k: 'pt', l: 'Hình thức nhận cọc', type: 'select', opts: csv(S.set.phuongThuc) },
    { k: 'giayToCoc', l: 'Giấy tờ giữ lại', def: d.giayToCoc, list: ['CCCD', 'Bằng lái xe', 'Không giữ giấy tờ'] },
    { k: 'soGiayTo', l: 'Số CCCD / giấy tờ', def: d.soGiayTo || (G('KhachHang', d.khachId) || {}).cccd || '' },
    { type: 'html', full: true, html: `<div class="fsec">🪪 Ảnh CCCD mặt trước & sau</div><p class="muted mt-0 sm-t">Lưu riêng tư trong Drive của tiệm – chỉ người đăng nhập app mới xem được.</p>${cccdStrip(d)}` },
    { k: 'thuThem', l: `Thu thêm tiền thuê (khách còn nợ ${money(h.conNo)})`, type: 'money', def: h.conNo || 0 },
    { k: 'ptThue', l: 'Hình thức thu tiền thuê', type: 'select', opts: csv(S.set.phuongThuc) },
    { k: 'ghiChu', l: 'Ghi chú tình trạng đồ khi giao', type: 'textarea', full: true, rows: 2, def: d.ghiChu },
    { type: 'html', full: true, html: `<div class="fsec">📷 Chụp ảnh đồ lúc giao</div><p class="muted mt-0 sm-t">Chụp toàn thân và các chỗ dễ hư (ren, đuôi, khoá kéo, vết có sẵn) ngay trước mặt khách – dùng để đối chiếu khi khách trả.</p>
      ${lines.map(l => { const it = G('DoThue', l.refId) || {}; return `<div class="ph-row"><div class="ph-row-h">${itemThumb(it, 'xs')}<b>${esc(it.ma || '')}</b> ${esc(l.ten)}</div>${photoStrip(`giao_${d.id}_${l.refId}`, photosOf(d, 'giao', l.refId))}</div>`; }).join('')}` }
  ];
  editModal({
    title: '📦 Giao đồ – ' + esc(d.ma), fields: f, onSave: async v => {
      const ops = [{ op: 'save', table: 'DonThue', row: { id, trangThai: 'Đang thuê', ngayGiao: today(), cocDaNhan: v.cocDaNhan, giayToCoc: v.giayToCoc, soGiayTo: v.soGiayTo, ghiChu: v.ghiChu, tienCoc: v.cocDaNhan || d.tienCoc, anh: withCccd(collectPhotos(d, ['giao'], lines), d) }, ctx: 'giaoDo' }].concat(cccdToCustomer(d.khachId, v.soGiayTo));
      if (v.thuThem > 0) {
        const hh = JSON.parse(JSON.stringify(h));
        hh.thanhToan = (hh.thanhToan || []).concat([{ pt: v.ptThue, soTien: v.thuThem, ngay: today() }]);
        calcInvoice(hh, linesOf(h.id).map(l => ({ ...l })));
        ops.push({ op: 'save', table: 'HoaDon', row: { id: h.id, thanhToan: hh.thanhToan, daThu: hh.daThu, conNo: hh.conNo, trangThai: hh.trangThai }, ctx: 'giaoDo' });
      }
      await batch(ops);
    }
  });
}

/* ---------- Nhận trả đồ: kiểm tra tình trạng, phí, hoàn cọc ---------- */
const TINH_TRANG = ['Tốt', 'Bẩn nhẹ', 'Bẩn nặng', 'Hư hỏng', 'Mất'];
function receiveReturn(id) {
  const d = G('DonThue', id), h = G('HoaDon', d.hoaDonId);
  const lines = itemsOfDon(d), late = Math.max(0, diffDays(d.ngayTra, today()));
  const R0 = lines.map(l => ({ doId: l.refId, ten: l.ten, it: G('DoThue', l.refId) || {}, tinhTrang: 'Tốt', phi: 0, ghiChu: '' }));
  const lateFee = late * sum(R0, r => lateFeePerDay(r.it));
  const m = modal({
    title: '↩ Nhận trả đồ – ' + esc(d.ma), size: 'lg',
    body: `<div class="note-box">Khách <b>${esc(custName(d.khachId) || d.tenKhach)}</b> · hẹn trả ${dmy(d.ngayTra)} ${late ? `· <span class="warn-t">trễ ${late} ngày</span>` : '· đúng hạn'}</div>
      <div class="sec-t">Kiểm tra từng món</div>
      ${R0.map((r, i) => `<div class="ret-row" data-ri="${i}">${itemThumb(r.it, 'sm')}<div class="grow"><b>${esc(r.it.ma || '')}</b> ${esc(r.ten)}<br><small class="muted">cọc món ${money(r.it.tienCoc)} · giá trị ${money(r.it.giaVon)}</small></div>
        <select class="inp sm" data-rt="tinhTrang">${optHTML(TINH_TRANG, 'Tốt')}</select><input class="inp sm money w-120" data-rt="phi" placeholder="Phí" value="0"><input class="inp sm" data-rt="ghiChu" placeholder="Ghi chú (vết bẩn, rách...)">
        <div class="ba-g full"><div><small>Lúc giao (trước)</small>${photoStrip(`giao_${d.id}_${r.doId}`, photosOf(d, 'giao', r.doId), { edit: false, empty: 'Không có ảnh lúc giao' })}</div><div><small>Lúc khách trả (sau) – chụp lại để đối chiếu</small>${photoStrip(`tra_${d.id}_${r.doId}`, photosOf(d, 'tra', r.doId))}</div></div></div>`).join('')}
      <div class="grid g3 mt">
        <label class="fld"><span>Phí trễ hạn (${late} ngày)</span><input class="inp money" id="rLate" value="${num(lateFee)}"></label>
        <label class="fld"><span>Phí hư hỏng / mất</span><input class="inp money" id="rDmg" value="0" readonly></label>
        <label class="fld"><span>Hình thức hoàn / thu thêm</span><select class="inp" id="rPt">${optHTML(csv(S.set.phuongThuc))}</select></label>
      </div>
      <div class="settle" id="rSettle"></div>
      <label class="chk mt-s"><input type="checkbox" id="rWash" ${S.set.tuDongGiat ? 'checked' : ''}> Chuyển đồ sang <b>Giặt ủi</b> (đồ hư hỏng chuyển sang Sửa chữa)</label>`,
    foot: `<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn pri" id="rOk">✓ Xác nhận nhận đồ</button>`
  });
  const calc = () => {
    $$('[data-ri]', m).forEach(row => {
      const r = R0[+row.dataset.ri];
      r.tinhTrang = row.querySelector('[data-rt=tinhTrang]').value;
      r.phi = parseMoney(row.querySelector('[data-rt=phi]').value);
      r.ghiChu = row.querySelector('[data-rt=ghiChu]').value;
    });
    const dmg = sum(R0, 'phi'), lf = parseMoney($('#rLate', m).value);
    $('#rDmg', m).value = num(dmg);
    const no = h ? h.conNo : 0, coc = d.cocDaNhan || 0, owe = dmg + lf + no;
    const tru = Math.min(coc, owe), hoan = coc - tru, them = owe - tru;
    $('#rSettle', m).innerHTML = `<div class="kv"><span>Tiền thuê khách còn nợ</span><b>${money(no)}</b></div><div class="kv"><span>Phí trễ + hư hỏng</span><b>${money(dmg + lf)}</b></div>
      <div class="kv"><span>Cọc đã nhận</span><b>${money(coc)}${d.giayToCoc ? ' + ' + esc(d.giayToCoc) : ''}</b></div><div class="kv"><span>Trừ vào cọc</span><b>−${money(tru)}</b></div>
      <div class="kv em big-l"><span>${them > 0 ? 'Khách cần trả thêm' : 'Hoàn cọc cho khách'}</span><b class="${them > 0 ? 'warn-t' : 'pri-t'}">${money(them > 0 ? them : hoan)}</b></div>${d.giayToCoc && d.giayToCoc !== 'Không giữ giấy tờ' ? `<div class="kv"><span>Trả lại giấy tờ</span><b>${esc(d.giayToCoc)}</b></div>` : ''}`;
    return { dmg, lf, no, coc, tru, hoan, them };
  };
  m.addEventListener('input', calc);
  m.addEventListener('change', e => {
    const sel = e.target.closest('[data-rt=tinhTrang]');
    if (sel) {
      const row = sel.closest('[data-ri]'), r = R0[+row.dataset.ri], inp = row.querySelector('[data-rt=phi]');
      const def = { 'Tốt': 0, 'Bẩn nhẹ': 0, 'Bẩn nặng': Math.round((r.it.giaThue || 0) * 0.3 / 1000) * 1000, 'Hư hỏng': Math.round((r.it.tienCoc || 0) * 0.5 / 1000) * 1000, 'Mất': r.it.giaVon || r.it.tienCoc || 0 }[sel.value];
      inp.value = num(def);
    }
    calc();
  });
  calc();
  $('#rOk', m).onclick = async () => {
    const c = calc();
    try {
      const ops = [];
      const ptOut = $('#rPt', m).value;
      // 1. phụ phí vào hoá đơn + trừ cọc
      const hh = JSON.parse(JSON.stringify(h));
      const lines2 = linesOf(h.id).map(l => ({ ...l }));
      const newLines = [];
      if (c.lf > 0) newLines.push({ id: uid(), hoaDonId: h.id, ngay: h.ngay, loai: 'phi', refId: '', ten: `Phí trễ hạn ${Math.max(0, diffDays(d.ngayTra, today()))} ngày (${d.ma})`, sl: 1, donGia: c.lf, giam: 0, thoId: '', phanTramCong: 0 });
      R0.filter(r => r.phi > 0).forEach(r => newLines.push({ id: uid(), hoaDonId: h.id, ngay: h.ngay, loai: 'phi', refId: r.doId, ten: `Phí ${r.tinhTrang.toLowerCase()}: ${r.it.ma} ${r.ten}`, sl: 1, donGia: r.phi, giam: 0, thoId: '', phanTramCong: 0 }));
      hh.thanhToan = (hh.thanhToan || []).slice();
      if (c.tru > 0) hh.thanhToan.push({ pt: 'Trừ cọc', soTien: c.tru, ngay: today() });
      if (c.them > 0) hh.thanhToan.push({ pt: ptOut, soTien: c.them, ngay: today() });
      calcInvoice(hh, lines2.concat(newLines));
      newLines.forEach(l => ops.push({ op: 'save', table: 'HoaDonCT', row: l, ctx: 'traDo' }));
      ops.push({ op: 'save', table: 'HoaDon', row: { id: h.id, thanhToan: hh.thanhToan, tamTinh: hh.tamTinh, doanhThu: hh.doanhThu, daThu: hh.daThu, conNo: hh.conNo, diemCong: hh.diemCong, trangThai: hh.trangThai }, ctx: 'traDo' });
      // 2. đơn thuê
      ops.push({ op: 'save', table: 'DonThue', row: { id, trangThai: 'Đã trả', ngayTraThucTe: today(), phiTre: c.lf, phiHuHong: c.dmg, truCoc: c.tru, cocHoan: c.hoan, traDo: R0.map(r => ({ doId: r.doId, tinhTrang: r.tinhTrang, phi: r.phi, ghiChu: r.ghiChu })), anh: collectPhotos(d, ['tra'], lines) }, ctx: 'traDo' });
      // 3. trạng thái đồ + phiếu giặt
      const wash = $('#rWash', m).checked;
      R0.forEach(r => {
        let st = r.it.trangThai === 'Ngừng cho thuê' ? r.it.trangThai : 'Sẵn sàng';
        if (r.tinhTrang === 'Mất') st = 'Mất';
        else if (wash && r.tinhTrang === 'Hư hỏng') st = 'Sửa chữa';
        else if (wash) st = 'Giặt ủi';
        ops.push({ op: 'save', table: 'DoThue', row: { id: r.doId, trangThai: st } });
        if (st === 'Giặt ủi' || st === 'Sửa chữa') ops.push({ op: 'save', table: 'GiatUi', row: { id: uid(), doId: r.doId, loai: st === 'Sửa chữa' ? 'Sửa' : (r.tinhTrang === 'Bẩn nặng' ? 'Giặt khô' : 'Giặt'), ngayGui: today(), ngayHen: addDays(today(), st === 'Sửa chữa' ? 3 : 1), noiLam: 'Tại tiệm', chiPhi: 0, trangThai: 'Đang xử lý', donThueId: id, ghiChu: [r.tinhTrang, r.ghiChu].filter(Boolean).join(' – ') } });
      });
      await batch(ops);
      m.close();
      toast(c.them > 0 ? `Đã nhận đồ – khách trả thêm ${money(c.them)}` : `Đã nhận đồ – hoàn cọc ${money(c.hoan)}`);
      render();
    } catch (e) { fail(e); }
  };
}

/* ---------- In phiếu thuê đồ (A5, có điều khoản & chữ ký) ---------- */
function printContract(id) {
  const d = G('DonThue', id), h = G('HoaDon', d.hoaDonId) || {}, s = S.set, k = G('KhachHang', d.khachId) || {};
  const lines = itemsOfDon(d);
  printHTML(`<h1>${esc(s.tenTiem)}</h1><div class="c muted">${esc(s.diaChi)} · ĐT ${esc(s.sdt)}</div>
    <h2>PHIẾU THUÊ ĐỒ ${esc(d.ma)}</h2>
    <table><tr><td>Khách thuê: <b>${esc(custName(d.khachId) || d.tenKhach)}</b></td><td>SĐT: ${esc(d.sdt || k.sdt || '')}</td></tr>
    <tr><td>Ngày lấy: <b>${dmy(d.ngayLay)} ${esc(d.gioLay)}</b></td><td>Ngày trả: <b>${dmy(d.ngayTra)} ${esc(d.gioTra)}</b></td></tr>
    ${k.vongNguc ? `<tr><td colspan="2" class="muted">Số đo: ${k.chieuCao ? 'cao ' + k.chieuCao + 'cm · ' : ''}ngực ${k.vongNguc} · eo ${k.vongEo} · mông ${k.vongMong}${k.size ? ' · size ' + esc(k.size) : ''}</td></tr>` : ''}</table>
    <table class="bd" style="margin-top:6px"><tr><th>Mã</th><th>Tên đồ</th><th>Size/Màu</th><th class="r">Giá thuê</th><th class="r">Phí trễ/ngày</th></tr>
    ${lines.map(l => { const it = G('DoThue', l.refId) || {}; return `<tr><td>${esc(it.ma || '')}</td><td>${esc(l.ten)}</td><td>${esc(it.size || '')} / ${esc(it.mau || '')}</td><td class="r">${num(l.thanhTien)}</td><td class="r">${num(lateFeePerDay(it))}</td></tr>`; }).join('')}
    <tr><td colspan="3" class="b">Tổng tiền thuê</td><td class="r b" colspan="2">${num(h.doanhThu)}</td></tr>
    <tr><td colspan="3">Đã thanh toán</td><td class="r" colspan="2">${num(h.daThu)}</td></tr>
    <tr><td colspan="3">Tiền cọc thế chân</td><td class="r b" colspan="2">${num(d.cocDaNhan || d.tienCoc)}${d.giayToCoc ? ' + ' + esc(d.giayToCoc) : ''}</td></tr></table>
    <p class="b" style="margin:8px 0 2px">Điều khoản thuê</p><pre class="muted">${esc(s.dieuKhoan)}</pre>
    <div class="sign"><div><b>Khách thuê</b><br><i class="muted">(ký, ghi rõ họ tên)</i></div><div><b>Nhân viên giao đồ</b><br><i class="muted">(ký, ghi rõ họ tên)</i></div></div>`, { width: 'A5' });
}
