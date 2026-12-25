/**
 * Nhận đăng ký từ trang web:
 *  1. Ghi vào Google Sheet, kèm trạng thái và ngày gọi lại để theo dõi.
 *  2. Gửi email ngay khi có khách mới.
 *  3. Mỗi sáng gửi email nhắc những khách cần gọi, kể cả khách nguội.
 * Cách cài: xem HUONG-DAN.md trong cùng thư mục.
 */

var NOTIFY_EMAIL = 'thuannguyenfpt89@gmail.com'; // nhiều địa chỉ thì cách nhau bằng dấu phẩy
var REMIND_HOUR = 8;                             // giờ gửi email nhắc, theo giờ Việt Nam
var COLD_DAYS = 7;                               // số ngày không liên hệ thì tính là khách nguội
var TIME_ZONE = 'Asia/Ho_Chi_Minh';

var SHEET_NAME = 'Đăng ký';
var HEADERS = ['Thời gian', 'Trạng thái', 'Họ tên', 'Số điện thoại', 'Dịch vụ / Gói cước', 'Địa chỉ', 'Gọi lại ngày', 'Ghi chú', 'Liên hệ lần cuối', 'Loại yêu cầu', 'Khu vực giá', 'Đồng ý chính sách', 'Trang gửi', 'Nguồn quảng cáo'];
var COL = { time: 1, status: 2, name: 3, phone: 4, service: 5, address: 6, next: 7, note: 8, last: 9 };

// next: số ngày tự hẹn gọi lại khi chọn trạng thái. null: không tự hẹn. closed: ngừng nhắc.
var STATUSES = {
  'Mới': { next: null, color: '#fff1df' },
  'Chưa nghe máy': { next: 1, color: '#fde2e2' },
  'Hẹn gọi lại': { next: null, color: '#e3ecff' },
  'Đang cân nhắc': { next: 3, color: '#e3ecff' },
  'Để dịp khác': { next: 30, color: '#eeeeee' },
  'Đã chốt': { closed: true, color: '#dff5e3' },
  'Không có nhu cầu': { closed: true, color: '#eeeeee' },
  'Không liên hệ lại': { closed: true, color: '#eeeeee' }
};

var TYPES = {
  quick_register: 'Đăng ký nhanh',
  callback_request: 'Yêu cầu gọi lại',
  upgrade_request: 'Nâng cấp gói đang dùng',
  consult: 'Đăng ký tư vấn',
  package: 'Đăng ký gói cước'
};

/** Chạy hàm này một lần sau khi dán mã: tạo bảng, đặt lịch nhắc và cấp quyền. */
function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone(TIME_ZONE);
  formatSheet_(getSheet_());

  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'remindDaily') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('remindDaily').timeBased().everyDays(1).atHour(REMIND_HOUR).inTimezone(TIME_ZONE).create();

  MailApp.sendEmail(NOTIFY_EMAIL, 'Đã kết nối form đăng ký',
    'Từ giờ, mỗi khi có khách đăng ký trên trang web, bạn sẽ nhận email tại địa chỉ này.\n' +
    'Khoảng ' + REMIND_HOUR + ' giờ sáng mỗi ngày, bạn nhận thêm danh sách khách cần gọi, nếu có.\n\nBảng khách hàng: ' + book.getUrl());
}

