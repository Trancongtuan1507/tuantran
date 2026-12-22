/* ===== Lược đồ dữ liệu: dùng chung cho Apps Script (Code.gs) và webapp ===== */
// Mỗi bảng = 1 sheet. Dòng 1 là tên trường. Kiểu: s = chữ, n = số, j = JSON.
var SCHEMA = {
  CaiDat:    ['Cài đặt', 'id value'],
  NhanVien:  ['Nhân viên', 'id ten sdt vaiTro chuyenMon mau tenDangNhap matKhauHash kieuCong phanTramCong:n luongCung:n trangThai thuTu:n ghiChu'],
  KhachHang: ['Khách hàng', 'id ma ten sdt cccd ngaySinh gioiTinh diaChi nguon chieuCao:n canNang:n vongNguc:n vongEo:n vongMong:n size ngaySuKien loaiSuKien ghiChu ngayTao'],
  DichVu:    ['Dịch vụ', 'id ten nhom gia:n thoiLuong:n phanTramCong:n chuKyNhac:n moTa trangThai'],
  SanPham:   ['Sản phẩm & vật tư', 'id ma ten loai donVi giaBan:n giaVon:n tonToiThieu:n phanTramCong:n trangThai'],
  KhoPhieu:  ['Phiếu kho', 'id ngay sanPhamId loai soLuong:n donGia:n ghiChu nguoiLap'],
  DoThue:    ['Đồ cho thuê', 'id ma ten loai size mau giaThue:n soNgayGoi:n phiNgayThem:n tienCoc:n giaVon:n ngayNhap trangThai anh anhDs:j ghiChu'],
  GiatUi:    ['Giặt ủi & sửa đồ', 'id doId loai ngayGui ngayHen ngayXong noiLam chiPhi:n trangThai donThueId ghiChu'],
  LichHen:   ['Lịch hẹn', 'id khachId tenKhach sdt ngay gio thoiLuong:n dichVuIds thoId loai diaChi phiDiLai:n trangThai tienCoc:n hoaDonId ghiChu taoLuc nguoiTao'],
  HoaDon:    ['Hoá đơn', 'id ma ngay gio khachId tenKhach sdt lichHenId apHang:n tamTinh:n giamHang:n voucherMa giamVoucher:n diemDung:n giamDiem:n giamKhac:n doanhThu:n tip:n tipThoId daThu:n conNo:n diemCong:n thanhToan:j trangThai lyDoHuy nguoiLap ghiChu taoLuc'],
  HoaDonCT:  ['Hoá đơn chi tiết', 'id hoaDonId ngay loai refId ten sl:n donGia:n giam:n thanhTien:n thoId phanTramCong:n giaTriCong:n tienCong:n'],
  DonThue:   ['Đơn thuê đồ', 'id ma hoaDonId khachId tenKhach sdt ngayLay gioLay ngayTra gioTra ngayGiao ngayTraThucTe trangThai tienCoc:n giayToCoc soGiayTo cocDaNhan:n truCoc:n cocHoan:n phiTre:n phiHuHong:n traDo:j anh:j ghiChu'],
  Goi:       ['Gói dịch vụ', 'id ten dichVuId soBuoi:n gia:n hanDung:n trangThai moTa'],
  GoiKhach:  ['Gói của khách', 'id khachId goiId ten dichVuId tongBuoi:n daDungNgoai:n ngayMua hanDung giaMua:n hoaDonId ghiChu'],
  Voucher:   ['Voucher', 'id ma ten loai giaTri:n toiThieu:n giamToiDa:n hanDung soLuong:n trangThai'],
  ThuChi:    ['Thu chi', 'id ngay loai danhMuc soTien:n phuongThuc nhanVienId ky refId ghiChu nguoiLap'],
  NhatKy:    ['Nhật ký', 'id luc nguoi hanhDong bang refId chiTiet']
};

function schemaFields(t) {
  return SCHEMA[t][1].split(' ').map(function (x) {
    var p = x.split(':');
    return { k: p[0], t: p[1] || 's' };
  });
}

function coerceValue(type, v) {
  if (type === 'n') { if (v === '' || v === null || v === undefined) return 0; var n = Number(v); return isNaN(n) ? 0 : n; }
  if (type === 'j') { if (typeof v !== 'string') return v === undefined ? null : v; if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }
  if (v === null || v === undefined) return '';
  return String(v);
}

var CODE_PREFIX = { HoaDon: 'HD', DonThue: 'DT', KhachHang: 'KH' };

var MODULES = [
  ['dashboard', 'Tổng quan'], ['lichhen', 'Lịch hẹn'], ['hoadon', 'Hoá đơn'], ['donthue', 'Đơn thuê đồ'],
  ['dothue', 'Kho đồ cho thuê'], ['khachhang', 'Khách hàng'], ['goi', 'Gói & liệu trình'], ['danhmuc', 'Dịch vụ & sản phẩm'],
  ['kho', 'Kho mỹ phẩm'], ['tiencong', 'Thợ & tiền công'], ['thuchi', 'Thu chi'], ['baocao', 'Báo cáo'], ['caidat', 'Cài đặt'],
  ['hoadon_sua', 'Sửa hoá đơn ngày cũ'], ['hoadon_huy', 'Huỷ hoá đơn']
];

var ROLES = [['admin', 'Chủ tiệm'], ['quanly', 'Quản lý'], ['letan', 'Lễ tân / Thu ngân'], ['tho', 'Thợ makeup / tư vấn']];

