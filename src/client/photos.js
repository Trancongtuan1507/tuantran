/* ===== Ảnh tình trạng đồ: chụp / chọn ảnh, nén, tải lên, xem phóng to =====
 * DonThue.anh = [{ u: url, g: 'giao' | 'tra', doId, t: thời điểm, by: người chụp }]
 * Bộ đệm PH[key] giữ ảnh đang chụp trong một hộp thoại.
 */
const PH = {};
const CAM = '<svg viewBox="0 0 24 24"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3zm3 5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>';
const photosOf = (don, g, doId) => (don.anh || []).filter(p => (!g || p.g === g) && (!doId || p.doId === doId));
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const imgTag = (u, extra = '') => /^drive:/.test(u || '') ? `<img data-drive="${esc(u.slice(6))}" src="${DRV[u.slice(6)] || BLANK}" alt=""${extra}>` : `<img src="${esc(u)}" alt=""${extra}>`;
/* Ảnh riêng tư (drive:ID) – tải qua máy chủ, giữ trong bộ nhớ */
const DRV = {}, DRV_ING = {};
function hydrateDrive(root = document) {
  root.querySelectorAll('img[data-drive]').forEach(im => {
    const id = im.dataset.drive;
    if (DRV[id]) { if (im.src !== DRV[id]) im.src = DRV[id]; return; }
    if (DRV_ING[id]) return;
    DRV_ING[id] = api('photoData', S.token, id).then(d => { DRV[id] = d; document.querySelectorAll(`img[data-drive="${CSS.escape(id)}"]`).forEach(x => x.src = d); }).catch(() => { delete DRV_ING[id]; });
  });
}
new MutationObserver(() => { if (document.querySelector('img[data-drive]')) hydrateDrive(); }).observe(document.documentElement, { childList: true, subtree: true });
const thumbHTML = (p, i, key, edit) => `<span class="ph-t" data-act="phView" data-key="${esc(key)}" data-i="${i}">${imgTag(p.u, ' loading="lazy"')}${edit ? `<button class="ph-x" data-act="phDel" data-key="${esc(key)}" data-i="${i}" aria-label="Xoá ảnh">×</button>` : ''}</span>`;
function photoStrip(key, list, { edit = true, empty = '' } = {}) {
  PH[key] = (list || []).slice();
  return `<div class="ph-strip" data-ph="${esc(key)}" data-edit="${edit ? 1 : ''}">${phInner(key, edit, empty)}</div>`;
}
function phInner(key, edit, empty) {
  const l = PH[key] || [];
  return l.map((p, i) => thumbHTML(p, i, key, edit)).join('') +
    (edit ? `<label class="ph-add" title="Chụp / chọn ảnh">${CAM}<span>${/^item/.test(key) ? 'Thêm ảnh' : 'Chụp ảnh'}</span><input type="file" accept="image/*" multiple data-phin="${esc(key)}" class="ph-in"></label>` : (l.length ? '' : `<span class="ph-empty">${empty || 'Chưa có ảnh'}</span>`));
}
const PH_ON = {}; /* key → hàm chạy sau khi thêm / xoá ảnh (tự lưu) */
let PH_BUSY = 0;
/* Đợi ảnh tải xong rồi mới lưu, tránh mất ảnh khi bấm Lưu quá nhanh */
async function phIdle() { if (PH_BUSY) toast('Đang tải ảnh lên, chờ chút…'); while (PH_BUSY) await new Promise(r => setTimeout(r, 200)); }
function phRefresh(key) {
  $$(`[data-ph="${CSS.escape(key)}"]`).forEach(el => { el.innerHTML = phInner(key, !!el.dataset.edit); });
}
/* Nén ảnh: điện thoại chụp 3–10MB, nén còn ~100–250KB (bản demo nhỏ hơn để vừa bộ nhớ trình duyệt) */
function shrinkImage(file) {
  const max = IS_GAS ? 1280 : 720, q = IS_GAS ? 0.72 : 0.62;
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('Không đọc được ảnh ' + file.name)); };
    img.src = url;
  });
}
document.addEventListener('click', e => {
  const lab = e.target.closest('.ph-add'); if (!lab || e.target.matches('input')) return;
  const inp = lab.querySelector('input[type=file]'); if (inp) { e.preventDefault(); inp.click(); }
});
document.addEventListener('change', async e => {
  const inp = e.target.closest('[data-phin]'); if (!inp) return;
  const key = inp.dataset.phin, files = [...inp.files]; inp.value = '';
  const strip = inp.closest('.ph-strip');
  if (files.length) PH_BUSY++;
  let okN = 0;
  for (const f of files) {
    const ph = document.createElement('span'); ph.className = 'ph-t loading'; strip.insertBefore(ph, strip.querySelector('.ph-add'));
    try {
      const data = await shrinkImage(f);
      const u = await api('uploadPhoto', S.token, data, key.replace(/[^\w-]/g, '_') + '_' + Date.now() + '.jpg', /^cccd_/.test(key));
      if (/^drive:/.test(u)) DRV[u.slice(6)] = data;
      (PH[key] = PH[key] || []).push({ u, t: nowISO(), by: S.user.ten }); okN++;
    } catch (err) { fail(err); }
    phRefresh(key);
  }
  if (files.length) PH_BUSY--;
  if (okN && PH_ON[key]) PH_ON[key]();
});
ACT.phDel = async el => {
  const key = el.dataset.key, p = (PH[key] || [])[+el.dataset.i]; if (!p) return;
  if (PH_ON[key] && !await confirmBox('Xoá ảnh này?', { danger: true, ok: 'Xoá ảnh' })) return;
  PH[key] = PH[key].filter(x => x !== p); phRefresh(key); if (PH_ON[key]) PH_ON[key]();
};
ACT.phView = (el, e) => { if (e.target.closest('.ph-x')) return; lightbox(PH[el.dataset.key] || [], +el.dataset.i, el.closest('[data-edit="1"]') ? el.dataset.key : ''); };
function lightbox(list, i = 0, key0 = '') {
  if (!list.length) return;
  const wrap = document.createElement('div'); wrap.className = 'lb';
  const show = () => {
    const p = list[i];
    wrap.innerHTML = `${imgTag(p.u)}<div class="lb-cap">${i + 1}/${list.length}${p.t ? ' · ' + dmy(p.t.slice(0, 10)) + ' ' + p.t.slice(11, 16) : ''}${p.by ? ' · ' + esc(p.by) : ''}${p.cap ? '<br>' + esc(p.cap) : ''}</div>
      ${i > 0 && /^item/.test(key0) ? '<button class="lb-c" data-lb="c">★ Đặt làm ảnh chính</button>' : ''}<button class="lb-x" data-lb="x" aria-label="Đóng">×</button>${list.length > 1 ? '<button class="lb-p" data-lb="p" aria-label="Ảnh trước">‹</button><button class="lb-n" data-lb="n" aria-label="Ảnh sau">›</button>' : ''}`;
  };
  const close = () => { wrap.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') { i = (i - 1 + list.length) % list.length; show(); } if (e.key === 'ArrowRight') { i = (i + 1) % list.length; show(); } };
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-lb]');
    if (!b) { if (e.target === wrap) close(); return; }
    if (b.dataset.lb === 'x') close();
    if (b.dataset.lb === 'c') { list.unshift(list.splice(i, 1)[0]); phRefresh(key0); if (PH_ON[key0]) PH_ON[key0](); close(); toast('Đã đổi ảnh chính'); }
    if (b.dataset.lb === 'p') { i = (i - 1 + list.length) % list.length; show(); }
    if (b.dataset.lb === 'n') { i = (i + 1) % list.length; show(); }
  });
  let sx = null;
  wrap.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  wrap.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50 && list.length > 1) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } });
  document.addEventListener('keydown', key);
  show(); document.body.appendChild(wrap);
}

