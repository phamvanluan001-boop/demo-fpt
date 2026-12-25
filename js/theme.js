/* Chế độ sáng/tối. Tải trước khi trang hiện để không bị nháy màu.
   Chưa chọn thì theo cài đặt của máy; bấm nút ở đầu trang thì nhớ lựa chọn trên trình duyệt này. */
(function () {
  const goc = document.documentElement;
  const mayToi = matchMedia('(prefers-color-scheme: dark)');

  function daChon() {
    try {
      const luu = localStorage.getItem('che-do-mau');
      return luu === 'toi' || luu === 'sang' ? luu : null;
    } catch (_) {
      return null;
    }
  }

  function apDung(mau) {
    goc.dataset.mau = mau;
    document.querySelectorAll('[data-doi-mau]').forEach((nut) => {
      nut.setAttribute('aria-pressed', String(mau === 'toi'));
      nut.title = mau === 'toi' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
    });
  }

  const theoMay = () => apDung(daChon() || (mayToi.matches ? 'toi' : 'sang'));
  theoMay();
  mayToi.addEventListener('change', theoMay);
  addEventListener('storage', (e) => { if (e.key === 'che-do-mau') theoMay(); });
  document.addEventListener('DOMContentLoaded', theoMay);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-doi-mau]')) return;
    const mau = goc.dataset.mau === 'toi' ? 'sang' : 'toi';
    try { localStorage.setItem('che-do-mau', mau); } catch (_) { /* vẫn đổi màu, chỉ không nhớ */ }
    apDung(mau);
  });
})();
