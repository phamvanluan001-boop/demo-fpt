// Trình chiếu banner đầu trang (style ở css/hero-slider.css).
// Banner đầu tải ngay, các banner sau chỉ tải khi trang đã tải xong để không làm chậm trang.
(() => {
  'use strict';
  const GIAY = 6; // số giây mỗi banner
  const khung = document.querySelector('.hero-chieu');
  if (!khung) return;
  const banner = [...khung.querySelectorAll(':scope > .hero-banner')];
  if (banner.length < 2) return;
  const itChuyenDong = matchMedia('(prefers-reduced-motion: reduce)');
  let so = 0, hen = 0, dung = itChuyenDong.matches, tamGiu = false, daTai = false;

  const nut = document.createElement('div');
  nut.className = 'hero-chieu__nut';
  nut.setAttribute('role', 'group');
  nut.setAttribute('aria-label', 'Chọn banner');
  const cham = banner.map((b, i) => {
    const n = document.createElement('button');
    n.type = 'button';
    n.setAttribute('aria-label', `Banner ${i + 1}: ${b.dataset.ten || ''}`);
    n.addEventListener('click', () => { dung = true; hien(i); });
    nut.append(n);
    return n;
  });
  const nutDung = document.createElement('button');
  nutDung.type = 'button';
  nutDung.className = 'tam-dung';
  nutDung.addEventListener('click', () => { dung = !dung; chay(); });
  nut.append(nutDung);
  khung.append(nut);

  // Dải mờ dưới banner dùng lại chính ảnh trình duyệt đã chọn cho màn hình này
  banner.forEach(b => {
    const anh = b.querySelector('img');
    const gan = () => { if (anh.currentSrc) b.style.setProperty('--mo', `url("${anh.currentSrc}")`); };
    anh.addEventListener('load', gan);
    if (anh.complete) gan();
  });

  const moAnh = i => { banner[i].hidden = false; };

  function chay() {
    clearTimeout(hen);
    nutDung.setAttribute('aria-pressed', String(dung));
    nutDung.setAttribute('aria-label', dung ? 'Tự chuyển banner' : 'Tạm dừng chuyển banner');
    if (dung || tamGiu || !daTai || document.hidden) return;
    moAnh((so + 1) % banner.length); // tải sẵn ảnh kế tiếp
    hen = setTimeout(() => hien((so + 1) % banner.length), GIAY * 1000);
  }

  function hien(i) {
    so = (i + banner.length) % banner.length;
    moAnh(so);
    const anh = banner[so].querySelector('img');
    const doi = () => {
      banner.forEach((b, k) => {
        b.classList.toggle('dang-hien', k === so);
        b.toggleAttribute('inert', k !== so);
      });
      cham.forEach((n, k) => n.setAttribute('aria-current', String(k === so)));
      chay();
    };
    const luot = so;
    if (anh.complete) requestAnimationFrame(doi);
    else anh.decode().catch(() => {}).then(() => { if (luot === so) doi(); });
  }

  // Vuốt ngang trên điện thoại
  let x0 = null, y0 = 0, vuaVuot = false;
  khung.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  khung.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    vuaVuot = true;
    setTimeout(() => { vuaVuot = false; }, 400);
    dung = true;
    hien(so + (dx < 0 ? 1 : -1));
  }, { passive: true });
  // Vuốt xong không mở form đăng ký
  addEventListener('click', e => {
    if (vuaVuot && khung.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // Rê chuột hoặc dùng bàn phím thì dừng lại cho khách đọc
  const giu = v => () => { tamGiu = v; chay(); };
  khung.addEventListener('mouseenter', giu(true));
  khung.addEventListener('mouseleave', giu(false));
  khung.addEventListener('focusin', giu(true));
  khung.addEventListener('focusout', giu(false));
  document.addEventListener('visibilitychange', chay);

  hien(0);
  const xong = () => { daTai = true; chay(); };
  if (document.readyState === 'complete') xong(); else addEventListener('load', xong, { once: true });
})();
