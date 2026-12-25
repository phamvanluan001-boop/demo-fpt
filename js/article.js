// Bài viết "Gói cước WiFi FPT" ở trang chủ (giao diện ở css/article.css).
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

  /* ---------- Tính thử số tiền lúc bàn giao ----------
     Trả sau: chỉ đóng phí hòa mạng, cước trả theo kỳ sau khi dùng. Trả trước: đóng thêm cước cả kỳ. */
  const nhom = timHet('tbody', bang), mayTinh = tim('.bv-tinh');
  const o = ten => tim(`[data-bv="${ten}"]`, mayTinh);
  const mucTinh = ten => Number(mayTinh.dataset[ten]);
  const goiSan = timHet('[name="bv-goi"]', mayTinh), goiKhac = o('goi-khac'), hop = o('hop');
  let soBoPhat = 0;

  // "Gói khác": các gói gia đình chưa có ô riêng. Gói doanh nghiệp tính theo hợp đồng nên không đưa vào.
  nhom.filter(than => than.dataset.nhom !== 'Doanh nghiệp').forEach(than => {
    const cum = document.createElement('optgroup');
    cum.label = than.dataset.nhom;
    cum.append(...timHet('[data-ftm-product-id]', than).map(hang => hang.dataset.ftmProductId)
      .filter(id => !goiSan.some(nut => nut.value === id)).map(id => new Option(GOI[id].packageName, id)));
    if (cum.childElementCount) goiKhac.append(cum);
  });

  const goiDangChon = () => goiKhac.value || goiSan.find(nut => nut.checked).value;
  const thangTraTruoc = () => Number(tim('[name="bv-tra"]:checked', mayTinh).value);
  // Gửi kèm khi khách bấm "Nhận báo giá", để nhân viên biết khách đang quan tâm cách trả nào.
  const luaChon = () => [
    thangTraTruoc() ? `trả trước ${thangTraTruoc()} tháng` : 'trả sau',
    soBoPhat && `${soBoPhat} bộ phát WiFi 6`,
    hop.checked && 'FPT Play Box 650'
  ].filter(Boolean).join(', ');

  function tinhTien() {
    // Gói vừa chọn chưa bán ở khu vực mới thì quay về Internet Sky.
    if (!gia(goiDangChon())) { goiKhac.value = ''; goiSan.find(nut => nut.value === '11126').checked = true; }
    const id = goiDangChon(), ten = GOI[id].packageName, cuoc = gia(id), thang = thangTraTruoc(), phi = mucTinh('phiHoaMang');
    const speedX = ten.includes('SpeedX'), tu = speedX ? 'từ ' : '';
    const giam = ten.startsWith('Combo') && Date.now() < Date.parse(mayTinh.dataset.giamDen + 'T23:59:59+07:00') ? mucTinh('giam') : 0;
    const dong = soThang => tu + tien(cuoc * soThang + phi + soBoPhat * mucTinh('boPhat'));

    o('ten-khac').textContent = goiKhac.value ? ten : 'Gói khác';
    o('gia-khac').textContent = goiKhac.value ? tien(cuoc) : 'Chọn gói';
    timHet('[data-bv-tra]', mayTinh).forEach(el => { el.textContent = dong(Number(el.dataset.bvTra)); });
    o('ten').textContent = `${ten}, ${thang ? `trả trước ${thang} tháng` : 'trả sau'}`;
    o('nhan-cuoc').textContent = thang ? `Cước ${thang} tháng` : 'Cước tháng đầu';
    o('cuoc').textContent = thang ? tien(cuoc * thang) : 'Chưa phải đóng';
    o('hoa-mang').textContent = tu + tien(phi);
    o('bo-phat').parentElement.hidden = !soBoPhat;
    o('nhan-bo-phat').textContent = `${soBoPhat} bộ phát WiFi 6`;
    o('bo-phat').textContent = tien(soBoPhat * mucTinh('boPhat'));
    o('gia-hop').parentElement.hidden = !hop.checked;
    o('tong').textContent = dong(thang);

    o('sau').textContent = !thang ? `Cước ${tien(cuoc)} mỗi tháng, trả theo kỳ sau khi đã dùng.` + (giam ? ` Chọn ưu đãi giảm ${giam}% thì 3 tháng đầu còn ${tien(cuoc * (100 - giam) / 100)} mỗi tháng.` : '')
      : `Đã gồm cước ${thang} tháng đầu. Từ tháng thứ ${thang + 1}, cước ${tien(cuoc)} mỗi tháng.`;
    const luuY = [
      thang && 'Trả trước tùy khu vực, có nơi không áp dụng.',
      thang >= 6 && 'Có thể được áp dụng tặng camera hoặc tháng cước, nhân viên sẽ báo chi tiết.',
      thang && giam && `Chưa trừ ưu đãi giảm ${giam}% của combo, nhân viên xác nhận có dùng cùng lúc được không.`,
      speedX && 'Gói SpeedX có nơi thu phí hòa mạng cao hơn mức này.',
      hop.checked && (ten.startsWith('Combo') ? 'Combo có thể đã kèm đầu thu, bạn hỏi trước khi mua thêm.' : 'Tổng trên chưa gồm tiền FPT Play Box 650.')
    ].filter(Boolean);
    o('luu-y').hidden = !luuY.length;
    o('luu-y').textContent = luuY.join(' ');
    tim('[data-bv-goi]', mayTinh).dataset.bvGoi = id;
  }
  mayTinh.addEventListener('change', event => {
    if (event.target === goiKhac) goiSan.forEach(nut => { nut.checked = false; });
    else if (goiSan.includes(event.target)) goiKhac.value = '';
    tinhTien();
  });
  mayTinh.addEventListener('click', event => {
    const nut = event.target.closest('[data-bv-dem]');
    if (!nut) return;
    soBoPhat = Math.min(5, Math.max(0, soBoPhat + Number(nut.dataset.bvDem)));
    o('so-bo-phat').textContent = soBoPhat;
    tim('[data-bv-dem="-1"]', mayTinh).disabled = !soBoPhat;
    tim('[data-bv-dem="1"]', mayTinh).disabled = soBoPhat === 5;
    tinhTien();
  });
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
    [...goiKhac.options].slice(1).forEach(dongChon => {
      const cuoc = gia(dongChon.value);
      dongChon.textContent = `${GOI[dongChon.value].packageName}: ${cuoc ? tien(cuoc) : 'chưa bán'}`;
      dongChon.disabled = !cuoc;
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
      trigger: nut, source: 'bai-viet', note: mayTinh.contains(nut) ? luaChon() : '',
      item: window.FTMCatalog.data(hang), quote: noi => window.FTMCatalog.data(hang, noi)
    });
    if (window.FTMCatalog) mo(); else window.FTMAssets.load('catalog').then(mo);
  });

  /* ---------- Bảng giá đầy đủ: xem từng nhóm ---------- */
  const loc = tim('.bv-loc');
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
