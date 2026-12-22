/* ===== Thành phần giao diện dùng chung ===== */
const ACT = {}; // data-act="ten" → ACT.ten(el, event)

/* ---------- Thông báo ---------- */
function toast(msg, type = 'ok') {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), type === 'err' ? 5000 : 2600);
  setTimeout(() => el.remove(), type === 'err' ? 5400 : 3000);
}
const fail = e => { console.error(e); toast(e.message || String(e), 'err'); };

/* ---------- Hộp thoại ---------- */
function modal({ title, body, foot = '', size = 'md', cls = '' }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${size} ${cls}" role="dialog"><div class="mh"><h3>${title}</h3><button class="x" data-close aria-label="Đóng">×</button></div><div class="mb">${body}</div>${foot ? `<div class="mf">${foot}</div>` : ''}</div>`;
  document.body.appendChild(wrap);
  wrap.close = () => { wrap.remove(); if (!$('.modal-wrap')) document.body.classList.remove('modal-open'); };
  document.body.classList.add('modal-open');
  wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) wrap.close(); });
  setTimeout(() => { const f = wrap.querySelector('[autofocus]'); if (f) f.focus(); }, 30);
  return wrap;
}
function confirmBox(msg, { ok = 'Đồng ý', danger = false, input = null, title = 'Xác nhận' } = {}) {
  return new Promise(resolve => {
    const m = modal({
      title, size: 'sm',
      body: `<p class="confirm-msg">${msg}</p>${input ? `<textarea class="inp" data-k="v" rows="2" placeholder="${esc(input)}" autofocus></textarea>` : ''}`,
      foot: `<span class="sp"></span><button class="btn" data-no>Không</button><button class="btn ${danger ? 'danger' : 'pri'}" data-yes>${ok}</button>`
    });
    m.querySelector('[data-no]').onclick = () => { m.close(); resolve(false); };
    m.querySelector('.x').onclick = () => resolve(false);
    m.querySelector('[data-yes]').onclick = () => {
      if (input) { const v = m.querySelector('[data-k=v]').value.trim(); if (!v) { toast('Vui lòng nhập ' + input.toLowerCase(), 'err'); return; } m.close(); resolve(v); }
      else { m.close(); resolve(true); }
    };
  });
}

