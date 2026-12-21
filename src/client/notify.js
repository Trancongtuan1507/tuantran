/* ===== Thông báo: chuông trong app, nhắn khách (Zalo / SMS), báo trên máy, cài email / Telegram ===== */
const myAlerts = () => buildAlerts(S.db, today(), nowMinutes());
const bellCount = () => myAlerts().filter(a => a.lv !== 'b').length;
const bellHTML = () => { const n = bellCount(); return `<button class="bell" data-act="openBell" aria-label="Thông báo"><svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>${n ? `<em>${n > 99 ? '99+' : n}</em>` : ''}</button>`; };
function updateBell() { $$('.bell').forEach(b => { b.outerHTML = bellHTML(); }); }

const LV_LABEL = { r: 'Cần xử lý ngay', o: 'Hôm nay', b: 'Chuẩn bị cho ngày mai' };
ACT.openBell = () => {
  const list = myAlerts();
  const groups = ['r', 'o', 'b'].map(lv => [lv, list.filter(a => a.lv === lv)]).filter(g => g[1].length);
  const body = list.length ? groups.map(([lv, l]) => `<div class="nt-g lv-${lv}">${LV_LABEL[lv]} <em>${l.length}</em></div>${l.map(a => {
    const i = list.indexOf(a);
    const main = a.donId && canEdit('donthue') ? (a.nhan === 'Giao đồ' ? `<button class="btn sm pri" data-act="giaoDo" data-id="${a.donId}">Giao đồ</button>` : `<button class="btn sm pri" data-act="nhanDo" data-id="${a.donId}">Nhận đồ</button>`) : a.loai === 'giat' && canEdit('dothue') ? `<button class="btn sm" data-act="ntWash">Xem giặt ủi</button>` : a.lichId ? `<button class="btn sm" data-act="lhView" data-id="${a.lichId}">Xem lịch</button>` : '';
    return `<div class="nt lv-${a.lv}"><i></i><div class="grow" ${a.donId ? `data-act="openRental" data-id="${a.donId}"` : ''}><b>${esc(a.tieuDe)}</b>${a.gio ? ` <small class="nt-time">${esc(String(a.gio).trim())}</small>` : ''}<small>${esc(a.moTa)}${a.sdt ? ' · ' + esc(a.sdt) : ''}</small></div>
      <div class="nt-a">${a.sdt ? `<button class="btn sm" data-act="ntMsg" data-i="${i}">💬 Nhắn</button>` : ''}${main}</div></div>`;
  }).join('')}`).join('') : '<div class="empty">🎉 Không có việc cần nhắc. Mọi đơn đều đúng hạn!</div>';
  const pushOn = localStorage.getItem('mk_push') === '1' && window.Notification && Notification.permission === 'granted';
  const m = modal({
    title: `🔔 Thông báo nhắc việc${list.length ? ` <em class="cnt">${list.length}</em>` : ''}`, size: 'md', cls: 'sheet',
    body: body + `<div class="nt-foot">${window.Notification ? `<button class="btn sm" id="ntPush">${pushOn ? '🔕 Tắt báo trên máy này' : '📲 Báo trên máy này (khi app đang mở)'}</button>` : ''}${lv('caidat') >= 2 ? `<button class="btn sm" id="ntSet">✉️ Nhắc qua email / Telegram</button>` : ''}</div>`
  });
  m.addEventListener('click', e => { if (e.target.closest('[data-act=giaoDo],[data-act=nhanDo],[data-act=openRental],[data-act=lhView],[data-act=ntWash]')) m.close(); });
  m.querySelectorAll('[data-act=ntMsg]').forEach(b => b.addEventListener('click', () => { m.close(); remindCustomer(list[+b.dataset.i]); }));
  const pb = $('#ntPush', m); if (pb) pb.onclick = async () => { m.close(); await togglePush(!pushOn); };
  const sb = $('#ntSet', m); if (sb) sb.onclick = () => { m.close(); S.ui.cdT = 'noti'; go('caidat'); };
};
ACT.ntWash = () => { S.ui.doT = 'wash'; go('dothue'); };

