/* ===== Dịch vụ & sản phẩm, gói dịch vụ, voucher | Gói của khách | Kho mỹ phẩm ===== */
PAGES.danhmuc = {
  title: 'Dịch vụ & sản phẩm',
  sub: () => 'Bảng giá makeup, % công thợ, chu kỳ nhắc, sản phẩm bán lẻ, gói và voucher',
  render() {
    const tab = curTab('dmT', 'dv'), ed = canEdit('danhmuc');
    const btn = (act, l) => ed ? `<button class="btn pri sm" data-act="${act}">＋ ${l}</button>` : '';
    if (tab === 'dv') return tabsDM() + table({
      card: d => ({ title: esc(d.ten), sub: esc(d.nhom) + ' · ' + d.thoiLuong + ' phút', amt: money(d.gia), tag: d.trangThai === 'Ngừng' ? badge('Ngừng') : '' }),
      id: 'dv', rows: R('DichVu'), sort: 'nhom', sortDir: 1, pageSize: 25, exportName: 'DichVu', onRow: ed ? id => editSvc(G('DichVu', id)) : null,
      tools: btn('dvNew', 'Thêm dịch vụ'),
      cols: [{ k: 'ten', l: 'Tên dịch vụ', r: d => `<b>${esc(d.ten)}</b>${d.moTa ? `<br><small class="muted">${esc(d.moTa)}</small>` : ''}` }, { k: 'nhom', l: 'Nhóm' }, { k: 'gia', l: 'Giá', f: 'money', a: 'r' }, { k: 'thoiLuong', l: 'Thời lượng', a: 'r', r: d => d.thoiLuong + ' phút' },
        { k: 'phanTramCong', l: '% công thợ', a: 'r', f: 'pct' }, { k: 'chuKyNhac', l: 'Nhắc quay lại', a: 'r', r: d => d.chuKyNhac ? d.chuKyNhac + ' ngày' : '—' },
        { k: 'luot', l: 'Lượt (30 ngày)', a: 'r', f: 'num', v: d => svcCount(d.id) }, { k: 'trangThai', l: 'Trạng thái', r: d => badge(d.trangThai || 'Đang dùng') }]
    });
    if (tab === 'sp') return tabsDM() + table({
      card: p => ({ title: esc(p.ten), sub: esc(p.ma) + ' · ' + esc(p.loai), amt: money(p.giaBan || p.giaVon), tag: `<small class="muted">tồn ${num((stockOf()[p.id] || {}).ton)}</small>` }),
      id: 'sp', rows: R('SanPham'), sort: 'ten', sortDir: 1, pageSize: 25, exportName: 'SanPham', onRow: ed ? id => editProd(G('SanPham', id)) : null,
      tools: btn('spNew', 'Thêm sản phẩm / vật tư'),
      cols: [{ k: 'ma', l: 'Mã' }, { k: 'ten', l: 'Tên', r: p => `<b>${esc(p.ten)}</b>` }, { k: 'loai', l: 'Loại', r: p => `<span class="tag">${esc(p.loai)}</span>` }, { k: 'donVi', l: 'ĐVT' },
        { k: 'giaVon', l: 'Giá vốn', f: 'money', a: 'r' }, { k: 'giaBan', l: 'Giá bán', f: 'money', a: 'r', zero: '–' }, { k: 'phanTramCong', l: '% hoa hồng', a: 'r', f: 'pct' },
        { k: 'ton', l: 'Tồn', a: 'r', f: 'num', v: p => (stockOf()[p.id] || {}).ton || 0 }, { k: 'trangThai', l: 'Trạng thái', r: p => badge(p.trangThai || 'Đang dùng') }]
    });
    if (tab === 'goi') return tabsDM() + table({
      card: g => ({ title: esc(g.ten), sub: g.soBuoi + ' buổi', amt: money(g.gia), tag: g.trangThai === 'Ngừng' ? badge('Ngừng') : '' }),
      id: 'goiT', rows: R('Goi'), sort: 'ten', sortDir: 1, exportName: 'GoiDichVu', onRow: ed ? id => editGoi(G('Goi', id)) : null,
      tools: btn('goiNew', 'Thêm gói'),
      cols: [{ k: 'ten', l: 'Tên gói', r: g => `<b>${esc(g.ten)}</b>${g.moTa ? `<br><small class="muted">${esc(g.moTa)}</small>` : ''}` }, { k: 'dv', l: 'Dịch vụ', v: g => (G('DichVu', g.dichVuId) || {}).ten }, { k: 'soBuoi', l: 'Số buổi', a: 'r', f: 'num' },
        { k: 'gia', l: 'Giá bán', f: 'money', a: 'r' }, { k: 'gb', l: 'Giá / buổi', a: 'r', f: 'money', v: g => g.soBuoi ? g.gia / g.soBuoi : 0 }, { k: 'hanDung', l: 'Hạn dùng', a: 'r', r: g => g.hanDung ? g.hanDung + ' ngày' : 'Không hạn' },
        { k: 'daBan', l: 'Đã bán', a: 'r', f: 'num', v: g => R('GoiKhach').filter(x => x.goiId === g.id).length }, { k: 'trangThai', l: 'Trạng thái', r: g => badge(g.trangThai || 'Đang dùng') }]
    });
    return tabsDM() + table({
      card: v => ({ title: esc(v.ma), sub: esc(v.ten), meta: 'HSD ' + dmy(v.hanDung), amt: v.loai === '%' ? v.giaTri + '%' : money(v.giaTri), tag: v.trangThai === 'Ngừng' ? badge('Ngừng') : '' }),
      id: 'vc', rows: R('Voucher'), sort: 'hanDung', exportName: 'Voucher', onRow: ed ? id => editVoucher(G('Voucher', id)) : null,
      tools: btn('vcNew', 'Thêm voucher'),
      cols: [{ k: 'ma', l: 'Mã', r: v => `<b class="code">${esc(v.ma)}</b>` }, { k: 'ten', l: 'Mô tả' }, { k: 'giaTri', l: 'Giảm', a: 'r', r: v => v.loai === '%' ? v.giaTri + '%' + (v.giamToiDa ? ' (tối đa ' + short(v.giamToiDa) + ')' : '') : money(v.giaTri) },
        { k: 'toiThieu', l: 'Đơn tối thiểu', f: 'money', a: 'r', zero: '–' }, { k: 'hanDung', l: 'Hạn dùng', f: 'date' },
        { k: 'dung', l: 'Đã dùng', a: 'r', v: v => R('HoaDon').filter(h => ACTIVE_HD(h) && (h.voucherMa || '').toUpperCase() === v.ma.toUpperCase()).length, r: v => { const u = R('HoaDon').filter(h => ACTIVE_HD(h) && (h.voucherMa || '').toUpperCase() === v.ma.toUpperCase()).length; return u + (v.soLuong ? ' / ' + v.soLuong : ''); } },
        { k: 'trangThai', l: 'Trạng thái', v: v => v.hanDung && v.hanDung < today() ? 'Hết hạn' : v.trangThai || 'Đang dùng', r: v => badge(v.hanDung && v.hanDung < today() ? 'Hết hạn' : v.trangThai || 'Đang dùng') }]
    });
  }
};
const tabsDM = () => tabs('dmT', [['dv', 'Dịch vụ', R('DichVu').length], ['sp', 'Sản phẩm & vật tư', R('SanPham').length], ['goi', 'Gói dịch vụ', R('Goi').length], ['vc', 'Voucher', R('Voucher').length]], 'dv');
const svcCount = id => memo('svc30', () => { const a = addDays(today(), -30), hd = new Set(R('HoaDon').filter(h => ACTIVE_HD(h) && h.ngay >= a).map(h => h.id)), m = {}; R('HoaDonCT').forEach(l => { if (hd.has(l.hoaDonId)) { const k = l.loai === 'dunggoi' ? (G('GoiKhach', l.refId) || {}).dichVuId : l.refId; m[k] = (m[k] || 0) + l.sl; } }); return m; })[id] || 0;
ACT.dvNew = () => editSvc(); ACT.spNew = () => editProd(); ACT.goiNew = () => editGoi(); ACT.vcNew = () => editVoucher();
const usedIn = (loai, id) => R('HoaDonCT').some(l => l.loai === loai && l.refId === id);