/* Gom ảnh trong bộ đệm thành mảng lưu vào DonThue.anh */
function collectPhotos(don, phases, lines) {
  const keep = (don.anh || []).filter(p => !phases.includes(p.g));
  const add = [];
  phases.forEach(g => lines.forEach(l => (PH[`${g}_${don.id}_${l.refId}`] || []).forEach(p => add.push({ u: p.u, g, doId: l.refId, t: p.t || nowISO(), by: p.by || S.user.ten }))));
  return keep.concat(add);
}

/* Ảnh CCCD / giấy tờ khách của một đơn thuê (lưu riêng tư) */
const cccdKey = don => 'cccd_' + don.id;
function cccdStrip(don, { edit = true } = {}) {
  const k = cccdKey(don);
  return photoStrip(k, PH[k] && edit ? PH[k] : photosOf(don, 'cccd'), { edit, empty: 'Chưa chụp CCCD' });
}
function withCccd(anh, don) {
  const k = cccdKey(don); if (!PH[k]) return anh;
  return (anh || []).filter(p => p.g !== 'cccd').concat(PH[k].map(p => ({ u: p.u, g: 'cccd', doId: '', t: p.t || nowISO(), by: p.by || S.user.ten })));
}
/* Lưu số CCCD vào hồ sơ khách nếu khách chưa có */
function cccdToCustomer(khachId, so) {
  const k = khachId && G('KhachHang', khachId);
  return k && so && !k.cccd ? [{ op: 'save', table: 'KhachHang', row: { id: k.id, cccd: so } }] : [];
}

