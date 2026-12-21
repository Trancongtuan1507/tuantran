/* ===== Dữ liệu mẫu cho bản dùng thử (tạo theo ngày hiện tại) ===== */
function buildSeed() {
  let s = 20261221;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const td = today();
  let n = 0; const id = p => p + (++n).toString(36);
  const D = {}; Object.keys(SCHEMA).forEach(t2 => D[t2] = []);

  Object.keys(DEFAULT_SETTINGS).forEach(k => { const v = DEFAULT_SETTINGS[k]; D.CaiDat.push({ id: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v) }); });
  D.CaiDat.find(x => x.id === 'mucTieuThang').value = '180000000';

  const NV = [
    ['Ngân Kiều', 'admin', 'admin', 'Chủ tiệm · Makeup cô dâu', '#be185d', 0, 0],
    ['Nguyễn Ngọc Hân', 'letan', 'letan', 'Lễ tân · Tư vấn váy cưới', '#0891b2', 0, 6000000],
    ['Trần Thị Mai', 'tho', 'mai', 'Makeup & làm tóc', '#db2777', 0, 3000000],
    ['Lê Ngọc Ánh', 'tho', 'anh', 'Makeup cô dâu', '#7c3aed', 0, 3000000],
    ['Phạm Thu Hà', 'tho', 'ha', 'Makeup dự tiệc · Kỷ yếu', '#ea580c', 0, 2500000],
    ['Đỗ Thảo Vy', 'tho', 'vy', 'Làm tóc', '#16a34a', 45, 2000000]
  ].map((x, i) => ({ id: 'nv' + i, ten: x[0], vaiTro: x[1], tenDangNhap: x[2], matKhau: '123456', chuyenMon: x[3], mau: x[4], kieuCong: x[5] ? 'rieng' : 'dichvu', phanTramCong: x[5], luongCung: x[6], trangThai: 'Đang làm', thuTu: i, sdt: '09' + ri(10000000, 99999999) }));
  D.NhanVien = NV;
  const THO = NV.filter(x => x.vaiTro === 'tho');

  const DV = [
    ['Makeup cô dâu ngày cưới', 'Makeup cô dâu', 2500000, 150, 35, 0], ['Makeup cô dâu ăn hỏi', 'Makeup cô dâu', 1800000, 120, 35, 0], ['Thử makeup cô dâu', 'Makeup cô dâu', 500000, 90, 30, 0],
    ['Makeup dự tiệc', 'Makeup dự tiệc', 450000, 60, 40, 0], ['Makeup + làm tóc dự tiệc', 'Makeup dự tiệc', 650000, 90, 40, 0], ['Makeup mẹ cô dâu / chú rể', 'Makeup dự tiệc', 500000, 60, 40, 0],
    ['Makeup kỷ yếu', 'Makeup kỷ yếu', 300000, 45, 40, 0], ['Makeup chụp ảnh concept', 'Makeup chụp ảnh', 600000, 90, 35, 0], ['Makeup nam / chú rể', 'Makeup dự tiệc', 300000, 30, 40, 0],
    ['Làm tóc cô dâu', 'Làm tóc', 800000, 60, 35, 0], ['Búi / uốn tóc dự tiệc', 'Làm tóc', 250000, 45, 40, 0], ['Đắp mặt nạ phục hồi da', 'Chăm sóc da', 200000, 30, 30, 30]
  ].map((x, i) => ({ id: 'dv' + i, ten: x[0], nhom: x[1], gia: x[2], thoiLuong: x[3], phanTramCong: x[4], chuKyNhac: x[5], trangThai: 'Đang dùng' }));
  D.DichVu = DV;

  const SP = [
    ['Mi giả sợi tơ', 'Vật tư', 'hộp', 120000, 0, 5], ['Keo dán mi', 'Vật tư', 'tuýp', 90000, 0, 3], ['Kem nền chuyên nghiệp', 'Vật tư', 'chai', 650000, 0, 2], ['Phấn phủ bột', 'Vật tư', 'hộp', 420000, 0, 2],
    ['Bông tẩy trang', 'Vật tư', 'gói', 35000, 0, 10], ['Xịt khoá makeup', 'Vật tư', 'chai', 280000, 0, 3], ['Son kem lì (bán)', 'Bán lẻ', 'cây', 120000, 250000, 5],
    ['Xịt khoá nền (bán)', 'Bán lẻ', 'chai', 180000, 320000, 3], ['Nước tẩy trang (bán)', 'Bán lẻ', 'chai', 95000, 180000, 4], ['Mi giả bán lẻ', 'Bán lẻ', 'cặp', 25000, 80000, 10]
  ].map((x, i) => ({ id: 'sp' + i, ma: 'SP' + String(i + 1).padStart(3, '0'), ten: x[0], loai: x[1], donVi: x[2], giaVon: x[3], giaBan: x[4], tonToiThieu: x[5], phanTramCong: x[1] === 'Bán lẻ' ? 5 : 0, trangThai: 'Đang dùng' }));
  D.SanPham = SP;
  SP.forEach(p => { D.KhoPhieu.push({ id: id('kp'), ngay: addDays(td, -70), sanPhamId: p.id, loai: 'Nhập', soLuong: p.tonToiThieu * 3 + ri(0, 4), donGia: p.giaVon, ghiChu: 'Tồn đầu kỳ', nguoiLap: 'Ngân Kiều' }); });
  SP.filter(p => p.loai === 'Vật tư').forEach(p => { for (let i = 0; i < 4; i++) D.KhoPhieu.push({ id: id('kp'), ngay: addDays(td, -ri(1, 60)), sanPhamId: p.id, loai: 'Xuất dùng', soLuong: ri(1, Math.max(1, p.tonToiThieu)), donGia: 0, ghiChu: 'Dùng cho makeup', nguoiLap: 'Nguyễn Ngọc Hân' }); });

  const COLOR = { 'Váy cưới': ['Trắng', 'Kem', 'Trắng ngà'], 'Áo dài cưới': ['Đỏ', 'Hồng', 'Vàng'], 'Áo dài': ['Hồng pastel', 'Xanh ngọc', 'Trắng', 'Đỏ đô'], 'Đầm dạ hội': ['Đen', 'Đỏ', 'Xanh navy', 'Bạc', 'Tím'], 'Vest nam': ['Đen', 'Xanh navy', 'Xám'], 'Phụ kiện': ['Bạc', 'Vàng'] };
  const DO = [
    ['Váy cưới', 'Váy cưới đuôi cá ren Pháp', 4500000, 2, 5000000, 22000000], ['Váy cưới', 'Váy cưới công chúa xoè tầng', 5500000, 2, 5000000, 28000000], ['Váy cưới', 'Váy cưới cúp ngực đính đá', 3800000, 2, 4000000, 18000000],
    ['Váy cưới', 'Váy cưới tay dài phong cách Hàn', 3500000, 2, 4000000, 16000000], ['Váy cưới', 'Váy cưới đi bàn tối giản', 1800000, 1, 2000000, 7000000], ['Váy cưới', 'Váy cưới trễ vai voan lụa', 3200000, 2, 3000000, 15000000],
    ['Váy cưới', 'Váy cưới chữ A thêu hoa', 2800000, 2, 3000000, 12000000], ['Áo dài cưới', 'Áo dài cưới gấm đỏ thêu phượng', 1200000, 1, 1500000, 4500000], ['Áo dài cưới', 'Áo dài cưới nhung hồng', 1000000, 1, 1500000, 4000000],
    ['Áo dài cưới', 'Áo dài cưới vàng kết cườm', 1500000, 1, 2000000, 6000000], ['Áo cưới truyền thống', 'Áo nhật bình cô dâu', 1800000, 1, 2000000, 7000000], ['Áo dài', 'Áo dài lụa trơn', 200000, 1, 500000, 900000],
    ['Áo dài', 'Áo dài cách tân hoa nhí', 250000, 1, 500000, 1000000], ['Áo dài', 'Áo dài bưng quả', 150000, 1, 300000, 600000], ['Áo dài', 'Áo dài bưng quả', 150000, 1, 300000, 600000],
    ['Áo dài', 'Áo dài nhung dự tiệc', 300000, 1, 600000, 1500000], ['Đầm dạ hội', 'Đầm dạ hội sequin ánh kim', 800000, 1, 1500000, 3500000], ['Đầm dạ hội', 'Đầm xẻ tà lụa satin', 600000, 1, 1000000, 2800000],
    ['Đầm dạ hội', 'Đầm dạ hội đuôi cá nhung', 700000, 1, 1000000, 3000000], ['Đầm dự tiệc', 'Đầm dự tiệc trễ vai', 350000, 1, 500000, 1200000], ['Đầm dự tiệc', 'Đầm phù dâu voan', 250000, 1, 500000, 800000],
    ['Đầm dự tiệc', 'Đầm phù dâu voan', 250000, 1, 500000, 800000], ['Đầm dự tiệc', 'Đầm phù dâu voan', 250000, 1, 500000, 800000], ['Vest nam', 'Vest chú rể slim fit', 600000, 1, 1000000, 3500000],
    ['Vest nam', 'Vest chú rể 3 mảnh', 800000, 1, 1500000, 4500000], ['Phụ kiện', 'Vương miện pha lê', 150000, 1, 500000, 800000], ['Phụ kiện', 'Khăn voan cô dâu dài 3m', 120000, 1, 300000, 500000],
    ['Phụ kiện', 'Bộ trang sức ngọc trai', 200000, 1, 800000, 1200000], ['Phụ kiện', 'Khăn vấn cô dâu', 100000, 1, 200000, 350000]
  ].map((x, i) => ({ id: 'do' + i, ma: 'D' + String(i + 1).padStart(3, '0'), loai: x[0], ten: x[1], giaThue: x[2], soNgayGoi: x[3], phiNgayThem: Math.round(x[2] * 0.25 / 10000) * 10000, tienCoc: x[4], giaVon: x[5], size: x[0] === 'Phụ kiện' ? 'Free size' : pick(['S', 'M', 'M', 'L', 'XL']), mau: pick(COLOR[x[0]] || ['Hồng']), ngayNhap: addDays(td, -ri(90, 500)), trangThai: 'Sẵn sàng', anh: '', ghiChu: '' }));
  D.DoThue = DO;

  const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương'], LOT = ['Thị', 'Ngọc', 'Thu', 'Minh', 'Thanh', 'Bảo', 'Phương', 'Khánh'];
  const TEN = ['Anh', 'Trang', 'Linh', 'Hương', 'Nhung', 'Thảo', 'Vy', 'Hằng', 'Yến', 'Quỳnh', 'Ngân', 'Hạnh', 'Mai', 'Oanh', 'Hoa', 'Như', 'Tâm', 'Châu', 'Diệp', 'Uyên'];
  const KH = [];
  for (let i = 0; i < 48; i++) {
    const ev = i < 9 ? addDays(td, ri(3, 40)) : i < 14 ? addDays(td, -ri(5, 50)) : '';
    KH.push({ id: 'kh' + i, ma: 'KH' + String(i + 1).padStart(5, '0'), ten: pick(HO) + ' ' + pick(LOT) + ' ' + pick(TEN), sdt: '09' + ri(10000000, 99999999), gioiTinh: 'Nữ', ngaySinh: (1988 + ri(0, 14)) + '-' + pad(i < 4 ? parseD(td).getMonth() + 1 : ri(1, 12)) + '-' + pad(i < 4 ? Math.min(28, parseD(td).getDate() + ri(0, 9)) : ri(1, 28)), nguon: pick(csv(DEFAULT_SETTINGS.nguonKhach)), chieuCao: ri(150, 170), canNang: ri(42, 60), vongNguc: ri(78, 92), vongEo: ri(58, 72), vongMong: ri(84, 98), size: pick(['S', 'M', 'L']), ngaySuKien: ev, loaiSuKien: ev ? (i % 4 === 3 ? 'Ăn hỏi' : 'Đám cưới') : '', diaChi: pick(['Quận 1', 'Quận 3', 'Bình Thạnh', 'Phú Nhuận', 'Gò Vấp', 'Thủ Đức', 'Quận 7']) + ', TP.HCM', ghiChu: i % 7 === 0 ? 'Da nhạy cảm, dị ứng kem nền có cồn' : '', ngayTao: addDays(td, -ri(0, 120)) });
  }
  D.KhachHang = KH;

  D.Goi = [
    { id: 'g0', ten: 'Gói cô dâu 3 buổi (thử + ăn hỏi + cưới)', dichVuId: 'dv0', soBuoi: 3, gia: 5500000, hanDung: 365, trangThai: 'Đang dùng', moTa: 'Tiết kiệm 1.300.000đ' },
    { id: 'g1', ten: 'Gói makeup dự tiệc 5 lần', dichVuId: 'dv3', soBuoi: 5, gia: 1900000, hanDung: 180, trangThai: 'Đang dùng', moTa: 'Giá 380.000đ/lần' },
    { id: 'g2', ten: 'Gói phục hồi da 10 buổi', dichVuId: 'dv11', soBuoi: 10, gia: 1500000, hanDung: 120, trangThai: 'Đang dùng', moTa: '' }
  ];
  D.Voucher = [
    { id: 'v0', ma: 'CUOI2026', ten: 'Mùa cưới 2026 giảm 10%', loai: '%', giaTri: 10, giamToiDa: 500000, toiThieu: 2000000, hanDung: addDays(td, 60), soLuong: 50, trangThai: 'Đang dùng' },
    { id: 'v1', ma: 'KYYEU50', ten: 'Kỷ yếu giảm 50k', loai: 'tien', giaTri: 50000, giamToiDa: 0, toiThieu: 250000, hanDung: addDays(td, 30), soLuong: 0, trangThai: 'Đang dùng' }
  ];

  const busy = {}; // doId → [[tu,den]]
  const free = (doId, a, b) => !(busy[doId] || []).some(([x, y]) => addDays(x, -1) <= b && addDays(y, 1) >= a);
  let hdN = 0, dtN = 0;
  const PT = ['Tiền mặt', 'Chuyển khoản', 'Chuyển khoản', 'Thẻ'];
  function invoice(ngay, gio, kh, items, opt = {}) {
    const hid = id('hd'), lines = [];
    items.forEach(it => {
      let pct = 0;
      const tho = it.thoId ? NV.find(x => x.id === it.thoId) : null;
      if (tho) pct = tho.kieuCong === 'rieng' && ['dichvu', 'dunggoi'].includes(it.loai) ? tho.phanTramCong : it.loai === 'dichvu' ? DV.find(d => d.id === it.refId).phanTramCong : it.loai === 'dunggoi' ? 35 : it.loai === 'sanpham' ? 5 : it.loai === 'phi' ? 100 : 0;
      const tt = it.donGia * (it.sl || 1);
      const gtc = it.loai === 'dunggoi' ? it.gtc : tt;
      lines.push({ id: id('l'), hoaDonId: hid, ngay, loai: it.loai, refId: it.refId || '', ten: it.ten, sl: it.sl || 1, donGia: it.donGia, giam: 0, thanhTien: tt, thoId: it.thoId || '', phanTramCong: pct, giaTriCong: gtc, tienCong: Math.round(gtc * pct / 100) });
    });
    const tam = lines.reduce((a, l) => a + l.thanhTien, 0);
    const gv = opt.voucher ? Math.min(500000, Math.round(tam * 0.1)) : 0;
    const dt = tam - gv, tip = opt.tip || 0;
    const paid = opt.paid === undefined ? dt + tip : opt.paid;
    const tt = paid > 0 ? [{ pt: pick(PT), soTien: paid }] : [];
    hdN++;
    const h = { id: hid, ma: 'HD' + String(hdN).padStart(5, '0'), ngay, gio, khachId: kh ? kh.id : '', tenKhach: kh ? kh.ten : 'Khách lẻ', sdt: kh ? kh.sdt : '', lichHenId: opt.lh || '', apHang: 0, tamTinh: tam, giamHang: 0, voucherMa: opt.voucher ? 'CUOI2026' : '', giamVoucher: gv, diemDung: 0, giamDiem: 0, giamKhac: 0, doanhThu: dt, tip, tipThoId: tip ? opt.tipTho : '', daThu: paid, conNo: Math.max(0, dt + tip - paid), diemCong: kh ? Math.floor(dt / 10000) : 0, thanhToan: tt, trangThai: dt + tip - paid > 0 ? 'Còn nợ' : 'Đã thu đủ', lyDoHuy: '', nguoiLap: pick(['Nguyễn Ngọc Hân', 'Ngân Kiều']), ghiChu: '', taoLuc: ngay + 'T' + gio + ':00' };
    D.HoaDon.push(h); D.HoaDonCT.push(...lines);
    return h;
  }
  function rental(kh, tu, den, items, st, paidFrac) {
    const h = invoice(addDays(tu, -ri(1, 10)) > td ? td : addDays(tu, -ri(1, 10)), pad(ri(9, 19)) + ':' + pick(['00', '15', '30', '45']), kh, items.map(it => ({ loai: 'thue', refId: it.id, ten: it.ten, donGia: it.giaThue + Math.max(0, Math.max(1, diffDays(tu, den)) - it.soNgayGoi) * it.phiNgayThem, thoId: rnd() < 0.3 ? 'nv1' : '' })), { paid: undefined });
    if (paidFrac < 1) { h.daThu = Math.round(h.doanhThu * paidFrac / 10000) * 10000; h.thanhToan = [{ pt: 'Chuyển khoản', soTien: h.daThu }]; h.conNo = h.doanhThu - h.daThu; h.trangThai = h.conNo ? 'Còn nợ' : 'Đã thu đủ'; }
    const coc = items.reduce((a, it) => a + it.tienCoc, 0);
    dtN++;
    const d = { id: id('dt'), ma: 'DT' + String(dtN).padStart(5, '0'), hoaDonId: h.id, khachId: kh.id, tenKhach: kh.ten, sdt: kh.sdt, ngayLay: tu, gioLay: pick(['08:00', '09:00', '14:00', '16:00']), ngayTra: den, gioTra: '18:00', ngayGiao: st !== 'Đã đặt' ? tu : '', ngayTraThucTe: st === 'Đã trả' ? den : '', trangThai: st, tienCoc: coc, giayToCoc: pick(['CCCD', 'CCCD', 'Bằng lái xe']), cocDaNhan: st !== 'Đã đặt' ? coc : 0, truCoc: 0, cocHoan: st === 'Đã trả' ? coc : 0, phiTre: 0, phiHuHong: 0, traDo: st === 'Đã trả' ? items.map(it => ({ doId: it.id, tinhTrang: 'Tốt', phi: 0, ghiChu: '' })) : null, ghiChu: '' };
    D.DonThue.push(d);
    items.forEach(it => (busy[it.id] = busy[it.id] || []).push([tu, den]));
    return d;
  }
  const pickItems = (a, b, nItems, type) => {
    const pool = DO.filter(it => (!type || type.includes(it.loai)) && free(it.id, a, b));
    const out = [];
    while (out.length < nItems && pool.length) { const it = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; out.push(it); }
    return out;
  };

  // 1. Lịch sử 75 ngày: lịch hẹn hoàn thành + hoá đơn
  const SVC_W = [3, 3, 4, 4, 4, 5, 6, 7, 8, 9, 10, 10, 3, 4, 6];
  for (let back = 75; back >= 1; back--) {
    const ngay = addDays(td, -back), wd = parseD(ngay).getDay();
    const cnt = ri(2, 4) + (wd === 0 || wd === 6 ? 3 : 0);
    for (let j = 0; j < cnt; j++) {
      const kh = rnd() < 0.85 ? pick(KH) : null;
      const svc = DV[pick(SVC_W)];
      const tho = pick(THO);
      const gio = pad(ri(6, 18)) + ':' + pick(['00', '30']);
      const items = [{ loai: 'dichvu', refId: svc.id, ten: svc.ten, donGia: svc.gia, thoId: tho.id }];
      if (rnd() < 0.25) { const s2 = DV[10]; items.push({ loai: 'dichvu', refId: s2.id, ten: s2.ten, donGia: s2.gia, thoId: THO.find(x => x.id === 'nv5').id }); }
      if (rnd() < 0.15) { const p = pick(SP.filter(x => x.loai === 'Bán lẻ')); items.push({ loai: 'sanpham', refId: p.id, ten: p.ten, donGia: p.giaBan, thoId: tho.id }); }
      const tan = svc.nhom === 'Makeup cô dâu' && rnd() < 0.5;
      if (tan) items.push({ loai: 'phi', ten: 'Phí đi lại makeup tận nơi', donGia: pick([100000, 150000, 200000]), thoId: tho.id });
      const lid = id('lh');
      const h = invoice(ngay, gio, kh, items, { lh: lid, tip: rnd() < 0.2 ? pick([50000, 100000]) : 0, tipTho: tho.id, voucher: svc.gia >= 2000000 && rnd() < 0.3, paid: rnd() < 0.05 ? svc.gia / 2 : undefined });
      D.LichHen.push({ id: lid, khachId: kh ? kh.id : '', tenKhach: kh ? kh.ten : 'Khách lẻ', sdt: kh ? kh.sdt : '', ngay, gio, thoiLuong: svc.thoiLuong, dichVuIds: svc.id, thoId: tho.id, loai: tan ? 'Makeup tận nơi' : 'Makeup tại tiệm', diaChi: tan ? kh && kh.diaChi || 'Nhà hàng tiệc cưới' : '', phiDiLai: tan ? items[items.length - 1].donGia : 0, trangThai: 'Hoàn thành', tienCoc: 0, hoaDonId: h.id, ghiChu: '', taoLuc: addDays(ngay, -ri(1, 10)) + 'T10:00:00', nguoiTao: 'Nguyễn Ngọc Hân' });
    }
    if (rnd() < 0.15) { const kh = pick(KH); D.LichHen.push({ id: id('lh'), khachId: kh.id, tenKhach: kh.ten, sdt: kh.sdt, ngay, gio: '10:00', thoiLuong: 60, dichVuIds: 'dv3', thoId: pick(THO).id, loai: 'Makeup tại tiệm', trangThai: 'Không đến', tienCoc: 0, hoaDonId: '', ghiChu: '', taoLuc: ngay + 'T08:00:00', nguoiTao: 'Nguyễn Ngọc Hân', diaChi: '', phiDiLai: 0 }); }
  }
  // 2. Thuê đồ đã trả trong quá khứ
  for (let i = 0; i < 34; i++) {
    const tu = addDays(td, -ri(5, 70)), den = addDays(tu, ri(1, 3));
    if (den >= td) continue;
    const its = pickItems(tu, den, ri(1, 3)); if (!its.length) continue;
    const d = rental(pick(KH), tu, den, its, 'Đã trả', 1);
    if (i % 9 === 4) { const h = D.HoaDon.find(x => x.id === d.hoaDonId); const fee = Math.round(its[0].giaThue * 0.25 / 10000) * 10000; d.ngayTraThucTe = addDays(den, 1); d.phiTre = fee; d.truCoc = fee; d.cocHoan = d.cocDaNhan - fee; D.HoaDonCT.push({ id: id('l'), hoaDonId: h.id, ngay: h.ngay, loai: 'phi', refId: '', ten: `Phí trễ hạn 1 ngày (${d.ma})`, sl: 1, donGia: fee, giam: 0, thanhTien: fee, thoId: '', phanTramCong: 0, giaTriCong: fee, tienCong: 0 }); h.tamTinh += fee; h.doanhThu += fee; h.daThu += fee; h.thanhToan.push({ pt: 'Trừ cọc', soTien: fee }); }
  }
  // 3. Đang thuê (1 đơn quá hạn) và đặt trước
  const KHev = KH.filter(k => k.ngaySuKien && k.ngaySuKien > td);
  [[-2, 1], [-1, 2], [-3, 0], [0, 1], [-4, -1]].forEach(([a, b], i) => { const its = pickItems(addDays(td, a), addDays(td, b), ri(1, 2), i < 2 ? ['Váy cưới', 'Áo dài cưới', 'Phụ kiện'] : null); if (its.length) rental(pick(KH), addDays(td, a), addDays(td, b), its, 'Đang thuê', 1); });
  KHev.slice(0, 6).forEach((k, i) => { const tu = addDays(k.ngaySuKien, -1), den = addDays(k.ngaySuKien, 1); const its = pickItems(tu, den, 2, ['Váy cưới', 'Áo dài cưới', 'Phụ kiện', 'Vest nam']); if (its.length) rental(k, tu, den, its, 'Đã đặt', i % 2 ? 0.5 : 0.3); });
  [[0, 1], [1, 2], [1, 3], [2, 3]].forEach(([a, b]) => { const its = pickItems(addDays(td, a), addDays(td, b), ri(1, 2), ['Áo dài', 'Đầm dạ hội', 'Đầm dự tiệc']); if (its.length) rental(pick(KH), addDays(td, a), addDays(td, b), its, 'Đã đặt', 1); });

  // 4. Lịch hẹn hôm nay và 10 ngày tới
  const TT_TODAY = ['Hoàn thành', 'Hoàn thành', 'Đang làm', 'Đã đến', 'Đã đặt', 'Đã đặt', 'Đã đặt', 'Đã đặt'];
  for (let dd = 0; dd <= 10; dd++) {
    const ngay = addDays(td, dd), cnt = dd === 0 ? 9 : ri(2, 5);
    const used = {};
    for (let j = 0; j < cnt; j++) {
      const tho = THO[j % THO.length], svc = DV[pick(SVC_W)];
      let start = (used[tho.id] || ri(6, 9) * 60) + (j < THO.length ? 0 : 30);
      const kh = pick(KH);
      used[tho.id] = start + svc.thoiLuong + 30;
      if (used[tho.id] > 20 * 60) continue;
      let st = 'Đã đặt';
      if (dd === 0) { const nowM = t2m(nowHM()); st = start + svc.thoiLuong < nowM ? 'Hoàn thành' : start < nowM ? 'Đang làm' : 'Đã đặt'; }
      const lid = id('lh');
      const row = { id: lid, khachId: kh.id, tenKhach: kh.ten, sdt: kh.sdt, ngay, gio: m2t(start), thoiLuong: svc.thoiLuong, dichVuIds: svc.id + (svc.id !== 'dv10' && svc.id !== 'dv4' && rnd() < 0.2 ? ',dv10' : ''), thoId: tho.id, loai: svc.nhom === 'Makeup cô dâu' && rnd() < 0.5 ? 'Makeup tận nơi' : 'Makeup tại tiệm', diaChi: '', phiDiLai: 0, trangThai: st, tienCoc: svc.gia >= 1000000 ? 500000 : 0, hoaDonId: '', ghiChu: rnd() < 0.2 ? pick(['Makeup tông Hàn trong trẻo', 'Khách muốn tóc búi thấp', 'Đón tại nhà lúc 5h sáng']) : '', taoLuc: addDays(td, -ri(1, 14)) + 'T10:00:00', nguoiTao: 'Nguyễn Ngọc Hân' };
      if (row.loai === 'Makeup tận nơi') { row.diaChi = kh.diaChi; row.phiDiLai = 150000; }
      if (st === 'Hoàn thành') { const h = invoice(ngay, row.gio, kh, [{ loai: 'dichvu', refId: svc.id, ten: svc.ten, donGia: svc.gia, thoId: tho.id }], { lh: lid }); row.hoaDonId = h.id; row.tienCoc = 0; }
      D.LichHen.push(row);
    }
    if (dd < 4) { const k = pick(KH); D.LichHen.push({ id: id('lh'), khachId: k.id, tenKhach: k.ten, sdt: k.sdt, ngay, gio: pick(['10:00', '15:00', '17:30']), thoiLuong: 60, dichVuIds: '', thoId: '', loai: 'Thử đồ / tư vấn', diaChi: '', phiDiLai: 0, trangThai: 'Đã đặt', tienCoc: 0, hoaDonId: '', ghiChu: 'Thử váy cưới size ' + k.size, taoLuc: td + 'T09:00:00', nguoiTao: 'Nguyễn Ngọc Hân' }); }
  }
  // ngày cưới của khách có sự kiện → lịch makeup cô dâu
  KHev.slice(0, 5).forEach((k, i) => D.LichHen.push({ id: id('lh'), khachId: k.id, tenKhach: k.ten, sdt: k.sdt, ngay: k.ngaySuKien, gio: '05:00', thoiLuong: 150, dichVuIds: 'dv0,dv9', thoId: THO[i % 2 ? 1 : 0].id, loai: 'Makeup tận nơi', diaChi: k.diaChi, phiDiLai: 200000, trangThai: 'Đã đặt', tienCoc: 1000000, hoaDonId: '', ghiChu: 'Makeup cô dâu ngày cưới – đón 4h30', taoLuc: addDays(td, -20) + 'T10:00:00', nguoiTao: 'Ngân Kiều' }));

  // 5. Gói của khách
  [[2, 'g0'], [5, 'g1'], [8, 'g1'], [11, 'g2'], [15, 'g0']].forEach(([ki, gid], i) => {
    const g = D.Goi.find(x => x.id === gid), k = KH[ki], ngay = addDays(td, -ri(20, 60));
    const h = invoice(ngay, '11:00', k, [{ loai: 'goi', refId: g.id, ten: 'Gói ' + g.ten, donGia: g.gia }]);
    const gk = { id: 'gk' + i, khachId: k.id, goiId: g.id, ten: g.ten, dichVuId: g.dichVuId, tongBuoi: g.soBuoi, daDungNgoai: 0, ngayMua: ngay, hanDung: addDays(ngay, i === 3 ? 70 : g.hanDung), giaMua: g.gia, hoaDonId: h.id, ghiChu: '' };
    D.GoiKhach.push(gk);
    const uses = i === 1 ? 5 : ri(1, g.soBuoi - 1);
    for (let u = 0; u < uses; u++) { const dv = DV.find(x => x.id === g.dichVuId), tho = pick(THO); invoice(addDays(ngay, u * 7 + 3) < td ? addDays(ngay, u * 7 + 3) : td, '14:00', k, [{ loai: 'dunggoi', refId: gk.id, ten: '(gói) ' + g.ten, donGia: 0, thoId: tho.id, gtc: Math.round(g.gia / g.soBuoi) }]); }
  });

  // 6. Trạng thái đồ & giặt ủi
  const lastReturned = D.DonThue.filter(d => d.trangThai === 'Đã trả').sort((a, b) => b.ngayTraThucTe.localeCompare(a.ngayTraThucTe)).slice(0, 3);
  lastReturned.forEach((d, i) => { const l = D.HoaDonCT.find(x => x.hoaDonId === d.hoaDonId && x.loai === 'thue'); const it = DO.find(x => x.id === l.refId); if (busy[it.id].some(([a, b]) => b >= td)) return; it.trangThai = i === 2 ? 'Sửa chữa' : 'Giặt ủi'; D.GiatUi.push({ id: id('gu'), doId: it.id, loai: i === 2 ? 'Sửa' : i ? 'Giặt khô' : 'Giặt', ngayGui: d.ngayTraThucTe, ngayHen: addDays(td, i), ngayXong: '', noiLam: i === 1 ? 'Tiệm giặt khô' : i === 2 ? 'Thợ may' : 'Tại tiệm', chiPhi: i === 1 ? 120000 : i === 2 ? 150000 : 0, trangThai: 'Đang xử lý', donThueId: d.id, ghiChu: i === 2 ? 'Bung đường may tà váy' : '' }); });
  for (let i = 0; i < 6; i++) { const it = pick(DO); D.GiatUi.push({ id: id('gu'), doId: it.id, loai: 'Giặt khô', ngayGui: addDays(td, -ri(10, 60)), ngayHen: '', ngayXong: addDays(td, -ri(5, 9)), noiLam: 'Tiệm giặt khô', chiPhi: 120000, trangThai: 'Xong', donThueId: '', ghiChu: '' }); }

  // 7. Thu chi
  for (let mo = 2; mo >= 0; mo--) {
    const d0 = new Date(parseD(td).getFullYear(), parseD(td).getMonth() - mo, 5), ngay = ymd(d0);
    if (ngay > td) continue;
    [['Mặt bằng', 25000000, 'Tiền thuê mặt bằng'], ['Điện nước', ri(2500000, 3500000), 'Điện nước, internet'], ['Quảng cáo', ri(4, 8) * 1000000, 'Chạy quảng cáo Facebook/TikTok'], ['Giặt ủi', ri(15, 25) * 100000, 'Giặt khô váy cưới tháng']].forEach(([dm2, v, g]) => D.ThuChi.push({ id: id('tc'), ngay, loai: 'Chi', danhMuc: dm2, soTien: v, phuongThuc: 'Chuyển khoản', nhanVienId: '', ky: '', refId: '', ghiChu: g, nguoiLap: 'Ngân Kiều' }));
    if (mo > 0) { const a = ymd(new Date(d0.getFullYear(), d0.getMonth() - 1, 1)), b = ymd(new Date(d0.getFullYear(), d0.getMonth(), 0)); NV.filter(x => x.vaiTro !== 'admin').forEach(x => D.ThuChi.push({ id: id('tc'), ngay, loai: 'Chi', danhMuc: 'Lương thợ', soTien: x.luongCung + ri(3, 9) * 1000000, phuongThuc: 'Chuyển khoản', nhanVienId: x.id, ky: a + '~' + b, refId: '', ghiChu: 'Lương tháng ' + b.slice(5, 7), nguoiLap: 'Ngân Kiều' })); }
  }
  D.ThuChi.push({ id: id('tc'), ngay: addDays(td, -20), loai: 'Chi', danhMuc: 'Nhập đồ mới', soTien: 16000000, phuongThuc: 'Chuyển khoản', nhanVienId: '', ky: '', refId: '', ghiChu: 'Nhập 2 váy cưới mới', nguoiLap: 'Ngân Kiều' });
  D.ThuChi.push({ id: id('tc'), ngay: addDays(td, -12), loai: 'Thu', danhMuc: 'Thanh lý đồ', soTien: 1500000, phuongThuc: 'Tiền mặt', nhanVienId: '', ky: '', refId: '', ghiChu: 'Thanh lý 3 áo dài cũ', nguoiLap: 'Ngân Kiều' });
  return D;
}
