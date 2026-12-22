/* ===== Lịch hẹn theo từng thợ makeup ===== */
const LH_LOAI = ['Makeup tại tiệm', 'Makeup tận nơi', 'Thử makeup', 'Thử đồ / tư vấn'];
const LH_TT = ['Đã đặt', 'Đã đến', 'Đang làm', 'Hoàn thành', 'Không đến', 'Huỷ'];
const SLOT = 30, SLOT_PX = 44;

PAGES.lichhen = {
  title: 'Lịch hẹn',
  sub: () => { const d = S.ui.lhD || today(); return weekday(d) + ', ' + dmy(d); },
  render() {
    const d = S.ui.lhD || (S.ui.lhD = today());
    const view = curTab('lhV', 'day');
    const tools = `<div class="cal-tools"><button class="btn sm" data-act="lhNav" data-n="-1">‹</button><button class="btn sm" data-act="lhNav" data-n="0">${t('Hôm nay')}</button><button class="btn sm" data-act="lhNav" data-n="1">›</button>
      <input type="date" class="inp sm" id="lhDate" value="${d}"><span class="sp"></span>${tabs('lhV', [['day', 'Theo thợ'], ['list', 'Danh sách']], 'day')}
      ${canEdit('lichhen') ? `<button class="btn pri sm" data-act="lhNew">＋ ${t('Đặt lịch')}</button>` : ''}</div>`;
    return tools + (view === 'day' ? calDay(d) : calList());
  },
  after(c) {
    const di = $('#lhDate', c); if (di) di.onchange = () => { S.ui.lhD = di.value; render(); };
    const grid = $('.cal-grid', c);
    if (grid) {
      grid.addEventListener('click', e => {
        const ev = e.target.closest('[data-ev]');
        if (ev) { viewAppt(ev.dataset.ev); return; }
        const col = e.target.closest('[data-col]');
        if (col && canEdit('lichhen') && !ownOnly()) {
          const r = col.getBoundingClientRect(), y = e.clientY - r.top;
          const start = t2m(S.set.gioMo) + Math.floor(y / SLOT_PX) * SLOT;
          openAppt({ ngay: S.ui.lhD, gio: m2t(start), thoId: col.dataset.col === '_' ? '' : col.dataset.col });
        }
      });
      const now = $('.now-line', c); if (now && S.ui.lhD === today()) setTimeout(() => { const sc = $('.cal-scroll', c); if (sc && !S.ui.lhScrolled) { sc.scrollTop = Math.max(0, now.offsetTop - 120); S.ui.lhScrolled = 1; } }, 0);
    }
  }
};
ACT.lhNav = el => { const n = +el.dataset.n; S.ui.lhD = n === 0 ? today() : addDays(S.ui.lhD || today(), n); S.ui.lhScrolled = 0; render(); };
ACT.lhNew = () => openAppt({ ngay: S.ui.lhD || today(), gio: '09:00' });
ACT.lhView = el => viewAppt(el.dataset.id);

