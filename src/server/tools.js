/* ============================================================
   NGÂN KIỀU CLOTHING – mã máy chủ
   Lần đầu cài: chọn hàm capQuyen ở ô trên cùng → bấm ▶ Chạy → Cho phép.
   ============================================================ */
/* Chạy 1 lần trong trình soạn Apps Script (chọn capQuyen → ▶ Chạy) để cấp quyền Drive, email, Telegram */
function capQuyen() {
  photoFolder_();
  MailApp.getRemainingDailyQuota();
  try { UrlFetchApp.fetch('https://api.telegram.org', { muteHttpExceptions: true }); } catch (e) { }
  ScriptApp.getProjectTriggers();
  Logger.log('Đã cấp quyền xong: Drive (ảnh đồ), Email, Telegram, Lịch chạy.');
}