/* ---------- Biểu mẫu ---------- */
function optHTML(opts, val) {
  return (opts || []).map(o => {
    const [v, l] = Array.isArray(o) ? o : (typeof o === 'object' ? [o.v, o.l] : [o, o]);
    return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');
}
function fieldHTML(f, obj = {}) {
  if (f.type === 'section') return `<div class="fsec full">${esc(f.l)}</div>`;
  if (f.type === 'html') return `<div class="${f.full ? 'full' : ''}">${f.html}</div>`;
  let v = obj[f.k]; if (v === undefined || v === null || v === '') v = f.def ?? '';
  const a = `data-k="${f.k}" ${f.req ? 'required' : ''} ${f.ro ? 'readonly' : ''} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.af ? 'autofocus' : ''}`;
  let inp;
  switch (f.type) {
    case 'select': inp = `<select class="inp" ${a}>${f.blank ? `<option value="">${esc(f.blank)}</option>` : ''}${optHTML(typeof f.opts === 'function' ? f.opts() : f.opts, v)}</select>`; break;
    case 'textarea': inp = `<textarea class="inp" rows="${f.rows || 3}" ${a}>${esc(v)}</textarea>`; break;
    case 'money': inp = `<input class="inp money" inputmode="numeric" ${a} value="${v === '' ? '' : num(v)}">`; break;
    case 'number': inp = `<input class="inp" type="number" step="any" ${a} value="${esc(v)}">`; break;
    case 'check': return `<label class="fld chk ${f.full ? 'full' : ''}"><input type="checkbox" ${a} ${v === true || v === 'true' || v === 1 ? 'checked' : ''}> <span>${esc(t(f.l))}</span></label>`;
    case 'date': case 'time': case 'color': case 'password': inp = `<input class="inp" type="${f.type}" ${a} value="${esc(v)}">`; break;
    default: inp = `<input class="inp" type="text" ${a} value="${esc(v)}" ${f.list ? `list="dl_${f.k}"` : ''}>${f.list ? `<datalist id="dl_${f.k}">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
  }
  return `<label class="fld ${f.full ? 'full' : ''} ${f.half ? 'half' : ''}"><span>${esc(t(f.l))}${f.req ? ' <b class="req">*</b>' : ''}</span>${inp}${f.help ? `<small>${f.help}</small>` : ''}</label>`;
}
function readFields(root, fields) {
  const o = {};
  fields.forEach(f => {
    if (!f.k) return;
    const el = root.querySelector(`[data-k="${f.k}"]`);
    if (!el) return;
    let v = f.type === 'check' ? el.checked : el.value;
    if (f.type === 'money') v = parseMoney(v);
    else if (f.type === 'number') v = v === '' ? 0 : +v;
    else if (typeof v === 'string') v = v.trim();
    o[f.k] = v;
  });
  return o;
}
function validate(root, fields, v) {
  for (const f of fields) {
    if (f.req && (v[f.k] === '' || v[f.k] === undefined)) {
      toast('Vui lòng nhập: ' + f.l, 'err');
      const el = root.querySelector(`[data-k="${f.k}"]`); if (el) el.focus();
      return false;
    }
  }
  return true;
}
function editModal({ title, fields, value = {}, onSave, onDelete, size = 'md', extraFoot = '', after }) {
  const m = modal({
    title, size,
    body: `<div class="grid">${fields.map(f => fieldHTML(f, value)).join('')}</div>`,
    foot: `${onDelete ? `<button class="btn ghost-danger" data-del>${t('Xoá')}</button>` : ''}${extraFoot}<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn pri" data-save>${t('Lưu')}</button>`
  });
  const sb = m.querySelector('[data-save]');
  sb.onclick = async () => {
    if (sb.disabled) return; /* chặn bấm 2 lần → tạo trùng */
    const v = readFields(m, fields);
    if (!validate(m, fields, v)) return;
    sb.disabled = true; sb.classList.add('busy');
    try { await phIdle(); await onSave(Object.assign({}, value, v), m); m.close(); toast('Đã lưu'); render(); } catch (e) { fail(e); }
    finally { sb.disabled = false; sb.classList.remove('busy'); }
  };
  if (onDelete) m.querySelector('[data-del]').onclick = async () => {
    if (!await confirmBox('Xoá mục này? Không thể hoàn tác.', { danger: true, ok: 'Xoá' })) return;
    try { await onDelete(value); m.close(); toast('Đã xoá'); render(); } catch (e) { fail(e); }
  };
  if (after) after(m);
  return m;
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.classList && el.classList.contains('money')) {
    const neg = el.value.trim().startsWith('-');
    const d = el.value.replace(/[^\d]/g, '');
    el.value = d ? (neg ? '-' : '') + Number(d).toLocaleString('vi-VN') : (neg ? '-' : '');
  }
});

