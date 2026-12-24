// Popup ưu đãi tự mở sau khi tải trang. Liên kết #dang-ky (popup, banner) mở form đăng ký.
(() => {
  'use strict';
  const OPEN_DELAY = 1200; // mili giây
  const promo = document.getElementById('promo');
  const page = document.documentElement;
  let overflow = '';

  function open() {
    // Không chen ngang khi khách đã mở form khác hoặc đang nhập.
    if (promo.open || document.querySelector('dialog[open]') || document.activeElement?.matches('input, select, textarea')) return;
    overflow = page.style.overflow;
    page.style.overflow = 'hidden';
    promo.showModal(); promo.focus();
  }

  // Dùng capture để chạy trước script khác. Nếu chưa sẵn sàng thì liên kết đưa tới form cuối trang như bình thường.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="#dang-ky"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || !window.FTMContact) return;
    const source = promo?.open ? 'promo' : 'banner';
    event.preventDefault();
    event.stopPropagation();
    if (promo?.open) {
      promo.close();
      page.style.overflow = overflow;
    }
    window.FTMContact.open({ trigger: link, source });
  }, true);

  if (!promo || typeof promo.showModal !== 'function') return;
  promo.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) page.style.overflow = overflow; });
  promo.addEventListener('click', event => {
    if (event.target === promo || event.target.closest('.promo__close')) {
      promo.close();
    }
  });

  // Khách đến từ liên kết chỉ thẳng một mục (./#dang-ky, ./#combo) thì không che mục đó.
  if (location.hash) return;
  const start = () => setTimeout(open, OPEN_DELAY);
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
