// Popup đăng ký dùng chung cho mọi nút đăng ký trên trang (style ở css/components/registration.css).
(() => {
  'use strict';
  // Các lựa chọn ở ô "Sản phẩm cần tư vấn". Mở từ thẻ gói cước thì có thêm đúng gói đó.
  const PRODUCTS = ['Wifi Tốc Độ Cao', 'Truyền Hình FPT Play V.Vip', 'Chương trình Khuyến Mãi Tháng 12'];
  const page = document.documentElement;
  let active = null;
  let dismiss = null;
  let sequence = 0;

  const TEMPLATE = `
    <button type="button" class="ftm-reg-close" aria-label="Đóng form">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>
    </button>
    <h2></h2>
    <p class="ftm-reg-quote" aria-live="polite" hidden></p>
    <form>
      <div class="ftm-reg-row">
        <label class="ftm-reg-field"><span>Họ tên <i aria-hidden="true">*</i></span>
          <input name="name" type="text" autocomplete="name" maxlength="120" placeholder="Nguyễn Văn A" required></label>
        <label class="ftm-reg-field"><span>Số điện thoại <i aria-hidden="true">*</i></span>
          <input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="Nhập số điện thoại" required></label>
      </div>
      <label class="ftm-reg-field"><span>Tỉnh/ Thành Phố <i aria-hidden="true">*</i></span>
        <select name="province" required></select></label>
      <label class="ftm-reg-field"><span>Sản phẩm cần tư vấn <i aria-hidden="true">*</i></span>
        <select name="product" required></select></label>
      <input name="website" class="ftm-reg-honeypot" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button type="submit" class="ftm-reg-submit"></button>
      <p class="ftm-reg-status" role="status" hidden></p>
      <p class="ftm-reg-consent">Bằng việc ấn vào <span></span>, bạn đã đồng ý để nhân viên kinh doanh FPT Telecom liên hệ tư vấn sản phẩm dịch vụ phù hợp với nhu cầu. Chi tiết xin xem tại <a href="chinh-sach-bao-mat" target="_blank" rel="noopener">Chính sách bảo mật</a>.</p>
    </form>`;

  function syncViewport() {
    const view = window.visualViewport;
    if (!active || !view) return;
    active.style.setProperty('--ftm-view-height', view.height + 'px');
    active.style.setProperty('--ftm-view-bottom', Math.max(0, innerHeight - view.height - view.offsetTop) + 'px');
  }

  function close() { dismiss?.(); }

  // item, quote: gói cước được bấm và hàm lấy giá của gói theo khu vực. note: cách trả cước và thiết bị khách chọn ở bảng tính.
  function open({ trigger, source = 'home', callback = false, upgrade = false, item = null, quote = null, note = '' } = {}) {
    close();
    const dialog = document.createElement('dialog');
    const titleId = 'ftm-registration-' + (++sequence);
    dialog.className = 'ftm-registration';
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.innerHTML = TEMPLATE;
    const $ = selector => dialog.querySelector(selector);
    const form = $('form'), { name, phone, province, product, website } = form.elements;
    const title = $('h2'), quoteLine = $('.ftm-reg-quote'), submit = $('.ftm-reg-submit'), status = $('.ftm-reg-status');
    const action = upgrade ? 'Yêu cầu nâng cấp' : callback ? 'Yêu cầu gọi lại' : 'Đăng ký ngay';
    title.id = titleId;
    title.textContent = item ? 'Đăng ký ' + item.packageName : upgrade ? 'Nâng cấp gói FPT đang dùng' : 'Bạn cần hỗ trợ tư vấn sản phẩm dịch vụ';
    submit.textContent = $('.ftm-reg-consent span').textContent = action;

    const region = window.FTMRegion, regions = window.FTM_CONFIG.regions;
    province.append(new Option('Chọn tỉnh/thành phố', ''), ...region.provinceOptions());
    province.value = regions[region.selected]?.province ? region.selected : '';
    product.append(new Option('Chọn sản phẩm, dịch vụ', ''));
    if (item) product.append(new Option(item.packageName, 'package', true, true));
    product.append(...PRODUCTS.map(text => new Option(text, text)));

    function showQuote() {
      quoteLine.hidden = !item || product.value !== 'package';
      if (quoteLine.hidden) return;
      const data = quote(province.value || region.selected);
      if (data.unavailable) { quoteLine.textContent = 'Gói này chưa bán tại ' + data.regionLabel + '. FPT sẽ tư vấn gói phù hợp.'; return; }
      const price = document.createElement('strong');
      price.textContent = data.price;
      quoteLine.replaceChildren(price, data.priceSuffix + (data.kind !== 'package' ? '' : ' · ' + (data.priceMode === 'single' ? 'Giá toàn quốc' : data.regionLabel)));
      if (note) {
        const line = document.createElement('span');
        line.className = 'ftm-reg-note';
        line.textContent = 'Bạn đang chọn: ' + note;
        quoteLine.append(line);
      }
    }
    province.addEventListener('change', showQuote);
    product.addEventListener('change', showQuote);
    showQuote();

    function message(text) { status.textContent = text; status.hidden = !text; }
    phone.addEventListener('input', () => phone.setCustomValidity(''));

    let pending = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending) return;
      const digits = phone.value.replace(/\D/g, '').replace(/^84/, '0');
      if (!/^0\d{9}$/.test(digits)) {
        phone.setCustomValidity('Vui lòng nhập số điện thoại Việt Nam hợp lệ.');
        phone.reportValidity();
        return;
      }
      const known = region.address, place = regions[province.value];
      const ward = known?.provinceCode === place.province ? known.wardName : '';
      const payload = {
        name: name.value.trim(), phone: phone.value.trim(),
        address: [ward, place.label].filter(Boolean).join(', '),
        region: province.value, website: website.value, pageUrl: location.href, source,
        ...(product.value === 'package'
          ? { product: item.packageId, packageName: item.packageName + (note && ` (${note})`) }
          : { leadType: upgrade ? 'upgrade_request' : callback ? 'callback_request' : 'quick_register', services: [product.value] })
      };
      pending = submit.disabled = true;
      submit.textContent = 'Đang gửi…';
      message('');
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await window.sendForm(payload, controller.signal), result = await response.json();
        if (!response.ok || result.success !== true) throw new Error(result.message || 'Chưa gửi được yêu cầu.');
        const done = document.createElement('p');
        done.className = 'ftm-reg-success';
        done.tabIndex = -1;
        done.setAttribute('role', 'status');
        done.textContent = '✓ ' + (result.message || 'Đã nhận yêu cầu. Chúng tôi sẽ liên hệ tư vấn.');
        form.replaceWith(done);
        done.focus({ preventScroll: true });
      } catch (error) {
        message(error.name === 'AbortError' ? 'Chưa xác nhận được kết quả. Vui lòng chờ một phút hoặc liên hệ hotline.' : error.message);
        submit.disabled = false;
        submit.textContent = action;
      } finally {
        clearTimeout(timer);
        pending = false;
      }
    });

    const overflow = page.style.overflow;
    // Chỉ đóng khi cả lúc nhấn và lúc thả đều ở ngoài hộp, để bôi đen chữ không làm mất form.
    let pressedOutside = false;
    const outside = event => {
      const box = dialog.getBoundingClientRect();
      return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
    };
    dialog.addEventListener('pointerdown', event => { pressedOutside = outside(event); });
    dialog.addEventListener('click', event => { if (pressedOutside && outside(event)) close(); });
    $('.ftm-reg-close').addEventListener('click', close);
    // Dọn ngay khi đóng, không chờ sự kiện "close" (đến trễ), để mở lại nhanh không làm trang bị khóa cuộn.
    dismiss = () => {
      if (active !== dialog) return;
      active = dismiss = null;
      dialog.close();
      page.style.overflow = overflow;
      dialog.remove();
      window.FTMAddressPicker.cleanup();
      if (trigger?.isConnected && !document.querySelector('dialog[open]')) trigger.focus({ preventScroll: true });
    };
    dialog.addEventListener('close', () => { if (active === dialog) close(); }); // phím Esc

    document.body.append(dialog);
    window.FTMAddressPicker.mount(province, 'Chọn tỉnh/thành phố');
    window.FTMAddressPicker.mount(product, 'Chọn sản phẩm, dịch vụ', { search: false });
    active = dialog;
    page.style.overflow = 'hidden';
    dialog.showModal();
    window.siteTrack?.('mo_form', { vi_tri: source, goi_cuoc: item ? item.packageName : '' });
    syncViewport();
    // Trên điện thoại không đặt sẵn con trỏ, tránh bật bàn phím ngay.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) name.focus({ preventScroll: true });
    else { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }

  window.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('scroll', syncViewport);
  window.FTMRegistration = { open, close };
})();
