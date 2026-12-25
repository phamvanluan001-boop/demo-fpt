# Website

Trang giới thiệu và đăng ký dịch vụ Internet, truyền hình, camera. Đây là trang tĩnh, không cần máy chủ PHP hay bước build.

## Cấu trúc

```
index.html               Nội dung trang và dữ liệu gói cước (JSON)
chinh-sach-bao-mat.html  Chính sách bảo mật (bản nháp, còn chỗ cần điền)
tin-tuc.html             Danh sách tin tức
tin-*.html               Từng bài viết (do công cụ tạo ra)
tao-bai-viet.cmd         Công cụ viết bài: tạo bài mới, cập nhật trang
bai-viet/                Nội dung và ảnh của từng bài
cong-cu/                 Mã của công cụ và khuôn trang bài viết
css/
  footer.css, policy.css Style chân trang và trang chính sách
  main.css               Style nền: lưới, menu, slider, tab
  ui-controls.css        Biến màu, tab, slider
  page.css               Style riêng cho từng khối trên trang
  header.css             Thanh header của trang chủ và trang tin (ô vị trí, nút đăng ký)
  article.css            Bài viết "Gói cước WiFi FPT" và bảng tính ở trang chủ
  buttons.css            Màu nút dùng chung mọi trang (đổi màu ở đầu file)
  effects.css            Hiệu ứng rê chuột và bấm: phóng nhẹ, vệt sáng, quầng sáng (mức độ chỉnh ở đầu file)
  dark.css               Giao diện tối và nút chuyển sáng/tối
  faq.css                Câu hỏi thường gặp
  offers.css             Khối ưu đãi tháng và thủ tục đăng ký
  news.css, news-page.css Thẻ tin tức; khung trang tin và mục Sản phẩm hot
  components/            Style của từng thành phần, tải khi cần
js/
  init.js                Khởi tạo trạng thái trang
  theme.js               Chọn và ghi nhớ giao diện sáng/tối
  article.js             Giá theo khu vực, tính tiền, mục lục và chuyển động của bài viết
  hover.js               Ghi vị trí chuột để quầng sáng trên thẻ đi theo (màu ở css/effects.css)
  signup.js              Giá theo khu vực ở khối đăng ký dưới banner (style ở css/signup.css)
  cards.js               Mũi tên lướt thẻ sản phẩm (giao diện thẻ ở css/cards.css)
  bottom-nav.js          Thanh điều hướng dưới cùng trên điện thoại (style ở css/bottom-nav.css)
  promo.js               Popup ưu đãi (style ở css/promo.css)
  news.js                Thẻ tin, bài liên quan, chuyên mục, nút chia sẻ
  config/news.js         Chuyên mục và sản phẩm ở các trang tin
  config/news-articles.js Danh sách bài viết (do công cụ tạo ra)
  config/forms.js        Nơi nhận form đăng ký
  config/runtime.js      Danh sách thành phần và khu vực
                         ("price" của Hà Nội, Hồ Chí Minh: cột giá khi chưa biết phường/xã; "merged": các tỉnh cũ)
  config/flatsome.js     Cấu hình thư viện giao diện
  components/            Bảng giá, form, chọn khu vực...
  vendor/                jQuery, hoverIntent, Flatsome, bộ nạp thành phần
data/                    Danh sách tỉnh thành, phường xã
assets/images, assets/fonts
```

Banner đầu trang có 4 ảnh `assets/images/hero-*.webp`: điện thoại (dưới 550px), máy tính bảng (550–849px), máy tính và máy tính màn hình nét cao (2x). Muốn đổi banner thì thay các file này, giữ nguyên tên và kích thước.

## Bài viết "Gói cước WiFi FPT" ở trang chủ

Nội dung nằm trong `index.html`, bên trong `<article class="bai-viet">`.

