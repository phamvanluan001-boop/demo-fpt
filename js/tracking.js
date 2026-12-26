// Đo lường: tải Google Tag Manager và báo khi khách gọi điện, nhắn Zalo, gửi form.
// Tên sự kiện gửi vào Tag Manager: goi_dien, nhan_zalo, gui_form. Mở hay đóng form thì không báo gì.
(() => {
  'use strict';
  const host = location.hostname;
  const local = !host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const temporary = /\.(github\.io|pages\.dev|workers\.dev|netlify\.app)$/.test(host);
  window.dataLayer = window.dataLayer || [];

  // Bản tạm không được lên Google, để không trùng với tên miền chính.
  if (temporary) {
    const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta'));
    robots.name = 'robots';
    robots.content = 'noindex';
  }

  // Nhớ quảng cáo đã đưa khách tới, để ghi kèm vào Google Sheet khi khách gửi form.
  const AD_KEY = 'nguon-quang-cao';
  const AD_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'];
  const query = new URLSearchParams(location.search);
  let adSource = AD_PARAMS.filter(name => query.get(name)).map(name => name + '=' + query.get(name)).join(' | ').slice(0, 500);
  try {
    if (adSource) sessionStorage.setItem(AD_KEY, adSource);
    else adSource = sessionStorage.getItem(AD_KEY) || '';
  } catch (_) { /* trình duyệt chặn lưu: chỉ biết nguồn ở trang đầu tiên */ }
  window.siteAdSource = () => adSource;

  // Cùng một việc lặp lại trong 1 giây (ví dụ bấm đúp) chỉ tính một lần.
  const lastSent = new Map();
  window.siteTrack = (event, details = {}) => {
    const key = event + '|' + (details.vi_tri || '');
    const now = Date.now();
    if (now - (lastSent.get(key) || 0) < 1000) return;
    lastSent.set(key, now);
    window.dataLayer.push({ event, vi_tri: '', goi_cuoc: '', ...details });
    if (local || temporary) console.info('[Đo lường]', event, details);
  };

  // Dùng capture để vẫn ghi nhận khi script khác chặn lượt bấm.
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    const place = link.closest('.ftm-cta') ? 'nut-noi' : link.closest('footer') ? 'chan-trang' : 'noi-dung';
    // Số 1800, 1900 là tổng đài, không phải khách gọi để đăng ký gói mới, nên không đếm.
    if (/^tel:(?!1[89]00)/.test(href)) window.siteTrack('goi_dien', { vi_tri: place });
    else if (/^https?:\/\/zalo\.me\//.test(href)) window.siteTrack('nhan_zalo', { vi_tri: place });
    else if (local && link.origin === location.origin && /\/[^/.]+$/.test(link.pathname) && !link.pathname.endsWith('.html')) {
      // Live Server không tự hiểu địa chỉ thiếu đuôi .html như máy chủ thật.
      link.pathname += '.html';
    }
  }, true);

  const id = String(window.SITE_TRACKING?.gtmId || '').trim();
  if (!/^GTM-[A-Z0-9]+$/.test(id) || local || temporary) return;
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  // Tag Manager nặng, nên chỉ tải khi khách chạm, cuộn, gõ phím, hoặc 3 giây sau khi trang hiện xong.
  // Lượt bấm xảy ra trước đó không mất: chúng nằm chờ trong dataLayer và được gửi khi Tag Manager tải xong.
  const signals = ['pointerdown', 'touchstart', 'keydown', 'scroll'];
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    signals.forEach(name => window.removeEventListener(name, load));
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.append(script);
  };
  signals.forEach(name => window.addEventListener(name, load, { passive: true }));
  const later = () => setTimeout(load, 3000);
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
})();
