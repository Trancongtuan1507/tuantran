# Ngân Kiều Clothing – Quản lý tiệm Makeup & Cho thuê đồ

Webapp chạy trên **Google Sheets + Google Apps Script** (miễn phí, không cần máy chủ), dùng được trên điện thoại và máy tính, có 2 ngôn ngữ Việt/Anh.

## Tiệm makeup + cho thuê đồ cần quản lý những gì (đã có trong app)

| Nhóm | Chức năng |
|---|---|
| **Lịch hẹn makeup** | Lịch theo từng thợ (makeup, làm tóc), cột "Chưa xếp thợ / thử đồ", cảnh báo trùng lịch, makeup tại tiệm hoặc **tận nơi** (địa chỉ, phí đi lại), nhận cọc giữ lịch, đổi trạng thái Đã đặt → Đã đến → Đang làm → Hoàn thành → Thanh toán |
| **Kho đồ cho thuê** | Váy cưới, áo dài, đầm dạ hội, vest, phụ kiện… có mã, size, màu, ảnh, giá thuê theo gói ngày, phí ngày thêm, tiền cọc, giá vốn. **Lịch đồ** 21 ngày để tìm đồ trống theo ngày, tính cả ngày giặt sau khi trả. Số lượt thuê, doanh thu, % hoàn vốn từng món |
| **Đơn thuê đồ** | Ngày lấy/trả, kiểm tra đồ trống, **cọc thế chân** (tiền + giấy tờ: CCCD, bằng lái…), giao đồ, nhận trả đồ: kiểm tra từng món (Tốt / Bẩn / Hư hỏng / Mất), phí trễ hạn, phí hư hỏng **trừ thẳng vào cọc**, hoàn cọc, tự chuyển đồ sang Giặt ủi / Sửa. In **hợp đồng thuê A5** có điều khoản và chữ ký |
| **Giặt ủi & sửa đồ** | Danh sách đồ đang giặt/sửa, nơi làm, ngày hẹn, chi phí ghi vào sổ chi |
| **Hoá đơn / thanh toán** | Một hoá đơn gồm dịch vụ makeup, thuê đồ, mỹ phẩm, gói, phụ phí. Giảm theo hạng thành viên, voucher, dùng điểm, tip cho thợ, nhiều hình thức thanh toán, công nợ, in bill 80mm. Sửa/huỷ có phân quyền và bắt ghi lý do |
| **Khách hàng** | Hạng thành viên, điểm, **số đo** (cao, nặng, 3 vòng, size), **ngày cưới / sự kiện** (nhắc nếu chưa có lịch makeup hoặc chưa thuê đồ), sinh nhật, nhắc khách lâu chưa quay lại |
| **Gói & liệu trình** | Gói cô dâu trọn gói, gói nhiều buổi, theo dõi số buổi còn lại, hạn dùng |
| **Thợ & tiền công** | Lương cứng + % hoa hồng từng dịch vụ + tip, bảng lương theo kỳ, trả lương ghi vào sổ chi |
| **Kho mỹ phẩm, Thu chi** | Nhập / xuất dùng / kiểm kê, cảnh báo sắp hết; sổ thu chi theo danh mục |
| **Báo cáo (8)** | Doanh thu, dịch vụ makeup, thợ, khách hàng, đồ cho thuê, kho, lãi lỗ, công nợ & tiền cọc. Xuất Excel mọi bảng |
| **Phân quyền** | Chủ tiệm, quản lý, lễ tân, thợ – thợ chỉ thấy lịch và tiền công của mình. Sửa ma trận quyền trong Cài đặt |

