/* ===== Kho đồ cho thuê: danh sách, lịch đồ (còn trống), giặt ủi & sửa chữa ===== */
const DO_TT = ['Sẵn sàng', 'Giặt ủi', 'Sửa chữa', 'Hỏng', 'Mất', 'Ngừng cho thuê'];
PAGES.dothue = {
  title: 'Kho đồ cho thuê',
  sub: () => 'Váy cưới, áo dài, đầm dạ hội, vest, phụ kiện – lịch trống & hiệu quả từng món',
  render() {
    const tab = curTab('doT', 'list');
    const items = R('DoThue');
    const stc = s => items.filter(it => itemStatus(it) === s).length;
    const head = `<div class="kpis">
      ${kpi('Tổng số món', num(items.filter(i => !['Mất', 'Ngừng cho thuê'].includes(i.trangThai)).length), 'Giá trị ' + short(sum(items, 'giaVon')) + ' ₫', 'k1', 'dothue')}
      ${kpi('Đang cho thuê', num(stc('Đang cho thuê') + stc('Quá hạn')), stc('Quá hạn') ? `<span class="down">${stc('Quá hạn')} món quá hạn</span>` : 'Không có quá hạn', 'k2', 'donthue')}
      ${kpi('Sẵn sàng', num(stc('Sẵn sàng')), 'Có thể cho thuê ngay', 'k3', 'goi')}
      ${kpi('Giặt ủi / sửa', num(stc('Giặt ủi') + stc('Sửa chữa')), stc('Hỏng') ? stc('Hỏng') + ' món hỏng' : '', 'k4', 'kho')}
    </div>${tabs('doT', [['list', 'Danh sách đồ'], ['cal', 'Lịch đồ & tìm đồ trống'], ['wash', 'Giặt ủi & sửa', R('GiatUi').filter(g => g.trangThai !== 'Xong').length]], 'list')}`;
    return head + (tab === 'list' ? itemList() : tab === 'cal' ? itemCalendar() : washList());
  },
  after(c) {
    $$('[data-dof]', c).forEach(s => s.onchange = () => { S.ui['dof_' + s.dataset.dof] = s.value; render(); });
  }
};
ACT.doNew = () => editItem();
ACT.doMenu = el => viewItem(el.dataset.id);
ACT.washNew = () => sendWash();
ACT.washDone = el => finishWash(el.dataset.id);
ACT.calCell = el => {
  const { don, item, day } = el.dataset;
  if (don) viewRental(don); else if (canEdit('donthue')) openInvoice({ rental: true, doId: item, ngayLay: day });
};

function itemFilters(withStatus = true) {
  const f = k => S.ui['dof_' + k] || '';
  return `<select class="inp sm" data-dof="loai">${optHTML([['', 'Mọi loại']].concat(csv(S.set.loaiDo)), f('loai'))}</select>
    <select class="inp sm" data-dof="size">${optHTML([['', 'Mọi size']].concat([...new Set(R('DoThue').map(i => i.size).filter(Boolean))].sort()), f('size'))}</select>
    ${withStatus ? `<select class="inp sm" data-dof="tt">${optHTML([['', 'Mọi trạng thái'], 'Đang cho thuê', 'Quá hạn'].concat(DO_TT), f('tt'))}</select>` : ''}`;
}
function filteredItems(withStatus = true) {
  const f = k => S.ui['dof_' + k] || '';
  return R('DoThue').filter(i => (!f('loai') || i.loai === f('loai')) && (!f('size') || i.size === f('size')) && (!withStatus || !f('tt') || itemStatus(i) === f('tt')));
}
function itemList() {
  const st = itemStats();
  return table({
    id: 'do', rows: filteredItems(), sort: 'ma', sortDir: 1, pageSize: 20, exportName: 'DoChoThue', onRow: id => viewItem(id),
    tools: itemFilters() + (canEdit('dothue') ? `<button class="btn pri sm" data-act="doNew">＋ ${t('Thêm đồ')}</button>` : ''),
    card: i => ({ img: itemThumbAdd(i, 'md'), title: esc(i.ten), sub: [i.ma, i.size && 'size ' + i.size, i.mau].filter(Boolean).map(esc).join(' · '), amt: money(i.giaThue), tag: badge(itemStatus(i)) }),
    cols: [
      { k: 'ma', l: 'Mã', r: i => `<span class="row gap-s">${itemThumbAdd(i, 'sm')}<b>${esc(i.ma)}</b></span>` },
      { k: 'ten', l: 'Tên đồ' },
      { k: 'loai', l: 'Loại' },
      { k: 'size', l: 'Size', a: 'c' },
      { k: 'mau', l: 'Màu' },
      { k: 'giaThue', l: 'Giá thuê', f: 'money', a: 'r', r: i => `${money(i.giaThue)}<br><small class="muted">${i.soNgayGoi || 1} ngày${i.phiNgayThem ? ' · +' + short(i.phiNgayThem) + '/ngày' : ''}</small>` },
      { k: 'tienCoc', l: 'Cọc', f: 'money', a: 'r' },
      { k: 'luot', l: 'Lượt thuê', a: 'r', v: i => (st[i.id] || {}).luot || 0, f: 'num', sum: true },
      { k: 'dt', l: 'Doanh thu', a: 'r', v: i => (st[i.id] || {}).doanhThu || 0, f: 'money', sum: true },
      { k: 'hv', l: 'Hoàn vốn', a: 'r', v: i => i.giaVon ? ((st[i.id] || {}).doanhThu || 0) / i.giaVon * 100 : 0, r: i => { const p = i.giaVon ? ((st[i.id] || {}).doanhThu || 0) / i.giaVon * 100 : 0; return `${meter(p, 100, p >= 100 ? 'g' : '')} <small>${Math.round(p)}%</small>`; } },
      { k: 'tt', l: 'Trạng thái', v: i => itemStatus(i), r: i => badge(itemStatus(i)) }
    ]
  });
}

