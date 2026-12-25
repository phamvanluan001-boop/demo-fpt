# Nhận khách đăng ký qua Google Sheet và Gmail

Khi khách gửi form trên trang:

- Thông tin được ghi thành một dòng trong Google Sheet.
- Một email báo khách mới được gửi ngay tới thuannguyenfpt89@gmail.com, có sẵn liên kết gọi và Zalo.
- Khoảng 8 giờ sáng mỗi ngày, có thêm email liệt kê khách cần gọi. Ngày nào không có ai thì không gửi.

## Cài đặt, khoảng 10 bước, chỉ làm một lần

Nên làm bằng tài khoản **thuannguyenfpt89@gmail.com**, để bảng khách hàng nằm trong tài khoản của người tư vấn.

1. Đăng nhập Gmail trên, mở [sheets.new](https://sheets.new) và đặt tên bảng, ví dụ "Khách đăng ký WiFi FPT".
2. Chọn **Tiện ích mở rộng → Apps Script**.
3. Xóa mã có sẵn, dán toàn bộ nội dung file `Code.gs` rồi bấm lưu.
4. Vào **Cài đặt dự án** (hình bánh răng), chọn múi giờ **(GMT+07:00) Hồ Chí Minh**, rồi quay lại **Trình chỉnh sửa**.
5. Ở thanh trên, chọn hàm `setup` và bấm **Chạy**. Cấp quyền khi Google hỏi. Nếu thấy cảnh báo ứng dụng chưa được xác minh, chọn **Nâng cao** để tiếp tục, vì đây là mã của chính bạn.
6. Kiểm tra Gmail: có email "Đã kết nối form đăng ký". Không thấy thì tìm trong mục Thư rác.
7. Chọn **Triển khai → Tùy chọn triển khai mới**, loại **Ứng dụng web**:
   - Thực thi bằng tên: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
8. Bấm **Triển khai** và sao chép URL có đuôi `/exec`. Mở thử URL đó, thấy dòng "Form đăng ký đang hoạt động." là đúng.
9. Dán URL vào `endpoint` trong `js/config/forms.js`, rồi đưa bản mới lên GitHub.
10. Gửi thử một đăng ký trên trang, rồi kiểm tra Sheet và Gmail.

## Chăm sóc khách mỗi ngày

Sau mỗi cuộc gọi, chọn lại ô **Trạng thái**. Bảng tự ghi giờ liên hệ và tự hẹn ngày gọi lại:

| Trạng thái | Dùng khi | Ngày gọi lại |
|---|---|---|
| Mới | Chưa gọi | Nhắc mỗi sáng cho tới khi đổi trạng thái |
| Chưa nghe máy | Gọi không được | Ngày mai |
| Hẹn gọi lại | Khách hẹn ngày cụ thể | Bạn tự điền ở cột Gọi lại ngày |
| Đang cân nhắc | Khách cần suy nghĩ | Sau 3 ngày |
| Để dịp khác | Khách nguội, chưa cần ngay | Sau 30 ngày |
| Đã chốt | Khách đã đăng ký | Ngừng nhắc |
| Không có nhu cầu | Khách từ chối | Ngừng nhắc |
| Không liên hệ lại | Khách yêu cầu đừng gọi | Ngừng nhắc |

- Muốn hẹn ngày khác thì sửa thẳng ở cột **Gọi lại ngày**.
- Khách không có ngày hẹn và quá 7 ngày chưa liên hệ sẽ hiện ở nhóm "Khách nguội" trong email buổi sáng.
- Khách gửi form nhiều lần được ghi chú sẵn, để biết họ đang quan tâm.
- Dòng ghi "Nghi spam" không có email báo ngay nhưng vẫn nằm trong email buổi sáng. Số lạ thì chọn "Không có nhu cầu" để ngừng nhắc.
- Khách xin đừng gọi nữa thì chọn "Không liên hệ lại" và không gọi thêm.

## Lưu ý

- Đổi email nhận, giờ nhắc hoặc số ngày: sửa ở đầu file `Code.gs`, lưu, chạy lại `setup`.
- Sau khi sửa `Code.gs`, vào **Triển khai → Quản lý các tùy chọn triển khai**, bấm sửa và chọn **Phiên bản mới**. URL giữ nguyên.
- Đừng đổi tên trang tính "Đăng ký" hay thứ tự các cột. Có thể lọc, sắp xếp và thêm cột ở bên phải.
- Google giới hạn số email gửi mỗi ngày. Khi vượt giới hạn, khách vẫn được ghi vào Sheet, cột Ghi chú hiện "Chưa gửi được email báo".
- Cột **Nguồn quảng cáo** cho biết khách đến từ chiến dịch, từ khóa nào. Cột này trống khi khách không đến từ quảng cáo.
- Bảng chứa thông tin cá nhân của khách. Chỉ chia sẻ đích danh cho đồng nghiệp cùng phụ trách, không bật "Bất kỳ ai có đường liên kết".
