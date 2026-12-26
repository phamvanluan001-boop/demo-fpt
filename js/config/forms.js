// Cấu hình chung cho mọi form đăng ký trên trang.
// web3formsKey: Access Key của Web3Forms. Email nhận khách do key này quyết định, không nằm trong code.
//               Key này được phép để công khai trong mã trang.
// endpoint:     không bắt buộc. URL Google Apps Script đuôi /exec (xem google-apps-script/HUONG-DAN.md).
//               Có URL này thì form gửi cùng lúc tới Web3Forms và Google Sheet, một bên nhận được là thành công.
// tachTungO:    false: gộp thông tin khách vào một ô tiếng Việt có dấu. true: tách từng ô, nhãn không dấu.
window.SITE_FORMS = {
  web3formsKey: '2945fb72-7c60-438d-94f4-d796d42b32d7',
  endpoint: 'https://script.google.com/macros/s/AKfycbxnNhp5fvwu3VSfYsconiCjIlorCplc1iuVWzMD_87d8luL7kkDdWwcVbh_jn6o2tWK/exec',
  tachTungO: false,
  offlineMessage: 'Chưa gửi được yêu cầu. Vui lòng gọi 0908 047 460 để được tư vấn.'
};

(() => {
  'use strict';
  const SLOW = 8000;      // quá thời gian này chưa có trả lời thì gửi thêm lượt thứ hai, không hủy lượt đầu
  const RETRY = 1000;     // lượt đầu lỗi mạng hoặc máy chủ bận thì chờ rồi gửi lại
  const DEADLINE = 22000; // phải nhỏ hơn 25 giây đang đặt trong registration.js và form-element.js

  // Báo cho Google đã có khách gửi form. Không gửi tên, số điện thoại hay địa chỉ của khách.
  const counted = new Set();
  function trackLead(payload, customer) {
    if (payload.website) return; // ô ẩn bị điền: nhiều khả năng là bot, không tính là chuyển đổi
    const once = customer.phone + '|' + customer.goi;
    if (counted.has(once)) return; // khách bấm gửi lại cùng một yêu cầu: chỉ tính một lần
    counted.add(once);
    window.siteTrack?.('gui_form', {
      vi_tri: payload.source || 'form-tu-van',
      goi_cuoc: payload.packageName || (payload.values?.services || payload.services || []).join(', ')
    });
  }

  function readCustomer(payload) {
    const v = payload.values || payload;
    return {
      name: v.name,
      phone: String(v.phone || '').replace(/\D/g, '').replace(/^84/, '0'),
      goi: payload.packageName || (v.services || []).join(', '),
      diaChi: payload.address || [v.street, v.ward, v.province].filter(Boolean).join(', '),
      loai: payload.leadType === 'callback_request' ? 'Yêu cầu gọi lại' : 'Đăng ký tư vấn',
      email: v.email,
      loiNhan: v.message,
      khuVuc: window.FTM_CONFIG?.regions?.[payload.region]?.label,
      trang: payload.pageUrl,
      quangCao: window.siteAdSource?.()
    };
  }

  // Tên ô (bên trái) phải viết KHÔNG DẤU: Web3Forms làm vỡ chữ có dấu ở tên ô. Nội dung thì có dấu bình thường.
  function buildMail(payload, c, id) {
    const rows = [
      ['Họ tên', 'Ho ten', c.name],
      ['Số điện thoại', 'So dien thoai', c.phone],
      ['Dịch vụ', 'Dich vu', c.goi],
      ['Địa chỉ', 'Dia chi', c.diaChi],
      ['Yêu cầu', 'Yeu cau', c.loai],
      ['Email', 'Email khach', c.email],
      ['Lời nhắn', 'Loi nhan', c.loiNhan],
      ['Zalo', 'Zalo', 'https://zalo.me/' + c.phone],
      ['Khu vực giá', 'Khu vuc gia', c.khuVuc],
      ['Nguồn quảng cáo', 'Nguon quang cao', c.quangCao],
      ['Trang gửi', 'Trang gui', c.trang],
      ['Mã đơn', 'Ma don', id]
    ].filter(row => row[2]);
    const mail = {
      access_key: window.SITE_FORMS.web3formsKey,
      from_name: 'Website FPT Service',
      subject: (payload.website ? '[Nghi spam] ' : '') + 'Khách mới: ' + [c.name, c.phone, c.goi].filter(Boolean).join(', ')
    };
    if (window.SITE_FORMS.tachTungO) rows.forEach(row => { mail[row[1]] = row[2]; });
    else mail['KHACH MOI'] = rows.map(row => row[0] + ': ' + row[2]).join('\n');
    return mail;
  }

  async function post(url, type, body) {
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true, // khách đóng trang ngay sau khi bấm thì trình duyệt vẫn cố gửi nốt
      headers: { 'Content-Type': type, Accept: 'application/json' },
      body
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok && String(result.success) === 'true') return;
    const error = new Error(result.message || result.body?.message || 'HTTP ' + response.status);
    error.permanent = response.status < 500 && response.status !== 429; // sai key, hết hạn mức...: gửi lại cũng vô ích
    throw error;
  }

  // Tối đa 2 lượt. Lượt nào được nhận trước thì tính là xong.
  function send(label, attempt) {
    return new Promise((resolve, reject) => {
      let second = false, open = 0, timer;
      const go = () => {
        open++;
        attempt().then(() => { clearTimeout(timer); resolve(); }, error => {
          open--;
          console.warn('[Form]', label, error.message);
          if (error.permanent) { clearTimeout(timer); second = true; }
          else if (!second) { clearTimeout(timer); timer = setTimeout(again, RETRY); }
          if (second && !open) reject(error);
        });
      };
      const again = () => { if (!second) { second = true; go(); } };
      timer = setTimeout(again, SLOW);
      go();
    });
  }

  window.sendForm = async payload => {
    const { web3formsKey, endpoint, offlineMessage } = window.SITE_FORMS;
    const customer = readCustomer(payload);
    const id = Date.now().toString(36).toUpperCase();
    const channels = [];
    // Khách đồng ý bằng cách bấm nút gửi, theo ghi chú hiện ngay dưới nút ở mọi form.
    if (web3formsKey) {
      const body = JSON.stringify(buildMail(payload, customer, id));
      channels.push(send('Web3Forms', () => post('https://api.web3forms.com/submit', 'application/json', body)));
    }
    if (endpoint) {
      // Apps Script không trả lời yêu cầu preflight, nên phải gửi JSON dưới dạng text/plain.
      const body = JSON.stringify({ ...payload, id, ads: window.siteAdSource?.() || '', consent: true });
      channels.push(send('Google Sheet', () => post(endpoint, 'text/plain;charset=utf-8', body)));
    }
    if (!channels.length) throw new Error(offlineMessage);

    const received = Promise.any(channels);
    // Chỉ tính chuyển đổi khi có bên xác nhận đã nhận, kể cả khi xác nhận về trễ.
    received.then(() => trackLead(payload, customer), () => {});
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(reject, DEADLINE); });
    try { await Promise.race([received, late]); }
    catch (_) { throw new Error(offlineMessage); }
    finally { clearTimeout(timer); }
    return { ok: true, json: async () => ({ success: true, message: 'Đã nhận yêu cầu. Chúng tôi sẽ gọi lại để tư vấn.' }) };
  };

  // Gửi không được: hiện nút Gọi ngay và Nhắn Zalo dưới câu báo lỗi. Lượt bấm vẫn được tracking.js đếm như mọi nút khác.
  window.showFormHelp = status => {
    const box = document.createElement('span');
    box.className = 'form-help';
    [['tel:0908047460', 'Gọi ngay'], ['https://zalo.me/0908047460', 'Nhắn Zalo']].forEach(([href, text]) => {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = text;
      if (href.startsWith('http')) { link.target = '_blank'; link.rel = 'noopener'; }
      box.append(link);
    });
    status.append(box);
  };
})();
