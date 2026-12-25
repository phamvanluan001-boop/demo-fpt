/* Quầng sáng đi theo con trỏ trên các thẻ. File này chỉ ghi vị trí chuột vào thẻ (--x, --y),
   màu và độ sáng nằm ở css/effects.css. Không chạy trên màn hình cảm ứng hoặc khi máy bật giảm chuyển động. */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;

  const THE = '.ftm-card.ftm-layout-banner, .fpt-ud .the a, a.tin-tuc__the';
  let khung = 0;
  let chuot;

  const ghiViTri = () => {
    khung = 0;
    const the = chuot.target.closest?.(THE);
    if (!the) return;
    const o = the.getBoundingClientRect();
    the.style.setProperty('--x', `${((chuot.clientX - o.left) / o.width * 100).toFixed(1)}%`);
    the.style.setProperty('--y', `${((chuot.clientY - o.top) / o.height * 100).toFixed(1)}%`);
  };

  addEventListener('pointermove', (e) => {
    chuot = e;
    khung ||= requestAnimationFrame(ghiViTri);
  }, { passive: true });
})();
