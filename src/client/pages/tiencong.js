/* ===== Thợ & tiền công | Thu chi ===== */
PAGES.tiencong = {
  title: 'Thợ & tiền công',
  sub: () => 'Tiền công theo % dịch vụ hoặc % riêng, cộng lương cứng và tip',
  render() {
    const tab = curTab('tcT', 'pay');
    return tabs('tcT', [['pay', 'Tiền công'], ['staff', 'Danh sách thợ & nhân viên', staffList(true).length]], 'pay') + (tab === 'pay' ? payPage() : staffPage());
  }
};
function payPage() {
  const [a, b] = getPeriod('tcP');
  let rows = payroll(a, b);
  if (ownOnly()) rows = rows.filter(r => r.id === S.user.id);
  const cards = rows.filter(r => r.nv.vaiTro === 'tho' || r.tong).slice(0, 8).map(r => `<div class="pay-card click" data-act="payView" data-id="${r.id}">
      <div class="row gap-s">${avatar(r.nv.ten, r.nv.mau)}<div><b>${esc(r.nv.ten)}</b><small class="muted">${esc(r.nv.chuyenMon || roleName(r.nv.vaiTro))}</small></div></div>
      <div class="pc-3"><div><small>Lượt</small><b>${num(r.luot)}</b></div><div><small>Làm ra</small><b>${short(r.lamRa)}</b></div><div><small>Tiền công</small><b>${short(r.tienCong)}</b></div></div>
      <div class="kv"><span>Còn phải trả</span><b class="pri-t">${money(r.con)}</b></div></div>`).join('');
  return `<div class="cal-tools">${periodPicker('tcP')}<span class="muted small">Lương cứng tính theo ${rows[0] ? rows[0].mo : monthsIn(a, b)} tháng của kỳ</span></div>
    <div class="pay-cards">${cards}</div>
    ${table({
      id: 'tc', rows, sort: 'lamRa', exportName: 'TienCong_' + a + '_' + b, onRow: id => payDetail(id, a, b), noPage: true,
      cols: [
        { k: 'ten', l: 'Thợ', v: r => r.nv.ten, r: r => `<span class="row gap-s">${avatar(r.nv.ten, r.nv.mau, 'sm')}<b>${esc(r.nv.ten)}</b></span>` },
        { k: 'luot', l: 'Lượt dịch vụ', a: 'r', f: 'num', sum: true }, { k: 'lamRa', l: 'Doanh thu làm ra', a: 'r', f: 'money', sum: true },
        { k: 'tienCong', l: 'Tiền công', a: 'r', f: 'money', sum: true }, { k: 'tip', l: 'Tip', a: 'r', f: 'money', sum: true },
        { k: 'luong', l: 'Lương cứng', a: 'r', f: 'money', sum: true }, { k: 'tong', l: 'Tổng thu nhập', a: 'r', f: 'money', sum: true, r: r => `<b>${money(r.tong)}</b>` },
        { k: 'daTra', l: 'Đã trả', a: 'r', f: 'money', sum: true }, { k: 'con', l: 'Còn phải trả', a: 'r', f: 'money', sum: true, r: r => `<b class="${r.con > 0 ? 'pri-t' : ''}">${money(r.con)}</b>` }
      ]
    })}`;
}
ACT.payView = el => { const [a, b] = getPeriod('tcP'); payDetail(el.dataset.id, a, b); };
function payDetail(id, a, b) {
  const r = payroll(a, b).find(x => x.id === id); if (!r) return;
  const kv = (l, v, cls = '') => `<div class="kv ${cls}"><span>${l}</span><b>${v}</b></div>`;
  const m = modal({
    title: '💰 Tiền công · ' + esc(r.nv.ten), size: 'lg',
    body: `<div class="inv-head"><div class="row gap">${avatar(r.nv.ten, r.nv.mau, 'lg')}<div><b>${esc(r.nv.ten)}</b><div class="muted">${dmy(a)} – ${dmy(b)} · ${r.nv.kieuCong === 'rieng' ? 'Công riêng ' + r.nv.phanTramCong + '%' : 'Công theo % dịch vụ'}</div></div></div><div class="big pri-t">${money(r.con)}</div></div>
      <div class="grid g2">${kv('Lượt dịch vụ', num(r.luot))}${kv('Doanh thu làm ra', money(r.lamRa))}${kv('Tiền công', money(r.tienCong))}${kv('Tip', money(r.tip))}${kv(`Lương cứng (${r.mo} tháng)`, money(r.luong))}${kv('Đã trả', money(r.daTra))}${kv('Còn phải trả', money(r.con), 'em')}</div>
      <div class="sec-t">Chi tiết từng dịch vụ</div>
      ${table({
        id: 'tcd', rows: r.lines, sort: 'ngay', pageSize: 10, exportName: 'TienCong_' + r.nv.ten,
        cols: [{ k: 'ngay', l: 'Ngày', f: 'date' }, { k: 'hd', l: 'Số HĐ', v: l => (G('HoaDon', l.hoaDonId) || {}).ma }, { k: 'kh', l: 'Khách', v: l => { const h = G('HoaDon', l.hoaDonId) || {}; return custName(h.khachId) || h.tenKhach || 'Khách lẻ'; } },
          { k: 'ten', l: 'Dịch vụ' }, { k: 'giaTriCong', l: 'Giá trị tính công', a: 'r', f: 'money', sum: true }, { k: 'phanTramCong', l: '% công', a: 'r', f: 'pct' }, { k: 'tienCong', l: 'Tiền công', a: 'r', f: 'money', sum: true }]
      })}`,
    foot: `<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>${canEdit('tiencong') && r.con > 0 ? `<button class="btn pri" id="payNow">💸 ${t('Trả lương')}</button>` : ''}`
  });
  const p = $('#payNow', m);
  if (p) p.onclick = () => {
    m.close();
    editModal({
      title: 'Trả lương ' + esc(r.nv.ten), size: 'sm',
      fields: [{ k: 'soTien', l: 'Số tiền trả', type: 'money', def: r.con, req: true, af: true }, { k: 'phuongThuc', l: 'Hình thức', type: 'select', opts: csv(S.set.phuongThuc) }, { k: 'ngay', l: 'Ngày trả', type: 'date', def: today() }, { k: 'ghiChu', l: 'Ghi chú', def: `Lương ${dmy(a)}–${dmy(b)}` }],
      onSave: v => saveRow('ThuChi', Object.assign({ id: uid(), loai: 'Chi', danhMuc: 'Lương thợ', nhanVienId: r.id, ky: r.key, nguoiLap: S.user.ten }, v))
    });
  };
}
function staffPage() {
  const ed = canEdit('tiencong') || canEdit('caidat');
  return table({
    card: n => ({ img: avatar(n.ten, n.mau), title: esc(n.ten), sub: esc(roleName(n.vaiTro)) + (n.chuyenMon ? ' · ' + esc(n.chuyenMon) : ''), tag: badge(n.trangThai || 'Đang làm') }),
    id: 'nv', rows: staffList(true), noPage: true, exportName: 'NhanVien', onRow: ed ? id => editStaff(G('NhanVien', id)) : null,
    tools: ed ? '<button class="btn pri sm" data-act="nvNew">＋ Thêm thợ / nhân viên</button>' : '',
    cols: [
      { k: 'ten', l: 'Họ tên', r: n => `<span class="row gap-s">${avatar(n.ten, n.mau, 'sm')}<span><b>${esc(n.ten)}</b><br><small class="muted">${esc(n.sdt)}</small></span></span>` },
      { k: 'vaiTro', l: 'Vai trò', v: n => roleName(n.vaiTro) }, { k: 'chuyenMon', l: 'Chuyên môn' },
      { k: 'kieuCong', l: 'Cách tính công', v: n => n.kieuCong === 'rieng' ? `Riêng ${n.phanTramCong}%` : 'Theo % dịch vụ' },
      { k: 'luongCung', l: 'Lương cứng / tháng', a: 'r', f: 'money', zero: '–' },
      { k: 'tenDangNhap', l: 'Tài khoản', r: n => n.tenDangNhap ? `<code>${esc(n.tenDangNhap)}</code>${n.coTaiKhoan ? '' : ' <span class="badge o">chưa đặt mật khẩu</span>'}` : '<span class="muted">—</span>' },
      { k: 'trangThai', l: 'Trạng thái', r: n => badge(n.trangThai === 'Nghỉ' ? 'Nghỉ' : 'Đang làm việc') }
    ]
  });
}
ACT.nvNew = () => editStaff();
function editStaff(n = {}) {
  const isNew = !n.id, admin = canEdit('caidat');
  const m = editModal({
    title: isNew ? '＋ Thợ / nhân viên' : '✎ ' + esc(n.ten), value: n, size: 'md',
    fields: [{ k: 'ten', l: 'Họ tên', req: true, af: true }, { k: 'sdt', l: 'Số điện thoại' },
      { k: 'vaiTro', l: 'Vai trò', type: 'select', opts: ROLES.filter(r => admin || r[0] !== 'admin'), def: 'tho', ro: !admin }, { k: 'chuyenMon', l: 'Chuyên môn', list: ['Makeup', 'Makeup & làm tóc', 'Làm tóc', 'Tư vấn váy cưới', 'Chăm sóc da', 'Lễ tân'] },
      { k: 'kieuCong', l: 'Cách tính công', type: 'select', opts: [['dichvu', 'Theo % của từng dịch vụ'], ['rieng', '% riêng của thợ này']] }, { k: 'phanTramCong', l: '% công riêng', type: 'number' },
      { k: 'luongCung', l: 'Lương cứng / tháng', type: 'money' }, { k: 'mau', l: 'Màu trên lịch', type: 'color', def: PALETTE[R('NhanVien').length % PALETTE.length] },
      { k: 'thuTu', l: 'Thứ tự cột trên lịch', type: 'number' }, { k: 'trangThai', l: 'Trạng thái', type: 'select', opts: [['Đang làm', 'Đang làm'], ['Nghỉ', 'Đã nghỉ']] },
      ...(admin ? [{ type: 'section', l: 'Tài khoản đăng nhập' }, { k: 'tenDangNhap', l: 'Tên đăng nhập', help: 'Để trống nếu người này không dùng app' }, { k: 'matKhauMoi', l: isNew ? 'Mật khẩu' : 'Đặt mật khẩu mới (để trống = giữ nguyên)', type: 'password' }] : [])],
    onSave: async v => {
      const pw = v.matKhauMoi; delete v.matKhauMoi;
      if (v.tenDangNhap) v.tenDangNhap = v.tenDangNhap.toLowerCase().replace(/\s/g, '');
      if (!admin) { delete v.tenDangNhap; delete v.vaiTro; }
      const row = await saveRow('NhanVien', Object.assign({ id: uid() }, v));
      if (pw) await api('setPassword', S.token, row.id, pw);
      else if (isNew && v.tenDangNhap) toast('Nhớ đặt mật khẩu để nhân viên đăng nhập được', 'warn');
      await loadAll();
    },
    onDelete: !isNew && admin && n.vaiTro !== 'admin' ? async () => { if (R('HoaDonCT').some(l => l.thoId === n.id) || R('LichHen').some(l => l.thoId === n.id)) throw new Error('Đã có dữ liệu – hãy chuyển trạng thái sang Đã nghỉ'); await removeRow('NhanVien', n.id); } : null
  });
  return m;
}

