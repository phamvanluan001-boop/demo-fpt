// Thanh điều hướng dưới cùng (điện thoại). Việc cuộn, mở tab và xác định mục đang xem
// do js/components/navigation.js làm; thanh này chỉ chuyển lượt bấm và hiện lại trạng thái.
(() => {
  'use strict';
  const bar = document.querySelector('.bottom-nav');
  const hub = document.querySelector('.fpt-hub-anchor');
  if (!bar || !hub) return;
  const source = link => hub.querySelector(`.fpt-hub-anchor__link[href="${link.getAttribute('href')}"]`);

  bar.addEventListener('click', event => {
    const link = event.target.closest('a');
    const target = link && source(link);
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    target.click();
  });

  function sync() {
    bar.querySelectorAll('a').forEach(link => {
      if (source(link)?.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  new MutationObserver(sync).observe(hub, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });

  // Thanh gốc bị ẩn trên điện thoại nên bộ nạp không tự khởi động nó.
  const mobile = matchMedia('(max-width: 849px)');
  function start() {
    if (mobile.matches) window.FTMAssets?.load('navigation').then(() => window.FTMNavigationInit(hub)).catch(() => {});
  }
  mobile.addEventListener('change', start);
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
