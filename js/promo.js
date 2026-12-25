// Popup ưu đãi tự mở khi khách đã xem một lúc, mỗi lượt ghé thăm chỉ hiện một lần.
// Không bật ngay khi vừa vào trang: Google đánh giá thấp trang đích bị popup che nội dung.
// Liên kết #dang-ky (popup, banner) mở form đăng ký.
(() => {
  'use strict';
  const OPEN_DELAY = 25000; // mili giây, tính từ lúc trang tải xong
  const OPEN_SCROLL = 0.35; // hoặc khi khách đã cuộn qua 35% trang
  const SEEN = 'uu-dai-da-hien';
  const promo = document.getElementById('promo');
  const page = document.documentElement;
  let overflow = '';

  const seen = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch (_) { return false; } };
  const markSeen = () => { try { sessionStorage.setItem(SEEN, '1'); } catch (_) { /* vẫn hiện, chỉ không nhớ */ } };

  function open() {
    // Không chen ngang khi khách đã mở form khác hoặc đang nhập.
    if (promo.open || document.querySelector('dialog[open]') || document.activeElement?.matches('input, select, textarea')) return false;
    overflow = page.style.overflow;
    page.style.overflow = 'hidden';
    promo.showModal(); promo.focus();
    markSeen();
    return true;
  }

  // Dùng capture để chạy trước script khác. Nếu chưa sẵn sàng thì liên kết đưa tới form cuối trang như bình thường.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="#dang-ky"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || !window.FTMContact) return;
    const source = promo?.open ? 'promo' : 'banner';
    event.preventDefault();
    event.stopPropagation();
    markSeen(); // khách đã mở form thì không mời lại nữa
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
  if (location.hash || seen()) return;
  function start() {
    let timer = 0;
    const stop = () => { clearTimeout(timer); removeEventListener('scroll', onScroll); };
    const attempt = () => {
      if (seen() || open()) stop();
      else { clearTimeout(timer); timer = setTimeout(attempt, OPEN_DELAY); }
    };
    function onScroll() {
      const range = page.scrollHeight - innerHeight;
      if (range > 0 && scrollY / range >= OPEN_SCROLL) { removeEventListener('scroll', onScroll); attempt(); }
    }
    timer = setTimeout(attempt, OPEN_DELAY);
    addEventListener('scroll', onScroll, { passive: true });
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
