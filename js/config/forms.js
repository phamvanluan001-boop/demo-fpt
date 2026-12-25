// Cấu hình chung cho mọi form đăng ký trên trang.
// endpoint: URL ứng dụng web của Google Apps Script, đuôi /exec (xem google-apps-script/HUONG-DAN.md).
//           Khi có URL này, form gửi vào Google Sheet và không dùng email bên dưới nữa.
// email:    khi endpoint còn trống, form gửi tới địa chỉ này qua dịch vụ FormSubmit.
//           Lần gửi đầu tiên, FormSubmit gửi thư "Activate Form" tới địa chỉ này, phải bấm xác nhận thì form mới chạy.
//           Đổi tên miền hoặc email thì có thể phải xác nhận lại.
// Để trống cả hai thì form không gửi gì đi và hiện offlineMessage cho khách.
window.SITE_FORMS = {
  endpoint: '',
  email: 'thuannguyenfpt89@gmail.com',
  offlineMessage: 'Chưa gửi được yêu cầu. Vui lòng gọi 0908 047 460 để được tư vấn.'
};

// Báo cho Google đã có khách gửi form. Không gửi tên, số điện thoại hay địa chỉ của khách.
function trackLead(payload) {
  if (payload.website) return; // ô ẩn bị điền: nhiều khả năng là bot, không tính là chuyển đổi
  window.siteTrack?.('gui_form', {
    vi_tri: payload.source || 'form-tu-van',
    goi_cuoc: payload.packageName || (payload.values?.services || payload.services || []).join(', ')
  });
}

window.sendForm = async (payload, signal) => {
  const { endpoint, email, offlineMessage } = window.SITE_FORMS;
  // Khách đồng ý bằng cách bấm nút gửi, theo ghi chú hiện ngay dưới nút ở mọi form.
  if (endpoint) {
    const saved = await fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      // Apps Script không trả lời yêu cầu preflight, nên phải gửi JSON dưới dạng text/plain.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, ads: window.siteAdSource?.() || '', consent: true }),
      signal
    });
    // Chỉ tính là chuyển đổi khi Google Sheet xác nhận đã lưu.
    saved.clone().json().then(result => { if (saved.ok && result.success === true) trackLead(payload); }).catch(() => {});
    return saved;
  }
  if (!email) throw new Error(offlineMessage);

  const v = payload.values || payload;
  const goi = payload.packageName || (v.services || []).join(', ');
  const loai = { callback_request: 'Yêu cầu gọi lại', upgrade_request: 'Nâng cấp gói đang dùng' }[payload.leadType] || 'Đăng ký tư vấn';
  const thu = {
    // Ô ẩn thường chỉ bot điền, nhưng trình duyệt cũng có thể tự điền: vẫn gửi, chỉ đánh dấu.
    _subject: `${payload.website ? '[Nghi spam] ' : ''}Khách mới: ${[v.name, v.phone, goi].filter(Boolean).join(', ')}`,
    _template: 'table',
    _captcha: 'false',
    'Họ tên': v.name,
    'Số điện thoại': v.phone,
    'Zalo': 'https://zalo.me/' + String(v.phone).replace(/\D/g, '').replace(/^84/, '0'),
    'Loại yêu cầu': loai,
    'Dịch vụ / Gói cước': goi,
    'Địa chỉ': payload.address || [v.street, v.ward, v.province].filter(Boolean).join(', '),
    'Khu vực giá': window.FTM_CONFIG?.regions?.[payload.region]?.label,
    'Trang gửi': payload.pageUrl,
    'Nguồn quảng cáo': window.siteAdSource?.()
  };
  Object.keys(thu).forEach(ten => { if (!thu[ten]) delete thu[ten]; });

  const response = await fetch('https://formsubmit.co/ajax/' + email, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(thu),
    signal
  });
  const result = await response.json().catch(() => ({}));
  // FormSubmit trả success dạng chữ "true" hoặc "false", và câu báo bằng tiếng Anh.
  if (!response.ok || String(result.success) !== 'true') {
    console.warn('FormSubmit:', response.status, result.message);
    throw new Error(offlineMessage);
  }
  trackLead(payload);
  return { ok: true, json: async () => ({ success: true, message: 'Đã nhận yêu cầu. Chúng tôi sẽ gọi lại để tư vấn.' }) };
};