/* ---------- Lịch đồ: dòng = món đồ, cột = ngày ---------- */
function itemCalendar() {
  const start = S.ui.calS || (S.ui.calS = addDays(today(), -2));
  const N = 21, days = Array.from({ length: N }, (_, i) => addDays(start, i));
  const want = S.ui.calW || { a: '', b: '' };
  let items = filteredItems(false).filter(i => !['Mất', 'Ngừng cho thuê'].includes(i.trangThai));
  if (want.a && want.b) items = items.filter(i => itemAvailability(i, want.a, want.b).ok);
  items.sort((a, b) => a.loai.localeCompare(b.loai, 'vi') || a.ma.localeCompare(b.ma));
  const buf = +S.set.demGiat || 0, td = today();
  const rows = items.map(it => {
    const bk = (bookings()[it.id] || []).filter(b => b.don.trangThai !== 'Huỷ');
    const wash = R('GiatUi').filter(g => g.doId === it.id && g.trangThai !== 'Xong');
    const cells = days.map(d => {
      const b = bk.find(x => x.tu <= d && x.den >= d);
      if (b) {
        const late = b.don.trangThai === 'Đang thuê' && b.don.ngayTra < td;
        const cls = b.don.trangThai === 'Đã trả' ? 'done' : late ? 'late' : b.don.trangThai === 'Đang thuê' ? 'out' : 'book';
        const first = d === b.tu || d === start;
        return `<td class="cc ${cls} ${d === b.tu ? 's' : ''} ${d === b.den ? 'e' : ''}" data-act="calCell" data-don="${b.don.id}" title="${esc(b.don.ma + ' · ' + (custName(b.don.khachId) || b.don.tenKhach) + ' · ' + dm(b.tu) + '–' + dm(b.don.ngayTra))}">${first ? `<span>${esc((custName(b.don.khachId) || b.don.tenKhach || '').split(' ').pop())}</span>` : ''}</td>`;
      }
      const w = wash.find(g => g.ngayGui <= d && (g.ngayHen || g.ngayGui) >= d);
      if (w) return `<td class="cc wash" title="${esc(w.loai + ' – ' + w.noiLam)}" data-act="calCell" data-item="${it.id}" data-day="${d}"></td>`;
      const nearBuf = buf && bk.some(x => x.don.trangThai !== 'Đã trả' && ((d < x.tu && diffDays(d, x.tu) <= buf) || (d > x.den && diffDays(x.den, d) <= buf)));
      return `<td class="cc ${nearBuf ? 'buf' : ''} ${d === td ? 'today' : ''}" data-act="calCell" data-item="${it.id}" data-day="${d}"></td>`;
    }).join('');
    return `<tr><th class="ci"><div class="cin" data-act="doMenu" data-id="${it.id}">${itemThumb(it, 'xs')}<span><b>${esc(it.ma)}</b> ${esc(it.ten)}<small>${esc(it.loai)} · ${esc(it.size)} · ${esc(it.mau)}</small></span></div></th>${cells}</tr>`;
  }).join('');
  return `<div class="card"><div class="cal-tools">
      <button class="btn sm" onclick="S.ui.calS=addDays(S.ui.calS,-7);render()">‹ 7 ngày</button><button class="btn sm" onclick="S.ui.calS=addDays(today(),-2);render()">${t('Hôm nay')}</button><button class="btn sm" onclick="S.ui.calS=addDays(S.ui.calS,7);render()">7 ngày ›</button>
      ${itemFilters(false)}<span class="sp"></span>
      <span class="find-free">🔎 Tìm đồ trống từ <input type="date" class="inp sm" id="cwA" value="${want.a}"> đến <input type="date" class="inp sm" id="cwB" value="${want.b}"><button class="btn sm pri" onclick="S.ui.calW={a:$('#cwA').value,b:$('#cwB').value};render()">Tìm</button>${want.a ? `<button class="btn sm" onclick="S.ui.calW=null;render()">Bỏ lọc</button>` : ''}</span></div>
    ${want.a && want.b ? `<div class="note-box">Có <b>${items.length}</b> món còn trống từ ${dmy(want.a)} đến ${dmy(want.b)} (đã tính ${buf} ngày đệm giặt). Bấm ô trống để tạo đơn thuê.</div>` : ''}
    <div class="legend"><span><i class="cc book"></i>Đã đặt</span><span><i class="cc out"></i>Đang thuê</span><span><i class="cc late"></i>Quá hạn</span><span><i class="cc done"></i>Đã trả</span><span><i class="cc wash"></i>Giặt / sửa</span><span><i class="cc buf"></i>Ngày đệm giặt</span></div>
    <div class="ical-wrap"><table class="ical"><thead><tr><th class="ci">Món đồ (${items.length})</th>${days.map(d => `<th class="${d === td ? 'today' : ''} ${[0, 6].includes(parseD(d).getDay()) ? 'we' : ''}">${d.slice(8)}<small>${WEEKDAY[parseD(d).getDay()].replace('Thứ ', 'T').replace('Chủ nhật', 'CN').replace('hai', '2').replace('ba', '3').replace('tư', '4').replace('năm', '5').replace('sáu', '6').replace('bảy', '7')}</small></th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${N + 1}" class="empty">Không có món phù hợp</td></tr>`}</tbody></table></div></div>`;
}