/* Nhắc khách: soạn sẵn tin nhắn, sao chép rồi mở Zalo / SMS / gọi */
function alertForDon(d) {
  const dangThue = d.trangThai === 'Đang thuê';
  return { loai: dangThue ? 'nhacTra' : 'nhacLay', donId: d.id, ma: d.ma, ten: custName(d.khachId) || d.tenKhach, sdt: d.sdt || custPhone(d.khachId), mon: itemsOfDon(d).map(l => { const it = G('DoThue', l.refId) || {}; return (it.ma ? it.ma + ' ' : '') + l.ten; }), gio: dangThue ? dm(d.ngayTra) + ' ' + d.gioTra : dm(d.ngayLay) + ' ' + d.gioLay };
}
function remindCustomer(a) {
  const phone = String(a.sdt || '').replace(/[^\d+]/g, ''), text = remindText(a, S.set.tenTiem);
  const m = modal({
    title: '💬 Nhắn khách – ' + esc(a.ten || ''), size: 'sm', cls: 'sheet',
    body: `<div class="muted sm-t">Số điện thoại: <b>${esc(a.sdt || '–')}</b></div><textarea class="inp mt-s" id="rmTxt" rows="6">${esc(text)}</textarea>
      <div class="rm-btns"><button class="btn pri" id="rmCopy">📋 Sao chép tin nhắn</button>
      ${phone ? `<a class="btn" href="https://zalo.me/${esc(phone)}" target="_blank" rel="noopener" id="rmZalo"><b class="zl">Zalo</b> Mở Zalo</a><a class="btn" href="sms:${esc(phone)}?&body=${encodeURIComponent(text)}" target="_blank" id="rmSms">✉️ Gửi SMS</a><a class="btn" href="tel:${esc(phone)}" target="_blank">📞 Gọi</a>` : ''}</div>
      <small class="muted">Mở Zalo rồi dán tin nhắn vào khung chat (tin nhắn đã tự sao chép khi bấm Mở Zalo).</small>`
  });
  const copy = async () => { const v = $('#rmTxt', m).value; try { await navigator.clipboard.writeText(v); toast('Đã sao chép tin nhắn'); } catch (e) { $('#rmTxt', m).select(); try { document.execCommand('copy'); toast('Đã sao chép tin nhắn'); } catch (e2) { toast('Hãy bôi đen và sao chép tin nhắn', 'warn'); } } };
  $('#rmCopy', m).onclick = copy;
  const z = $('#rmZalo', m); if (z) z.addEventListener('click', copy);
  const sm = $('#rmSms', m); if (sm) sm.addEventListener('click', () => { sm.href = `sms:${phone}?&body=${encodeURIComponent($('#rmTxt', m).value)}`; });
}

/* Báo trên máy (Notification API) – chạy khi app đang mở, kiểm tra mỗi 5 phút */
let pushTimer = null;
async function togglePush(on) {
  if (!on) { localStorage.removeItem('mk_push'); clearInterval(pushTimer); toast('Đã tắt báo trên máy này'); return; }
  try {
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error('denied');
    localStorage.setItem('mk_push', '1'); startPush(true); toast('Đã bật – máy sẽ báo khi có đơn đến hạn');
  } catch (e) { toast('Trình duyệt không cho phép thông báo ở đây. Hãy dùng nhắc qua email / Telegram.', 'warn'); }
}
function startPush(now) {
  clearInterval(pushTimer);
  if (localStorage.getItem('mk_push') !== '1' || !window.Notification || Notification.permission !== 'granted') return;
  const tick = async () => {
    if (!S.user) return;
    try { if (!$('.modal-wrap') && !document.activeElement.matches('input,textarea,select')) { await loadAll(); render(); } } catch (e) { }
    const seen = JSON.parse(sessionStorage.getItem('mk_seen') || '{}');
    myAlerts().filter(a => a.lv !== 'b').forEach(a => {
      const k = a.loai + (a.donId || a.lichId || a.doId) + today();
      if (seen[k]) return; seen[k] = 1;
      try { new Notification(a.tieuDe + (a.gio ? ' · ' + String(a.gio).trim() : ''), { body: a.moTa, tag: k }); } catch (e) { }
    });
    sessionStorage.setItem('mk_seen', JSON.stringify(seen));
  };
  if (now) tick();
  pushTimer = setInterval(tick, 5 * 60 * 1000);
}
/* Mở app: nhắc ngay nếu có việc gấp */
function bootAlerts() {
  updateBell(); startPush(false);
  if (sessionStorage.getItem('mk_alerted')) return;
  sessionStorage.setItem('mk_alerted', '1');
  const r = myAlerts().filter(a => a.lv === 'r').length, o = myAlerts().filter(a => a.lv === 'o').length;
  if (r || o) setTimeout(() => toast(`🔔 ${r ? r + ' việc cần xử lý ngay' : ''}${r && o ? ' · ' : ''}${o ? o + ' việc hôm nay' : ''} – bấm chuông để xem`, r ? 'warn' : ''), 600);
}

