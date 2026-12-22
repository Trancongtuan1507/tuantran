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
    const todo = appts.filter(a => !['Hoàn thành', 'Không đến'].includes(a.trangThai));
    const nhac = !lv('khachhang') ? [] : upcomingEvents().map(x => ({ k: x.k, d: x.d, ng: x.k.ngaySuKien, txt: `${esc(x.k.loaiSuKien || 'Sự kiện')} · còn ${x.d} ngày${x.warn ? ` · <span class="warn-t">${x.note}</span>` : ''}` }))
      .concat(birthdays().filter(x => x.d <= 7).map(x => ({ k: x.k, d: x.d, ng: x.k.ngaySinh, txt: '🎂 Sinh nhật ' + (x.d === 0 ? 'hôm nay' : 'còn ' + x.d + ' ngày') }))).sort((a, b) => a.d - b.d).slice(0, 4);
    const pk = R('GoiKhach').filter(g => pkgState(g).tt === 'Sắp hết hạn');
    const washLate = wash.filter(g => g.ngayHen && g.ngayHen <= td), names = a => esc(a.slice(0, 3).join(', ')) + (a.length > 3 ? '…' : '');
    const viec = [[washLate, 'dothue', 'đồ giặt / sửa tới hẹn lấy', g => (G('DoThue', g.doId) || {}).ten], [low, 'kho', 'mỹ phẩm sắp hết', p => p.ten], [pk, 'goi', 'gói sắp hết hạn', g => custName(g.khachId)]].filter(x => x[0].length && lv(x[1])).map(x => [x[1], x[0].length + ' ' + x[2], names(x[0].map(x[3]))]);
    const days = Array.from({ length: 14 }, (_, i) => addDays(td, i - 13));
    const byDay = groupBy(hd.filter(h => h.ngay >= days[0]), h => h.ngay);
    const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const series = days.map(d => ({ l: d.slice(8), s: d === td ? 'Nay' : WD[parseD(d).getDay()], t: weekday(d) + ' ' + dmy(d), v: sum(byDay[d] || [], 'doanhThu'), hl: d === td }));
    const tot14 = sum(series, 'v'), best = series.reduce((a, b) => b.v > a.v ? b : a, series[0]);
    const chart = `<div class="bc-sum"><span>Tổng 14 ngày<b>${money(tot14)}</b></span><span>Trung bình/ngày<b>${money(Math.round(tot14 / 14))}</b></span><span>Cao nhất<b>${short(best.v)} · ${dm(days[series.indexOf(best)])}</b></span></div>` + barChart(series, { h: 170 });
    const li = (html, act, id, cls = '') => `<div class="li ${cls}" ${act ? `data-act="${act}" data-id="${id}"` : ''}>${html}</div>`;
    const empty = s => `<div class="empty sm">${s}</div>`;
    const hr = +new Date().getHours(), greet = hr < 11 ? 'Chào buổi sáng' : hr < 14 ? 'Chào buổi trưa' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    const qa = quickItems();
    const cash = lv('thuchi') >= 1 || lv('baocao') >= 1, P = S.ui.dbP || 'month', [a, b] = dashRange(), [pa, pb] = prevRange(P, a, b);
    const cf = cash ? cashFlow(a, b) : null, pv = cash ? cashFlow(pa, pb) : null;
    const dt = cash ? sum(hd.filter(h => h.ngay >= a && h.ngay <= b), 'doanhThu') : dtToday, dtPv = cash ? sum(hd.filter(h => h.ngay >= pa && h.ngay <= pb), 'doanhThu') : 0;
    const no = hd.filter(h => h.conNo > 0), mS = periodRange('month'), luong = cash && lv('tiencong') ? sum(payroll(mS[0], mS[1]), r => Math.max(0, r.con)) : 0;
    const chips = `<div class="dbp">${[['today', 'Hôm nay'], ['7d', '7 ngày'], ['month', 'Tháng này'], ['lastmonth', 'Tháng trước'], ['year', 'Năm nay']].map(([k, l]) => `<button class="${P === k ? 'on' : ''}" data-tab="dbP:${k}">${t(l)}</button>`).join('')}</div>`;
    const money3 = cash ? `<div class="mh-card">${chips}<small>Còn lại (tiền vào − tiền ra)</small><div class="mh-v">${signed(cf.con)}</div>
        <div class="mh-io"><span><small>↓ Tiền vào</small><b>${money(cf.vao)}</b>${deltaTag(cf.vao, pv.vao)}</span><span><small>↑ Tiền ra</small><b>${money(cf.ra)}</b>${deltaTag(cf.ra, pv.ra, false)}</span></div></div>`
      : `<div class="mh-card"><small>${t('Doanh thu hôm nay')}</small><div class="mh-v">${money(dtToday)}</div></div>`;
    const hero = `<div class="m-hero"><div class="mh-top"><div><small>${t(greet)},</small><b>${esc(S.user.ten)}</b></div><div class="row gap-s">${bellHTML()}${avatar(S.user.ten, S.user.mau)}</div></div>${money3}
      ${qa.length ? `<div class="mh-qa">${qa.map((x, i) => `<button class="qa q${i}" data-act="quickGo" data-id="${i}"><span>${icon(x[0])}</span>${esc(t(x[1]))}</button>`).join('')}</div>` : ''}</div>`;
    const st = (l, v, s, pg, cls = '') => `<${lv(pg) ? `a href="#" data-page="${pg}"` : 'div'} class="st ${cls}"><small>${l}</small><b>${v}</b><span>${s}</span></${lv(pg) ? 'a' : 'div'}>`;
    const late = nhan.filter(d => d.ngayTra < td).length;
    const viecNay = `<div class="st3">${st('Lịch makeup', todo.length, 'còn hôm nay', 'lichhen')}${st('Cần giao', giao.length, 'tới ngày mai', 'donthue')}${st('Cần nhận', nhan.length, late ? late + ' đơn trễ' : 'hôm nay', 'donthue', late ? 'bad' : '')}</div>`;
    const pct = target ? Math.round(dtMonth / target * 100) : 0;
    const so = `<div class="st4">${cash ? st('Doanh thu', money(dt), deltaTag(dt, dtPv) || 'trong kỳ', 'hoadon') : ''}${lv('hoadon') ? st('Khách còn nợ', money(sum(no, 'conNo')), no.length + ' hoá đơn', cash && lv('baocao') ? 'baocao' : 'hoadon', no.length ? 'warn' : '') : ''}
      ${st('Cọc đang giữ', money(sum(held, 'cocDaNhan')), 'phải hoàn cho khách', 'donthue')}${cash && lv('tiencong') ? st('Lương chưa trả', money(luong), 'tháng này', 'tiencong') : ''}</div>`;
    const flow = !cash ? '' : card('Dòng tiền', `<div class="cf-sum"><span><small>Tiền vào</small><b>${money(cf.vao)}</b></span><span><small>Tiền ra</small><b>${money(cf.ra)}</b></span><span><small>Còn lại</small><b class="${cf.con < 0 ? 'down' : ''}">${signed(cf.con)}</b></span></div>${flowChart(cf.ds, a, b)}
      <div class="cf-2"><div><h4>Tiền vào từ đâu</h4>${cashRows(cf.nhomVao, cf.vao, true)}</div><div><h4>Tiền ra vào đâu</h4>${cashRows(cf.nhomRa, cf.ra, false)}</div></div>
      <p class="muted small">Kỳ trước (${dm(pa)} → ${dm(pb)}): vào ${money(pv.vao)}, ra ${money(pv.ra)}, còn ${signed(pv.con)}. Tiền cọc thế chân không tính vào đây vì phải hoàn cho khách.</p>
      ${canEdit('thuchi') ? '<div class="row gap-s"><button class="btn grow" data-act="cashIn">＋ Ghi khoản thu</button><button class="btn grow" data-act="cashOut">－ Ghi khoản chi</button></div>' : ''}`, `<span class="muted small">${dm(a)} → ${dm(b)}</span>`, 'wide');
    const goal = !cash || !target ? '' : card('Mục tiêu tháng này', `<div class="goal"><b>${pct}%</b><span>${money(dtMonth)} / ${money(target)}</span></div>${meter(dtMonth, target, pct >= 100 ? 'g' : '')}<p class="muted small">${pct >= 100 ? 'Đã đạt mục tiêu.' : `Còn ${dim - dayN + 1} ngày, cần khoảng ${money(Math.ceil((target - dtMonth) / (dim - dayN + 1)))} mỗi ngày.`} Theo đà hiện tại cuối tháng đạt ${money(Math.round(dtMonth / dayN * dim))}.</p>`);
    return hero + `<div class="only-d">${cash ? chips : ''}</div>` + so + viecNay + `
    <div class="dash">
      ${!nhan.length ? '' : card('↩ ' + t('Nhận lại hôm nay') + ' & quá hạn' + ` <em class="cnt">${nhan.length}</em>`, nhan.length ? nhan.map(d => li(`<b class="tm">${d.ngayTra === td ? esc(d.gioTra) : dm(d.ngayTra)}</b><span class="grow"><b>${esc(custName(d.khachId) || d.tenKhach)}</b> <small>${esc(d.sdt || '')}</small><small>${esc(itemsOfDon(d).map(l => (G('DoThue', l.refId) || {}).ma).join(', '))} · cọc ${short(d.cocDaNhan)}</small></span>${d.ngayTra < td ? `<span class="badge r">Trễ ${diffDays(d.ngayTra, td)} ngày</span>` : ''}${canEdit('donthue') ? `<button class="btn sm" data-act="nhanDo" data-id="${d.id}">Nhận</button>` : ''}`, 'openRental', d.id, d.ngayTra < td ? 'late' : '')).join('') : empty('Không có đồ cần nhận lại'))}
      ${!giao.length ? '' : card('👗 ' + t('Giao đồ hôm nay') + ' & ngày mai' + ` <em class="cnt">${giao.length}</em>`, giao.length ? giao.map(d => li(`<b class="tm">${d.ngayLay === td ? esc(d.gioLay) : 'Mai'}</b><span class="grow"><b>${esc(custName(d.khachId) || d.tenKhach)}</b><small>${esc(itemsOfDon(d).map(l => (G('DoThue', l.refId) || {}).ma).join(', '))} · ${esc(d.ma)}</small></span>${d.ngayLay < td ? '<span class="badge r">Trễ giao</span>' : ''}${canEdit('donthue') ? `<button class="btn sm pri" data-act="giaoDo" data-id="${d.id}">Giao</button>` : ''}`, 'openRental', d.id)).join('') : empty('Không có đồ cần giao'))}
      ${card(t('Lịch makeup hôm nay') + ` <em class="cnt">${todo.length}</em>`, todo.length ? todo.slice(0, 5).map(a => li(`<b class="tm">${esc(a.gio)}</b><span class="grow"><b>${esc(custName(a.khachId) || a.tenKhach)}</b><small>${esc(svcNames(a.dichVuIds) || a.loai)}${a.loai === 'Makeup tận nơi' ? ' · 📍 tận nơi' : ''}</small></span><span class="who">${avatar(staffName(a.thoId) || '?', staffColor(a.thoId), 'xs')} ${esc(staffName(a.thoId) || 'Chưa xếp')}</span>${badge(a.trangThai)}`, 'lhView', a.id)).join('') : empty(appts.length ? 'Đã xong hết lịch hôm nay' : 'Không có lịch hẹn hôm nay'), `<a href="#" data-page="lichhen" class="more">Xem lịch →</a>`)}
      ${flow}${goal}
      ${cash ? '' : card('Doanh thu 14 ngày', chart, `<a href="#" data-page="baocao" class="more">Báo cáo →</a>`, 'wide')}
      ${nhac.length ? card('💍 Khách sắp tới dịp', nhac.map(x => li(`<b class="tm">${dm(x.ng)}</b><span class="grow"><b>${esc(x.k.ten)}</b><small>${x.txt}</small></span>`, 'khMenu', x.k.id)).join('')) : ''}
      ${viec.length ? card('⚠ Cần chú ý', viec.map(x => `<a href="#" class="li" data-page="${x[0]}"><span class="grow"><b>${x[1]}</b><small>${x[2]}</small></span><span class="muted">›</span></a>`).join('')) : ''}
    </div>`;
  }
};

ACT.quickGo = el => { const x = quickItems()[+el.dataset.id]; if (x) x[3](); };
