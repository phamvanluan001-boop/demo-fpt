// Chuyên mục và sản phẩm ở các trang tin. Danh sách bài viết do tao-bai-viet.cmd tạo ra trong news-articles.js.
// Thêm hoặc đổi tên chuyên mục thì sửa cả thanh chuyên mục trong tin-tuc.html và cong-cu/mau-bai-viet.html.
window.FTM_NEWS = {
  categories: {
    'khuyen-mai': 'Khuyến mại',
    'vien-thong-cong-nghe': 'Viễn thông công nghệ',
    'giai-tri': 'Giải trí',
    'camera': 'Camera',
    'the-thao': 'Thể thao',
    'game': 'Game',
    'doi-song': 'Đời sống',
    'tin-fpt': 'Tin FPT',
    'khach-hang-than-thiet': 'Khách hàng thân thiết'
  },

  // Mục "Sản phẩm liên quan" và "Sản phẩm hot".
  // Giá là giá Toàn quốc; khi đổi giá trong index.html thì sửa cả ở đây.
  // related: true thì hiện ở cột "Sản phẩm liên quan".
  products: [
    { name: 'Internet Giga', image: 'internet-giga.webp', link: './#net', price: '195.000đ/tháng' },
    { name: 'Internet Sky', image: 'internet-sky.webp', link: './#net', price: '195.000đ/tháng' },
    { name: 'Combo Giga V.VIP', image: 'combo-giga-vvip-768.webp', link: './#combo', price: '220.000đ/tháng', related: true },
    { name: 'Combo Sky V.VIP', image: 'combo-sky-vvip-768.webp', link: './#combo', price: '239.000đ/tháng', related: true }
  ]
};