/** Mở URL /exec trên trình duyệt để xem ứng dụng đã chạy chưa. */
function doGet() {
  return ContentService.createTextOutput('Form đăng ký đang hoạt động.');
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    var lead = normalize_(data);
    // Ô ẩn thường chỉ bot mới điền, nhưng trình duyệt của khách cũng có thể tự điền. Vẫn lưu để không mất khách, chỉ không gửi email ngay.
    var suspect = Boolean(data.website);
    if (!/^0\d{9}$/.test(lead.phone)) return reply_(false, 'Số điện thoại chưa hợp lệ.');
    if (data.consent !== true) return reply_(false, 'Vui lòng đồng ý với chính sách bảo mật.');

    var sheet, row;
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      // Bỏ qua khi cùng một yêu cầu được gửi lại trong 2 phút.
      var cache = CacheService.getScriptCache();
      var key = ['lead', lead.phone, lead.type, lead.service].join('|').slice(0, 240);
      if (cache.get(key)) return reply_(true);

      sheet = getSheet_();
      lead.before = countPhone_(sheet, lead.phone);
      sheet.appendRow([
        new Date(), 'Mới', safeCell_(lead.name), "'" + lead.phone, safeCell_(lead.service), safeCell_(lead.address),
        '', [lead.before ? 'Khách đã gửi ' + lead.before + ' lần trước đó' : '', suspect ? 'Nghi spam' : ''].filter(Boolean).join('. '), '',
        lead.type, safeCell_(lead.region), 'Có', safeCell_(lead.page), safeCell_(lead.ads)
      ]);
      row = sheet.getLastRow();
      SpreadsheetApp.flush();
      cache.put(key, '1', 120);
    } finally {
      lock.releaseLock();
    }

    if (suspect) return reply_(true);

    // Dữ liệu đã nằm trong Sheet, nên lỗi gửi mail không làm khách phải gửi lại.
    try {
      notify_(lead);
    } catch (error) {
      console.error('Không gửi được email: ' + error);
      try {
        var note = sheet.getRange(row, COL.note);
        note.setValue([note.getValue(), 'Chưa gửi được email báo'].filter(Boolean).join('. '));
      } catch (ignored) {}
    }
    return reply_(true);
  } catch (error) {
    console.error(error);
    return reply_(false, 'Chưa gửi được yêu cầu. Vui lòng gọi 0908 047 460.');
  }
}

/** Tự chạy khi sửa bảng: đổi trạng thái thì ghi ngày liên hệ và hẹn ngày gọi lại. */
function onEdit(e) {
  var range = e.range, sheet = range.getSheet();
  if (sheet.getName() !== SHEET_NAME) return;
  if (range.getColumn() > COL.status || range.getLastColumn() < COL.status) return;

  var today = startOfDay_(new Date());
  for (var row = Math.max(2, range.getRow()); row <= range.getLastRow(); row++) {
    var status = STATUSES[sheet.getRange(row, COL.status).getValue()];
    if (!status || !sheet.getRange(row, COL.phone).getValue()) continue;
    var next = sheet.getRange(row, COL.next);
    if (status !== STATUSES['Mới']) sheet.getRange(row, COL.last).setValue(new Date());
    if (status.closed) {
      next.clearContent();
    } else if (status.next) {
      var current = next.getValue();
      // Giữ ngày đã hẹn tay nếu còn ở phía trước.
      if (!(current instanceof Date) || current <= today) next.setValue(addDays_(today, status.next));
    }
  }
}

/** Chạy mỗi sáng theo lịch do setup tạo. Không có ai cần gọi thì không gửi email. */
function remindDaily() {
  var sheet = getSheet_();
  if (sheet.getLastRow() < 2) return;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues();
  var groups = pickDue_(rows, new Date());
  var total = groups.fresh.length + groups.due.length + groups.cold.length;
  if (!total) return;

  var url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var html = section_('Khách mới chưa gọi', groups.fresh) +
    section_('Đến ngày gọi lại', groups.due) +
    section_('Khách nguội, trên ' + COLD_DAYS + ' ngày chưa liên hệ', groups.cold) +
    '<p><a href="' + html_(url) + '">Mở bảng khách hàng</a></p>';
  MailApp.sendEmail(NOTIFY_EMAIL, 'Hôm nay có ' + total + ' khách cần gọi', 'Mở bảng khách hàng: ' + url, { htmlBody: html });
}

/** Mỗi khách chỉ nằm trong một nhóm. */
function pickDue_(rows, now) {
  var groups = { fresh: [], due: [], cold: [] };
  var today = startOfDay_(now), tomorrow = addDays_(today, 1), coldBefore = addDays_(today, 1 - COLD_DAYS);
  rows.forEach(function (row) {
    var status = row[COL.status - 1], rule = STATUSES[status];
    if (!row[COL.phone - 1] || (rule && rule.closed)) return;
    var next = row[COL.next - 1], last = row[COL.last - 1] || row[COL.time - 1];
    if (next instanceof Date) {
      if (next < tomorrow) groups.due.push(row);
    } else if (!status || status === 'Mới') {
      groups.fresh.push(row);
    } else if (last instanceof Date && last < coldBefore) {
      groups.cold.push(row);
    }
  });
  return groups;
}

