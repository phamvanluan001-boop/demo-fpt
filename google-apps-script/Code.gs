/**
 * Nhận đăng ký từ trang web, ghi vào Google Sheet và gửi email báo.
 * Cách cài: xem HUONG-DAN.md trong cùng thư mục.
 */

var SHEET_NAME = 'Đăng ký';
var HEADERS = ['Thời gian', 'Loại yêu cầu', 'Họ tên', 'Số điện thoại', 'Dịch vụ / Gói cước', 'Địa chỉ', 'Khu vực giá', 'Đồng ý chính sách', 'Trang gửi'];
var TYPES = {
  quick_register: 'Đăng ký nhanh',
  callback_request: 'Yêu cầu gọi lại',
  upgrade_request: 'Nâng cấp gói đang dùng',
  consult: 'Đăng ký tư vấn',
  package: 'Đăng ký gói cước'
};

/** Chạy hàm này một lần sau khi dán mã, để tạo bảng và cấp quyền. */
function setup() {
  getSheet_();
  MailApp.sendEmail(recipient_(), 'Đã kết nối form đăng ký', 'Email này xác nhận bạn sẽ nhận được thông báo khi có khách đăng ký.');
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // Ô ẩn chỉ bot mới điền: trả lời như bình thường nhưng không lưu.
    if (data.website) return reply_(true);

    var lead = normalize_(data);
    if (!/^0\d{9}$/.test(lead.phone)) return reply_(false, 'Số điện thoại chưa hợp lệ.');
    if (data.consent !== true) return reply_(false, 'Vui lòng đồng ý với chính sách bảo mật.');

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      // Bỏ qua khi cùng một yêu cầu được gửi lại trong 2 phút.
      var cache = CacheService.getScriptCache();
      var key = ['lead', lead.phone, lead.type, lead.service].join('|').slice(0, 240);
      if (cache.get(key)) return reply_(true);
      getSheet_().appendRow([new Date()].concat([lead.type, lead.name, "'" + lead.phone, lead.service, lead.address, lead.region, 'Có', lead.page].map(function (value, index) {
        return index === 2 ? value : safeCell_(value);
      })));
      cache.put(key, '1', 120);
    } finally {
      lock.releaseLock();
    }

    // Dữ liệu đã nằm trong Sheet, nên lỗi gửi mail không làm khách phải gửi lại.
    try { notify_(lead); } catch (error) { console.error('Không gửi được email: ' + error); }
    return reply_(true);
  } catch (error) {
    console.error(error);
    return reply_(false, 'Chưa gửi được yêu cầu. Vui lòng gọi 0398 828 960.');
  }
}

function normalize_(data) {
  var values = data.values || {};
  var services = values.services || data.services || [];
  var type = data.packageName ? 'package' : (data.values ? 'consult' : data.leadType);
  return {
    type: TYPES[type] || 'Khác',
    name: text_(values.name || data.name, 120),
    phone: text_(values.phone || data.phone, 32).replace(/\D/g, '').replace(/^84/, '0'),
    service: text_(data.packageName || (Array.isArray(services) ? services.join(', ') : ''), 200),
    address: text_(data.address || [values.street, values.ward, values.province].filter(Boolean).join(', '), 300),
    region: text_(data.region, 60),
    page: text_(data.pageUrl, 300)
  };
}

function notify_(lead) {
  var lines = [
    'Loại yêu cầu: ' + lead.type,
    'Họ tên: ' + (lead.name || '(không có)'),
    'Số điện thoại: ' + lead.phone,
    'Dịch vụ / Gói cước: ' + (lead.service || '(không có)'),
    'Địa chỉ: ' + (lead.address || '(không có)'),
    'Khu vực giá: ' + (lead.region || '(không có)'),
    '',
    'Xem tất cả: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ];
  MailApp.sendEmail(recipient_(), lead.type + ': ' + (lead.name || lead.phone), lines.join('\n'));
}

/** Gmail của người cài. Muốn nhận ở địa chỉ khác: đặt Script Property NOTIFY_EMAIL. */
function recipient_() {
  return PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail();
}

function getSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function text_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Không để nội dung khách nhập chạy như công thức trong Sheet. */
function safeCell_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function reply_(success, message) {
  return ContentService
    .createTextOutput(JSON.stringify({ success: success, message: message || 'Đã nhận yêu cầu. Chúng tôi sẽ gọi lại để tư vấn.' }))
    .setMimeType(ContentService.MimeType.JSON);
}