/* ---------- Bảng dữ liệu: sắp xếp, tìm kiếm, phân trang, tổng, xuất Excel ---------- */
const TBL = {};
function table(cfg) {
  TBL[cfg.id] = cfg;
  const st = S.tbl[cfg.id] || (S.tbl[cfg.id] = { q: '', sk: cfg.sort || null, sd: cfg.sortDir || -1, p: 0 });
  const tools = cfg.noTools ? '' : `<div class="tbl-tools">${cfg.tools || ''}<span class="sp"></span>${cfg.noSearch ? '' : `<input class="inp search" data-tq placeholder="${t('Tìm...')}" value="${esc(st.q)}">`}${cfg.noExport ? '' : `<button class="btn sm" data-exp>⇩ ${t('Xuất Excel')}</button>`}</div>`;
  return `<div class="tbl-wrap ${cfg.cls || ''}${cfg.card ? ' has-card' : ''}" data-tbl="${cfg.id}">${tools}<div class="tbl-body">${tableBody(cfg)}</div></div>`;
}
function tblRows(cfg) {
  const st = S.tbl[cfg.id];
  let rows = cfg.rows;
  if (st.q) {
    const q = norm(st.q);
    rows = rows.filter(r => norm(cfg.text ? cfg.text(r) : cfg.cols.map(c => cellVal(c, r)).join(' ')).includes(q));
  }
  if (st.sk) {
    const c = cfg.cols.find(c => c.k === st.sk);
    if (c) rows = rows.slice().sort((a, b) => {
      const x = cellVal(c, a), y = cellVal(c, b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'vi')) * st.sd;
    });
  }
  return rows;
}
const cellVal = (c, r) => c.v ? c.v(r) : r[c.k];
function fmtCell(c, v) {
  if (c.f === 'money') return v ? money(v) : (c.zero ?? '0 ₫');
  if (c.f === 'num') return num(v);
  if (c.f === 'date') return dmy(v);
  if (c.f === 'pct') return (Math.round(v * 10) / 10).toString().replace('.', ',') + '%';
  return esc(v);
}
/* Thẻ gọn trên điện thoại: hình · tên + dòng phụ · số tiền + trạng thái · nút */
function mCard({ img = '', title, sub = '', meta = '', amt = '', tag = '', act = '' }) {
  return `<div class="mc">${img}<div class="mc-m"><b class="mc-t">${title}</b>${sub ? `<div class="mc-s">${sub}</div>` : ''}${meta ? `<div class="mc-s">${meta}</div>` : ''}</div><div class="mc-r">${amt ? `<b>${amt}</b>` : ''}${tag}</div></div>${act ? `<div class="mc-a">${act}</div>` : ''}`;
}
const cellEmpty = h => ['', '–', '—', '0', '0 ₫'].includes(String(h ?? '').replace(/<[^>]+>/g, '').trim());
function tableBody(cfg) {
  const st = S.tbl[cfg.id], rows = tblRows(cfg), ps = cfg.pageSize || 15;
  const pages = Math.max(1, Math.ceil(rows.length / ps));
  if (st.p >= pages) st.p = pages - 1;
  const slice = cfg.noPage ? rows : rows.slice(st.p * ps, st.p * ps + ps);
  const head = cfg.cols.map(c => `<th class="${c.a || ''} ${c.cls || ''}" ${c.k && c.sort !== false ? `data-sort="${c.k}"` : ''}>${esc(t(c.l))}${st.sk === c.k ? (st.sd > 0 ? ' ↑' : ' ↓') : (c.k && c.sort !== false ? ' <i class="si">⇅</i>' : '')}</th>`).join('') + (cfg.menu ? '<th></th>' : '');
  const body = slice.length ? slice.map(r => `<tr ${cfg.onRow ? `data-row="${esc(r.id)}" class="click ${cfg.rowCls ? cfg.rowCls(r) : ''}"` : `class="${cfg.rowCls ? cfg.rowCls(r) : ''}"`}>${cfg.cols.map((c, ci) => { const h = c.r ? c.r(r) : fmtCell(c, cellVal(c, r)); return `<td class="${c.a || ''} ${c.cls || ''}${ci === 0 ? ' c0' : cellEmpty(h) ? ' ce' : ''}" data-l="${esc(t(c.l))}"><span class="cv">${h}</span></td>`; }).join('')}${cfg.card ? `<td class="mcard">${mCard(cfg.card(r))}</td>` : ''}${cfg.menu ? `<td class="r cm"><button class="icon-btn" data-act="${cfg.menu}" data-id="${esc(r.id)}" title="Thao tác">⋮</button></td>` : ''}</tr>`).join('')
    : `<tr><td colspan="${cfg.cols.length + (cfg.menu ? 1 : 0)}" class="empty">${cfg.empty || 'Chưa có dữ liệu'}</td></tr>`;
  const hasSum = cfg.cols.some(c => c.sum);
  const foot = hasSum && rows.length ? `<tfoot><tr>${cfg.cols.map((c, i) => `<td class="${c.a || ''} ${c.cls || ''}" data-l="${i ? esc(t(c.l)) : ''}">${i === 0 ? `<b>${t('Tổng')} (${rows.length})</b>` : c.sum ? `<b>${c.sum === true ? fmtCell(c, sum(rows, r => cellVal(c, r))) : c.sum(rows)}</b>` : ''}</td>`).join('')}${cfg.menu ? '<td></td>' : ''}</tr></tfoot>` : '';
  const pager = cfg.noPage || rows.length <= ps ? (rows.length ? `<div class="pager one"><span class="muted">Hiển thị ${rows.length} dòng</span></div>` : '') : `<div class="pager"><span class="muted">Hiển thị ${st.p * ps + 1}–${Math.min(rows.length, (st.p + 1) * ps)} / ${rows.length}</span><span class="sp"></span>${pagerBtns(st.p, pages)}</div>`;
  return `<div class="tbl-scroll"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${foot}</table></div>${pager}`;
}
function pagerBtns(p, n) {
  const set = new Set([0, n - 1, p - 1, p, p + 1].filter(x => x >= 0 && x < n));
  const arr = [...set].sort((a, b) => a - b);
  let out = `<button class="pg" data-pg="${p - 1}" ${p === 0 ? 'disabled' : ''}>‹</button>`, last = -1;
  arr.forEach(i => { if (i - last > 1) out += '<span class="muted">…</span>'; out += `<button class="pg ${i === p ? 'on' : ''}" data-pg="${i}">${i + 1}</button>`; last = i; });
  return out + `<button class="pg" data-pg="${p + 1}" ${p >= n - 1 ? 'disabled' : ''}>›</button>`;
}
function refreshTable(id) { const el = $(`[data-tbl="${id}"] .tbl-body`); if (el && TBL[id]) el.innerHTML = tableBody(TBL[id]); }
function exportTable(cfg) {
  const rows = tblRows(cfg);
  const cols = cfg.cols.filter(c => c.k && c.x !== false);
  const data = [cols.map(c => t(c.l))].concat(rows.map(r => cols.map(c => {
    const v = c.x ? c.x(r) : cellVal(c, r);
    if (c.f === 'date') return dmy(v);
    return typeof v === 'number' ? v : String(v ?? '').replace(/<[^>]+>/g, '');
  })));
  downloadXlsx((cfg.exportName || cfg.id) + '_' + today() + '.xlsx', cfg.exportName || 'Data', data);
}
document.addEventListener('click', e => {
  const tw = e.target.closest('[data-tbl]');
  const actEl = e.target.closest('[data-act]');
  if (actEl && !actEl.disabled) { const f = ACT[actEl.dataset.act]; if (f) { e.preventDefault(); e.stopPropagation(); f(actEl, e); return; } }
  if (!tw) return;
  const cfg = TBL[tw.dataset.tbl], st = S.tbl[tw.dataset.tbl];
  if (!cfg) return;
  const so = e.target.closest('[data-sort]');
  if (so) { const k = so.dataset.sort; if (st.sk === k) st.sd = -st.sd; else { st.sk = k; st.sd = 1; } refreshTable(cfg.id); return; }
  const pg = e.target.closest('[data-pg]');
  if (pg) { st.p = +pg.dataset.pg; refreshTable(cfg.id); return; }
  if (e.target.closest('[data-exp]')) { exportTable(cfg); return; }
  const tr = e.target.closest('tr[data-row]');
  if (tr && cfg.onRow && !e.target.closest('button,a,input,select,label')) cfg.onRow(tr.dataset.row);
});
document.addEventListener('input', debounce(e => {
  if (!e.target.matches('[data-tq]')) return;
  const id = e.target.closest('[data-tbl]').dataset.tbl;
  S.tbl[id].q = e.target.value; S.tbl[id].p = 0; refreshTable(id);
}, 200));