function calDay(d) {
  const open = t2m(S.set.gioMo), close = t2m(S.set.gioDong), rows = Math.ceil((close - open) / SLOT);
  const list = R('LichHen').filter(x => x.ngay === d && x.trangThai !== 'Huỷ');
  let cols = artists();
  if (ownOnly()) cols = cols.filter(n => n.id === S.user.id);
  const unassigned = list.filter(x => !x.thoId || !cols.some(c => c.id === x.thoId));
  const C = cols.map(n => ({ id: n.id, ten: n.ten, mau: n.mau || colorOf(n.id), sub: n.chuyenMon || '', items: list.filter(x => x.thoId === n.id) }));
  if (!ownOnly()) C.push({ id: '_', ten: 'Chưa xếp thợ / Thử đồ', mau: '#94a3b8', sub: 'Tư vấn, thử váy', items: unassigned });
  const donsToday = R('DonThue').filter(x => (x.trangThai === 'Đã đặt' && x.ngayLay === d) || (x.trangThai === 'Đang thuê' && x.ngayTra === d));
  const hours = [];
  for (let i = 0; i <= rows; i++) { const m = open + i * SLOT; hours.push(`<div class="cal-h" style="top:${i * SLOT_PX}px">${m % 60 === 0 ? m2t(m) : ''}</div>`); }
  const nowM = t2m(nowHM());
  const colHTML = C.map(c => {
    const lanes = layoutLanes(c.items);
    return `<div class="cal-col" data-col="${c.id}" style="height:${rows * SLOT_PX}px">${Array.from({ length: rows }, (_, i) => `<div class="cal-slot ${(open + i * SLOT) % 60 === 0 ? 'hr' : ''}" style="top:${i * SLOT_PX}px"></div>`).join('')}
      ${c.items.map(x => {
        const top = (t2m(x.gio) - open) / SLOT * SLOT_PX, h = Math.max(SLOT_PX - 4, (x.thoiLuong || 60) / SLOT * SLOT_PX - 4), L = lanes.get(x.id);
        return `<div class="ev st-${LH_TT.indexOf(x.trangThai)}" data-ev="${x.id}" style="top:${top + 2}px;height:${h}px;left:calc(${L.i / L.n * 100}% + 3px);width:calc(${100 / L.n}% - 6px);--c:${c.mau}">
          <b>${esc(x.gio)} · ${esc(custName(x.khachId) || x.tenKhach || 'Khách lẻ')}</b><span>${esc(svcNames(x.dichVuIds) || x.loai)}</span>
          ${x.loai === 'Makeup tận nơi' ? `<span class="ev-tag">📍 Tận nơi</span>` : x.loai !== 'Makeup tại tiệm' ? `<span class="ev-tag">${esc(x.loai)}</span>` : ''}${x.trangThai !== 'Đã đặt' ? `<span class="ev-st">${esc(x.trangThai)}</span>` : ''}</div>`;
      }).join('')}</div>`;
  }).join('');
  const heads = C.map(c => `<div class="cal-hd">${avatar(c.ten, c.mau, 'sm')}<div><b>${esc(c.ten)}</b><small>${c.items.length} lịch</small></div></div>`).join('');
  return `${donsToday.length ? `<div class="strip">👗 Hôm nay: ${donsToday.map(x => `<a href="#" data-act="openRental" data-id="${x.id}" class="chip ${x.trangThai === 'Đã đặt' ? 'info' : 'warn'}">${x.trangThai === 'Đã đặt' ? 'Giao' : 'Nhận lại'} ${esc(x.gioLay && x.trangThai === 'Đã đặt' ? x.gioLay : x.gioTra)} · ${esc(custName(x.khachId) || x.tenKhach)}</a>`).join(' ')}</div>` : ''}
    <div class="cal-grid card nopad" style="--cols:${C.length}"><div class="cal-scroll"><div class="cal-head"><div class="cal-corner"></div>${heads}</div>
    <div class="cal-body"><div class="cal-hours" style="height:${rows * SLOT_PX}px">${hours.join('')}</div><div class="cal-cols">${colHTML}
    ${d === today() && nowM >= open && nowM <= close ? `<div class="now-line" style="top:${(nowM - open) / SLOT * SLOT_PX}px"></div>` : ''}</div></div></div></div>
    <p class="muted small">Bấm vào ô trống để đặt lịch cho thợ đó · bấm vào lịch để xem, đổi trạng thái hoặc thanh toán.</p>`;
}
function layoutLanes(items) {
  const sorted = items.slice().sort((a, b) => t2m(a.gio) - t2m(b.gio)), out = new Map();
  let group = [], end = -1;
  const flush = () => { const lanes = []; group.forEach(x => { let i = lanes.findIndex(e => e <= t2m(x.gio)); if (i < 0) { i = lanes.length; lanes.push(0); } lanes[i] = t2m(x.gio) + (x.thoiLuong || 60); out.set(x.id, { i, n: 0 }); }); group.forEach(x => out.get(x.id).n = lanes.length); group = []; };
  sorted.forEach(x => { const s = t2m(x.gio); if (s >= end && group.length) flush(); group.push(x); end = Math.max(end, s + (x.thoiLuong || 60)); });
  flush();
  return out;
}
function calList() {
  const [a, b] = getPeriod('lhP');
  const st = S.ui.lhS || '';
  const rows = R('LichHen').filter(x => x.ngay >= a && x.ngay <= b && (!st || x.trangThai === st));
  return table({
    id: 'lh', rows, sort: 'ngay', sortDir: 1, exportName: 'LichHen', onRow: id => viewAppt(id),
    tools: `${periodPicker('lhP')}<select class="inp sm" onchange="S.ui.lhS=this.value;render()">${optHTML([['', 'Mọi trạng thái']].concat(LH_TT), st)}</select>`,
    card: x => { const n = custName(x.khachId) || x.tenKhach; return { img: `<div class="mc-d"><b>${esc(x.gio)}</b><small>${dm(x.ngay)}</small></div>`, title: esc(n), sub: esc(svcNames(x.dichVuIds) || x.loai), meta: esc(staffName(x.thoId) || 'Chưa xếp thợ') + (x.loai === 'Makeup tận nơi' ? ' · 📍 tận nơi' : ''), tag: badge(x.trangThai) }; },
    cols: [
      { k: 'ngay', l: 'Ngày', v: x => x.ngay + x.gio, r: x => `${dmy(x.ngay)} <b>${esc(x.gio)}</b>`, x: x => dmy(x.ngay) + ' ' + x.gio },
      { k: 'khach', l: 'Khách', v: x => custName(x.khachId) || x.tenKhach, r: x => `<b>${esc(custName(x.khachId) || x.tenKhach)}</b><br><small class="muted">${esc(x.sdt || (G('KhachHang', x.khachId) || {}).sdt || '')}</small>` },
      { k: 'dv', l: 'Dịch vụ', v: x => svcNames(x.dichVuIds) },
      { k: 'loai', l: 'Loại' },
      { k: 'tho', l: 'Thợ', v: x => staffName(x.thoId) || '—' },
      { k: 'thoiLuong', l: 'Phút', a: 'r', f: 'num' },
      { k: 'tienCoc', l: 'Cọc', a: 'r', f: 'money', zero: '–', sum: true },
      { k: 'trangThai', l: 'Trạng thái', r: x => badge(x.trangThai) }
    ]
  });
}

