# Website

Trang giới thiệu và đăng ký dịch vụ Internet, truyền hình, camera. Đây là trang tĩnh, không cần máy chủ PHP hay bước build.

## Cấu trúc

```
index.html               Nội dung trang và dữ liệu gói cước (JSON)
chinh-sach-bao-mat.html  Chính sách bảo mật
tin-tuc.html             Danh sách tin tức
tin-*.html               Từng bài viết (do công cụ tạo ra)
404.html                 Trang báo lỗi khi địa chỉ không tồn tại
sitemap.xml              Danh sách trang cho Google (do công cụ tạo ra)
robots.txt               Chỉ dẫn cho Google
.htaccess                Cấu hình cho hosting (Mắt Bão...): https, bỏ www, bỏ đuôi .html
_headers                 Cấu hình khi đặt web ở Cloudflare Pages
tao-bai-viet.cmd         Công cụ viết bài: tạo bài mới, cập nhật trang
bai-viet/                Nội dung và ảnh của từng bài
cong-cu/                 Mã của công cụ và khuôn trang bài viết
css/
  footer.css             Style chân trang
  policy.css             Style trang chính sách bảo mật và trang 404
  main.css               Style nền: lưới, menu, slider, tab
  ui-controls.css        Biến màu, tab, slider
  page.css               Style riêng cho từng khối trên trang
  hero.css               Bốn ô nổi trên banner đầu trang, phóng to riêng khi rê chuột (kèm js/hero.js)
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
  snow.js                Tuyết rơi trên mọi trang (hết mùa đổi BAT thành false ở đầu file)
  article.js             Giá theo khu vực, tính tiền, mục lục và chuyển động của bài viết
  hover.js               Ghi vị trí chuột để quầng sáng trên thẻ đi theo (màu ở css/effects.css)
  signup.js              Giá theo khu vực ở khối đăng ký dưới banner (style ở css/signup.css)
  cards.js               Mũi tên lướt thẻ sản phẩm (giao diện thẻ ở css/cards.css)
  bottom-nav.js          Thanh điều hướng dưới cùng trên điện thoại (style ở css/bottom-nav.css)
  promo.js               Popup ưu đãi, hiện sau 25 giây hoặc khi cuộn 35% trang (style ở css/promo.css)
  policy.js              Mục lục của trang chính sách bảo mật
  tracking.js            Đo lượt gọi, nhắn Zalo, gửi form
  config/tracking.js     Mã Google Tag Manager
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

Banner đầu trang có 4 ảnh `assets/images/hero-*.webp`: điện thoại (dưới 550px), máy tính bảng (550–849px), máy tính và máy tính màn hình nét cao (2x). Muốn đổi banner thì thay các file này, giữ nguyên tên và kích thước. Nếu ảnh mới có bố cục khác, sửa vị trí bốn ô trong `css/hero.css`, hoặc bỏ lớp `hero-tach` ở thẻ banner trong `index.html` để tắt phần này.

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
- **Phải giữ**: dòng ghi chú dưới form, chân trang ghi rõ ai phụ trách, câu chỉ khách đang dùng mạng sang fpt.vn khi cần hỗ trợ.
- **Không ghi số tổng đài** (1800, 1900) ở bất kỳ trang nào. Trang không nghe tổng đài, và Google không cho quảng cáo dịch vụ chuyển cuộc gọi.
- **Tin tức**: trang chủ tự hiện 4 bài mới nhất. Bài có chữ "lắp" trong tiêu đề nên để ngày cũ hơn 4 bài đầu. Không viết bài hướng dẫn sửa lỗi mạng, đổi mật khẩu, xử lý thiết bị, hay bài về dịch vụ của hãng khác.
- **Liên kết quảng cáo**: trỏ về trang chủ hoặc các mục ở bảng trên, không trỏ về từng bài tin tức.

Kiểm tra nhanh: tìm chữ `lắp` trong `index.html`, kết quả phải bằng 0.

## Tin tức

Mỗi bài là một thư mục trong `bai-viet/`, gồm `noi-dung.txt` và ảnh. Chạy `tao-bai-viet.cmd` (Windows) để tạo bài mới hoặc dựng lại trang. Công cụ tạo ra các file `tin-*.html` và `js/config/news-articles.js`, đừng sửa thẳng các file này. Cách làm từng bước: `bai-viet/HUONG-DAN.txt`.

Giao diện trang bài viết sửa trong `cong-cu/mau-bai-viet.html` rồi chạy lại công cụ. Chuyên mục và sản phẩm ở các trang tin nằm trong `js/config/news.js`.

Bài diễn giải lại từ fpt.vn phải theo mục "CHỌN BÀI TỪ FPT.VN" trong `bai-viet/HUONG-DAN.txt`. Khi chạy, công cụ soát từng bài và báo dòng có dấu `!` nếu thấy số tổng đài, cách sửa lỗi, tên hãng khác, liên kết ra ngoài fpt.vn hoặc lời khẳng định khó chứng minh. Muốn thêm bớt chữ cần soát thì sửa `$KhongNen` ở đầu `cong-cu/tao-bai-viet.ps1`.

## Chạy thử

Dùng tiện ích Live Server trong VS Code. Không nên mở thẳng `index.html`, vì trình duyệt có thể chặn việc đọc danh sách tỉnh thành.

## Form đăng ký

Mỗi đơn gửi cùng lúc tới hai nơi, cấu hình trong `js/config/forms.js`. Một nơi nhận được là khách thấy báo thành công.

| Nơi nhận | Dùng để | Cấu hình |
|---|---|---|
| Web3Forms | Báo khách mới qua email | `web3formsKey`. Hộp thư nhận do key quyết định: muốn đổi email thì tạo key mới bằng email đó. Key này được phép để công khai |
| Google Sheet | Lưu danh sách khách, có cột trạng thái và ngày gọi lại, mỗi sáng gửi email nhắc khách cần gọi | `endpoint`. Cách cài: `google-apps-script/HUONG-DAN.md` |

- Email hiện trên web là email công ty `thuannv18@fpt.com`. Đơn của khách vẫn về `thuannguyenfpt89@gmail.com`, đừng đổi hộp thư nhận đơn khi sửa email hiển thị.
- Mỗi khách có 2 email, một từ Web3Forms và một từ Google Sheet, để một nơi hỏng vẫn còn nơi kia. Đừng gọi khách hai lần.
- Quá 8 giây chưa có trả lời thì form gửi thêm một lượt. Hai email Web3Forms có cùng **Mã đơn** là một khách.
- Cả hai nơi đều không nhận được: khách thấy số điện thoại cùng hai nút Gọi ngay, Nhắn Zalo.
- Web3Forms bản miễn phí nhận 250 đơn mỗi tháng, hết thì ngừng nhận, chỉ còn Google Sheet. Nâng gói trước khi chạy quảng cáo.
- Thời gian lưu đơn trên Web3Forms phải đặt tối đa 12 tháng, đúng cam kết trong `chinh-sach-bao-mat.html`. Mặc định là 3 năm, và chỉ áp dụng cho đơn gửi sau khi đổi.
- Các dòng trong email Web3Forms dính vào nhau thì đổi `tachTungO` thành `true`.
- Chạy thử trên máy hay trên bản demo cũng gửi đơn thật. Khi thử, ghi tên là "Test".
- Khi `web3formsKey` và `endpoint` đều trống, form không gửi dữ liệu đi đâu.

## Đo lường (Google Tag Manager)

Dán mã `GTM-XXXXXXX` vào `gtmId` trong `js/config/tracking.js`. Mã Google Analytics và Google Ads cài bên trong Tag Manager, không dán vào mã nguồn.

Trang gửi 3 sự kiện, xử lý trong `js/tracking.js`. Mở rồi đóng form mà không gửi thì không ghi nhận gì.

| Sự kiện | Khi nào |
|---|---|
| `goi_dien` | Khách bấm số điện thoại hoặc nút gọi, không tính số 1800, 1900 |
| `nhan_zalo` | Khách bấm Zalo |
| `gui_form` | Web3Forms hoặc Google Sheet xác nhận đã nhận đăng ký. Khách gửi lại cùng một yêu cầu thì chỉ tính một lần |

`gui_form` kèm `vi_tri`, cho biết khách gửi từ đâu:

| `vi_tri` | Chỗ khách bấm |
|---|---|
| `yeu-cau-goi-lai` | Nút "Yêu cầu gọi lại" trên máy tính |
| `tu-van-goi` | Nút "Tư vấn gói" trên điện thoại |
| `form-tu-van` | Form nhận tư vấn ở trang chủ |
| `pricecard` | Nút trên thẻ gói cước, camera |
| `header`, `header-tin-tuc` | Nút đăng ký ở đầu trang chủ và trang chính sách, đầu trang tin |
| `bai-viet` | Bài viết và bảng tính |
| `signup-block`, `floating_cta`, `promo`, `banner` | Khối đăng ký dưới banner, nút nổi, popup ưu đãi, banner |

Khi nối với Google Ads:

1. Trong Analytics, đánh dấu cả 3 sự kiện là "sự kiện quan trọng". Trong Google Ads, bật tự động gắn thẻ.
2. Liên kết Analytics với Google Ads, nhập 3 sự kiện này và đặt là hành động chính. Không gắn thêm thẻ chuyển đổi Google Ads cho cùng việc, vì sẽ đếm đôi.
3. Analytics tự ghi `form_start` khi khách chạm vào ô đầu tiên của form. Mã của trang không tắt được sự kiện này. Muốn tắt: Quản trị, Luồng dữ liệu, chọn luồng web, Tính năng đo lường nâng cao, bỏ "Lượt tương tác với biểu mẫu".

Trên máy của bạn và ở địa chỉ tạm (`github.io`, `pages.dev`), Tag Manager không chạy, để số liệu không lẫn lượt xem thử. Mở Console của trình duyệt sẽ thấy dòng `[Đo lường]`.

## Tự động cập nhật (GitHub Actions)

Mỗi lần Push lên nhánh `main`, GitHub chạy `.github/workflows/dua-len-web.yml`: gom tệp của web, kiểm tra liên kết và ảnh bằng `cong-cu/dong-goi.ps1`, rồi chép tệp đã đổi lên hosting qua FTP có mã hóa. Có lỗi thì dừng, web thật giữ nguyên.

- Cài một lần: GitHub, Settings, Environments, tạo môi trường `web-that`, thêm 3 secret `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`. `FTP_SERVER` là tên máy chủ hosting đuôi `.azdigihost.com`, không phải tên miền.
- Tài khoản FTP chỉ được vào đúng thư mục web của fptservice.vn.
- Chạy thử hoặc chạy tay: tab Actions, "Đưa lên fptservice.vn", Run workflow. Ô "Chỉ chạy thử" đang chọn thì không chép gì.
- Bật tự động: Settings, Secrets and variables, Actions, tab Variables, thêm biến `TU_DONG` với giá trị `co`. Xóa biến này để tắt.
- Muốn bấm duyệt trước khi lên web: trong môi trường `web-that`, bật Required reviewers.
- Khi đóng gói, tệp CSS và JS tự được gắn mã phiên bản (`?v=...`), nên khách cũ thấy ngay giao diện mới. Không cần tự thêm mã vào HTML.
- Đừng sửa tệp trực tiếp trên hosting, lần cập nhật sau có thể ghi đè. Thêm thư mục mới cho web thì thêm tên vào `ThuMuc` trong `cong-cu/dong-goi.ps1`.

## Google Search

- Địa chỉ trang không có đuôi `.html` (`/tin-tuc`, `/tin-ten-bai`). Đừng đổi tên thư mục bài viết sau khi đã đăng, vì Google sẽ coi là trang mới.
- `sitemap.xml` và danh sách bài trong `tin-tuc.html` do `tao-bai-viet.cmd` tạo ra. `robots.txt`, `404.html`, `_headers`, `.htaccess` sửa tay.
- Chỉ đăng bài về dịch vụ FPT và tin FPT Telecom. Bài chưa muốn đưa lên Google thì ghi `Google: ẩn` trong `noi-dung.txt`: khách vẫn đọc được, nhưng bài không vào sitemap.
- Dữ liệu có cấu trúc của trang chủ nằm trong phần `<head>` của `index.html`. Khi đổi giá thấp nhất hoặc số điện thoại thì sửa cả ở đó.
- Địa chỉ tạm tự chặn Google, chỉ `fptservice.vn` được đưa lên tìm kiếm.

## Kết nối bên ngoài

Khi đã dán mã Tag Manager, trang tải công cụ đo lường của Google và các công cụ đó có thể đặt cookie. Nội dung này đã ghi ở mục 5 của `chinh-sach-bao-mat.html`; thêm công cụ khác (Facebook Pixel, TikTok...) thì phải cập nhật mục đó. Khu vực khách chọn và nguồn quảng cáo được nhớ trong thẻ trình duyệt đang mở (`sessionStorage`). Lựa chọn giao diện sáng/tối được nhớ trong `localStorage`. Form gửi dữ liệu tới Web3Forms (`api.web3forms.com`) và Google Apps Script (`script.google.com`). Liên kết Zalo và nút chia sẻ Facebook chỉ mở khi khách bấm vào.

## Ảnh khi chia sẻ link

Trang chủ dùng `assets/images/chia-se-trang-chu.jpg` (1200x630, theo chương trình đến 31/01/2027). Mỗi bài viết dùng ảnh chính của bài.

## Đổi tên miền

Tránh đổi khi web đã chạy. Nếu buộc phải đổi: thay `https://fptservice.vn/` trong `index.html`, `tin-tuc.html`, `chinh-sach-bao-mat.html`, `robots.txt`, chạy lại `tao-bai-viet.cmd`, rồi chuyển hướng 301 từ tên miền cũ.
