/* ===== Khách hàng: hạng, điểm, số đo, sự kiện, sinh nhật, nhắc quay lại ===== */
PAGES.khachhang = {
  title: 'Khách hàng',
  sub: () => 'Hạng thành viên, điểm thưởng, số đo, ngày cưới / sự kiện',
  render() {
    const tab = curTab('khT', 'list');
    const bd = birthdays(), ev = upcomingEvents(), rb = winBack();
    return tabs('khT', [['list', 'Danh sách', R('KhachHang').length], ['bd', 'Sinh nhật 30 ngày tới', bd.length], ['ev', 'Sự kiện sắp tới', ev.length], ['rb', 'Nhắc quay lại', rb.length]], 'list')
      + (tab === 'list' ? custTable() : tab === 'bd' ? simpleCustList('khbd', bd, 'Sinh nhật', x => `${dm(x.k.ngaySinh)} <span class="muted">(${x.d === 0 ? 'hôm nay 🎂' : 'còn ' + x.d + ' ngày'})</span>`)
        : tab === 'ev' ? simpleCustList('khev', ev, 'Sự kiện', x => `<b>${esc(x.k.loaiSuKien || 'Sự kiện')}</b> ${dmy(x.k.ngaySuKien)} <span class="muted">(còn ${x.d} ngày)</span>${x.note ? `<br><small class="${x.warn ? 'warn-t' : 'muted'}">${x.note}</small>` : ''}`)
          : simpleCustList('khrb', rb, 'Lý do', x => `${esc(x.why)} <span class="muted">· lần cuối ${dmy(x.last)}</span>`));
  }
};
ACT.khNew = () => editCust();
ACT.khMenu = el => viewCust(el.dataset.id);