/* ---------- Xem lịch hẹn ---------- */
function viewAppt(id) {
  const x = G('LichHen', id); if (!x) return;
  const k = G('KhachHang', x.khachId), name = k ? k.ten : x.tenKhach || 'Khách lẻ', ed = canEdit('lichhen');
  const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  const m = modal({
    title: '📅 Lịch hẹn', size: 'md',
    body: `<div class="inv-head"><div class="row gap">${avatar(name, null, 'lg')}<div><b>${esc(name)}</b><div class="muted">${weekday(x.ngay)}, ${dmy(x.ngay)} · ${esc(x.gio)}–${m2t(t2m(x.gio) + (x.thoiLuong || 0))}</div></div></div>${badge(x.trangThai)}</div>
      <div class="grid g2">${kv('Số điện thoại', esc(k ? k.sdt : x.sdt) || '—')}${kv('Thợ', esc(staffName(x.thoId)) || '—')}${kv('Loại', esc(x.loai))}${kv('Thời lượng', x.thoiLuong + ' phút')}
      ${k ? kv('Hạng', tierBadge(k.id)) + kv('Lần đến', cstat(k.id).soLan) : ''}${x.tienCoc ? kv('Đã cọc giữ lịch', money(x.tienCoc)) : ''}${x.hoaDonId ? kv('Hoá đơn', `<a href="#" data-x="inv">${esc((G('HoaDon', x.hoaDonId) || {}).ma || '')}</a>`) : ''}</div>
      ${kv('Dịch vụ', esc(svcNames(x.dichVuIds)) || '—')}
      ${x.loai === 'Makeup tận nơi' ? kv('Địa chỉ', esc(x.diaChi)) + kv('Phí đi lại', money(x.phiDiLai)) : ''}
      ${k && k.ngaySuKien ? kv(esc(k.loaiSuKien || 'Ngày sự kiện'), dmy(k.ngaySuKien)) : ''}
      ${x.ghiChu ? `<div class="note-box">${esc(x.ghiChu)}</div>` : ''}<div class="muted small mt-s">Tạo lúc ${esc(String(x.taoLuc).replace('T', ' ').slice(0, 16))} ${x.nguoiTao ? '· ' + esc(x.nguoiTao) : ''}</div>
      ${ed && !x.hoaDonId ? `<div class="sec-t">Cập nhật trạng thái</div><div class="chips">${LH_TT.map(s => `<button class="btn sm ${s === x.trangThai ? 'pri' : ''}" data-st="${s}">${esc(s)}</button>`).join('')}</div>` : ''}`,
    foot: `${ed && !x.hoaDonId ? '<button class="btn" data-x="edit">✎ Sửa</button>' : ''}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button>${!x.hoaDonId && canEdit('hoadon') && !['Huỷ', 'Không đến'].includes(x.trangThai) ? '<button class="btn pri" data-x="pay">💳 Thanh toán</button>' : ''}`
  });
  m.addEventListener('click', async e => {
    const s = e.target.closest('[data-st]');
    if (s) { try { await saveRow('LichHen', { id, trangThai: s.dataset.st }); m.close(); toast('Đã cập nhật: ' + s.dataset.st); render(); } catch (er) { fail(er); } return; }
    const b = e.target.closest('[data-x]'); if (!b) return;
    e.preventDefault();
    if (b.dataset.x === 'edit') { m.close(); openAppt(x); }
    if (b.dataset.x === 'pay') { m.close(); openInvoice({ lichHenId: id }); }
    if (b.dataset.x === 'inv') { m.close(); viewInvoice(x.hoaDonId); }
  });
}

