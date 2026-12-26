// Mục lục trang chính sách: mở sẵn trên máy tính, thu gọn trên điện thoại, đánh dấu mục đang đọc.
(() => {
  'use strict';
  const mucLuc = document.querySelector('.muc-luc');
  if (!mucLuc) return;
  const rong = matchMedia('(min-width: 960px)');
  const xep = () => { mucLuc.open = rong.matches; };
  xep();
  rong.addEventListener('change', xep);

  const lienKet = [...mucLuc.querySelectorAll('a')];
  const tieuDe = lienKet.map(a => document.getElementById(a.hash.slice(1)));
  mucLuc.addEventListener('click', event => {
    if (event.target.closest('a') && !rong.matches) mucLuc.open = false;
  });

  let cho = 0;
  function danhDau() {
    cho = 0;
    const cuoi = innerHeight + scrollY >= document.querySelector('.chinh-sach').offsetTop + document.querySelector('.chinh-sach').offsetHeight;
    let chon = cuoi ? tieuDe.length - 1 : -1;
    if (!cuoi) tieuDe.forEach((h, i) => { if (h.getBoundingClientRect().top < 140) chon = i; });
    lienKet.forEach((a, i) => { if (i === chon) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', () => { cho ||= requestAnimationFrame(danhDau); }, { passive: true });
  danhDau();
})();
