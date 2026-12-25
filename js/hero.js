// Tách banner đầu trang thành nền và bốn ô nhỏ để từng ô phóng to riêng khi rê chuột (style ở css/hero.css).
(() => {
  'use strict';
  const banner = document.querySelector('.hero-tach');
  const anh = banner?.querySelector('img');
  if (!anh || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  // Dùng đúng file ảnh trình duyệt đã chọn, nên không phải tải thêm ảnh.
  const ganAnh = () => {
    if (anh.currentSrc) banner.style.setProperty('--anh-hero', 'url("' + anh.currentSrc + '")');
  };

  ['ve', 'modem', 'camera', 'chon'].forEach(ten => {
    const o = document.createElement('span');
    o.className = 'hero-o hero-o--' + ten;
    o.setAttribute('aria-hidden', 'true');
    o.append(document.createElement('i'));
    banner.append(o);
  });
  anh.addEventListener('load', ganAnh);
  if (anh.complete) ganAnh();
})();
