// Cấu hình chung cho mọi form đăng ký trên trang.
// endpoint: URL ứng dụng web của Google Apps Script, đuôi /exec.
// Cách lấy: xem google-apps-script/HUONG-DAN.md.
// Để trống thì form không gửi gì đi và hiện offlineMessage cho khách.
window.SITE_FORMS = {
  endpoint: '',
  offlineMessage: 'Form chưa nhận đăng ký trực tuyến. Vui lòng gọi 0398 828 960 để được hỗ trợ.'
};

window.sendForm = (payload, signal) => {
  const { endpoint, offlineMessage } = window.SITE_FORMS;
  if (!endpoint) return Promise.reject(new Error(offlineMessage));
  return fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    // Apps Script không trả lời yêu cầu preflight, nên phải gửi JSON dưới dạng text/plain.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    // Khách đồng ý bằng cách bấm nút gửi, theo ghi chú hiện ngay dưới nút ở mọi form.
    body: JSON.stringify({ ...payload, consent: true }),
    signal
  });
};