function editSvc(d = {}) {
  editModal({
    title: d.id ? '✎ ' + esc(d.ten) : '＋ Dịch vụ mới', value: d,
    fields: [{ k: 'ten', l: 'Tên dịch vụ', req: true, af: true, full: true }, { k: 'nhom', l: 'Nhóm', type: 'select', opts: csv(S.set.nhomDichVu) }, { k: 'gia', l: 'Giá', type: 'money', req: true },
      { k: 'thoiLuong', l: 'Thời lượng (phút)', type: 'number', def: 60 }, { k: 'phanTramCong', l: '% công cho thợ', type: 'number', def: 30 },
      { k: 'chuKyNhac', l: 'Nhắc khách quay lại sau (ngày)', type: 'number', help: '0 = không nhắc. VD chăm sóc da 30 ngày' }, { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: ['Đang dùng', 'Ngừng'] },
      { k: 'moTa', l: 'Mô tả (bao gồm gì)', type: 'textarea', full: true, rows: 2 }],
    onSave: v => saveRow('DichVu', Object.assign({ id: uid() }, v)),
    onDelete: d.id ? async () => { if (usedIn('dichvu', d.id)) throw new Error('Dịch vụ đã có trong hoá đơn – hãy chuyển sang Ngừng'); await removeRow('DichVu', d.id); } : null
  });
}
function editProd(p = {}) {
  editModal({
    title: p.id ? '✎ ' + esc(p.ten) : '＋ Sản phẩm / vật tư', value: p,
    fields: [{ k: 'ma', l: 'Mã', def: 'SP' + String(R('SanPham').length + 1).padStart(3, '0') }, { k: 'ten', l: 'Tên', req: true, af: true }, { k: 'loai', l: 'Loại', type: 'select', opts: [['Vật tư', 'Vật tư dùng cho makeup'], ['Bán lẻ', 'Sản phẩm bán lẻ']] },
      { k: 'donVi', l: 'Đơn vị tính', list: ['cái', 'hộp', 'chai', 'tuýp', 'cặp', 'gói', 'cây'] }, { k: 'giaVon', l: 'Giá vốn', type: 'money' }, { k: 'giaBan', l: 'Giá bán', type: 'money' },
      { k: 'tonToiThieu', l: 'Tồn tối thiểu (cảnh báo)', type: 'number', def: 2 }, { k: 'phanTramCong', l: '% hoa hồng bán', type: 'number' }, { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: ['Đang dùng', 'Ngừng'] }],
    onSave: v => saveRow('SanPham', Object.assign({ id: uid() }, v)),
    onDelete: p.id ? async () => { if (usedIn('sanpham', p.id) || R('KhoPhieu').some(k => k.sanPhamId === p.id)) throw new Error('Đã có phát sinh kho / bán – hãy chuyển sang Ngừng'); await removeRow('SanPham', p.id); } : null
  });
}
function editGoi(g = {}) {
  editModal({
    title: g.id ? '✎ ' + esc(g.ten) : '＋ Gói dịch vụ', value: g,
    fields: [{ k: 'ten', l: 'Tên gói', req: true, af: true, full: true, ph: 'VD: Gói cô dâu 3 buổi (thử + ăn hỏi + cưới)' }, { k: 'dichVuId', l: 'Dịch vụ dùng', type: 'select', opts: () => R('DichVu').map(d => [d.id, d.ten]), req: true },
      { k: 'soBuoi', l: 'Số buổi', type: 'number', def: 3, req: true }, { k: 'gia', l: 'Giá bán gói', type: 'money', req: true }, { k: 'hanDung', l: 'Hạn dùng (ngày)', type: 'number', def: 180 },
      { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: ['Đang dùng', 'Ngừng'] }, { k: 'moTa', l: 'Mô tả', type: 'textarea', full: true, rows: 2 }],
    onSave: v => saveRow('Goi', Object.assign({ id: uid() }, v)),
    onDelete: g.id ? async () => { if (R('GoiKhach').some(x => x.goiId === g.id)) throw new Error('Gói đã bán cho khách – hãy chuyển sang Ngừng'); await removeRow('Goi', g.id); } : null
  });
}
function editVoucher(v = {}) {
  editModal({
    title: v.id ? '✎ Voucher ' + esc(v.ma) : '＋ Voucher', value: v,
    fields: [{ k: 'ma', l: 'Mã', req: true, af: true, ph: 'VD: CUOI2026' }, { k: 'ten', l: 'Mô tả' }, { k: 'loai', l: 'Kiểu giảm', type: 'select', opts: [['%', 'Phần trăm'], ['tien', 'Số tiền']] },
      { k: 'giaTri', l: 'Giá trị giảm', type: 'money', req: true }, { k: 'giamToiDa', l: 'Giảm tối đa (nếu %)', type: 'money' }, { k: 'toiThieu', l: 'Đơn tối thiểu', type: 'money' },
      { k: 'hanDung', l: 'Hạn dùng', type: 'date' }, { k: 'soLuong', l: 'Số lượt dùng (0 = không giới hạn)', type: 'number' }, { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: ['Đang dùng', 'Ngừng'] }],
    onSave: x => { x.ma = x.ma.toUpperCase().replace(/\s/g, ''); if (R('Voucher').some(y => y.id !== x.id && y.ma === x.ma)) throw new Error('Mã đã tồn tại'); return saveRow('Voucher', Object.assign({ id: uid() }, x)); },
    onDelete: v.id ? () => removeRow('Voucher', v.id) : null
  });
}