function section_(title, rows) {
  if (!rows.length) return '';
  return '<h3>' + title + ' (' + rows.length + ')</h3><ul>' + rows.map(function (row) {
    var phone = phone_(row[COL.phone - 1]);
    var details = [row[COL.service - 1], row[COL.address - 1], row[COL.status - 1], row[COL.note - 1]].filter(Boolean).map(html_).join(' · ');
    return '<li><b>' + html_(row[COL.name - 1] || 'Chưa có tên') + '</b>, ' + phoneLinks_(phone) + '<br>' + details + '</li>';
  }).join('') + '</ul>';
}

function notify_(lead) {
  var url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var lines = [
    ['Loại yêu cầu', lead.type],
    ['Họ tên', lead.name],
    ['Dịch vụ / Gói cước', lead.service],
    ['Địa chỉ', lead.address],
    ['Khu vực giá', lead.region],
    ['Nguồn quảng cáo', lead.ads],
    ['Lưu ý', lead.before ? 'Khách đã gửi ' + lead.before + ' lần trước đó' : '']
  ].filter(function (line) { return line[1]; });
  var text = ['Số điện thoại: ' + lead.phone].concat(lines.map(function (line) { return line.join(': '); }), ['', 'Bảng khách hàng: ' + url]).join('\n');
  var html = '<p style="font-size:18px">' + phoneLinks_(lead.phone) + '</p><p>' +
    lines.map(function (line) { return line[0] + ': <b>' + html_(line[1]) + '</b>'; }).join('<br>') +
    '</p><p><a href="' + html_(url) + '">Mở bảng khách hàng</a></p>';
  MailApp.sendEmail(NOTIFY_EMAIL, 'Khách mới: ' + [lead.name, lead.phone, lead.service].filter(Boolean).join(', ').slice(0, 180), text, { htmlBody: html });
}

function normalize_(data) {
  var values = data.values || {};
  var services = values.services || data.services || [];
  var type = data.packageName ? 'package' : (data.values ? 'consult' : data.leadType);
  return {
    type: TYPES[type] || 'Khác',
    name: text_(values.name || data.name, 120),
    phone: phone_(text_(values.phone || data.phone, 32)),
    service: text_(data.packageName || (Array.isArray(services) ? services.join(', ') : ''), 200),
    address: text_(data.address || [values.street, values.ward, values.province].filter(Boolean).join(', '), 300),
    region: text_(data.region, 60),
    page: text_(data.pageUrl, 500),
    ads: text_(data.ads, 500)
  };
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

function formatSheet_(sheet) {
  var count = sheet.getMaxRows() - 1;
  sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#14275c').setFontColor('#ffffff');
  sheet.getRange(2, COL.status, count, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(STATUSES), true).setAllowInvalid(false).build());
  sheet.getRange(2, COL.next, count, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText('Nhập ngày, ví dụ 25/12/2026').build());
  sheet.getRange(2, COL.phone, count, 1).setNumberFormat('@');
  sheet.getRange(2, COL.time, count, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sheet.getRange(2, COL.last, count, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sheet.getRange(2, COL.next, count, 1).setNumberFormat('dd/MM/yyyy');
  sheet.setConditionalFormatRules(Object.keys(STATUSES).map(function (name) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(name).setBackground(STATUSES[name].color)
      .setRanges([sheet.getRange(2, COL.status, count, 1)]).build();
  }));
  [130, 130, 160, 120, 230, 260, 110, 240, 130, 160, 110, 130, 220, 260].forEach(function (width, index) { sheet.setColumnWidth(index + 1, width); });
}

function countPhone_(sheet, phone) {
  if (sheet.getLastRow() < 2) return 0;
  return sheet.getRange(2, COL.phone, sheet.getLastRow() - 1, 1).getValues()
    .filter(function (row) { return phone_(row[0]) === phone; }).length;
}

function phone_(value) {
  var digits = String(value == null ? '' : value).replace(/\D/g, '').replace(/^84/, '0');
  return digits.length === 9 ? '0' + digits : digits; // Sheet có thể làm mất số 0 ở đầu
}

function phoneLinks_(phone) {
  return '<a href="tel:' + phone + '">' + phone + '</a> (<a href="https://zalo.me/' + phone + '">Zalo</a>)';
}

function startOfDay_(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function addDays_(date, days) { return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days); }

function text_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function html_(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
