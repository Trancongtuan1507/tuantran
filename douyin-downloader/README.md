# Douyin Downloader (Chrome / Edge extension)

Tiện ích trình duyệt (Manifest V3) giúp tải từng video hoặc tải hàng loạt video / bài ảnh trên **douyin.com**.

## Cách hoạt động

- `src/inject.js` chạy trong trang, "nghe" các phản hồi API của Douyin (`/aweme/...`) khi bạn duyệt / cuộn trang. Khi bấm tải một video chưa có dữ liệu, nó tự hỏi API chi tiết của Douyin cho đúng video đó.
- `src/content.js` tách thông tin video (link chất lượng cao nhất, mô tả, tác giả, ảnh bìa), đọc thêm `RENDER_DATA` có sẵn trong trang, và gắn nút **⬇ Tải** lên từng video.
- Mỗi video trên trang (ô thumbnail, trình phát, trang chi tiết) có nút **⬇ Tải** riêng; trong popup mỗi dòng cũng có nút ⬇.
- Nút **Tự cuộn để lấy hết** tự cuộn trang (ví dụ trang cá nhân của một tài khoản) cho tới khi không còn video mới.
- `src/background.js` tải file bằng `chrome.downloads`, tối đa 3 file cùng lúc, tự thử link dự phòng nếu link đầu lỗi.
- File được lưu vào `Downloads/<thư mục>/<tác giả>/<ngày>_<id>_<mô tả>.mp4` (bài ảnh lưu thành nhiều file `.jpeg`).

## Cài đặt

1. Mở `chrome://extensions` (hoặc `edge://extensions`), bật **Developer mode**.
2. Bấm **Load unpacked** và chọn thư mục `douyin-downloader`.
3. Mở (hoặc tải lại) một trang douyin.com — nên đăng nhập để Douyin trả đủ dữ liệu.

Yêu cầu Chrome/Edge 111 trở lên.

## Sử dụng

- Tải một video: bấm nút **⬇ Tải** trên video đó (hoặc **⬇ Tải video này** ở góc dưới phải khi đang mở video).
- Tải hàng loạt: vào trang cá nhân → bấm biểu tượng tiện ích → **Tự cuộn để lấy hết** → **Chọn tất cả** → **Tải đã chọn**.

Mẹo: trong cài đặt Chrome, tắt "Hỏi nơi lưu mỗi tệp trước khi tải xuống" để không bị hỏi từng file.

## Giới hạn

- Douyin thay đổi API thường xuyên; nếu không bắt được video, hãy tải lại trang.
- Link video của Douyin có thời hạn — nên tải ngay sau khi thu thập.
- Chỉ dùng để lưu nội dung cá nhân hoặc nội dung bạn có quyền sử dụng. Tôn trọng bản quyền của người sáng tạo và điều khoản của Douyin.