/* Trang cài đặt nhắc qua email / Telegram */
function notiPage(ed) {
  const f = k => esc(S.set[k] || '');
  return card('Tự động nhắc việc qua email / Telegram', `<p class="muted mt-0">Máy chủ Google tự kiểm tra mỗi giờ và gửi bản tin vào các giờ bạn chọn: đơn <b>quá hạn trả</b>, <b>đến hạn trả hôm nay</b>, <b>ngày mai đến hạn</b> (để nhắn khách trước), đồ cần giao, đồ giặt/sửa trễ hẹn. Email tới Gmail sẽ hiện thông báo trên điện thoại.</p>
    <div class="grid">
      <label class="chk full"><input type="checkbox" id="ntOn" ${S.set.thongBaoBat ? 'checked' : ''} ${ed ? '' : 'disabled'}> <b>Bật nhắc việc tự động</b></label>
      <label class="fld full"><span>Email nhận thông báo (nhiều email cách nhau dấu phẩy)</span><input class="inp" id="ntEmail" value="${f('emailThongBao')}" placeholder="chutiem@gmail.com, letan@gmail.com"></label>
      <label class="fld"><span>Giờ gửi trong ngày (0–23, cách nhau dấu phẩy)</span><input class="inp" id="ntHours" value="${f('gioThongBao')}" placeholder="7,12,17"></label><div></div>
      <div class="fsec full">Telegram (không bắt buộc – báo tức thì trên điện thoại)</div>
      <label class="fld"><span>Bot token</span><input class="inp" id="ntTg" value="${f('tgToken')}" placeholder="123456:ABC-..."></label>
      <label class="fld"><span>Chat ID</span><input class="inp" id="ntChat" value="${f('tgChatId')}" placeholder="VD: 123456789"></label>
      <details class="full help"><summary>Cách lấy Telegram bot token và Chat ID</summary><ol><li>Mở Telegram, tìm <b>@BotFather</b> → gõ <code>/newbot</code> → đặt tên (VD: Ngân Kiều nhắc việc) → nhận <b>token</b>.</li><li>Tìm bot vừa tạo, bấm <b>Start</b> và nhắn một tin bất kỳ.</li><li>Tìm <b>@userinfobot</b>, bấm Start → nó trả về <b>Id</b> của bạn: đó là Chat ID. (Muốn gửi vào nhóm: thêm bot vào nhóm, Chat ID của nhóm là số âm.)</li></ol></details>
    </div>
    ${ed ? `<div class="row gap mt"><button class="btn pri" id="ntSave">Lưu & áp dụng</button><button class="btn" id="ntTest">Gửi thử ngay</button></div>` : ''}
    ${IS_GAS ? '' : '<div class="note-box mt">Bản dùng thử chạy trên trình duyệt nên không gửi được email / Telegram. Sau khi cài lên Google Sheets, tính năng này hoạt động.</div>'}`) +
    card('Nhắn khách', `<p class="muted mt-0">Trong <b>chuông thông báo</b> và trong từng đơn thuê có nút <b>💬 Nhắn khách</b>: app soạn sẵn tin nhắc trả đồ / hẹn lấy đồ, bấm để sao chép rồi mở Zalo hoặc SMS tới số của khách.</p>`);
}
async function saveNoti(test) {
  const vals = { thongBaoBat: $('#ntOn').checked, emailThongBao: $('#ntEmail').value.trim(), gioThongBao: $('#ntHours').value.trim() || '7,12,17', tgToken: $('#ntTg').value.trim(), tgChatId: $('#ntChat').value.trim() };
  const ops = Object.keys(vals).filter(k => String(vals[k]) !== String(S.set[k])).map(k => ({ op: 'save', table: 'CaiDat', row: { id: k, value: String(vals[k]) } }));
  if (ops.length) await batch(ops);
  if (!IS_GAS) { toast(test ? 'Bản dùng thử không gửi được email / Telegram' : 'Đã lưu (chỉ gửi thật trên bản Google Sheets)', 'warn'); return; }
  await api('notify', S.token, vals.thongBaoBat ? 'on' : 'off');
  if (test) { const r = await api('notify', S.token, 'test'); toast(`Đã gửi thử qua ${(r.kenh || []).join(' & ')} (${r.sent} việc)`); }
  else toast(vals.thongBaoBat ? 'Đã bật nhắc việc tự động' : 'Đã lưu – nhắc việc đang tắt');
}
