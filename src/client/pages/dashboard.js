/* ===== Tổng quan hôm nay ===== */
PAGES.dashboard = {
  title: 'Tổng quan',
  sub: () => weekday(today()) + ', ' + dmy(today()) + ' · ' + S.set.tenTiem,
  render() {
    const td = today(), mStart = td.slice(0, 8) + '01';
    const hd = R('HoaDon').filter(ACTIVE_HD);
    const dtToday = sum(hd.filter(h => h.ngay === td), 'doanhThu');
    const dtMonth = sum(hd.filter(h => h.ngay >= mStart && h.ngay <= td), 'doanhThu');
    const target = +S.set.mucTieuThang || 0;
    const dim = new Date(parseD(td).getFullYear(), parseD(td).getMonth() + 1, 0).getDate(), dayN = +td.slice(8);
    const appts = R('LichHen').filter(x => x.ngay === td && x.trangThai !== 'Huỷ').sort((a, b) => a.gio.localeCompare(b.gio));
    const dons = R('DonThue');
    const giao = dons.filter(d => d.trangThai === 'Đã đặt' && d.ngayLay <= addDays(td, 1)).sort((a, b) => (a.ngayLay + a.gioLay).localeCompare(b.ngayLay + b.gioLay));
    const nhan = dons.filter(d => d.trangThai === 'Đang thuê' && d.ngayTra <= td).sort((a, b) => a.ngayTra.localeCompare(b.ngayTra));
    const held = dons.filter(d => d.trangThai === 'Đang thuê');
    const wash = R('GiatUi').filter(g => g.trangThai !== 'Xong');
    const low = R('SanPham').filter(p => p.trangThai !== 'Ngừng' && stockState(p) !== 'Đủ hàng');
    const ev = lv('khachhang') ? upcomingEvents().slice(0, 6) : [], bd = lv('khachhang') ? birthdays().slice(0, 6) : [];
    const pk = R('GoiKhach').filter(g => pkgState(g).tt === 'Sắp hết hạn');
    const days = Array.from({ length: 14 }, (_, i) => addDays(td, i - 13));
    const byDay = groupBy(hd.filter(h => h.ngay >= days[0]), h => h.ngay);
    const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const series = days.map(d => ({ l: d.slice(8), s: d === td ? 'Nay' : WD[parseD(d).getDay()], t: weekday(d) + ' ' + dmy(d), v: sum(byDay[d] || [], 'doanhThu'), hl: d === td }));
    const tot14 = sum(series, 'v'), best = series.reduce((a, b) => b.v > a.v ? b : a, series[0]);
    const chart = `<div class="bc-sum"><span>Tổng 14 ngày<b>${money(tot14)}</b></span><span>Trung bình/ngày<b>${money(Math.round(tot14 / 14))}</b></span><span>Cao nhất<b>${short(best.v)} · ${dm(days[series.indexOf(best)])}</b></span></div>` + barChart(series, { h: 170 });
    const done = appts.filter(a => a.trangThai === 'Hoàn thành').length;
    const li = (html, act, id, cls = '') => `<div class="li ${cls}" ${act ? `data-act="${act}" data-id="${id}"` : ''}>${html}</div>`;
    const empty = s => `<div class="empty sm">${s}</div>`;
    const hr = +new Date().getHours(), greet = hr < 11 ? 'Chào buổi sáng' : hr < 14 ? 'Chào buổi trưa' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    const qa = quickItems();
    const hero = `<div class="m-hero"><div class="mh-top"><div><small>${t(greet)},</small><b>${esc(S.user.ten)} ✨</b></div><div class="row gap-s">${bellHTML()}${avatar(S.user.ten, S.user.mau)}</div></div>
      <div class="mh-card"><small>${t('Doanh thu hôm nay')}</small><div class="mh-v">${money(dtToday)}</div>
        <div class="mh-row"><span><b>${appts.length}</b>${t('lịch makeup')}</span><span><b>${giao.length}</b>${t('cần giao')}</span><span><b>${nhan.length}</b>${t('cần nhận')}</span></div></div>
      ${qa.length ? `<div class="mh-qa">${qa.map((x, i) => `<button class="qa q${i}" data-act="quickGo" data-id="${i}"><span>${icon(x[0])}</span>${esc(t(x[1]))}</button>`).join('')}</div>` : ''}</div>`;
    return hero + `<div class="kpis">
      ${kpi('Doanh thu hôm nay', money(dtToday), hd.filter(h => h.ngay === td).length + ' hoá đơn', 'k1', 'hoadon')}
      ${kpi('Doanh thu tháng', money(dtMonth), target ? `${meter(dtMonth, target, dtMonth >= target ? 'g' : '')} ${Math.round(dtMonth / target * 100)}% mục tiêu ${short(target)} · dự kiến ${short(dtMonth / dayN * dim)}` : '', 'k2', 'baocao')}
      ${kpi('Lịch makeup hôm nay', num(appts.length), `${done} xong · ${appts.filter(a => ['Đã đến', 'Đang làm'].includes(a.trangThai)).length} đang làm · ${appts.filter(a => a.trangThai === 'Đã đặt').length} chờ`, 'k3', 'lichhen')}
      ${kpi('Cọc đang giữ', money(sum(held, 'cocDaNhan')), held.length + ' đơn đang thuê', 'k4', 'donthue')}
    </div>
    <div class="dash">
      ${card(t('Lịch makeup hôm nay') + ` <em class="cnt">${appts.length}</em>`, appts.length ? appts.map(a => li(`<b class="tm">${esc(a.gio)}</b><span class="grow"><b>${esc(custName(a.khachId) || a.tenKhach)}</b><small>${esc(svcNames(a.dichVuIds) || a.loai)}${a.loai === 'Makeup tận nơi' ? ' · 📍 tận nơi' : ''}</small></span><span class="who">${avatar(staffName(a.thoId) || '?', staffColor(a.thoId), 'xs')} ${esc(staffName(a.thoId) || 'Chưa xếp')}</span>${badge(a.trangThai)}`, 'lhView', a.id)).join('') : empty('Không có lịch hẹn hôm nay'), `<a href="#" data-page="lichhen" class="more">Xem lịch →</a>`)}
      ${card('👗 ' + t('Giao đồ hôm nay') + ' & ngày mai' + ` <em class="cnt">${giao.length}</em>`, giao.length ? giao.map(d => li(`<b class="tm">${d.ngayLay === td ? esc(d.gioLay) : 'Mai'}</b><span class="grow"><b>${esc(custName(d.khachId) || d.tenKhach)}</b><small>${esc(itemsOfDon(d).map(l => (G('DoThue', l.refId) || {}).ma).join(', '))} · ${esc(d.ma)}</small></span>${d.ngayLay < td ? '<span class="badge r">Trễ giao</span>' : ''}${canEdit('donthue') ? `<button class="btn sm pri" data-act="giaoDo" data-id="${d.id}">Giao</button>` : ''}`, 'openRental', d.id)).join('') : empty('Không có đồ cần giao'))}
      ${card('↩ ' + t('Nhận lại hôm nay') + ' & quá hạn' + ` <em class="cnt">${nhan.length}</em>`, nhan.length ? nhan.map(d => li(`<b class="tm">${d.ngayTra === td ? esc(d.gioTra) : dm(d.ngayTra)}</b><span class="grow"><b>${esc(custName(d.khachId) || d.tenKhach)}</b> <small>${esc(d.sdt || '')}</small><small>${esc(itemsOfDon(d).map(l => (G('DoThue', l.refId) || {}).ma).join(', '))} · cọc ${short(d.cocDaNhan)}</small></span>${d.ngayTra < td ? `<span class="badge r">Trễ ${diffDays(d.ngayTra, td)} ngày</span>` : ''}${canEdit('donthue') ? `<button class="btn sm" data-act="nhanDo" data-id="${d.id}">Nhận</button>` : ''}`, 'openRental', d.id, d.ngayTra < td ? 'late' : '')).join('') : empty('Không có đồ cần nhận lại'))}
      ${card('Doanh thu 14 ngày', chart, `<a href="#" data-page="baocao" class="more">Báo cáo →</a>`, 'wide')}
      ${ev.length || lv('khachhang') ? card('💍 ' + t('Sự kiện sắp tới'), ev.length ? ev.map(x => li(`<b class="tm">${dm(x.k.ngaySuKien)}</b><span class="grow"><b>${esc(x.k.ten)}</b><small>${esc(x.k.loaiSuKien || '')} · còn ${x.d} ngày</small><small class="${x.warn ? 'warn-t' : 'ok-t'}">${x.note}</small></span>`, 'khMenu', x.k.id)).join('') : empty('Không có sự kiện trong 45 ngày tới')) : ''}
      ${card('🧺 ' + t('Đang giặt / sửa') + ` <em class="cnt">${wash.length}</em>`, wash.length ? wash.slice(0, 8).map(g => { const it = G('DoThue', g.doId) || {}; return li(`${itemThumb(it, 'xs')}<span class="grow"><b>${esc(it.ma)}</b> ${esc(it.ten)}<small>${esc(g.loai)} · ${esc(g.noiLam)} · hẹn ${dm(g.ngayHen)}</small></span>${g.ngayHen && g.ngayHen < td ? '<span class="badge r">Trễ</span>' : ''}`, 'doMenu', it.id); }).join('') : empty('Không có đồ đang giặt'))}
      ${bd.length ? card('🎂 ' + t('Sinh nhật 30 ngày tới'), bd.map(x => li(`<b class="tm">${dm(x.k.ngaySinh)}</b><span class="grow"><b>${esc(x.k.ten)}</b><small>${esc(x.k.sdt)} · ${x.d === 0 ? 'hôm nay' : 'còn ' + x.d + ' ngày'}</small></span>${tierBadge(x.k.id)}`, 'khMenu', x.k.id)).join('')) : ''}
      ${low.length || pk.length ? card('⚠ Cần chú ý', low.map(p => li(`<span class="grow"><b>${esc(p.ten)}</b><small>Tồn ${num((stockOf()[p.id] || {}).ton)} ${esc(p.donVi)} · tối thiểu ${p.tonToiThieu}</small></span>${badge(stockState(p))}`)).join('') + pk.map(g => li(`<span class="grow"><b>${esc(custName(g.khachId))}</b><small>Gói ${esc(g.ten)} hết hạn ${dmy(g.hanDung)} · còn ${pkgState(g).con} buổi</small></span>${badge('Sắp hết hạn')}`, 'khMenu', g.khachId)).join('')) : ''}
    </div>`;
  }
};

ACT.quickGo = el => { const x = quickItems()[+el.dataset.id]; if (x) x[3](); };
