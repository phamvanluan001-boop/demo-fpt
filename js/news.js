// Điền thẻ tin, bài liên quan và sản phẩm vào các ô có data-tin. Danh sách bài: js/config/news-articles.js. Chuyên mục, sản phẩm: js/config/news.js.
(() => {
  'use strict';
  const { categories, products } = window.FTM_NEWS;
  const all = window.FTM_ARTICLES;
  const articles = all.filter(article => !article.draft);
  const slot = name => document.querySelector(`[data-tin="${name}"]`);
  const pageName = path => decodeURIComponent(path.split('/').pop()).replace(/\.html$/, '');
  const current = all.find(article => pageName(article.file) === pageName(location.pathname));

  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  }

  // thumb: ảnh nhỏ rộng 480px (nếu có), để điện thoại không phải tải ảnh lớn.
  function picture(path, width, height, thumb, full = 1200) {
    const image = el('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.width = width;
    image.height = height;
    image.alt = '';
    if (thumb) {
      image.sizes = 'auto, (max-width: 549px) 50vw, 300px';
      image.srcset = `${thumb} 480w, ${path} ${full}w`;
    }
    image.src = path;
    return image;
  }

  function link(href, className, ...children) {
    const node = el('a', className, ...children);
    node.href = href;
    return node;
  }

  const shortDate = date => date.slice(0, 10).split('-').reverse().join('/');

  function longDate(date) {
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    const weekday = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
    const time = date.slice(11, 16);
    return `${weekday}, ngày ${shortDate(date)}${time ? ', ' + time : ''}`;
  }

  // Địa chỉ bài viết không có đuôi .html, trùng với địa chỉ khai báo cho Google.
  const address = article => article.file.replace(/\.html$/, '');

  const card = article => link(address(article), 'tin-tuc__the',
    picture(article.image, 1200, 720, article.thumb, article.width),
    el('div', 'tin-tuc__chu', el('h3', '', article.title), el('span', 'tin-tuc__them', 'Xem thêm')));

  // Trang chủ
  slot('trang-chu')?.append(...articles.slice(0, 4).map(card));

  // Thanh chuyên mục: trong bài viết thì đánh dấu mục của bài, ở tin-tuc.html thì lọc danh sách.
  const tabs = document.querySelector('.chuyen-muc');
  function markTab(category) {
    tabs?.querySelectorAll('a').forEach(tab => {
      const on = (tab.hash.slice(1) || '') === category;
      if (on) {
        tab.setAttribute('aria-current', 'true');
        // Chỉ cuộn ngang thanh này, không cuộn trang.
        const track = tab.closest('ul');
        track.scrollLeft = tab.offsetLeft - (track.clientWidth - tab.offsetWidth) / 2;
      } else tab.removeAttribute('aria-current');
    });
    const crumb = slot('ten-muc');
    if (crumb) crumb.textContent = categories[category] || 'Tin nổi bật';
  }

  const list = slot('danh-sach');
  if (list) {
    const show = () => {
      const category = categories[location.hash.slice(1)] ? location.hash.slice(1) : '';
      const found = articles.filter(article => !category || article.category === category);
      list.replaceChildren(...found.map(card));
      slot('trong').hidden = found.length > 0;
      markTab(category);
    };
    addEventListener('hashchange', show);
    show();
  }

  if (current) {
    markTab(current.category);
    const meta = slot('tac-gia');
    if (current.author) meta.append(el('b', '', current.author));
    if (current.date) {
      const time = el('time', '', longDate(current.date));
      time.dateTime = current.date;
      meta.append(time);
    }
    meta.hidden = !meta.childElementCount;
  }

  // Bài viết liên quan: bài cùng chuyên mục đứng trước.
  const related = slot('lien-quan');
  if (related && current) {
    const others = articles.filter(article => article !== current);
    const same = others.filter(article => article.category === current.category);
    const rest = others.filter(article => article.category !== current.category);
    related.append(...[...same, ...rest].slice(0, 8).map(article => link(address(article), 'lien-quan__the',
      picture(article.image, 1200, 720, article.thumb, article.width),
      el('span', 'lien-quan__ngay', article.date ? shortDate(article.date) : categories[article.category] || 'Tin tức'),
      el('h3', '', article.title))));

    // Mũi tên chỉ hiện khi còn bài ở phía đó.
    const arrows = [...document.querySelectorAll('.lien-quan__mui-ten')];
    const update = () => {
      arrows[0].hidden = related.scrollLeft < 8;
      arrows[1].hidden = related.scrollLeft + related.clientWidth > related.scrollWidth - 8;
    };
    arrows.forEach((button, index) => button.addEventListener('click', () => {
      related.scrollBy({
        left: (index ? 1 : -1) * related.clientWidth * .8,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    }));
    related.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(related);
  }

  slot('san-pham-lien-quan')?.append(...products.filter(product => product.related).map(product => link(product.link, 'san-pham-lien-quan__the',
    picture('assets/images/' + product.image, 554, 400),
    el('span', '', el('b', '', product.name), el('small', '', 'Chỉ từ'), el('strong', '', product.price)))));

  slot('san-pham-hot')?.append(...products.map(product => link(product.link, '',
    picture('assets/images/' + product.image, 554, 400), el('h3', '', product.name), el('span', '', 'Xem chi tiết'))));

  // Chia sẻ. Chỉ mở Facebook khi khách bấm.
  const facebook = slot('facebook');
  if (facebook) facebook.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.href.split('#')[0]);

  slot('chep-lien-ket')?.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    let done = true;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = el('textarea', '', url);
      field.style.cssText = 'position:fixed;opacity:0';
      document.body.append(field);
      field.select();
      done = document.execCommand('copy');
      field.remove();
      slot('chep-lien-ket').focus();
    }
    const status = slot('da-chep');
    status.textContent = done ? 'Đã chép liên kết' : 'Không chép được';
    setTimeout(() => { status.textContent = ''; }, 2500);
  });
})();
