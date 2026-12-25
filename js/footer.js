// Cảnh linh vật kiểu pixel phía trên chân trang (style ở css/footer.css).
// Bốn con mặc áo polo cam trắng FPT, mỗi con dẫn tới một mục trên trang chủ. Hình tự vẽ, không phải bản chính thức.
// Mỗi chữ là một ô màu theo bảng MAU, dấu chấm là ô trống. Nhân vật chỉ vẽ nửa trái, nửa phải tự lật sang.
(() => {
  'use strict';
  const chan = document.querySelector('.site-footer');
  if (!chan) return;

  const MAU = {
    a: '#f77f0a', f: '#ffb04a', e: '#d98324',
    k: '#1b2145', o: '#f58220', d: '#cf5a0c', w: '#ffffff', c: '#ffe2c0', b: '#2563eb', n: '#173fae', y: '#ffd43b', u: '#e2a412',
    g: '#62bd4f', G: '#3f9238', r: '#c8502c', R: '#96341b', p: '#ff9f8a', s: '#d6deee', S: '#9fadca', l: '#d8e8ff', t: '#8a5630', T: '#66391c'
  };

  const CAO = [
    '..kk........', '.kffk.......', '.kfefk......', '.kfeefk.....', '.kfeeefkkkkk', '.kffffffffff', 'kfffffffffff', 'kfffffffffff',
    'kfffkkffffff', 'kfffkwffffff', 'kwwfkkffffww', 'kwwwwwwwwwkk', '.kwwwwwwwwwk', '..kkwwwwwkkw', '....kkkkkkkk', '..kkkaaaaaaa',
    '.kaakaaaaaaa', '.kaakaaaaaaa', '.kwwkaaaaaaa', '.kffkaaaaaaa', '..kkkaaaaaaa', '....kddddddd', '....kffffkkk', '....keeeek..',
    '....kkkkkk..'
  ];
  const DUOI_CAO = [ // đuôi, nằm sau lưng
    '....kk..', '...kwwk.', '..kwwwwk', '..kwwwwk', '.kfffwwk', '.kfffffk', 'kffffffk', 'kfffffk.', 'kffffk..', 'kkkk....'
  ];
  const COC = [
    '...kkkk.....', '..kggggk....', '.kgwwwwgk...', '.kgwkkwgkkkk', '.kgwkkwggggg', '.kggwwgggggg', 'kggggggggggg', 'kggggggggggk',
    'kgpggggggggg', 'kgppkggggggg', 'kgggkkkkkkkk', '.kgggggggggg', '..kkkaaaaaaa', '.kaakaaaaaaa', 'kaaakaaaaaaa', 'kwwwkaaaaaaa',
    'kgGgkaaaaaaa', 'kgggkaaaaaaa', 'kggggkdddddd', '.kgkggkkkkkk', '.kkkkkk.....'
  ];
  const ONG = [
    '....kk......', '....kk......', '.....k......', '......k.....', '.....kkkkkkk', '....kyyyyyyy', '...kyyyyyyyy', '...kyyykkyyy',
    '...kyyykwyyy', '...kyyykkyyy', '...kyppyyyyy', '...kyyyyykyy', '....kuyyyykk', '.kkkkkkkkkkk', 'kllkkaaaaaaa', 'klkakaaaaaaa',
    'klkakaaaaaaa', 'klkwkaaaaaaa', '.kkykaaaaaaa', '...kkaaaaaaa', '....kddddddd', '....kkkkkkkk', '....kyyyyyyy', '.....kkkkkkk',
    '......kuuuuu', '.......kkkkk'
  ];
  const KIEN = [
    '..kkk.......', '.kywyk......', '.kyyyk......', '..kkkk......', '.....kk.....', '.....kkkkkkk', '....krrrrrrr', '...krrrrrrrr',
    '...krrwwwrrr', '...krrwkkrrr', '...krrwkkrrr', '...krpprrrrr', '....krrrrkrr', '.....krrrrkk', '..kk.kkkkkkk', '..kkkaaaaaaa',
    '.kaakaaaaaaa', '.kaakaaaaaaa', '.kwwkaaaaaaa', '.krrkaaaaaaa', '..kkkaaaaaaa', '....kddddddd', '..kkkkkkkkkk', '.krrkrrrrrrr',
    '.kkkkRRRRRRR', '.....kkkkkkk'
  ];
  const CAY = [
    '......kkkk......', '....kkbbbbkk....', '...kbbllbbbbk...', '..kbbllbbbbbbk..', '..kblbbbbbbbbk..', '.kbbbbbbbbbbbbk.', '.kbbbbbbllbbbnk.',
    'kbbbbbbllbbbbnnk', 'kbbbbbbbbbbbbnnk', 'kbblbbbbbbbbnnnk', '.knbbbbbbbbnnnk.', '.knnbbbbbnnnnnk.', '..kknnnnnnnnkk..', '....kkkttkkk....',
    '......kttk......', '......kttk......', '.....kttTTk.....', '.....kkkkkk.....'
  ];
  const MODEM = [
    '...kk......kk...', '...kk......kk...', '...kk......kk...', '...kk......kk...', '...kk......kk...', '.kkkkkkkkkkkkkk.', 'kwwwwwwwwwwwwwwk',
    'kwoowbbwggwwwwsk', 'kwoowbbwggwwwwsk', 'kwwwwwwwwwwwwssk', 'kwgwgwowwwsssssk', 'kSSSSSSSSSSSSSSk', '.kkkkkkkkkkkkkk.'
  ];
  const QUA = [
    '..kkk..kkk..', '.kyyykkyyyk.', '.kykyyyykyk.', '..kkkyykkk..', 'kkkkkyykkkkk', 'kooooyyooook', 'kooooyyooook',
    'kkkkkyykkkkk', '.koooyyoook.', '.koooyyoook.', '.kdddyydddk.', '.kkkkkkkkkk.'
  ];
  const NAM = ['..kkkk..', '.koowok.', 'kowooook', 'kooooowk', 'kkkkkkkk', '..kwwk..', '..kwsk..', '..kkkk..'];
  const DA = ['...kkkk...', '.kkssssk..', 'ksswssSSk.', 'kssssSSSSk', 'kSSSSSSSSk', '.kkkkkkkk.'];
  const MAY = ['......wwwwww..........', '....wwwwwwwwww..www...', '..wwwwwwwwwwwwwwwwww..', '.wwwwwwwwwwwwwwwwwwww.', 'wwwwwwwwwwwwwwwwwwwwww', '..llllllllllllllllll..'];

  const CAY_CAM = CAY.map(hang => hang.replace(/b/g, 'o').replace(/l/g, 'y').replace(/n/g, 'd'));
  const lat = nua => nua.map(hang => hang + [...hang].reverse().join(''));

  // Áo polo vẽ bằng ô nhỏ một nửa cho rõ chi tiết: cổ, nẹp và thân cam, ngực trắng, cúc trắng, logo ba màu bên ngực.
  const AO = lat([
    'wwwwwaaaaaasss', 'wwwwwaaaaaaass', 'wwwwwaaaaaadaa', 'wwwwwwaaaawwaa', 'wwwwwwwaawwwaw', 'wwwwwwwwwwwwaa',
    'wwwwwwwwwwwwaw', 'wwwwwwwwwwwwaa', 'wwwwwwwwwwwwaa', 'aaaaaaaaaaaaaa', 'aaaaaaaaaaaaaa', 'aaaaaaaaaaaaaa'
  ]);
  [[5, 18], [6, 18], [7, 17]].forEach(([y, x]) => { AO[y] = AO[y].slice(0, x) + 'bbboooggg' + AO[y].slice(x + 9); });

  // ao: hàng bắt đầu của áo; sau: hình nằm sau lưng (đuôi cáo)
  function sprite(luoi, ao, sau) {
    const rong = Math.max(luoi[0].length, sau ? sau.x + sau.luoi[0].length : 0);
    const net = {};
    const to = (hinh, x0, y0) => hinh.forEach((hang, y) => {
      for (let x = 0; x < hang.length;) {
        const m = hang[x];
        let n = 1;
        while (hang[x + n] === m) n++;
        if (MAU[m]) net[m] = (net[m] || '') + 'M' + (x + x0) + ' ' + (y + y0) + 'h' + n + 'v1h-' + n + 'z';
        x += n;
      }
    });
    const ve = () => Object.keys(net).map(m => '<path fill="' + MAU[m] + '" d="' + net[m] + '"/>').join('');
    let trong = '';
    if (sau) { to(sau.luoi, sau.x, sau.y); trong = '<g class="canh__duoi">' + ve() + '</g>'; Object.keys(net).forEach(m => delete net[m]); }
    to(luoi, 0, 0);
    trong += ve();
    if (ao) {
      Object.keys(net).forEach(m => delete net[m]);
      to(AO, 0, 0);
      trong += '<g transform="translate(5 ' + ao + ') scale(.5)">' + ve() + '</g>';
    }
    return '<svg aria-hidden="true" focusable="false" shape-rendering="crispEdges" viewBox="0 0 ' + rong + ' ' + luoi.length
      + '" style="--rong:' + rong + ';--cao:' + luoi.length + '">' + trong + '</svg>';
  }

  const vat = (ten, hinh) => '<span class="canh__vat canh__vat--' + ten + '">' + hinh + '</span>';
  const goc = document.getElementById('dang-ky') ? '' : './';
  const linhVat = (ten, hinh, muc, tieuDe, loi, nut) => '<a class="lv lv--' + ten + '" href="' + goc + '#' + muc + '"><span class="lv__loi"><b>' + tieuDe + '</b> ' + loi
    + ' <u>' + nut + ' ›</u></span><span class="lv__hinh">' + hinh + '</span></a>';

  const canh = document.createElement('div');
  canh.className = 'canh';
  canh.setAttribute('role', 'group');
  canh.setAttribute('aria-label', 'Lối tắt cùng linh vật FPT');
  canh.innerHTML = '<div class="canh__troi">' + vat('may1', sprite(MAY)) + vat('may2', sprite(MAY)) + vat('may3', sprite(MAY)) + '</div>'
    + '<div class="canh__duong"></div><div class="canh__khung">'
    + vat('cay1', sprite(CAY)) + vat('cay2', sprite(CAY_CAM)) + vat('cay3', sprite(CAY)) + vat('cay4', sprite(CAY_CAM)) + vat('cay5', sprite(CAY))
    + '<span class="canh__bien" aria-hidden="true">WIFI FPT</span>'
    + linhVat('coc', sprite(lat(COC), 12), 'bang-gia-internet-fpt', 'Cóc FPT', 'Giá ở khu vực bạn?', 'Xem bảng giá')
    + linhVat('cao', sprite(lat(CAO), 15, { luoi: DUOI_CAO, x: 21, y: 12 }), 'dang-ky', 'Cáo FPT Telecom', 'Cần tư vấn gói cước?', 'Đăng ký')
    + linhVat('ong', sprite(lat(ONG), 14), 'km', 'Ong FPT', 'Tháng này có quà gì?', 'Xem ưu đãi')
    + linhVat('kien', sprite(lat(KIEN), 15), 'chon-goi-wifi-fpt', 'Kiến FPT', 'Nhà bạn hợp gói nào?', 'Chọn gói')
    + vat('modem', sprite(MODEM)) + vat('qua', sprite(QUA)) + vat('nam1', sprite(NAM)) + vat('nam2', sprite(NAM)) + vat('da1', sprite(DA)) + vat('da2', sprite(DA))
    + '</div>';
  chan.prepend(canh);

  // Màn hình cảm ứng không rê chuột được: chạm lần đầu hiện lời nói, chạm vào lời nói (hoặc chạm lại) mới chuyển trang.
  let dangHien = canh.querySelector('.lv--cao');
  canh.addEventListener('click', e => {
    const lv = e.target.closest('.lv');
    if (!lv || lv === dangHien || !matchMedia('(hover: none)').matches) return;
    e.preventDefault();
    e.stopPropagation();
    dangHien.classList.remove('lv--hien');
    lv.classList.add('lv--hien');
    dangHien = lv;
  });
})();