function custTable() {
  const hs = S.set.hang || [];
  const hf = S.ui.khH || '';
  const rows = R('KhachHang').filter(k => !hf || tierOf(cstat(k.id).tongChi).ten === hf);
  return table({
    id: 'kh', rows, sort: 'ma', pageSize: 20, exportName: 'KhachHang', onRow: id => viewCust(id),
    tools: `<select class="inp sm" onchange="S.ui.khH=this.value;render()">${optHTML([['', 'Mọi hạng']].concat(hs.map(h => h.ten)), hf)}</select>${canEdit('khachhang') ? `<button class="btn pri sm" data-act="khNew">＋ ${t('Thêm khách')}</button>` : ''}`,
    text: k => k.ten + ' ' + k.sdt + ' ' + k.ma,
    card: k => { const s = cstat(k.id); return { img: avatar(k.ten, null), title: esc(k.ten), sub: esc(k.sdt), meta: s.no ? `<span class="warn-t">Còn nợ ${money(s.no)}</span>` : k.ngaySuKien && k.ngaySuKien >= today() ? `💍 ${esc(k.loaiSuKien || 'Sự kiện')} ${dmy(k.ngaySuKien)}` : '', amt: s.tongChi ? money(s.tongChi) : '', tag: tierBadge(k.id) }; },
    cols: [
      { k: 'ma', l: 'Mã', r: k => `<span class="muted">${esc(k.ma)}</span>` },
      { k: 'ten', l: 'Khách hàng', r: k => `<span class="row gap-s">${avatar(k.ten, null, 'sm')}<span><b>${esc(k.ten)}</b><br><small class="muted">${esc(k.sdt)}</small></span></span>` },
      { k: 'sdt', l: 'SĐT', cls: 'hide-m' },
      { k: 'hang', l: 'Hạng', v: k => tierOf(cstat(k.id).tongChi).ten, r: k => tierBadge(k.id) },
      { k: 'diem', l: 'Điểm', a: 'r', f: 'num', v: k => cstat(k.id).diem },
      { k: 'tongChi', l: 'Tổng chi', a: 'r', f: 'money', v: k => cstat(k.id).tongChi, sum: true },
      { k: 'soLan', l: 'Lần đến', a: 'r', f: 'num', v: k => cstat(k.id).soLan },
      { k: 'lanCuoi', l: 'Lần cuối', f: 'date', v: k => cstat(k.id).lanCuoi },
      { k: 'ngaySuKien', l: 'Sự kiện', v: k => k.ngaySuKien, r: k => k.ngaySuKien ? `${esc(k.loaiSuKien || '')} ${dmy(k.ngaySuKien)}` : '' },
      { k: 'no', l: 'Còn nợ', a: 'r', f: 'money', zero: '–', v: k => cstat(k.id).no, sum: true }
    ]
  });
}
function simpleCustList(id, rows, l2, r2) {
  return table({
    id, rows, noPage: true, exportName: id, onRow: rid => { const x = rows.find(r => r.id === rid); if (x) viewCust(x.k.id); },
    cols: [
      { k: 'ten', l: 'Khách hàng', v: x => x.k.ten, r: x => `<span class="row gap-s">${avatar(x.k.ten, null, 'sm')}<b>${esc(x.k.ten)}</b></span>` },
      { k: 'sdt', l: 'SĐT', v: x => x.k.sdt, r: x => `${esc(x.k.sdt)} ${x.k.sdt ? `<a class="btn sm ghost" href="https://zalo.me/${esc(x.k.sdt.replace(/\D/g, ''))}" target="_blank" rel="noopener">Zalo</a>` : ''}` },
      { k: 'hang', l: 'Hạng', v: x => tierOf(cstat(x.k.id).tongChi).ten, r: x => tierBadge(x.k.id) },
      { k: 'info', l: l2, v: x => x.sort, r: r2 }
    ], text: x => x.k.ten + ' ' + x.k.sdt
  });
}
function birthdays() {
  return memo('bd', () => {
    const td = parseD(today()), out = [];
    R('KhachHang').forEach(k => {
      if (!k.ngaySinh) return;
      const b = parseD(k.ngaySinh); let nb = new Date(td.getFullYear(), b.getMonth(), b.getDate());
      if (nb < td) nb.setFullYear(td.getFullYear() + 1);
      const d = Math.round((nb - td) / 864e5);
      if (d <= 30) out.push({ id: 'bd' + k.id, k, d, sort: d });
    });
    return out.sort((a, b) => a.d - b.d);
  });
}
function upcomingEvents() {
  return memo('ev', () => R('KhachHang').filter(k => k.ngaySuKien && k.ngaySuKien >= today() && diffDays(today(), k.ngaySuKien) <= 45).map(k => {
    const d = diffDays(today(), k.ngaySuKien);
    const hasAppt = R('LichHen').some(x => x.khachId === k.id && x.ngay === k.ngaySuKien && x.trangThai !== 'Huỷ');
    const hasRent = R('DonThue').some(x => x.khachId === k.id && x.trangThai !== 'Huỷ' && x.ngayLay <= k.ngaySuKien && x.ngayTra >= k.ngaySuKien);
    const miss = [!hasAppt && 'chưa có lịch makeup ngày sự kiện', !hasRent && 'chưa có đơn thuê đồ'].filter(Boolean);
    return { id: 'ev' + k.id, k, d, sort: d, warn: miss.length > 0, note: miss.length ? '⚠ ' + miss.join(', ') : '✓ Đã có lịch makeup & đồ' };
  }).sort((a, b) => a.d - b.d));
}
function winBack() {
  return memo('rb', () => {
    const out = [];
    R('KhachHang').forEach(k => {
      const hds = cstat(k.id).hds; if (!hds.length) return;
      const last = cstat(k.id).lanCuoi;
      let due = null, why = '';
      hds.forEach(h => linesOf(h.id).forEach(l => {
        const dv = l.loai === 'dichvu' && G('DichVu', l.refId);
        if (dv && dv.chuKyNhac) { const dd = addDays(h.ngay, dv.chuKyNhac); if (!due || dd > due) { due = dd; why = 'Đến hạn ' + dv.ten; } }
      }));
      if (!due && diffDays(last, today()) >= 120) { due = addDays(last, 120); why = 'Lâu chưa quay lại (' + diffDays(last, today()) + ' ngày)'; }
      if (due && due <= addDays(today(), 7) && last < due && !R('LichHen').some(x => x.khachId === k.id && x.ngay >= today() && x.trangThai !== 'Huỷ')) out.push({ id: 'rb' + k.id, k, why, last, sort: due });
    });
    return out.sort((a, b) => a.sort.localeCompare(b.sort));
  });
}