- **Giá**: mọi giá trong bài lấy từ bảng 27 gói (`id="ftm-group-44"`) và đổi theo khu vực khách chọn. Khi có giá mới, sửa dữ liệu của bảng này, bài viết tự đổi theo.
- **Sửa tay khi thay đổi**: ngày cập nhật và 299.000đ ở phần mở đầu, mục phí hòa mạng, mục trả trước, ưu đãi đến 31/01/2027 ở mục combo, câu hỏi thường gặp (cả bản dành cho Google), ngày ở ghi chú cuối bài.
- Khi khách đang đọc bài trên máy tính, thanh danh mục gói cước tạm ẩn, đọc xong thì hiện lại.

### Bảng tính số tiền lúc bàn giao

Cách tính nằm trong hàm `tinhTien()` của `js/article.js`:

- **Trả sau**: chỉ phí hòa mạng. Cước tháng đầu trả ở kỳ sau.
- **Trả trước 3, 6, 12 tháng**: cước cả kỳ cộng phí hòa mạng.
- Bộ phát WiFi 6 cộng theo số chiếc. FPT Play Box 650 không có giá trên fpt.vn nên chỉ ghi "Nhân viên báo".
- Khuyến mãi trả trước: chỉ ghi "có thể được áp dụng tặng camera hoặc tháng cước" cho kỳ 6 đến 12 tháng, không ghi con số hay cam kết.
- Gói SpeedX hiện chữ "từ" trước tổng tiền, vì phí hòa mạng có thể cao hơn.

Các con số sửa ở `<div class="bv-tinh">`:

| Thuộc tính | Ý nghĩa |
|---|---|
| `data-phi-hoa-mang` | Phí hòa mạng |
| `data-bo-phat` | Giá một bộ phát WiFi 6 (Access Point AX3000CV2) |
| `data-giam`, `data-giam-den` | Phần trăm giảm cho combo và ngày cuối. Qua ngày này bảng tính tự bỏ mức giảm |

Khi khách bấm "Nhận báo giá", lựa chọn trong bảng tính được gửi kèm tên gói trong form.

### Địa chỉ mở thẳng từng mục

Muốn khách mở thẳng một mục, thêm phần sau vào cuối địa chỉ trang. Khi đó popup ưu đãi không tự bật.

| Nội dung | Thêm vào địa chỉ |
|---|---|
| Gói cước WiFi FPT, đầu bài | `#goi-cuoc-wifi-fpt` |
| Chọn gói theo số tầng, số thiết bị | `#chon-goi-wifi-fpt` |
| Trả sau, trả trước, bảng tính | `#chi-phi-mang-fpt` |
| Phí hòa mạng là gì | `#phi-hoa-mang-fpt` |
| Bảng giá theo khu vực | `#bang-gia-internet-fpt` |
| Tốc độ từng gói | `#toc-do-internet-fpt` |
| WiFi 7 | `#wifi-7-fpt` |
| Combo truyền hình | `#truyen-hinh-fpt` |
| Thủ tục, giấy tờ | `#thu-tuc-dang-ky-mang-fpt` |
| Các bước đăng ký | `#quy-trinh-dang-ky-wifi-fpt` |
| Phòng trọ, chung cư | `#mang-phong-tro-chung-cu` |
| Cửa hàng, văn phòng | `#internet-cua-hang-van-phong` |
| Nút đăng ký cuối bài | `#dang-ky-tu-van` |

## Trang đích quảng cáo

Trang chủ là trang khách mở ra khi bấm quảng cáo. Trang do nhân viên kinh doanh phụ trách, chỉ nhận thông tin và tư vấn gói cước. FPT Telecom khảo sát, triển khai, ký hợp đồng và thu phí.