/* ---------- Gói của khách (liệu trình) ---------- */
PAGES.goi = {
  title: 'Gói & liệu trình',
  sub: () => 'Gói nhiều buổi khách đã mua: đã dùng, còn lại, hạn dùng',
  render() {
    const tt = S.ui.goiS || '';
    const rows = R('GoiKhach').filter(g => !tt || pkgState(g).tt === tt);
    return table({
      card: g => ({ img: avatar(custName(g.khachId), null), title: esc(custName(g.khachId)), sub: esc(g.ten), meta: 'HSD ' + dmy(g.hanDung), amt: 'còn ' + pkgState(g).con + '/' + g.tongBuoi, tag: badge(pkgState(g).tt) }),
      id: 'gk', rows, sort: 'ngayMua', exportName: 'GoiCuaKhach', onRow: canEdit('goi') ? id => editPkg(G('GoiKhach', id)) : null,
      tools: `<select class="inp sm" onchange="S.ui.goiS=this.value;render()">${optHTML([['', 'Mọi tình trạng'], 'Còn buổi', 'Sắp hết hạn', 'Hết buổi', 'Hết hạn'], tt)}</select>${canEdit('goi') ? '<button class="btn pri sm" data-act="gkNew">＋ Thêm gói cho khách</button>' : ''}`,
      cols: [
        { k: 'khach', l: 'Khách hàng', v: g => custName(g.khachId), r: g => `<span class="row gap-s">${avatar(custName(g.khachId), null, 'sm')}<b>${esc(custName(g.khachId))}</b></span>` },
        { k: 'ten', l: 'Gói' }, { k: 'ngayMua', l: 'Ngày mua', f: 'date' },
        { k: 'dung', l: 'Đã dùng', v: g => pkgState(g).used, r: g => `${pkgState(g).used}/${g.tongBuoi} ${meter(pkgState(g).used, g.tongBuoi)}` },
        { k: 'con', l: 'Còn lại', a: 'r', f: 'num', v: g => Math.max(0, pkgState(g).con), sum: true },
        { k: 'hanDung', l: 'Hạn dùng', f: 'date' }, { k: 'giaMua', l: 'Giá mua', f: 'money', a: 'r', sum: true },
        { k: 'tt', l: 'Tình trạng', v: g => pkgState(g).tt, r: g => badge(pkgState(g).tt) }
      ]
    });
  }
};
ACT.gkNew = () => editPkg();
function editPkg(g = {}) {
  editModal({
    title: g.id ? '✎ Sửa gói của khách' : '＋ Thêm gói cho khách', value: g, size: 'md',
    fields: [{ k: 'khachId', l: 'Khách hàng', type: 'select', req: true, opts: () => R('KhachHang').map(k => [k.id, k.ten + ' · ' + k.sdt]), blank: '— chọn —' },
      { k: 'goiId', l: 'Loại gói', type: 'select', opts: () => R('Goi').map(x => [x.id, x.ten]), blank: '— gói tự do —' }, { k: 'ten', l: 'Tên gói', req: true },
      { k: 'dichVuId', l: 'Dịch vụ', type: 'select', opts: () => R('DichVu').map(d => [d.id, d.ten]), req: true }, { k: 'tongBuoi', l: 'Tổng số buổi', type: 'number', req: true },
      { k: 'daDungNgoai', l: 'Buổi đã dùng ngoài app', type: 'number', help: 'Khi chuyển dữ liệu cũ sang' }, { k: 'giaMua', l: 'Giá mua', type: 'money' },
      { k: 'ngayMua', l: 'Ngày mua', type: 'date', def: today() }, { k: 'hanDung', l: 'Hạn dùng', type: 'date' }, { k: 'ghiChu', l: 'Ghi chú', type: 'textarea', full: true, rows: 2 },
      { type: 'html', full: true, html: g.id ? `<small class="muted">ⓘ Đã dùng trong hoá đơn: ${sum(pkgUses()[g.id] || [], 'sl')}${g.hoaDonId ? ' · Bán trong hoá đơn ' + esc((G('HoaDon', g.hoaDonId) || {}).ma || '') : ''}</small>` : '' }],
    after: m => { const s = m.querySelector('[data-k=goiId]'); s.onchange = () => { const x = G('Goi', s.value); if (!x) return; m.querySelector('[data-k=ten]').value = x.ten; m.querySelector('[data-k=dichVuId]').value = x.dichVuId; m.querySelector('[data-k=tongBuoi]').value = x.soBuoi; m.querySelector('[data-k=giaMua]').value = num(x.gia); if (x.hanDung) m.querySelector('[data-k=hanDung]').value = addDays(m.querySelector('[data-k=ngayMua]').value || today(), x.hanDung); }; },
    onSave: v => saveRow('GoiKhach', Object.assign({ id: uid() }, v)),
    onDelete: g.id ? async () => { if ((pkgUses()[g.id] || []).length) throw new Error('Gói đã được dùng trong hoá đơn'); await removeRow('GoiKhach', g.id); } : null
  });
}