/* ---------- Thu chi ---------- */
PAGES.thuchi = {
  title: 'Thu chi',
  sub: () => 'Sổ thu chi: mặt bằng, điện nước, quảng cáo, lương thợ, giặt ủi, nhập đồ...',
  render() {
    const [a, b] = getPeriod('tcBk');
    const fl = S.ui.tcL || '';
    const rows = R('ThuChi').filter(x => x.ngay >= a && x.ngay <= b && (!fl || x.loai === fl));
    const cf = cashFlow(a, b), held = R('DonThue').filter(d => d.trangThai === 'Đang thuê');
    const all = R('ThuChi').filter(x => x.ngay >= a && x.ngay <= b);
    const cats = Object.entries(groupBy(all.filter(x => x.loai === 'Chi'), x => x.danhMuc)).map(([k, v]) => ({ k, v: sum(v, 'soTien') })).sort((x, y) => y.v - x.v);
    return `<div class="kpis">${kpi('Tiền vào', money(cf.vao), 'Khách trả + phiếu thu', 'k1', 'hoadon')}${kpi('Tiền ra', money(cf.ra), 'Phiếu chi', 'k4', 'thuchi')}${kpi('Còn lại', signed(cf.con), '', 'k2', 'baocao')}${kpi('Cọc đang giữ', money(sum(held, 'cocDaNhan')), 'Tính riêng, phải hoàn', 'k3', 'donthue')}</div>
      <div class="two"><div>${table({
        id: 'tcb', rows, sort: 'ngay', exportName: 'ThuChi', onRow: canEdit('thuchi') ? id => editCash(G('ThuChi', id)) : null,
        tools: `${periodPicker('tcBk')}<select class="inp sm" onchange="S.ui.tcL=this.value;render()">${optHTML([['', 'Thu & chi'], 'Thu', 'Chi'], fl)}</select>${canEdit('thuchi') ? '<button class="btn sm" data-act="cashIn">＋ Thu</button><button class="btn pri sm" data-act="cashOut">－ Chi</button>' : ''}`,
        card: x => ({ title: esc(x.danhMuc), sub: esc(x.ghiChu) + (x.nhanVienId ? ' · ' + esc(staffName(x.nhanVienId)) : ''), meta: dmy(x.ngay) + ' · ' + esc(x.phuongThuc), amt: `<span class="${x.loai === 'Chi' ? 'warn-t' : 'ok-t'}">${x.loai === 'Chi' ? '−' : '+'}${money(x.soTien)}</span>` }),
        cols: [{ k: 'ngay', l: 'Ngày', f: 'date' }, { k: 'loai', l: 'Loại', r: x => badge(x.loai) }, { k: 'danhMuc', l: 'Danh mục' },
          { k: 'ghiChu', l: 'Diễn giải', r: x => esc(x.ghiChu) + (x.nhanVienId ? ` <span class="muted">· ${esc(staffName(x.nhanVienId))}</span>` : '') }, { k: 'phuongThuc', l: 'Hình thức' },
          { k: 'soTien', l: 'Số tiền', a: 'r', v: x => x.loai === 'Chi' ? -x.soTien : x.soTien, r: x => `<b class="${x.loai === 'Chi' ? 'warn-t' : 'ok-t'}">${x.loai === 'Chi' ? '−' : '+'}${money(x.soTien)}</b>`, sum: rr => money(sum(rr, x => x.loai === 'Chi' ? -x.soTien : x.soTien)) },
          { k: 'nguoiLap', l: 'Người lập' }]
      })}</div>
      ${card('Chi theo danh mục', cats.length ? cats.map(c => `<div class="bar-row"><span>${esc(c.k)}</span>${meter(c.v, cats[0].v)}<b>${short(c.v)}</b></div>`).join('') : '<div class="empty">Chưa có khoản chi</div>', '', 'side-card')}</div>`;
  }
};
ACT.cashIn = () => editCash({ loai: 'Thu' });
ACT.cashOut = () => editCash({ loai: 'Chi' });
function editCash(x = {}) {
  const thu = x.loai === 'Thu';
  editModal({
    title: (x.id ? '✎ ' : '') + (thu ? 'Phiếu thu' : 'Phiếu chi'), value: x, size: 'sm',
    fields: [{ k: 'loai', l: 'Loại', type: 'select', opts: ['Thu', 'Chi'] }, { k: 'danhMuc', l: 'Danh mục', type: 'select', opts: csv(thu ? S.set.danhMucThu : S.set.danhMucChi) },
      { k: 'soTien', l: 'Số tiền', type: 'money', req: true, af: true }, { k: 'ngay', l: 'Ngày', type: 'date', def: today() },
      { k: 'phuongThuc', l: 'Hình thức', type: 'select', opts: csv(S.set.phuongThuc) }, { k: 'nhanVienId', l: 'Nhân viên (nếu là lương)', type: 'select', blank: '—', opts: () => staffList(true).map(n => [n.id, n.ten]) },
      { k: 'ghiChu', l: 'Diễn giải', full: true }],
    after: m => { const l = m.querySelector('[data-k=loai]'), d = m.querySelector('[data-k=danhMuc]'); l.onchange = () => { d.innerHTML = optHTML(csv(l.value === 'Thu' ? S.set.danhMucThu : S.set.danhMucChi)); }; },
    onSave: v => saveRow('ThuChi', Object.assign({ id: uid(), nguoiLap: S.user.ten }, v)),
    onDelete: x.id ? () => removeRow('ThuChi', x.id) : null
  });
}
