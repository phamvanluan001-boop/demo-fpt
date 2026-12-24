// Bài viết "Lắp đặt WiFi FPT" ở trang chủ (giao diện ở css/article.css).
// Mọi giá trong bài đọc từ bảng giá ftm-group-44 theo khu vực khách đang chọn.
(() => {
  'use strict';
  const bai = document.querySelector('.bai-viet');
  const bang = document.getElementById('ftm-group-44');
  if (!bai || !bang) return;
  const tim = (chon, goc = bai) => goc.querySelector(chon);
  const timHet = (chon, goc = bai) => [...goc.querySelectorAll(chon)];
  const dong = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const danhDau = (el, dung, kieu) => dung ? el.setAttribute('aria-current', kieu) : el.removeAttribute('aria-current');
  bai.classList.add('bv-live');
  bai.classList.toggle('bv-dong', dong);

  /* ---------- Giá theo khu vực ---------- */
  const GOI = JSON.parse(tim('[data-ftm-products]', bang).textContent);
  const vung = window.FTMRegion;
  const tien = so => so.toLocaleString('vi-VN') + 'đ';
  const cot = () => vung.priceKey(vung.selected);

  // Giá 0 nghĩa là gói chưa bán ở khu vực đó.
  function gia(id, noi = cot()) {
    const goi = GOI[id];
    return goi.prices[goi.priceMode === 'single' ? 'toan-quoc' : noi] ?? goi.prices['toan-quoc'];
  }
  // "11190-11126@tp-hcm-noi-thanh" thành [gói thứ nhất, gói thứ hai, khu vực]
  function tach(chuoi) {
    const [goi, noi] = chuoi.split('@');
    return [...goi.split('-'), noi];
  }
  const ghi = (chon, noiDung) => timHet(chon).forEach(el => { el.textContent = noiDung(el); });

  const mayTinh = tim('.bv-tinh');
  const o = ten => tim(`[data-bv="${ten}"]`, mayTinh);
  function tinhTien() {
    const id = tim(':checked', mayTinh).value, cuoc = gia(id), phi = Number(mayTinh.dataset.phiHoaMang);
    const conUuDai = Date.now() < Date.parse(mayTinh.dataset.giamDen + 'T23:59:59+07:00');
    const giam = GOI[id].packageName.startsWith('Combo') && conUuDai ? Number(mayTinh.dataset.giam) : 0;
    const thangDau = cuoc * (100 - giam) / 100;
    o('nhan-cuoc').textContent = giam ? `Cước tháng đầu, đã giảm ${giam}%` : 'Cước tháng đầu';
    o('cuoc').textContent = tien(thangDau);
    o('hoa-mang').textContent = tien(phi);
    o('tong').textContent = tien(thangDau + phi);
    o('sau').textContent = giam
      ? `Hai tháng tiếp theo ${tien(thangDau)}, từ tháng thứ tư ${tien(cuoc)} mỗi tháng.`
      : `Từ tháng thứ hai còn ${tien(cuoc)} mỗi tháng.`;
    tim('[data-bv-goi]', mayTinh).dataset.bvGoi = id;
  }
  mayTinh.addEventListener('change', tinhTien);

  function capNhatGia() {
    const noi = cot(), toanQuoc = vung.selected === 'toan-quoc', ten = window.FTM_CONFIG.regions[vung.selected].label;
    const cap = noi.endsWith('noi-thanh') ? 'phường' : noi.endsWith('ngoai-thanh') ? 'xã' : ''; // chỉ Hà Nội, TP.HCM
    ghi('[data-gia]', el => {
      // khu vực "tinh": tỉnh, thành đang chọn nếu không phải Hà Nội, TP.HCM
      const [id, cua] = el.dataset.gia.split('@'), so = gia(id, cua === 'tinh' ? (cap ? 'toan-quoc' : noi) : cua);
      return so ? tien(so) : 'Chưa bán';
    });
    ghi('[data-gia-tu]', () => {
      const cuoc = Object.keys(GOI).filter(id => GOI[id].service === 'Internet cá nhân, gia đình').map(id => gia(id));
      return tien(Math.min(...cuoc.filter(Boolean)));
    });
    ghi('[data-so-voi]', el => {
      const [a, b] = tach(el.dataset.soVoi), chenh = gia(a) - gia(b), tenB = GOI[b].packageName.replace('Internet ', '');
      return chenh ? `${chenh > 0 ? 'hơn' : 'rẻ hơn'} ${tenB} ${tien(Math.abs(chenh))} mỗi tháng` : `bằng giá ${tenB}`;
    });
    ghi('[data-them]', el => {
      const [a, b, cua] = tach(el.dataset.them), chenh = gia(a, cua) - gia(b, cua);
      return !gia(a, cua) ? 'Chưa bán' : chenh < 0 ? 'rẻ hơn ' + tien(-chenh) : tien(chenh);
    });
    ghi('[data-con]', el => tien(gia(el.dataset.con) * (100 - mayTinh.dataset.giam) / 100));
    ghi('[data-bv-cap]', () => cap && 'giá tại ' + cap);
    ghi('[data-bv-tinh]', () => toanQuoc || cap ? 'Tỉnh, thành khác' : ten);
    ghi('[data-bv-ten-bang]', () => toanQuoc ? 'Giá tham khảo 27 gói cước toàn quốc' : `Giá 27 gói cước tại ${ten}${cap && ` (${cap})`}`);
    // Tô dòng của nơi đang chọn trong bảng so giá theo khu vực.
    timHet('#bang-gia-internet-fpt .bv-bang tbody tr').forEach(dongGia => {
      const cua = tim('[data-gia]', dongGia).dataset.gia.split('@')[1];
      danhDau(dongGia, !toanQuoc && cua === (cap ? noi : 'tinh'), 'true');
    });
    tinhTien();
  }
  ['fptLocationChanged', 'fptAddressChosen', 'ftmRegionRuleChanged'].forEach(ten => document.addEventListener(ten, capNhatGia));
  capNhatGia();
  /* ---------- Nút đăng ký: mở popup với đúng gói ---------- */
  bai.addEventListener('click', event => {
    const nut = event.target.closest('[data-bv-goi]');
    if (!nut) return;
    const hang = document.getElementById('ftm-group-44-p' + nut.dataset.bvGoi);
    const mo = () => window.FTMContact.open({
      trigger: nut, source: 'bai-viet',
      item: window.FTMCatalog.data(hang), quote: noi => window.FTMCatalog.data(hang, noi)
    });
    if (window.FTMCatalog) mo(); else window.FTMAssets.load('catalog').then(mo);
  });

  /* ---------- Bảng giá đầy đủ: xem từng nhóm ---------- */
  const nhom = timHet('tbody', bang), loc = tim('.bv-loc');
  function xemNhom(chon) {
    nhom.forEach((than, i) => { than.hidden = i !== chon; });
    timHet('button', loc).forEach((nut, i) => nut.setAttribute('aria-pressed', String(i === chon)));
  }
  nhom.forEach((than, i) => {
    const nut = document.createElement('button');
    nut.type = 'button';
    nut.textContent = than.dataset.nhom;
    nut.addEventListener('click', () => xemNhom(i));
    loc.append(nut);
  });
  xemNhom(0);

  /* ---------- Mục lục ---------- */
  const thanh = tim('.bv-thanh'), lienKet = timHet('.bv-muc-luc a');
  const muc = lienKet.map(a => document.getElementById(a.hash.slice(1)));
  const demChu = el => (el.textContent.match(/\S+/g) || []).length;
  const soChu = muc.map(el => demChu(el) - (el.contains(bang) ? demChu(bang) : 0));
  let dangDoc = -1;

  function datMuc(i) {
    if (i === dangDoc) return;
    dangDoc = i;
    lienKet.forEach((a, k) => danhDau(a, k === i, 'location'));
    const phut = Math.ceil(soChu.slice(i).reduce((tong, so) => tong + so, 0) / 220);
    tim('[data-bv-dang-doc]').textContent = lienKet[i].textContent;
    timHet('[data-bv-con-lai]').forEach(el => { el.textContent = `Còn ${phut} phút đọc`; });
  }
  function dongMucLuc() { thanh.setAttribute('aria-expanded', 'false'); }
  thanh.addEventListener('click', () => thanh.setAttribute('aria-expanded', String(thanh.getAttribute('aria-expanded') !== 'true')));
  document.addEventListener('click', event => { if (!event.target.closest('.bv-muc-luc')) dongMucLuc(); });
  tim('.bv-muc-luc').addEventListener('keydown', event => { if (event.key === 'Escape') { dongMucLuc(); thanh.focus(); } });

  bai.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]');
    if (!a || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // #wifi7, #dn là mục của trang: nhờ thanh danh mục cuộn tới để dừng đúng chỗ.
    const danhMuc = document.querySelector(`.fpt-hub-anchor__link[href="${a.hash}"]`);
    const dich = document.getElementById(a.hash.slice(1));
    if (!danhMuc && !dich) return;
    event.preventDefault();
    event.stopPropagation();
    dongMucLuc();
    if (danhMuc) return danhMuc.click();
    history.replaceState(history.state, '', a.hash);
    dich.scrollIntoView({ behavior: dong ? 'smooth' : 'auto' });
    dich.tabIndex = -1; // để phím Tab và trình đọc màn hình đi tiếp từ mục này
    dich.focus({ preventScroll: true });
  }, true); // bắt trước mã cuộn của Flatsome

  /* ---------- Theo vị trí cuộn ---------- */
  const canNha = tim('.bv-nha-than'), canh = timHet('.bv-nha-chu [data-canh]'), buoc = tim('.bv-buoc');
  const hinhOTren = matchMedia('(max-width: 559.98px), (max-width: 999.98px) and (min-height: 520.02px)'); // giống css/article.css
  // Trình duyệt mới tự nối chuyển động với vị trí cuộn. Trình duyệt cũ cần ghi phần đã cuộn qua vào biến --p.
  const tuTinh = dong && !(CSS.supports('animation-timeline: view()') && CSS.supports('timeline-scope: all'));
  // [khối, nơi ghi --p, vạch bắt đầu, vạch kết thúc], vạch tính theo phần chiều cao màn hình
  const tienDo = [[canNha, canNha, 0, 1], [bai, thanh, 0, 1], [buoc, buoc, .55, .55], ...muc.map((el, i) => [el, lienKet[i].parentElement, .22, .22])];

  // Phần tử cuối cùng có mép trên đã vượt qua vạch.
  const quaVach = (cacPhanTu, vach) =>
    Math.max(0, cacPhanTu.filter(el => el.getBoundingClientRect().top <= innerHeight * vach).length - 1);

  let cho = 0;
  function xemViTri() {
    cho = 0;
    const { top, bottom } = bai.getBoundingClientRect();
    // Đang đọc bài thì cất thanh danh mục sản phẩm (css/article.css).
    document.documentElement.classList.toggle('dang-doc', top < 116 && bottom > 116);
    if (top > innerHeight || bottom < 0) return;
    datMuc(quaVach(muc, .22));
    const soCanh = canh[quaVach(canh, hinhOTren.matches ? .7 : .55)].dataset.canh;
    if (dong && canNha.dataset.canh !== soCanh) canNha.dataset.canh = soCanh;
    if (tuTinh) tienDo.map(([khoi, noiGhi, dau, cuoi]) => {
      const { top, height } = khoi.getBoundingClientRect();
      return [noiGhi, (dau * innerHeight - top) / (height + (dau - cuoi) * innerHeight)];
    }).forEach(([noiGhi, phan]) => noiGhi.style.setProperty('--p', Math.min(1, Math.max(0, phan)).toFixed(4)));
  }
  const henXem = () => { cho ||= requestAnimationFrame(xemViTri); };
  addEventListener('scroll', henXem, { passive: true });
  addEventListener('resize', henXem);
  xemViTri();

  if (!dong) return;

  // Nối vạch của từng dòng mục lục với đúng mục của nó.
  bai.style.timelineScope = muc.map((_, i) => '--muc' + i).join(', ');
  muc.forEach((el, i) => {
    el.style.viewTimelineName = '--muc' + i;
    lienKet[i].parentElement.style.setProperty('--tl', '--muc' + i);
  });

  const hien = new IntersectionObserver(cacMuc => cacMuc.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    target.classList.add('da-toi');
    hien.unobserve(target);
  }), { rootMargin: '0px 0px -20% 0px' });
  timHet('[data-hien], .bv-nha-hinh').forEach(el => hien.observe(el));
})();