// 0 = không thấy, 1 = chỉ xem, 2 = xem & sửa
var DEFAULT_PERMS = {
  quanly: { dashboard: 2, lichhen: 2, hoadon: 2, donthue: 2, dothue: 2, khachhang: 2, goi: 2, danhmuc: 2, kho: 2, tiencong: 2, thuchi: 2, baocao: 2, caidat: 1, hoadon_sua: 2, hoadon_huy: 2, chiCuaMinh: false },
  letan:  { dashboard: 1, lichhen: 2, hoadon: 2, donthue: 2, dothue: 2, khachhang: 2, goi: 2, danhmuc: 1, kho: 1, tiencong: 0, thuchi: 0, baocao: 0, caidat: 0, hoadon_sua: 0, hoadon_huy: 0, chiCuaMinh: false },
  tho:    { dashboard: 1, lichhen: 1, hoadon: 1, donthue: 0, dothue: 1, khachhang: 1, goi: 0, danhmuc: 0, kho: 0, tiencong: 1, thuchi: 0, baocao: 0, caidat: 0, hoadon_sua: 0, hoadon_huy: 0, chiCuaMinh: true }
};

// Bảng nào cần quyền module nào để xem (bảng không có trong danh sách = dữ liệu tham chiếu, ai cũng xem)
var TABLE_READ = {
  LichHen: ['lichhen', 'dashboard'],
  HoaDon: ['hoadon', 'donthue', 'baocao', 'tiencong', 'khachhang', 'dashboard'],
  HoaDonCT: ['hoadon', 'donthue', 'baocao', 'tiencong', 'khachhang', 'dashboard'],
  DonThue: ['donthue', 'hoadon', 'dothue', 'dashboard', 'baocao', 'khachhang'],
  KhachHang: ['khachhang', 'lichhen', 'hoadon', 'donthue', 'goi'],
  GoiKhach: ['goi', 'hoadon', 'khachhang', 'dashboard'],
  GiatUi: ['dothue', 'donthue', 'dashboard'],
  KhoPhieu: ['kho', 'baocao', 'dashboard'],
  ThuChi: ['thuchi', 'baocao', 'tiencong'],
  NhatKy: ['caidat']
};
// Bảng nào cần quyền "sửa" ở module nào để ghi
var TABLE_WRITE = {
  LichHen: ['lichhen'], HoaDon: ['hoadon', 'donthue'], HoaDonCT: ['hoadon', 'donthue'], DonThue: ['donthue', 'hoadon'],
  KhachHang: ['khachhang', 'hoadon', 'lichhen', 'donthue'], GoiKhach: ['goi', 'hoadon'], DoThue: ['dothue', 'donthue'],
  GiatUi: ['dothue', 'donthue'], KhoPhieu: ['kho'], SanPham: ['danhmuc', 'kho'], DichVu: ['danhmuc'], Goi: ['danhmuc'],
  Voucher: ['danhmuc'], ThuChi: ['thuchi', 'tiencong', 'dothue'], CaiDat: ['caidat'], NhanVien: ['caidat', 'tiencong']
};

var DEFAULT_SETTINGS = {
  tenTiem: 'Ngân Kiều Clothing',
  diaChi: '12 Nguyễn Trãi, Quận 1, TP.HCM',
  sdt: '0909 000 000',
  gioMo: '05:00',
  gioDong: '21:00',
  mucTieuThang: 150000000,
  demGiat: 1,
  tuDongGiat: true,
  phanTramTre: 20,
  congThue: 0,
  congDiLai: 100,
  diemMoi: 10000,
  giaTriDiem: 100,
  hang: [
    { ten: 'Thành viên', tu: 0, giam: 0 },
    { ten: 'Bạc', tu: 5000000, giam: 3 },
    { ten: 'Vàng', tu: 15000000, giam: 5 },
    { ten: 'Kim cương', tu: 30000000, giam: 8 }
  ],
  phuongThuc: 'Tiền mặt,Chuyển khoản,Thẻ,Ví điện tử',
  loaiDo: 'Váy cưới,Áo dài cưới,Áo dài,Đầm dạ hội,Đầm dự tiệc,Áo cưới truyền thống,Vest nam,Phụ kiện',
  nhomDichVu: 'Makeup cô dâu,Makeup dự tiệc,Makeup kỷ yếu,Makeup chụp ảnh,Làm tóc,Chăm sóc da,Khác',
  nguonKhach: 'Facebook,TikTok,Zalo,Instagram,Người quen giới thiệu,Vãng lai',
  danhMucChi: 'Mặt bằng,Điện nước,Quảng cáo,Lương thợ,Giặt ủi,Sửa đồ,Nhập đồ mới,Mỹ phẩm & vật tư,Hoàn tiền khách,Khác',
  danhMucThu: 'Thu khác,Thanh lý đồ,Góp vốn',
  dieuKhoan: '1. Khách kiểm tra đồ khi nhận; sau khi rời tiệm, tiệm không chịu trách nhiệm về hư hỏng phát sinh.\n2. Trả đồ đúng hạn; trễ hạn tính phí theo ngày như trên phiếu.\n3. Đồ bị bẩn nặng, rách, cháy, mất phụ kiện sẽ trừ vào tiền cọc theo mức độ.\n4. Mất đồ bồi thường theo giá trị món đồ.\n5. Tiền cọc hoàn lại ngay khi trả đồ đầy đủ, nguyên vẹn.',
  loiCamOn: 'Cảm ơn quý khách! Hẹn gặp lại ♥',
  phanQuyen: DEFAULT_PERMS,
  thongBaoBat: false,
  emailThongBao: '',
  gioThongBao: '7,12,17',
  tgToken: '',
  tgChatId: ''
};
