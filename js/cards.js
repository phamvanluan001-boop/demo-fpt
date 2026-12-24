// Nút mũi tên lướt hàng thẻ sản phẩm. Chỉ hiện trên máy dùng chuột (xem css/cards.css).
(() => {
  'use strict';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function arrow(track, direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.className = 'the-mui-ten the-mui-ten--' + (direction < 0 ? 'truoc' : 'sau');
    button.setAttribute('aria-label', direction < 0 ? 'Xem gói trước' : 'Xem gói tiếp theo');
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'
      + (direction < 0 ? 'M13.5 5L7.5 11L13.5 17' : 'M8.5 5L14.5 11L8.5 17') + '"/></svg>';
    button.addEventListener('click', () => {
      const step = track.firstElementChild.offsetWidth + parseFloat(getComputedStyle(track).columnGap);
      track.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    return button;
  }

  document.querySelectorAll('.ftm-group > .ftm-carousel').forEach(track => {
    const previous = arrow(track, -1);
    const next = arrow(track, 1);
    track.before(previous);
    track.after(next);
    const update = () => {
      previous.hidden = track.scrollLeft < 8;
      // Đo theo thẻ cuối, vì scrollWidth có thể tính cả ô chú thích đang ẩn.
      next.hidden = track.lastElementChild.getBoundingClientRect().right < track.getBoundingClientRect().right + 8;
    };
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
  });
})();