function viewCust(id) {
  const k = G('KhachHang', id); if (!k) return;
  const s = cstat(id), tier = tierOf(s.tongChi), hs = (S.set.hang || []).slice().sort((a, b) => a.tu - b.tu), next = hs.find(h => h.tu > s.tongChi);
  const appts = R('LichHen').filter(x => x.khachId === id).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const dons = R('DonThue').filter(x => x.khachId === id).sort((a, b) => b.ngayLay.localeCompare(a.ngayLay));
  const pkgs = R('GoiKhach').filter(g => g.khachId === id);
  const tab = S.ui.kvT || 'hd';
  const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b || '—'}</b></div>`;
  const body = () => `<div class="inv-head"><div class="row gap">${avatar(k.ten, null, 'lg')}<div><b class="big">${esc(k.ten)}</b><div class="muted">${esc(k.ma)} · ${esc(k.sdt)} ${k.gioiTinh ? '· ' + esc(k.gioiTinh) : ''}</div><div class="chips mt-s">${tierBadge(id)}<span class="chip">◆ ${num(s.diem)} điểm</span>${s.no ? `<span class="chip warn">Nợ ${money(s.no)}</span>` : ''}</div></div></div>
      <div class="r"><div class="muted small">Tổng chi</div><div class="big pri-t">${money(s.tongChi)}</div>${next ? `<small class="muted">Còn ${short(next.tu - s.tongChi)} lên ${esc(next.ten)}</small>${meter(s.tongChi - tier.tu, next.tu - tier.tu)}` : ''}</div></div>
    <div class="grid g3">${kv('Ngày sinh', dmy(k.ngaySinh))}${kv('Nguồn', esc(k.nguon))}${kv('Ngày tạo', dmy(k.ngayTao))}${kv(esc(k.loaiSuKien || 'Sự kiện'), dmy(k.ngaySuKien))}${kv('Địa chỉ', esc(k.diaChi))}${kv('Lần đến', s.soLan)}</div>
    <div class="sec-t">Số đo (để chọn đồ thuê)</div>
    <div class="measure">${[['Cao', k.chieuCao, 'cm'], ['Nặng', k.canNang, 'kg'], ['Ngực', k.vongNguc, 'cm'], ['Eo', k.vongEo, 'cm'], ['Mông', k.vongMong, 'cm'], ['Size', k.size, '']].map(([a, b, u]) => `<div><small>${a}</small><b>${b ? esc(b) + (u ? ' ' + u : '') : '–'}</b></div>`).join('')}</div>
    ${k.ghiChu ? `<div class="note-box">${esc(k.ghiChu)}</div>` : ''}
    <div class="tabs mt">${[['hd', 'Hoá đơn', s.hds.length], ['lh', 'Lịch hẹn', appts.length], ['dt', 'Đơn thuê', dons.length], ['g', 'Gói', pkgs.length]].map(([v, l, n]) => `<button class="tab ${tab === v ? 'on' : ''}" data-kt="${v}">${l} <em>${n}</em></button>`).join('')}</div>
    <div class="hist">${tab === 'hd' ? s.hds.slice().sort((a, b) => b.ngay.localeCompare(a.ngay)).map(h => `<div class="kv click" data-act="hdMenu" data-id="${h.id}"><span><b>${esc(h.ma)}</b> · ${dmy(h.ngay)}<br><small class="muted">${esc(linesOf(h.id).map(l => l.ten).join(', '))}</small></span><span>${badge(h.trangThai)} <b>${money(h.doanhThu)}</b></span></div>`).join('')
      : tab === 'lh' ? appts.map(x => `<div class="kv click" data-act="lhView" data-id="${x.id}"><span><b>${dmy(x.ngay)} ${esc(x.gio)}</b> · ${esc(staffName(x.thoId))}<br><small class="muted">${esc(svcNames(x.dichVuIds) || x.loai)}</small></span>${badge(x.trangThai)}</div>`).join('')
        : tab === 'dt' ? dons.map(d => `<div class="kv click" data-act="openRental" data-id="${d.id}"><span><b>${esc(d.ma)}</b> · ${dmy(d.ngayLay)} → ${dmy(d.ngayTra)}<br><small class="muted">${esc(itemsOfDon(d).map(l => l.ten).join(', '))}</small></span>${badge(rentalOf(d))}</div>`).join('')
          : pkgs.map(g => { const st = pkgState(g); return `<div class="kv"><span><b>${esc(g.ten)}</b><br><small class="muted">Mua ${dmy(g.ngayMua)} · HSD ${dmy(g.hanDung)}</small></span><span>${st.used}/${g.tongBuoi} ${badge(st.tt)}</span></div>`; }).join('')}
      ${(tab === 'hd' && !s.hds.length) || (tab === 'lh' && !appts.length) || (tab === 'dt' && !dons.length) || (tab === 'g' && !pkgs.length) ? '<div class="empty">Chưa có</div>' : ''}</div>`;
  const m = modal({
    title: '👤 Khách hàng', size: 'lg', body: body(),
    foot: `${canEdit('khachhang') ? '<button class="btn" data-x="edit">✎ Sửa</button>' : ''}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>${canEdit('lichhen') ? '<button class="btn" data-x="appt">📅 Đặt lịch</button>' : ''}${canEdit('donthue') ? '<button class="btn" data-x="rent">👗 Thuê đồ</button>' : ''}${canEdit('hoadon') ? '<button class="btn pri" data-x="inv">🧾 Tạo hoá đơn</button>' : ''}`
  });
  m.addEventListener('click', e => {
    const kt = e.target.closest('[data-kt]');
    if (kt) { S.ui.kvT = kt.dataset.kt; $('.mb', m).innerHTML = body(); return; }
    const x = e.target.closest('[data-x]'); if (!x) return;
    m.close();
    if (x.dataset.x === 'edit') editCust(k);
    if (x.dataset.x === 'appt') openAppt({ khachId: id, ngay: today(), gio: '09:00' });
    if (x.dataset.x === 'rent') openInvoice({ rental: true, khachId: id });
    if (x.dataset.x === 'inv') openInvoice({ khachId: id });
  });
}
function editCust(k = {}) {
  const isNew = !k.id;
  editModal({
    title: isNew ? '＋ Khách hàng mới' : '✎ ' + esc(k.ten), size: 'lg', value: k,
    fields: [
      { k: 'ten', l: 'Họ tên', req: true, af: true }, { k: 'sdt', l: 'Số điện thoại' }, { k: 'cccd', l: 'Số CCCD' }, { k: 'ngaySinh', l: 'Ngày sinh', type: 'date' },
      { k: 'gioiTinh', l: 'Giới tính', type: 'select', opts: ['Nữ', 'Nam', 'Khác'], def: 'Nữ' }, { k: 'nguon', l: 'Biết tiệm qua', type: 'select', blank: '—', opts: csv(S.set.nguonKhach) }, { k: 'diaChi', l: 'Địa chỉ' },
      { type: 'section', l: 'Sự kiện (ngày cưới, kỷ yếu, dạ tiệc...)' },
      { k: 'loaiSuKien', l: 'Loại sự kiện', list: ['Đám cưới', 'Ăn hỏi', 'Chụp ảnh cưới', 'Kỷ yếu', 'Dạ tiệc', 'Sinh nhật'] }, { k: 'ngaySuKien', l: 'Ngày sự kiện', type: 'date' },
      { type: 'section', l: 'Số đo' },
      { k: 'chieuCao', l: 'Chiều cao (cm)', type: 'number' }, { k: 'canNang', l: 'Cân nặng (kg)', type: 'number' }, { k: 'size', l: 'Size thường mặc', list: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
      { k: 'vongNguc', l: 'Vòng ngực', type: 'number' }, { k: 'vongEo', l: 'Vòng eo', type: 'number' }, { k: 'vongMong', l: 'Vòng mông', type: 'number' },
      { k: 'ghiChu', l: 'Ghi chú (da, dị ứng mỹ phẩm, sở thích...)', type: 'textarea', full: true, rows: 2 }
    ],
    onSave: async v => {
      if (v.sdt && R('KhachHang').some(x => x.id !== v.id && x.sdt && x.sdt.replace(/\D/g, '') === v.sdt.replace(/\D/g, ''))) throw new Error('Số điện thoại đã thuộc khách khác');
      await saveRow('KhachHang', isNew ? Object.assign(v, { id: uid(), ma: 'AUTO', ngayTao: today() }) : v);
    },
    onDelete: !isNew && canEdit('khachhang') ? async () => { if (cstat(k.id).hds.length || R('DonThue').some(d => d.khachId === k.id)) throw new Error('Khách đã có hoá đơn / đơn thuê, không xoá được'); await removeRow('KhachHang', k.id); } : null
  });
}