/* ---------- Ô tìm & chọn (autocomplete) ---------- */
function attachAC(input, source, onPick, { keepText = false, minLen = 0 } = {}) {
  const wrap = input.parentElement; wrap.classList.add('ac-host');
  let box = null, items = [], sel = 0;
  const hide = () => { if (box) box.remove(); box = null; };
  const show = () => {
    if (input.value.length < minLen) { hide(); return; }
    items = source(input.value).slice(0, 14);
    if (!box) { box = document.createElement('div'); box.className = 'ac-box'; wrap.appendChild(box); }
    sel = 0;
    box.innerHTML = items.length ? items.map((it, i) => `<div class="ac-it ${i === 0 ? 'on' : ''} ${it.dis ? 'dis' : ''}" data-i="${i}">${it.html || esc(it.label)}</div>`).join('') : '<div class="ac-empty">Không tìm thấy</div>';
  };
  const pick = i => { const it = items[i]; if (!it || it.dis) return; hide(); if (!keepText) input.value = ''; onPick(it); };
  input.addEventListener('input', show);
  input.addEventListener('focus', show);
  input.addEventListener('blur', () => setTimeout(hide, 180));
  input.addEventListener('keydown', e => {
    if (!box) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(items.length, 1); $$('.ac-it', box).forEach((x, i) => x.classList.toggle('on', i === sel)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
    else if (e.key === 'Escape') hide();
  });
  wrap.addEventListener('mousedown', e => { const it = e.target.closest('.ac-it'); if (it) { e.preventDefault(); pick(+it.dataset.i); } });
}

/* ---------- Biểu đồ cột (1 chuỗi, có chú thích khi rê chuột) ---------- */
function barChart(data, { h = 180, fmt = short } = {}) {
  if (!data.length) return '<div class="empty">Chưa có dữ liệu</div>';
  const max = Math.max(...data.map(d => d.v), 0), nice = max > 0 ? niceMax(max) : 1, ticks = [nice, nice / 2, 0];
  const imax = data.findIndex(d => d.v === max && max > 0), every = Math.ceil(data.length / 16);
  const cols = data.map((d, i) => {
    const pct = Math.max(0, d.v / nice * 100), showV = (i === imax || d.hl) && d.v > 0;
    const showL = data.length <= 16 || i % every === 0 || d.hl;
    return `<div class="bc-c ${d.hl ? 'hl' : ''}" tabindex="0"><div class="bc-tip"><b>${esc(d.t || d.l)}</b>${esc(money(d.v))}</div>
      <div class="bc-a"><div class="bc-bar" style="height:${pct}%">${showV ? `<span class="bc-v">${esc(fmt(d.v))}</span>` : ''}</div></div>
      <div class="bc-l">${showL ? `${esc(d.l)}${d.s ? `<small>${esc(d.s)}</small>` : ''}` : ''}</div></div>`;
  }).join('');
  return `<div class="bc" style="--h:${h}px"><div class="bc-y">${ticks.map(v => `<span>${v ? esc(fmt(v)) : '0'}</span>`).join('')}</div>
    <div class="bc-plot"><div class="bc-grid">${ticks.map(() => '<i></i>').join('')}</div><div class="bc-cols">${cols}</div></div></div>`;
}
function niceMax(v) { const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
const meter = (v, max, cls = '') => `<span class="meter ${cls}"><i style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%"></i></span>`;

/* ---------- Xuất Excel (.xlsx thật, không cần thư viện) ---------- */
function downloadXlsx(filename, sheetName, rows) {
  const xmlEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rows[0].map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${i === 0 ? 14 : 18}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
    const ref = col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : (typeof v === 'number' ? ' s="2"' : '');
    return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xmlEsc(v ?? '')}</t></is></c>`;
  }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEsc(String(sheetName).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCE4EC"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': sheet
  };
  const blob = new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let offset = 0;
  const crcTable = zipStore.t || (zipStore.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  Object.keys(files).forEach(name => {
    const data = enc.encode(files[name]), nm = enc.encode(name), crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)];
    parts.push(new Uint8Array(head), nm, data);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nm);
    offset += head.length + nm.length + data.length;
  });
  const cdSize = central.reduce((s, p) => s + p.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(Object.keys(files).length), ...u16(Object.keys(files).length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...central, end]);
}

/* ---------- In ấn (khổ nhỏ 80mm hoặc A5) ---------- */
function printHTML(html, { width = '80mm' } = {}) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(fr);
  const d = fr.contentDocument;
  d.open();
  d.write(`<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:${width === '80mm' ? '80mm auto' : 'A5'};margin:${width === '80mm' ? '3mm' : '10mm'}}
    body{font-family:Arial,Helvetica,sans-serif;font-size:${width === '80mm' ? '12px' : '13px'};color:#000;margin:0;${width === '80mm' ? 'width:74mm' : ''}}
    h1{font-size:16px;margin:0 0 2px;text-align:center}h2{font-size:14px;margin:8px 0 4px;text-align:center}
    .c{text-align:center}.r{text-align:right}.muted{color:#444;font-size:11px}
    table{width:100%;border-collapse:collapse}td,th{padding:3px 2px;vertical-align:top}th{text-align:left;border-bottom:1px solid #000}
    .bd td,.bd th{border:1px solid #999;padding:4px}
    .line{border-top:1px dashed #000;margin:6px 0}.b{font-weight:bold}.big{font-size:15px;font-weight:bold}
    .sign{display:flex;justify-content:space-around;margin-top:16px;text-align:center}.sign div{width:45%;height:70px}
    pre{white-space:pre-wrap;font-family:inherit;margin:0}
  </style></head><body>${html}</body></html>`);
  d.close();
  setTimeout(() => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 1500); }, 250);
}

/* ---------- Thẻ trạng thái ---------- */
const BADGE = {
  'Đã thu đủ': 'g', 'Còn nợ': 'o', 'Huỷ': 'x', 'Đã đặt': 'b', 'Đã đến': 'c', 'Đang làm': 'p', 'Hoàn thành': 'g', 'Không đến': 'x',
  'Đang thuê': 'p', 'Quá hạn': 'r', 'Đã trả': 'g', 'Sẵn sàng': 'g', 'Đang cho thuê': 'p', 'Giặt ủi': 'c', 'Sửa chữa': 'o', 'Hỏng': 'r', 'Mất': 'r',
  'Ngừng cho thuê': 'x', 'Còn buổi': 'g', 'Hết buổi': 'x', 'Hết hạn': 'r', 'Sắp hết hạn': 'o', 'Đang làm việc': 'g', 'Đang dùng': 'g', 'Ngừng': 'x',
  'Đang xử lý': 'o', 'Xong': 'g', 'Thu': 'g', 'Chi': 'r', 'Sắp hết': 'o', 'Hết hàng': 'r', 'Đủ hàng': 'g', 'Nghỉ': 'x', 'Nhập': 'g', 'Xuất dùng': 'o', 'Kiểm kê': 'c'
};
const badge = s => s ? `<span class="badge ${BADGE[s] || 'b'}">${esc(t(s))}</span>` : '';