/* ---------- Đặt / sửa lịch ---------- */
function openAppt(v = {}) {
  const isNew = !v.id;
  const A = Object.assign({ id: uid(), khachId: '', tenKhach: '', sdt: '', ngay: today(), gio: '09:00', thoiLuong: 60, dichVuIds: '', thoId: '', loai: 'Makeup tại tiệm', diaChi: '', phiDiLai: 0, trangThai: 'Đã đặt', tienCoc: 0, ghiChu: '' }, v);
  let svc = csv(A.dichVuIds), durAuto = isNew;
  const m = modal({
    title: isNew ? '＋ Đặt lịch hẹn' : '✎ Sửa lịch hẹn', size: 'md',
    body: `<div class="sec-t first">Khách hàng</div><div id="apCust"></div>
      <div class="sec-t">Lịch hẹn</div>
      <div class="grid g3"><label class="fld"><span>Ngày *</span><input type="date" class="inp" id="apNgay" value="${A.ngay}"></label>
        <label class="fld"><span>Giờ bắt đầu *</span><input type="time" class="inp" id="apGio" value="${A.gio}" step="900"></label>
        <label class="fld"><span>Thời lượng (phút)</span><input type="number" class="inp" id="apDur" value="${A.thoiLuong}" step="15"></label></div>
      <label class="fld"><span>Dịch vụ</span><div class="chip-input" id="apSvc"><span class="ac-host grow"><input class="inp bare" id="apSvcIn" placeholder="Gõ để thêm..."></span></div></label>
      <div class="grid g2"><label class="fld"><span>Thợ</span><select class="inp" id="apTho"><option value="">— Chưa xếp thợ —</option>${optHTML(staffList().map(n => [n.id, n.ten + (n.chuyenMon ? ' · ' + n.chuyenMon : '')]), A.thoId)}</select></label>
        <label class="fld"><span>Loại</span><select class="inp" id="apLoai">${optHTML(LH_LOAI, A.loai)}</select></label></div>
      <div id="apConf"></div>
      <div class="grid g3" id="apOut" ${A.loai === 'Makeup tận nơi' ? '' : 'hidden'}><label class="fld full"><span>Địa chỉ makeup tận nơi</span><input class="inp" id="apDc" value="${esc(A.diaChi)}"></label><label class="fld"><span>Phí đi lại</span><input class="inp money" id="apPhi" value="${num(A.phiDiLai)}"></label></div>
      <div class="grid g2"><label class="fld"><span>Tiền cọc giữ lịch</span><input class="inp money" id="apCoc" value="${num(A.tienCoc)}"></label><label class="fld"><span>Trạng thái</span><select class="inp" id="apTT">${optHTML(LH_TT, A.trangThai)}</select></label></div>
      <label class="fld"><span>Ghi chú</span><textarea class="inp" rows="2" id="apNote" placeholder="Phong cách makeup, kiểu tóc, giờ đón...">${esc(A.ghiChu)}</textarea></label>`,
    foot: `${!isNew ? '<button class="btn ghost-danger" id="apDel">Huỷ lịch</button>' : ''}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn pri" id="apSave">${t('Lưu')}</button>`
  });
  const drawCust = () => {
    const k = G('KhachHang', A.khachId), box = $('#apCust', m);
    if (k) {
      box.innerHTML = `<div class="cust-chip">${avatar(k.ten)}<div class="grow"><b>${esc(k.ten)}</b> <span class="muted">${esc(k.sdt)}</span><div class="chips">${tierBadge(k.id)}<span class="chip">Lần đến: ${cstat(k.id).soLan}</span>${activePkgs(k.id).length ? `<span class="chip info">${activePkgs(k.id).length} gói còn buổi</span>` : ''}${k.ngaySuKien ? `<span class="chip">💍 ${dmy(k.ngaySuKien)}</span>` : ''}</div></div><button class="icon-btn" id="apKx">×</button></div>`;
      $('#apKx', m).onclick = () => { A.khachId = ''; drawCust(); };
    } else {
      box.innerHTML = `<div class="row gap-s"><span class="ac-host grow"><input class="inp" id="apKh" placeholder="Tìm khách theo tên / SĐT"></span><button class="btn" id="apKn">＋ Khách mới</button></div>
        <small class="muted">Khách mới bấm + để thêm nhanh; khách lẻ thì để trống và nhập tên bên dưới</small>
        <div class="grid g2 mt-s"><label class="fld"><span>Tên khách lẻ</span><input class="inp" id="apTen" value="${esc(A.tenKhach)}"></label><label class="fld"><span>SĐT khách lẻ</span><input class="inp" id="apSdt" value="${esc(A.sdt)}"></label></div>`;
      attachAC($('#apKh', m), searchCust, it => { A.khachId = it.id; drawCust(); });
      $('#apKn', m).onclick = () => quickCustomer($('#apKh', m).value, k2 => { A.khachId = k2.id; drawCust(); });
      $('#apTen', m).oninput = e => A.tenKhach = e.target.value;
      $('#apSdt', m).oninput = e => A.sdt = e.target.value;
    }
  };
  const drawSvc = () => {
    $$('.chip-x', m).forEach(x => x.remove());
    const host = $('#apSvc', m);
    svc.forEach((id, i) => { const d = G('DichVu', id); if (!d) return; host.insertAdjacentHTML('afterbegin', ''); const el = document.createElement('span'); el.className = 'chip chip-x'; el.innerHTML = `${esc(d.ten)} <button data-rm="${i}">×</button>`; host.insertBefore(el, host.lastElementChild); });
    if (durAuto) { const tot = sum(svc, id => (G('DichVu', id) || {}).thoiLuong); if (tot) $('#apDur', m).value = tot; }
    checkConf();
  };
  attachAC($('#apSvcIn', m), q => R('DichVu').filter(d => d.trangThai !== 'Ngừng' && !svc.includes(d.id) && norm(d.ten + d.nhom).includes(norm(q))).map(d => ({ id: d.id, html: `<b>${esc(d.ten)}</b> <small>${d.thoiLuong}′ · ${money(d.gia)}</small>` })), it => { svc.push(it.id); drawSvc(); });
  $('#apSvc', m).addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { svc.splice(+b.dataset.rm, 1); drawSvc(); } });
  $('#apDur', m).oninput = () => { durAuto = false; checkConf(); };
  $('#apLoai', m).onchange = e => { $('#apOut', m).hidden = e.target.value !== 'Makeup tận nơi'; };
  ['apNgay', 'apGio', 'apTho'].forEach(i => $('#' + i, m).addEventListener('change', checkConf));
  function checkConf() {
    const tho = $('#apTho', m).value, ng = $('#apNgay', m).value, s = t2m($('#apGio', m).value), e = s + (+$('#apDur', m).value || 0);
    const box = $('#apConf', m);
    const hits = !tho ? [] : R('LichHen').filter(x => x.id !== A.id && x.thoId === tho && x.ngay === ng && !['Huỷ', 'Không đến'].includes(x.trangThai) && t2m(x.gio) < e && t2m(x.gio) + (x.thoiLuong || 0) > s);
    box.innerHTML = hits.length ? `<div class="alert">⚠ ${esc(staffName(tho))} đã có lịch trùng giờ: ${hits.map(x => `${esc(x.gio)} ${esc(custName(x.khachId) || x.tenKhach)} (${x.thoiLuong}′)`).join(', ')}</div>` : '';
    const open = t2m(S.set.gioMo), close = t2m(S.set.gioDong);
    if (s < open || e > close) box.innerHTML += `<div class="note-box">Ngoài giờ mở lịch (${S.set.gioMo}–${S.set.gioDong}) – lịch sớm cho cô dâu vẫn lưu được.</div>`;
    return hits;
  }
  drawCust(); drawSvc();
  $('#apSave', m).onclick = async () => {
    const row = Object.assign({}, A, {
      ngay: $('#apNgay', m).value, gio: $('#apGio', m).value, thoiLuong: +$('#apDur', m).value || 60, dichVuIds: svc.join(','), thoId: $('#apTho', m).value, loai: $('#apLoai', m).value,
      diaChi: $('#apDc', m).value, phiDiLai: parseMoney($('#apPhi', m).value), tienCoc: parseMoney($('#apCoc', m).value), trangThai: $('#apTT', m).value, ghiChu: $('#apNote', m).value
    });
    if (!row.ngay || !row.gio) return toast('Cần ngày và giờ hẹn', 'err');
    if (!row.khachId && !row.tenKhach) return toast('Chọn khách hoặc nhập tên khách lẻ', 'err');
    if (row.khachId) { const k = G('KhachHang', row.khachId); row.tenKhach = k.ten; row.sdt = k.sdt; }
    if (row.loai !== 'Makeup tận nơi') { row.diaChi = ''; row.phiDiLai = 0; }
    if (checkConf().length && !await confirmBox('Thợ đã có lịch trùng giờ. Vẫn đặt lịch?', { ok: 'Vẫn đặt' })) return;
    if (isNew) { row.taoLuc = nowISO(); row.nguoiTao = S.user.ten; }
    try { await saveRow('LichHen', row); m.close(); toast(isNew ? 'Đã đặt lịch' : 'Đã lưu'); S.ui.lhD = row.ngay; render(); } catch (e) { fail(e); }
  };
  if (!isNew) $('#apDel', m).onclick = async () => { if (!await confirmBox('Huỷ lịch hẹn này?', { danger: true, ok: 'Huỷ lịch' })) return; try { await saveRow('LichHen', { id: A.id, trangThai: 'Huỷ' }); m.close(); render(); } catch (e) { fail(e); } };
}
