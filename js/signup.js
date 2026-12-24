// Khối đăng ký dưới banner: hiện giá "chỉ từ" theo khu vực, lấy từ bảng giá có sẵn trong trang.
(() => {
  'use strict';
  const SERVICE = 'Internet cá nhân, gia đình'; // nhóm gói dùng để tính giá thấp nhất
  const outputs = document.querySelectorAll('.fpt-dk [data-hien-gia]');
  if (!outputs.length) return;

  let packages;
  function load() {
    const found = new Map();
    document.querySelectorAll('script[data-ftm-products]').forEach(script => {
      try {
        Object.entries(JSON.parse(script.textContent)).forEach(([id, item]) => {
          if (item.kind === 'package' && item.service === SERVICE) found.set(id, item);
        });
      } catch (_) { /* bỏ qua khối dữ liệu hỏng */ }
    });
    return [...found.values()];
  }

  function show(region) {
    region = window.FTMRegion?.priceKey(region) || region;
    packages ||= load();
    // Cùng cách tính với bảng giá: khu vực không có giá riêng thì dùng giá toàn quốc.
    const amounts = packages.map(({ prices = {}, priceMode }) =>
      Number(prices[priceMode === 'single' ? 'toan-quoc' : region]) || Number(prices['toan-quoc']) || 0
    ).filter(amount => amount > 0);
    if (!amounts.length) return;
    const text = Math.min(...amounts) / 1000 + 'k';
    outputs.forEach(output => { output.textContent = text; });
  }

  document.addEventListener('fptLocationChanged', event => show(event.detail.location));
  document.addEventListener('fptAddressChosen', () => show(window.FTMRegion.selected));
  show(window.FTMRegion?.selected || 'toan-quoc');
})();