## Thông báo nhắc việc
- **Chuông 🔔** trên đầu app (số đỏ = việc cần làm): đơn **quá hạn trả**, **đến hạn trả hôm nay**, **ngày mai đến hạn** (để nhắn khách trước), đồ cần giao hôm nay / ngày mai, đồ giặt-sửa trễ hẹn, lịch makeup sắp tới. Mỗi dòng có nút **Nhận đồ / Giao đồ** và **💬 Nhắn**.
- **Nhắn khách**: app soạn sẵn tin nhắc trả đồ / hẹn lấy đồ → bấm **Sao chép** rồi **Mở Zalo** (hoặc Gửi SMS / Gọi) tới số của khách.
- **Tự động qua email / Telegram** (Cài đặt → Thông báo): máy chủ Google kiểm tra mỗi giờ và gửi bản tin vào các giờ bạn chọn (mặc định 7h, 12h, 17h). Email tới Gmail sẽ hiện thông báo trên điện thoại; Telegram báo tức thì (hướng dẫn lấy token ngay trong trang).
- **Báo trên máy**: trong chuông bấm "Báo trên máy này" – trình duyệt hiện thông báo khi app đang mở (tuỳ trình duyệt cho phép).

## Ảnh tình trạng đồ – trước & sau
- Lúc **giao đồ**: chụp từng món (toàn thân, ren, đuôi, khoá kéo, vết có sẵn) ngay trước mặt khách.
- Lúc **nhận trả**: app hiện ảnh lúc giao bên cạnh để đối chiếu, chụp lại ảnh lúc trả, chọn tình trạng (Tốt / Bẩn / Hư hỏng / Mất) và phí trừ cọc.
- Trong **đơn thuê** xem so sánh Trước | Sau, bấm ảnh để phóng to, vuốt qua lại. Trong **món đồ** xem lịch sử ảnh qua các lần thuê.
- Ảnh được nén còn ~100–250KB và lưu vào thư mục Google Drive "… – Ảnh đồ thuê" (tự tạo cạnh file Sheet).

## Dùng thử ngay
Mở file `dist/demo.html` bằng trình duyệt (điện thoại hoặc máy tính). Dữ liệu mẫu lưu trên chính trình duyệt đó. Tài khoản: `admin`, `letan`, `mai` – mật khẩu `123456`.

## Cài đặt bản thật trên Google Sheets
1. Tạo một Google Sheet mới (đặt tên ví dụ "Ngân Kiều Clothing – Dữ liệu").
2. Vào **Tiện ích mở rộng → Apps Script**.
3. Xoá nội dung `Code.gs`, dán toàn bộ nội dung file `dist/apps-script/Code.gs`.
4. Bấm **+ → HTML**, đặt tên `Index`, dán nội dung `dist/apps-script/Index.html`.
5. Bấm biểu tượng bánh răng **Cài đặt dự án** → bật "Hiển thị tệp kê khai appsscript.json", mở file đó và dán nội dung `dist/apps-script/appsscript.json`.
6. Chọn hàm **`setup`** → **Chạy** → cấp quyền. Hàm sẽ tạo các trang tính và tài khoản `admin` / `123456`.
7. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: "Thực thi với tư cách: Tôi", "Ai có quyền truy cập: Bất kỳ ai". Copy đường link.
8. Mở link trên điện thoại → đăng nhập `admin` / `123456` → **đổi mật khẩu ngay** (bấm tên ở góc / menu Thêm → Tài khoản) → vào Cài đặt sửa thông tin tiệm, thêm nhân viên, nhập kho đồ.
   Trên điện thoại: mở link bằng Safari/Chrome → Chia sẻ → **Thêm vào màn hình chính** để dùng như app.

**Đã cài bản cũ?** Dán lại 3 file mới, chạy lại hàm `setup` một lần (thêm cột mới và **cấp thêm quyền** Drive để lưu ảnh, Gmail để gửi nhắc việc), rồi Triển khai → Quản lý triển khai → Phiên bản mới.

Quên mật khẩu admin: trong Apps Script chạy hàm `resetAdminPassword` (đặt lại về `123456`).
Mỗi lần sửa code: Triển khai → Quản lý triển khai → sửa → Phiên bản mới.

## Cấu trúc mã nguồn
- `src/shared/` – lược đồ bảng và nghiệp vụ dùng chung cho máy chủ và bản demo
- `src/server/server.js` – Apps Script: đọc/ghi Google Sheets, đăng nhập, khoá ghi đồng thời
- `src/client/` – giao diện (HTML/CSS/JS thuần), `pages/` mỗi màn hình một file, `seed.js` dữ liệu mẫu
- `node build.js` – ghép thành `dist/apps-script/*` và `dist/demo.html`