/* ---------- Chi tiết món đồ ---------- */
function viewItem(id) {
  const it = G('DoThue', id), st = itemStats()[id] || { luot: 0, doanhThu: 0, ngay: 0 };
  const hist = (bookings()[id] || []).slice().sort((a, b) => b.tu.localeCompare(a.tu));
  const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  const pk = 'item_' + id;
  const m = modal({
    title: `${esc(it.ma)} · ${esc(it.ten)}`, size: 'md',
    body: `<div id="vGal"></div>${canEdit('dothue') || itemPhotos(it).length ? photoStrip(pk, itemPhotos(it), { edit: canEdit('dothue') }) : ''}<div class="item-hero mt-s"><div class="grow">${badge(itemStatus(it))}<div class="grid g2 mt-s">${kv('Loại', esc(it.loai))}${kv('Size / màu', esc(it.size) + ' · ' + esc(it.mau))}${kv('Giá thuê', money(it.giaThue) + ' / ' + (it.soNgayGoi || 1) + ' ngày')}${kv('Thêm ngày', money(it.phiNgayThem))}${kv('Tiền cọc', money(it.tienCoc))}${kv('Giá vốn', money(it.giaVon))}${kv('Ngày nhập', dmy(it.ngayNhap))}${kv('Phí trễ / ngày', money(lateFeePerDay(it)))}</div></div></div>
      <div class="kpis mini">${kpi('Lượt thuê', num(st.luot))}${kpi('Doanh thu', short(st.doanhThu))}${kpi('Hoàn vốn', it.giaVon ? Math.round(st.doanhThu / it.giaVon * 100) + '%' : '–')}${kpi('Ngày được thuê', num(st.ngay))}</div>
      ${it.ghiChu ? `<div class="note-box">${esc(it.ghiChu)}</div>` : ''}
      <div class="sec-t">Lịch sử thuê</div>
      ${hist.length ? hist.slice(0, 15).map(b => `<div class="kv click" data-act="openRental" data-id="${b.don.id}"><span><b>${esc(b.don.ma)}</b> · ${esc(custName(b.don.khachId) || b.don.tenKhach)}<br><small class="muted">${dmy(b.tu)} → ${dmy(b.den)}</small></span><span>${badge(rentalOf(b.don))} <b>${money(b.line.thanhTien)}</b></span></div>`).join('') : '<div class="empty">Chưa có lượt thuê</div>'}
      ${(() => { const ds = R('DonThue').filter(x => (x.anh || []).some(p => p.doId === id)).sort((a, b) => b.ngayLay.localeCompare(a.ngayLay)).slice(0, 8); return ds.length ? `<div class="sec-t">📷 Ảnh tình trạng qua các lần thuê</div>${ds.map(x => `<div class="ba"><div class="ba-h"><b>${esc(x.ma)}</b> · ${esc(custName(x.khachId) || x.tenKhach)} <small class="muted">${dmy(x.ngayGiao || x.ngayLay)} → ${dmy(x.ngayTraThucTe || x.ngayTra)}</small>${(() => { const r = (x.traDo || []).find(y => y.doId === id); return r ? ` <span class="badge ${r.tinhTrang === 'Tốt' ? 'g' : r.tinhTrang.startsWith('Bẩn') ? 'o' : 'r'}">${esc(r.tinhTrang)}</span>` : ''; })()}</div><div class="ba-g"><div><small>Lúc giao</small>${photoStrip('hg_' + x.id + '_' + id, photosOf(x, 'giao', id), { edit: false, empty: '–' })}</div><div><small>Lúc trả</small>${photoStrip('ht_' + x.id + '_' + id, photosOf(x, 'tra', id), { edit: false, empty: '–' })}</div></div></div>`).join('')}` : ''; })()}
      <div class="sec-t">Giặt ủi & sửa</div>${R('GiatUi').filter(g => g.doId === id).slice(-5).reverse().map(g => `<div class="kv"><span>${esc(g.loai)} · ${esc(g.noiLam)}<br><small class="muted">${dmy(g.ngayGui)} → ${dmy(g.ngayXong || g.ngayHen)} ${esc(g.ghiChu)}</small></span><span>${badge(g.trangThai)} ${g.chiPhi ? money(g.chiPhi) : ''}</span></div>`).join('') || '<div class="empty">Chưa có</div>'}`,
    foot: `${canEdit('dothue') ? '<button class="btn" data-x="wash">🧺 Gửi giặt / sửa</button>' : ''}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>${canEdit('donthue') && !['Mất', 'Hỏng', 'Ngừng cho thuê'].includes(it.trangThai) ? '<button class="btn" data-x="rent">👗 Cho thuê</button>' : ''}${canEdit('dothue') ? `<button class="btn pri" data-x="edit">✎ ${t('Sửa')}</button>` : ''}`
  });
  const gal = () => { const l = PH[pk] || []; $('#vGal', m).innerHTML = l.length ? `<div class="gal">${l.map((p, i) => `<span data-act="phView" data-key="${pk}" data-i="${i}">${imgTag(p.u)}</span>`).join('')}</div>` : canEdit('dothue') ? '<p class="muted mt-0">Chưa có ảnh. Chụp mặt trước, mặt sau và chi tiết để khách dễ chọn.</p>' : ''; };
  PH[pk] = itemPhotos(it); gal();
  PH_ON[pk] = () => { gal(); saveItemPhotos(id, PH[pk]); };
  m.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    m.close();
    if (x.dataset.x === 'edit') editItem(G('DoThue', id));
    if (x.dataset.x === 'wash') sendWash([id]);
    if (x.dataset.x === 'rent') openInvoice({ rental: true, doId: id });
  });
}
function editItem(it = {}) {
  const isNew = !it.id;
  const nextMa = () => { const p = 'D'; let mx = 0; R('DoThue').forEach(x => { const mm = String(x.ma).match(/(\d+)$/); if (mm) mx = Math.max(mx, +mm[1]); }); return p + String(mx + 1).padStart(3, '0'); };
  editModal({
    title: isNew ? '＋ Thêm đồ cho thuê' : '✎ Sửa ' + esc(it.ma), size: 'lg', value: it,
    fields: [
      { type: 'html', full: true, html: `<div class="fld"><span>Ảnh món đồ (ảnh đầu là ảnh chính)</span>${photoStrip('itemAnh', itemPhotos(it))}</div>` },
      { k: 'ma', l: 'Mã đồ', req: true, def: nextMa(), help: 'In/dán mã lên móc treo để tìm nhanh' }, { k: 'ten', l: 'Tên đồ', req: true, af: true, ph: 'VD: Váy cưới đuôi cá ren Pháp' },
      { k: 'loai', l: 'Loại', type: 'select', opts: csv(S.set.loaiDo), req: true }, { k: 'size', l: 'Size', list: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free size'] },
      { k: 'mau', l: 'Màu', list: ['Trắng', 'Kem', 'Đỏ', 'Hồng', 'Hồng pastel', 'Xanh navy', 'Đen', 'Vàng', 'Tím', 'Bạc'] }, { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: DO_TT, def: 'Sẵn sàng' },
      { type: 'section', l: 'Giá thuê & cọc' },
      { k: 'giaThue', l: 'Giá thuê / lượt', type: 'money', req: true }, { k: 'soNgayGoi', l: 'Số ngày trong 1 lượt', type: 'number', def: 1 },
      { k: 'phiNgayThem', l: 'Phí mỗi ngày thêm / trễ', type: 'money', help: `Để 0 = tự tính ${S.set.phanTramTre}% giá thuê mỗi ngày trễ` }, { k: 'tienCoc', l: 'Tiền cọc thế chân', type: 'money' },
      { k: 'giaVon', l: 'Giá vốn (giá mua / may)', type: 'money', help: 'Dùng tính hoàn vốn và bồi thường khi mất' }, { k: 'ngayNhap', l: 'Ngày nhập', type: 'date', def: today() },
      { k: 'ghiChu', l: 'Ghi chú', type: 'textarea', full: true, rows: 2 }
    ],
    onSave: async v => {
      if (R('DoThue').some(x => x.id !== v.id && x.ma.toLowerCase() === v.ma.toLowerCase())) throw new Error('Mã đồ đã tồn tại');
      Object.assign(v, itemPhotoRow(PH.itemAnh || []));
      await saveRow('DoThue', Object.assign({ id: uid() }, v));
    },
    onDelete: !isNew && canEdit('dothue') ? async () => { if ((bookings()[it.id] || []).length) throw new Error('Đồ đã có lịch sử thuê – hãy chuyển sang "Ngừng cho thuê" thay vì xoá'); await removeRow('DoThue', it.id); } : null
  });
}

/* ---------- Giặt ủi & sửa chữa ---------- */
function washList() {
  const tt = S.ui.washS || 'Đang xử lý';
  const rows = R('GiatUi').filter(g => !tt || g.trangThai === tt);
  return table({
    id: 'wash', rows, sort: 'ngayGui', exportName: 'GiatUi',
    tools: `<select class="inp sm" onchange="S.ui.washS=this.value;render()">${optHTML([['Đang xử lý', 'Đang xử lý'], ['Xong', 'Đã xong'], ['', 'Tất cả']], tt)}</select>${canEdit('dothue') ? '<button class="btn pri sm" data-act="washNew">＋ Gửi giặt / sửa</button>' : ''}`,
    rowCls: g => g.trangThai !== 'Xong' && g.ngayHen && g.ngayHen < today() ? 'late' : '',
    cols: [
      { k: 'do', l: 'Món đồ', v: g => (G('DoThue', g.doId) || {}).ma, r: g => { const it = G('DoThue', g.doId) || {}; return `<span class="row gap-s">${itemThumb(it, 'sm')}<span><b>${esc(it.ma)}</b> ${esc(it.ten)}</span></span>`; } },
      { k: 'loai', l: 'Việc' }, { k: 'noiLam', l: 'Nơi làm' },
      { k: 'ngayGui', l: 'Ngày gửi', f: 'date' }, { k: 'ngayHen', l: 'Hẹn xong', f: 'date' }, { k: 'ngayXong', l: 'Xong', f: 'date' },
      { k: 'chiPhi', l: 'Chi phí', f: 'money', a: 'r', sum: true, zero: '–' }, { k: 'ghiChu', l: 'Ghi chú' },
      { k: 'trangThai', l: 'Trạng thái', r: g => badge(g.trangThai) },
      { k: 'a', l: '', sort: false, x: false, r: g => g.trangThai !== 'Xong' && canEdit('dothue') ? `<button class="btn sm pri" data-act="washDone" data-id="${g.id}">✓ Xong</button>` : '' }
    ]
  });
}
function sendWash(ids = []) {
  const items = R('DoThue').filter(i => !['Mất', 'Ngừng cho thuê'].includes(i.trangThai) && itemStatus(i) !== 'Đang cho thuê');
  editModal({
    title: '🧺 Gửi giặt ủi / sửa đồ', size: 'md',
    fields: [
      { type: 'html', full: true, html: `<label class="fld"><span>Chọn món đồ</span><div class="pick-list">${items.map(i => `<label class="chk"><input type="checkbox" data-pick="${i.id}" ${ids.includes(i.id) ? 'checked' : ''}> <b>${esc(i.ma)}</b> ${esc(i.ten)} <small class="muted">${esc(itemStatus(i))}</small></label>`).join('')}</div></label>` },
      { k: 'loai', l: 'Việc cần làm', type: 'select', opts: ['Giặt', 'Giặt khô', 'Ủi / hấp', 'Sửa', 'Thay phụ kiện'] }, { k: 'noiLam', l: 'Nơi làm', list: ['Tại tiệm', 'Tiệm giặt khô', 'Thợ may'], def: 'Tại tiệm' },
      { k: 'ngayGui', l: 'Ngày gửi', type: 'date', def: today() }, { k: 'ngayHen', l: 'Hẹn xong', type: 'date', def: addDays(today(), 1) },
      { k: 'chiPhi', l: 'Chi phí (mỗi món)', type: 'money' }, { k: 'ghiChu', l: 'Ghi chú', full: true }
    ],
    after: m => m.querySelector('.pick-list').style.maxHeight = '220px',
    onSave: async (v, m) => {
      const pick = $$('[data-pick]:checked', m).map(x => x.dataset.pick);
      if (!pick.length) throw new Error('Chưa chọn món đồ nào');
      const ops = [];
      pick.forEach(id => {
        ops.push({ op: 'save', table: 'GiatUi', row: { id: uid(), doId: id, loai: v.loai, noiLam: v.noiLam, ngayGui: v.ngayGui, ngayHen: v.ngayHen, chiPhi: v.chiPhi, trangThai: 'Đang xử lý', ghiChu: v.ghiChu } });
        ops.push({ op: 'save', table: 'DoThue', row: { id, trangThai: /Sửa|phụ kiện/.test(v.loai) ? 'Sửa chữa' : 'Giặt ủi' } });
      });
      await batch(ops);
    }
  });
}
function finishWash(id) {
  const g = G('GiatUi', id), it = G('DoThue', g.doId) || {};
  editModal({
    title: '✓ Hoàn tất ' + esc(g.loai) + ' – ' + esc(it.ma), size: 'sm', value: g,
    fields: [{ k: 'ngayXong', l: 'Ngày xong', type: 'date', def: today() }, { k: 'chiPhi', l: 'Chi phí thực tế', type: 'money' }, { k: 'ghiSo', l: 'Ghi chi phí vào sổ thu chi', type: 'check', def: g.noiLam !== 'Tại tiệm' }, { k: 'ttMoi', l: 'Trạng thái đồ sau khi xong', type: 'select', opts: ['Sẵn sàng', 'Hỏng', 'Ngừng cho thuê'] }],
    onSave: async v => {
      const ops = [{ op: 'save', table: 'GiatUi', row: { id, ngayXong: v.ngayXong, chiPhi: v.chiPhi, trangThai: 'Xong' } }];
      const still = R('GiatUi').some(x => x.id !== id && x.doId === g.doId && x.trangThai !== 'Xong');
      if (!still && itemStatus(it) !== 'Đang cho thuê') ops.push({ op: 'save', table: 'DoThue', row: { id: g.doId, trangThai: v.ttMoi } });
      if (v.ghiSo && v.chiPhi > 0 && (canEdit('thuchi') || canEdit('dothue'))) ops.push({ op: 'save', table: 'ThuChi', row: { id: uid(), ngay: v.ngayXong, loai: 'Chi', danhMuc: /Sửa|phụ kiện/.test(g.loai) ? 'Sửa đồ' : 'Giặt ủi', soTien: v.chiPhi, phuongThuc: 'Tiền mặt', refId: id, ghiChu: g.loai + ' ' + it.ma + ' – ' + g.noiLam, nguoiLap: S.user.ten } });
      await batch(ops);
    }
  });
}