/* So sánh trước / sau cho từng món của một đơn */
function beforeAfter(don, { edit = false } = {}) {
  const lines = itemsOfDon(don);
  return lines.map(l => {
    const it = G('DoThue', l.refId) || {}, r = (don.traDo || []).find(x => x.doId === l.refId);
    return `<div class="ba"><div class="ba-h">${itemThumb(it, 'xs')}<b>${esc(it.ma || '')}</b> ${esc(l.ten)}${r ? ` <span class="badge ${r.tinhTrang === 'Tốt' ? 'g' : r.tinhTrang.startsWith('Bẩn') ? 'o' : 'r'}">Trả: ${esc(r.tinhTrang)}</span>` : ''}</div>
      <div class="ba-g"><div><small>Lúc giao (trước)</small>${photoStrip(`giao_${don.id}_${l.refId}`, photosOf(don, 'giao', l.refId), { edit, empty: 'Chưa chụp lúc giao' })}</div>
      <div><small>Lúc khách trả (sau)</small>${photoStrip(`tra_${don.id}_${l.refId}`, photosOf(don, 'tra', l.refId), { edit: edit && don.trangThai !== 'Đã đặt', empty: don.trangThai === 'Đã trả' ? 'Không chụp lúc trả' : 'Chưa trả' })}</div></div>
      ${r && r.ghiChu ? `<small class="muted">Ghi chú lúc trả: ${esc(r.ghiChu)}</small>` : ''}</div>`;
  }).join('');
}
function editPhotos(id) {
  const d = G('DonThue', id); if (!d) return;
  const lines = itemsOfDon(d); delete PH[cccdKey(d)];
  const m = modal({
    title: '📷 Ảnh tình trạng đồ – ' + esc(d.ma), size: 'md',
    body: `<p class="muted mt-0">Chụp kỹ các chỗ dễ hư: thân váy, đuôi, ren, cúc/khoá kéo, vết ố có sẵn. Ảnh lúc giao là bằng chứng khi khách trả đồ có vấn đề.</p><div class="fsec">🪪 Ảnh CCCD khách</div>${cccdStrip(d)}<div class="fsec">👗 Ảnh đồ</div>${beforeAfter(d, { edit: true })}`,
    foot: `<span class="sp"></span><button class="btn" data-close>${t('Đóng')}</button><button class="btn pri" id="phSave">Lưu ảnh</button>`
  });
  $('#phSave', m).onclick = async () => {
    try { await phIdle(); await batch([{ op: 'save', table: 'DonThue', row: { id, anh: withCccd(collectPhotos(d, ['giao', 'tra'], lines), d) }, ctx: d.trangThai === 'Đã trả' ? 'traDo' : 'giaoDo' }]); m.close(); toast('Đã lưu ảnh'); render(); }
    catch (e) { fail(e); }
  };
}
ACT.editPhotos = el => editPhotos(el.dataset.id);

/* ===== Ảnh món đồ: nhiều ảnh, ảnh đầu tiên là ảnh chính ===== */
function itemPhotos(it) {
  const l = Array.isArray(it.anhDs) ? it.anhDs.filter(p => p && p.u) : [];
  return it.anh && !l.some(p => p.u === it.anh) ? [{ u: it.anh }].concat(l) : l;
}
const itemPhotoRow = list => ({ anhDs: list.map(p => ({ u: p.u, t: p.t || '', by: p.by || '' })), anh: (list[0] || {}).u || '' });
async function saveItemPhotos(id, list) {
  try { await batch([{ op: 'save', table: 'DoThue', row: Object.assign({ id }, itemPhotoRow(list)) }]); toast('Đã lưu ảnh'); render(); } catch (e) { fail(e); }
}
/* Ô ảnh trong danh sách: món chưa có ảnh thì bấm vào là chụp / chọn ảnh luôn */
const itemThumbAdd = (it, size) => it.anh || !canEdit('dothue') ? itemThumb(it, size) : `<label class="thumb ${size} ph-add quick" title="Thêm ảnh">${CAM}<input type="file" accept="image/*" multiple class="ph-in" data-doin="${esc(it.id)}"></label>`;
document.addEventListener('change', async e => {
  const inp = e.target.closest('[data-doin]'); if (!inp) return;
  const id = inp.dataset.doin, files = [...inp.files]; if (!files.length) return;
  inp.closest('label').classList.add('loading'); PH_BUSY++;
  const add = [];
  for (const f of files) { try { add.push({ u: await api('uploadPhoto', S.token, await shrinkImage(f), 'do_' + id + '_' + Date.now() + '.jpg', false), t: nowISO(), by: S.user.ten }); } catch (err) { fail(err); } }
  PH_BUSY--;
  if (add.length) await saveItemPhotos(id, itemPhotos(G('DoThue', id)).concat(add)); else render();
});

/* Ảnh Drive vừa tải lên có thể chưa xem được ngay → thử lại 2 lần, rồi lấy qua máy chủ; vẫn hỏng thì hiện hình thay thế */
document.addEventListener('error', e => {
  const im = e.target; if (!(im instanceof HTMLImageElement)) return;
  const giveUp = () => { if (im.classList.contains('thumb')) im.replaceWith(Object.assign(document.createElement('span'), { className: im.className + ' ph', textContent: '👗' })); };
  if (!/googleusercontent|drive\.google/.test(im.src)) return giveUp();
  const n = +(im.dataset.retry || 0), src = im.src; im.dataset.retry = n + 1;
  if (n < 2) return void setTimeout(() => { im.src = src.replace(/([?&])r=\d+/, '') + (src.includes('?') ? '&' : '?') + 'r=' + Date.now(); }, 1500 * (n + 1));
  const id = (src.match(/\/d\/([\w-]+)/) || [])[1];
  if (n > 2 || !id) return giveUp();
  api('photoData', S.token, id).then(d => { im.src = d; }).catch(giveUp);
}, true);
