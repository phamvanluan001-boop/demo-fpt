# Nhận đăng ký qua Google Sheet và Gmail

Mỗi lần khách gửi form, thông tin được ghi thành một dòng trong Google Sheet và một email báo được gửi tới Gmail của bạn.

## Cài đặt

1. Đăng nhập tài khoản Gmail bạn muốn nhận thông báo, mở [sheets.new](https://sheets.new) và đặt tên cho bảng tính.
2. Chọn **Tiện ích mở rộng → Apps Script**.
3. Xóa mã có sẵn, dán toàn bộ nội dung file `Code.gs` rồi bấm lưu.
4. Ở thanh trên, chọn hàm `setup` và bấm **Chạy**. Cấp quyền khi Google hỏi. Nếu thấy cảnh báo ứng dụng chưa xác minh, chọn **Nâng cao** để tiếp tục, vì đây là mã của chính bạn.
5. Kiểm tra Gmail: bạn sẽ nhận email "Đã kết nối form đăng ký".
6. Chọn **Triển khai → Tùy chọn triển khai mới**, loại **Ứng dụng web**:
   - Thực thi bằng tên: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
7. Bấm **Triển khai** và sao chép URL có đuôi `/exec`.
8. Dán URL đó vào `endpoint` trong `js/config/forms.js`.
9. Mở trang web, gửi thử một đăng ký, rồi kiểm tra Sheet và Gmail.

## Lưu ý

- Khi sửa `Code.gs`, vào **Triển khai → Quản lý các tùy chọn triển khai**, bấm sửa và chọn **Phiên bản mới**. URL giữ nguyên.
- Muốn nhận email ở địa chỉ khác: vào **Cài đặt dự án → Thuộc tính tập lệnh**, thêm `NOTIFY_EMAIL` với địa chỉ đó. Nhiều địa chỉ thì cách nhau bằng dấu phẩy.
- Google giới hạn số email gửi mỗi ngày. Khi vượt giới hạn, đăng ký vẫn được ghi vào Sheet.
- Sheet chứa thông tin cá nhân của khách. Đừng bật chia sẻ công khai.