/* ---------- Kho mỹ phẩm & vật tư ---------- */
PAGES.kho = {
  title: 'Kho mỹ phẩm',
  sub: () => 'Mỹ phẩm, mi giả, keo, vật tư makeup và sản phẩm bán lẻ: nhập – xuất – kiểm kê',
  render() {
    const tab = curTab('khoT', 'ton'), st = stockOf(), ed = canEdit('kho');
    const prods = R('SanPham').filter(p => p.trangThai !== 'Ngừng');
    const low = prods.filter(p => stockState(p) !== 'Đủ hàng');
    const head = `<div class="kpis">${kpi('Mặt hàng', num(prods.length), '', 'k1', 'kho')}${kpi('Giá trị tồn kho', money(sum(prods, p => Math.max(0, (st[p.id] || {}).ton || 0) * p.giaVon)), 'Theo giá vốn', 'k2', 'thuchi')}${kpi('Sắp hết / hết hàng', num(low.length), low.slice(0, 3).map(p => esc(p.ten)).join(', '), low.length ? 'k4' : 'k3', 'baocao')}</div>
      ${tabs('khoT', [['ton', 'Tồn kho'], ['phieu', 'Phiếu nhập / xuất']], 'ton')}`;
    const tools = ed ? `<button class="btn sm" data-act="khoIn">⬇ Nhập kho</button><button class="btn sm" data-act="khoOut">⬆ Xuất dùng</button><button class="btn sm" data-act="khoCount">☑ Kiểm kê</button>` : '';
    if (tab === 'ton') return head + table({
      card: p => ({ title: esc(p.ten), sub: esc(p.ma) + ' · tối thiểu ' + num(p.tonToiThieu), amt: num((st[p.id] || {}).ton) + ' ' + esc(p.donVi), tag: badge(stockState(p)) }),
      id: 'ton', rows: prods, sort: 'ten', sortDir: 1, pageSize: 25, exportName: 'TonKho', tools,
      rowCls: p => stockState(p) === 'Hết hàng' ? 'late' : '',
      cols: [{ k: 'ma', l: 'Mã' }, { k: 'ten', l: 'Sản phẩm', r: p => `<b>${esc(p.ten)}</b> <span class="tag">${esc(p.loai)}</span>` }, { k: 'donVi', l: 'ĐVT' },
        { k: 'nhap', l: 'Nhập', a: 'r', f: 'num', v: p => (st[p.id] || {}).nhap }, { k: 'xuat', l: 'Xuất dùng', a: 'r', f: 'num', v: p => (st[p.id] || {}).xuat }, { k: 'ban', l: 'Bán', a: 'r', f: 'num', v: p => (st[p.id] || {}).ban },
        { k: 'kk', l: 'Điều chỉnh KK', a: 'r', f: 'num', v: p => (st[p.id] || {}).kk }, { k: 'ton', l: 'Tồn', a: 'r', v: p => (st[p.id] || {}).ton, r: p => `<b>${num((st[p.id] || {}).ton)}</b>` },
        { k: 'tonToiThieu', l: 'Tối thiểu', a: 'r', f: 'num' }, { k: 'gt', l: 'Giá trị tồn', a: 'r', f: 'money', v: p => Math.max(0, (st[p.id] || {}).ton) * p.giaVon, sum: true },
        { k: 'tt', l: 'Tình trạng', v: p => stockState(p), r: p => badge(stockState(p)) }]
    });
    return head + table({
      card: k => ({ title: esc((G('SanPham', k.sanPhamId) || {}).ten), sub: esc(k.ghiChu || ''), meta: dmy(k.ngay), amt: num(k.soLuong), tag: badge(k.loai) }),
      id: 'kp', rows: R('KhoPhieu'), sort: 'ngay', exportName: 'PhieuKho', tools, onRow: ed ? id => editStockMove(G('KhoPhieu', id)) : null,
      cols: [{ k: 'ngay', l: 'Ngày', f: 'date' }, { k: 'loai', l: 'Loại', r: k => badge(k.loai) },
        { k: 'sp', l: 'Sản phẩm', v: k => (G('SanPham', k.sanPhamId) || {}).ten }, { k: 'soLuong', l: 'Số lượng', a: 'r', f: 'num' }, { k: 'donGia', l: 'Đơn giá', a: 'r', f: 'money', zero: '–' },
        { k: 'tt', l: 'Thành tiền', a: 'r', f: 'money', v: k => k.soLuong * k.donGia, sum: true, zero: '–' }, { k: 'ghiChu', l: 'Ghi chú' }, { k: 'nguoiLap', l: 'Người lập' }]
    });
  }
};
ACT.khoIn = () => editStockMove({ loai: 'Nhập' });
ACT.khoOut = () => editStockMove({ loai: 'Xuất dùng' });
ACT.khoCount = () => stockCount();
function editStockMove(k = {}) {
  editModal({
    title: (k.id ? '✎ ' : '') + (k.loai === 'Nhập' ? '⬇ Nhập kho' : k.loai === 'Kiểm kê' ? 'Phiếu kiểm kê' : '⬆ Xuất dùng'), value: k, size: 'sm',
    fields: [{ k: 'sanPhamId', l: 'Sản phẩm', type: 'select', req: true, blank: '— chọn —', opts: () => R('SanPham').filter(p => p.trangThai !== 'Ngừng').map(p => [p.id, p.ten + ' (tồn ' + num((stockOf()[p.id] || {}).ton) + ')']) },
      { k: 'soLuong', l: 'Số lượng', type: 'number', req: true }, ...(k.loai === 'Nhập' ? [{ k: 'donGia', l: 'Đơn giá nhập', type: 'money' }, { k: 'ghiSo', l: 'Ghi chi phí vào sổ thu chi', type: 'check', def: !k.id }] : []),
      { k: 'ngay', l: 'Ngày', type: 'date', def: today() }, { k: 'ghiChu', l: 'Ghi chú', ph: k.loai === 'Nhập' ? 'Nhà cung cấp...' : 'Dùng cho...' }],
    after: m => { const s = m.querySelector('[data-k=sanPhamId]'), g = m.querySelector('[data-k=donGia]'); if (s && g) s.addEventListener('change', () => { const p = G('SanPham', s.value); if (p && !parseMoney(g.value)) g.value = num(p.giaVon); }); },
    onSave: async v => {
      const ghi = v.ghiSo; delete v.ghiSo;
      const row = Object.assign({ id: uid(), nguoiLap: S.user.ten }, v);
      const ops = [{ op: 'save', table: 'KhoPhieu', row }];
      if (ghi && v.donGia * v.soLuong > 0 && canEdit('thuchi')) ops.push({ op: 'save', table: 'ThuChi', row: { id: uid(), ngay: v.ngay, loai: 'Chi', danhMuc: 'Mỹ phẩm & vật tư', soTien: v.donGia * v.soLuong, phuongThuc: 'Tiền mặt', refId: row.id, ghiChu: 'Nhập ' + v.soLuong + ' ' + ((G('SanPham', v.sanPhamId) || {}).ten || ''), nguoiLap: S.user.ten } });
      await batch(ops);
    },
    onDelete: k.id ? () => removeRow('KhoPhieu', k.id) : null
  });
}
function stockCount() {
  const prods = R('SanPham').filter(p => p.trangThai !== 'Ngừng'), st = stockOf();
  const m = modal({
    title: '☑ Kiểm kê kho', size: 'md',
    body: `<p class="muted">Nhập số lượng đếm thực tế. Chỉ mặt hàng có chênh lệch mới tạo phiếu điều chỉnh.</p><div class="count-list">${prods.map(p => `<div class="kv"><span><b>${esc(p.ten)}</b><br><small class="muted">Sổ sách: ${num((st[p.id] || {}).ton)} ${esc(p.donVi)}</small></span><input class="inp sm w-120" type="number" data-cnt="${p.id}" placeholder="${(st[p.id] || {}).ton}"></div>`).join('')}</div>`,
    foot: `<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn pri" id="cntOk">Lưu kiểm kê</button>`
  });
  $('#cntOk', m).onclick = async () => {
    const ops = [];
    $$('[data-cnt]', m).forEach(i => { if (i.value === '') return; const d = +i.value - ((st[i.dataset.cnt] || {}).ton || 0); if (d) ops.push({ op: 'save', table: 'KhoPhieu', row: { id: uid(), ngay: today(), sanPhamId: i.dataset.cnt, loai: 'Kiểm kê', soLuong: d, donGia: 0, ghiChu: 'Kiểm kê: thực tế ' + i.value, nguoiLap: S.user.ten } }); });
    if (!ops.length) { m.close(); return toast('Không có chênh lệch'); }
    try { await batch(ops); m.close(); toast(`Đã điều chỉnh ${ops.length} mặt hàng`); render(); } catch (e) { fail(e); }
  };
}
