/* ===== Cài đặt: thông tin tiệm, hạng thành viên, phân quyền, dữ liệu, nhật ký ===== */
PAGES.caidat = {
  title: 'Cài đặt',
  sub: () => 'Thông tin tiệm, quy định thuê đồ, điểm & hạng thành viên, phân quyền',
  render() {
    const tab = curTab('cdT', 'shop'), ed = canEdit('caidat');
    const head = tabs('cdT', [['shop', 'Thông tin tiệm'], ['rent', 'Quy định thuê đồ'], ['mem', 'Điểm & hạng'], ['list', 'Danh mục chọn'], ['perm', 'Phân quyền'], ['noti', 'Thông báo'], ['data', 'Dữ liệu'], ['log', 'Nhật ký']], 'shop');
    if (tab === 'perm') return head + permPage(ed);
    if (tab === 'log') return head + table({ id: 'log', rows: R('NhatKy'), sort: 'luc', pageSize: 25, exportName: 'NhatKy', cols: [{ k: 'luc', l: 'Thời gian', r: x => esc(String(x.luc).replace('T', ' ')) }, { k: 'nguoi', l: 'Người' }, { k: 'hanhDong', l: 'Hành động', r: x => `<b>${esc(x.hanhDong)}</b>` }, { k: 'bang', l: 'Dữ liệu', v: x => SCHEMA[x.bang] ? SCHEMA[x.bang][0] : x.bang }, { k: 'chiTiet', l: 'Chi tiết' }] });
    if (tab === 'data') return head + dataPage();
    if (tab === 'noti') return head + notiPage(ed);
    if (tab === 'mem') return head + card('Hạng thành viên & điểm thưởng', `<div class="grid g3">${setF({ k: 'diemMoi', l: 'Chi bao nhiêu được 1 điểm', type: 'money' })}${setF({ k: 'giaTriDiem', l: 'Giá trị 1 điểm khi đổi (₫)', type: 'money' })}<div></div></div>
      <div class="sec-t">Các hạng (tính theo tổng chi tiêu)</div><div id="tiers">${(S.set.hang || []).map((h, i) => tierRow(h, i)).join('')}</div>${ed ? `<button class="btn sm" id="addTier">＋ Thêm hạng</button>` : ''}${saveBtn(ed)}`);
    const F = {
      shop: [{ k: 'tenTiem', l: 'Tên tiệm', full: true }, { k: 'diaChi', l: 'Địa chỉ', full: true }, { k: 'sdt', l: 'Điện thoại' }, { k: 'mucTieuThang', l: 'Mục tiêu doanh thu / tháng', type: 'money' },
        { k: 'gioMo', l: 'Lịch hẹn: giờ bắt đầu', type: 'time' }, { k: 'gioDong', l: 'Lịch hẹn: giờ kết thúc', type: 'time' }, { k: 'loiCamOn', l: 'Lời cảm ơn cuối hoá đơn', full: true }, { k: 'phuongThuc', l: 'Phương thức thanh toán (cách nhau dấu phẩy)', full: true }],
      rent: [{ k: 'demGiat', l: 'Số ngày đệm giặt giữa 2 lượt thuê', type: 'number' }, { k: 'phanTramTre', l: '% giá thuê tính phí trễ mỗi ngày (khi món chưa đặt phí riêng)', type: 'number' },
        { k: 'tuDongGiat', l: 'Tự chuyển đồ sang Giặt ủi khi khách trả', type: 'check' }, { k: 'congThue', l: '% hoa hồng tư vấn cho thuê đồ', type: 'number' }, { k: 'congDiLai', l: '% phí đi lại makeup tận nơi trả cho thợ', type: 'number' },
        { k: 'dieuKhoan', l: 'Điều khoản in trên phiếu thuê đồ', type: 'textarea', rows: 7, full: true }],
      list: [{ k: 'loaiDo', l: 'Loại đồ cho thuê', type: 'textarea', rows: 2, full: true }, { k: 'nhomDichVu', l: 'Nhóm dịch vụ', type: 'textarea', rows: 2, full: true }, { k: 'nguonKhach', l: 'Nguồn khách', type: 'textarea', rows: 2, full: true },
        { k: 'danhMucChi', l: 'Danh mục chi', type: 'textarea', rows: 2, full: true }, { k: 'danhMucThu', l: 'Danh mục thu', type: 'textarea', rows: 2, full: true }]
    }[tab];
    return head + card('', `<div class="grid">${F.map(setF).join('')}</div>${saveBtn(ed)}`);
  },
  after(c) {
    const ns = $('#ntSave', c), nt = $('#ntTest', c);
    if (ns) ns.onclick = async () => { try { await saveNoti(false); render(); } catch (e) { fail(e); } };
    if (nt) nt.onclick = async () => { try { await saveNoti(true); render(); } catch (e) { fail(e); } };
    const b = $('#setSave', c);
    if (b) b.onclick = async () => {
      const ops = [];
      $$('[data-set]', c).forEach(el => {
        const k = el.dataset.set, d = DEFAULT_SETTINGS[k];
        let v = el.type === 'checkbox' ? el.checked : el.classList.contains('money') ? parseMoney(el.value) : el.value.trim();
        if (typeof d === 'number') v = +v || 0;
        if (String(v) !== String(S.set[k])) ops.push({ op: 'save', table: 'CaiDat', row: { id: k, value: String(v) } });
      });
      const tiers = $$('[data-tier]', c);
      if (tiers.length) {
        const hang = tiers.map(r => ({ ten: $('[data-h=ten]', r).value.trim(), tu: parseMoney($('[data-h=tu]', r).value), giam: +$('[data-h=giam]', r).value || 0 })).filter(h => h.ten).sort((x, y) => x.tu - y.tu);
        ops.push({ op: 'save', table: 'CaiDat', row: { id: 'hang', value: JSON.stringify(hang) } });
      }
      const pm = $$('[data-perm]', c);
      if (pm.length) {
        const p = JSON.parse(JSON.stringify(S.set.phanQuyen || DEFAULT_PERMS));
        pm.forEach(el => { const [r, mod] = el.dataset.perm.split('.'); (p[r] = p[r] || {})[mod] = mod === 'chiCuaMinh' ? el.checked : +el.value; });
        ops.push({ op: 'save', table: 'CaiDat', row: { id: 'phanQuyen', value: JSON.stringify(p) } });
      }
      if (!ops.length) return toast('Không có thay đổi');
      try { await batch(ops); toast('Đã lưu cài đặt'); renderShell(); } catch (e) { fail(e); }
    };
    const at = $('#addTier', c);
    if (at) at.onclick = () => $('#tiers', c).insertAdjacentHTML('beforeend', tierRow({ ten: '', tu: 0, giam: 0 }, $$('[data-tier]', c).length));
    c.addEventListener('click', e => { const x = e.target.closest('[data-rmtier]'); if (x) x.closest('[data-tier]').remove(); });
  }
};
const saveBtn = ed => ed ? `<div class="row mt"><span class="sp"></span><button class="btn pri" id="setSave">💾 Lưu cài đặt</button></div>` : '<p class="muted mt">Bạn chỉ có quyền xem.</p>';
function setF(f) {
  const v = S.set[f.k];
  const html = fieldHTML(Object.assign({}, f, { k: '_' + f.k }), { ['_' + f.k]: v });
  return html.replace(`data-k="_${f.k}"`, `data-set="${f.k}"`);
}
const tierRow = (h, i) => `<div class="tier-row" data-tier="${i}"><span class="tier t${i}">${i + 1}</span><input class="inp sm" data-h="ten" value="${esc(h.ten)}" placeholder="Tên hạng"><label>từ <input class="inp sm money" data-h="tu" value="${num(h.tu)}"> ₫</label><label>giảm <input class="inp sm w-60" type="number" data-h="giam" value="${h.giam}"> %</label><button class="icon-btn" data-rmtier>×</button></div>`;
function permPage(ed) {
  const P = S.set.phanQuyen || DEFAULT_PERMS, roles = ROLES.filter(r => r[0] !== 'admin');
  const lvOpt = v => optHTML([[0, '✕ Ẩn'], [1, '👁 Xem'], [2, '✎ Sửa']], v);
  return card('Phân quyền theo chức năng', `<p class="muted">Chủ tiệm luôn có toàn quyền. Máy chủ kiểm tra lại quyền ở mỗi lần lưu dữ liệu.</p>
    <div class="tbl-scroll"><table class="tbl perm"><thead><tr><th>Chức năng</th>${roles.map(r => `<th class="c">${esc(r[1])}</th>`).join('')}</tr></thead><tbody>
    ${MODULES.map(([k, l]) => `<tr><td>${esc(l)}</td>${roles.map(r => `<td class="c"><select class="inp sm" data-perm="${r[0]}.${k}" ${ed ? '' : 'disabled'}>${lvOpt((P[r[0]] || {})[k] || 0)}</select></td>`).join('')}</tr>`).join('')}
    <tr><td><b>Chỉ xem dữ liệu của mình</b><br><small class="muted">Lịch, hoá đơn, tiền công của chính người đó</small></td>${roles.map(r => `<td class="c"><input type="checkbox" data-perm="${r[0]}.chiCuaMinh" ${(P[r[0]] || {}).chiCuaMinh ? 'checked' : ''} ${ed ? '' : 'disabled'}></td>`).join('')}</tr>
    </tbody></table></div>${saveBtn(ed)}`);
}
function dataPage() {
  const counts = Object.keys(SCHEMA).map(t2 => `<div class="kv"><span>${esc(SCHEMA[t2][0])}</span><b>${num(R(t2).length)} dòng</b></div>`).join('');
  return `<div class="two">${card('Dữ liệu đang lưu', counts)}${card(IS_GAS ? 'Google Sheets' : 'Bản dùng thử', IS_GAS
    ? `<p>Mỗi bảng là một sheet trong file Google Sheets của tiệm. Có thể mở trực tiếp để xem, lọc, sao lưu (Tệp → Tạo bản sao).</p><p class="muted">Không nên sửa cột <code>id</code> hoặc dòng tiêu đề trong sheet.</p>`
    : `<p>Dữ liệu demo lưu trong trình duyệt này. Khi cài lên Google Sheets, dữ liệu sẽ nằm trong file Sheets của tiệm.</p>${canEdit('caidat') ? '<button class="btn" data-act="demoReset">↺ Tạo lại dữ liệu mẫu</button>' : ''}`, '', 'side-card')}</div>
    ${card('Xuất toàn bộ dữ liệu', `<div class="chips">${Object.keys(SCHEMA).filter(t2 => R(t2).length).map(t2 => `<button class="btn sm" data-act="dumpTable" data-t="${t2}">⇩ ${esc(SCHEMA[t2][0])}</button>`).join('')}</div>`)}`;
}
ACT.dumpTable = el => {
  const tb = el.dataset.t, f = schemaFields(tb).filter(x => x.k !== 'matKhauHash');
  downloadXlsx(SCHEMA[tb][0] + '_' + today() + '.xlsx', SCHEMA[tb][0], [f.map(x => x.k)].concat(R(tb).map(r => f.map(x => x.t === 'j' ? JSON.stringify(r[x.k] ?? '') : r[x.k] ?? ''))));
};
ACT.demoReset = async () => {
  if (!await confirmBox('Xoá dữ liệu demo hiện tại và tạo lại dữ liệu mẫu?', { danger: true, ok: 'Tạo lại' })) return;
  try { await api('demoInstall', buildSeed()); localStorage.removeItem('mk_token'); location.reload(); } catch (e) { fail(e); }
};