- **Từ dùng trên trang chủ và trong quảng cáo**: tư vấn, đăng ký gói cước, bảng giá, chọn gói.
- **Từ cần tránh**: lắp đặt, lắp mạng, sửa chữa, cài đặt, hỗ trợ kỹ thuật, chính thức, tổng đài hỗ trợ. Google hạn chế quảng cáo dịch vụ hỗ trợ kỹ thuật của bên thứ ba.
- **Phải giữ**: dòng ghi chú dưới form, chân trang ghi rõ ai phụ trách, số 1900 6600 dành cho khách đang dùng mạng.
- **Tin tức**: trang chủ tự hiện 4 bài mới nhất. Bài có chữ "lắp" trong tiêu đề nên để ngày cũ hơn 4 bài đầu. Không viết bài hướng dẫn sửa lỗi mạng, đổi mật khẩu, xử lý thiết bị.
- **Liên kết quảng cáo**: trỏ về trang chủ hoặc các mục ở bảng trên, không trỏ về từng bài tin tức.

Kiểm tra nhanh: tìm chữ `lắp` trong `index.html`, kết quả phải bằng 0.
## Tin tức

Mỗi bài là một thư mục trong `bai-viet/`, gồm `noi-dung.txt` và ảnh. Chạy `tao-bai-viet.cmd` (Windows) để tạo bài mới hoặc dựng lại trang. Công cụ tạo ra các file `tin-*.html` và `js/config/news-articles.js`, đừng sửa thẳng các file này. Cách làm từng bước: `bai-viet/HUONG-DAN.txt`.

Giao diện trang bài viết sửa trong `cong-cu/mau-bai-viet.html` rồi chạy lại công cụ. Chuyên mục và sản phẩm ở các trang tin nằm trong `js/config/news.js`.

## Chạy thử

Dùng tiện ích Live Server trong VS Code. Không nên mở thẳng `index.html`, vì trình duyệt có thể chặn việc đọc danh sách tỉnh thành.

## Form đăng ký

Hiện tại form gửi thẳng về email trong `js/config/forms.js` qua dịch vụ FormSubmit. Lần gửi đầu tiên phải mở hộp thư đó và bấm xác nhận. Khi bật được Google Sheet thì làm như sau, form sẽ tự chuyển sang Sheet. Bảng tính có cột trạng thái và ngày gọi lại, mỗi sáng có email nhắc khách cần gọi. Làm theo `google-apps-script/HUONG-DAN.md`, rồi dán URL vào `endpoint` trong `js/config/forms.js`. Khi `endpoint` và `email` đều trống, form không gửi dữ liệu đi đâu.

## Kết nối bên ngoài

Trang không dùng cookie. Khu vực khách chọn được nhớ trong thẻ trình duyệt đang mở (`sessionStorage`) để dùng chung giữa trang chủ và trang tin. Lựa chọn giao diện sáng/tối được nhớ trong `localStorage`. Kết nối ra ngoài duy nhất là tới FormSubmit (hoặc Google, khi đã bật Sheet), khi khách bấm gửi form. Liên kết Zalo và nút chia sẻ Facebook chỉ mở khi khách bấm vào.

## Trước khi công khai

Tìm `class="todo"` trong `chinh-sach-bao-mat.html`, thay các chỗ `[...]` bằng thông tin thật rồi bỏ thẻ `<mark>`.

Bản demo đang chặn Google. Khi chạy chính thức, xóa dòng `<meta name="robots" content="noindex, nofollow"/>` trong `index.html`, `tin-tuc.html`, `chinh-sach-bao-mat.html` và `cong-cu/mau-bai-viet.html`, rồi chạy lại `tao-bai-viet.cmd` để cập nhật các bài viết.

## Ảnh khi chia sẻ link

Trang chủ dùng `assets/images/chia-se-trang-chu.jpg` (1200x630, theo chương trình đến 31/01/2027). Mỗi bài viết dùng ảnh chính của bài. Khi đổi tên miền, thay địa chỉ trong các thẻ `og:url`, `og:image` ở `index.html`, `tin-tuc.html`, `chinh-sach-bao-mat.html`, rồi chạy lại `tao-bai-viet.cmd` để cập nhật các bài viết.
