// Tuyết rơi nhẹ trên mọi trang. Không cản việc bấm, cuộn hay chọn chữ.
// Tự tắt khi máy bật giảm chuyển động, tạm nghỉ khi khách chuyển sang thẻ khác.
(() => {
  'use strict';
  const BAT = true;       // hết mùa thì đổi thành false
  const NHIEU_NHAT = 90;  // số bông trên màn hình lớn; điện thoại tự ít hơn
  const TOC_DO = 1;       // 0.5: rơi chậm bằng nửa, 2: nhanh gấp đôi

  const giamChuyenDong = matchMedia('(prefers-reduced-motion: reduce)');
  if (!BAT) return;

  const khung = document.createElement('canvas');
  khung.setAttribute('aria-hidden', 'true');
  // Nằm dưới thanh điều hướng của điện thoại và các popup
  khung.style.cssText = 'position:fixed;inset:0;z-index:9980;width:100%;height:100%;pointer-events:none';
  const but = khung.getContext('2d');
  if (!but) return;

  let rong = 0, cao = 0, net = 1, bong = [], mau = [], truoc = 0, hen = 0;
  const ngau = (tu, den) => tu + Math.random() * (den - tu);

  // Vẽ sẵn hai kiểu bông: chấm mềm và bông sáu cánh.
  // Nền sáng thì viền xanh nhạt để bông trắng không bị chìm.
  function veMau() {
    const toi = document.documentElement.dataset.mau === 'toi';
    mau = [false, true].map(canh => {
      const o = document.createElement('canvas');
      o.width = o.height = 32 * net; // sát cỡ hiển thị để không bị răng cưa
      const b = o.getContext('2d');
      b.scale(net / 2, net / 2);
      b.translate(32, 32);
      if (canh) {
        const ve = (day, sac) => {
          b.lineWidth = day; b.strokeStyle = sac; b.lineCap = 'round';
          b.beginPath();
          for (let i = 0; i < 6; i++) {
            b.moveTo(0, 0); b.lineTo(0, -26);
            b.moveTo(-7, -22); b.lineTo(0, -15); b.lineTo(7, -22);
            b.rotate(Math.PI / 3);
          }
          b.stroke();
        };
        if (!toi) ve(10, '#8fb1ee');
        ve(5, '#fff');
      } else {
        const g = b.createRadialGradient(0, 0, 0, 0, 0, 30);
        g.addColorStop(0, '#fff');
        g.addColorStop(.45, toi ? 'rgba(255,255,255,.9)' : '#eef4ff');
        g.addColorStop(.75, toi ? 'rgba(255,255,255,.35)' : 'rgba(143,177,238,.75)');
        g.addColorStop(1, 'rgba(143,177,238,0)');
        b.fillStyle = g;
        b.fillRect(-32, -32, 64, 64);
      }
      return o;
    });
  }

  function taoBong(y) {
    const xa = Math.random(); // 0: ở xa, nhỏ và chậm; 1: ở gần
    const canh = xa > .7;
    return {
      canh, y, x: ngau(0, rong),
      co: canh ? ngau(11, 17) : 4 + xa * 7,
      roi: 22 + xa * 38,
      lac: ngau(8, 26), nhip: ngau(.3, .9), pha: ngau(0, 6.28),
      xoay: ngau(0, 6.28), vong: ngau(-.5, .5),
      mo: .5 + xa * .4
    };
  }

  function doKhung() {
    rong = innerWidth;
    cao = khung.clientHeight || innerHeight;
    net = Math.min(devicePixelRatio || 1, 2);
    khung.width = Math.round(rong * net);
    khung.height = Math.round(cao * net);
    but.imageSmoothingQuality = 'high';
    veMau();
    const so = Math.min(NHIEU_NHAT, Math.round(rong * cao / 13000));
    while (bong.length < so) bong.push(taoBong(ngau(0, cao)));
    bong.length = so;
  }

  function ve(luc) {
    hen = requestAnimationFrame(ve);
    const giay = Math.min((luc - truoc) / 1000, .05);
    truoc = luc;
    but.setTransform(net, 0, 0, net, 0, 0);
    but.clearRect(0, 0, rong, cao);
    bong.forEach((b, i) => {
      b.y += b.roi * TOC_DO * giay;
      b.pha += b.nhip * giay;
      b.xoay += b.vong * giay;
      if (b.y > cao + 20) b = bong[i] = taoBong(-20);
      but.globalAlpha = b.mo;
      but.setTransform(net, 0, 0, net, (b.x + Math.sin(b.pha) * b.lac) * net, b.y * net);
      if (b.canh) but.rotate(b.xoay);
      but.drawImage(mau[+b.canh], -b.co / 2, -b.co / 2, b.co, b.co);
    });
  }

  function capNhat() {
    cancelAnimationFrame(hen);
    khung.hidden = giamChuyenDong.matches;
    khung.style.display = khung.hidden ? 'none' : 'block';
    if (giamChuyenDong.matches || document.hidden) return;
    doKhung();
    truoc = performance.now();
    hen = requestAnimationFrame(ve);
  }

  document.body.append(khung);
  capNhat();
  addEventListener('resize', () => { if (!khung.hidden) doKhung(); });
  document.addEventListener('visibilitychange', capNhat);
  giamChuyenDong.addEventListener('change', capNhat);
  new MutationObserver(veMau).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mau'] });
})();
