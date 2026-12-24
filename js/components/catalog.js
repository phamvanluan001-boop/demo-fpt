(function () {
  'use strict';
  const config = window.FTM_CONFIG || {}, regions = config.regions || {};
  const activeGroups=new Set();
  const visible=group=>!window.FTMAssets||window.FTMAssets.visible(group);
  const find=(scope,selector)=>(scope.matches?.(selector)?[scope]:[]).concat([...scope.querySelectorAll(selector)]);
  let selected = window.FTMRegion?.selected || 'toan-quoc', groups = [], rule = null;
  let tooltip = null, tooltipButton = null, draggedUntil = 0;
  const carousels = new Map(), tableStates = new WeakMap(), productCache=new WeakMap(), poolCache=new WeakMap(), carouselWaiting=new Set();
  const carouselViewport=window.IntersectionObserver?new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)mountCarousel(entry.target);}),{rootMargin:'300px 0px'}):null;
  function hideTooltip() { if (tooltip) tooltip.remove(); tooltip = null; tooltipButton = null; }
  function showTooltip(button) {
    hideTooltip(); tooltipButton = button;
    tooltip = document.createElement('span'); tooltip.className = 'ftm-tooltip ftm-tooltip-portal'; tooltip.setAttribute('role', 'tooltip'); tooltip.textContent = config.note;
    document.body.append(tooltip);
    const rect = button.getBoundingClientRect(), width = Math.min(260, innerWidth - 24);
    tooltip.style.width = width + 'px';
    tooltip.style.left = Math.max(12, Math.min(innerWidth - width - 12, rect.left + rect.width / 2 - width / 2)) + 'px';
    const height = tooltip.getBoundingClientRect().height;
    tooltip.style.top = (rect.top > height + 18 ? rect.top - height - 10 : rect.bottom + 10) + 'px';
  }
  const moneyFormat=new Intl.NumberFormat('vi-VN');
  const money = value => value > 0 ? moneyFormat.format(value) + 'đ' : 'Liên hệ';
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  // Cached HTML and legacy attributes may still carry HTML entities inside JSON.
  // Decode entity tokens only, never parse the product name as executable markup.
  let entityDecoder=null;
  function displayText(value) {
    let result=typeof value==='string'?value:'';
    for(let pass=0;pass<3;pass++){
      const decoded=result.replace(/&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/gi,entity=>{
        entityDecoder ||= document.createElement('textarea');
        entityDecoder.innerHTML=entity;return entityDecoder.value;
      });
      if(decoded===result)break;result=decoded;
    }
    return result;
  }
  const pageRule=locations=>window.FTMRegion.pageRule(locations);
  function data(root, region = root.dataset.ftmRegion || 'toan-quoc') {
    const pool=root.dataset.ftmProductId ? root.closest('[data-ftm-group]')?.querySelector('script[data-ftm-products]') : null;
    let raw;
    if(pool){
      let shared=poolCache.get(pool);
      if(!shared||shared.source!==pool.textContent){try{shared={source:pool.textContent,rows:JSON.parse(pool.textContent)};}catch(_){shared={source:pool.textContent,rows:{}};}poolCache.set(pool,shared);}
      raw=shared.rows[root.dataset.ftmProductId]||{};
    } else {
      const source=root.dataset.ftmProduct || root.dataset.fptPackage || '{}';
      let cached=productCache.get(root);
      if(!cached||cached.source!==source){let parsed={};try{parsed=JSON.parse(source);}catch(_){}cached={source,raw:parsed};productCache.set(root,cached);}
      raw=cached.raw;
    }
    raw.packageName=displayText(raw.packageName);
    const prices = raw.prices || {};
    const own = prices[raw.priceMode === 'single' ? 'toan-quoc' : window.FTMRegion.priceKey(region)];
    // A price of 0 means the package is not sold in that area.
    const unavailable = own === 0;
    const amount = unavailable ? 0 : Number(own) || Number(prices['toan-quoc']) || 0;
    const label = window.FTMRegion.priceLabel(region);
    const locationNote = raw.kind !== 'package' ? 'Giá bán sản phẩm' : (raw.priceMode === 'single' ? 'Giá áp dụng toàn quốc. ' : 'Khu vực giá: ' + label + '. ') + config.note;
    return Object.assign({}, raw, { amount, unavailable, locationKey: region, regionLabel: label, locationNote, price: money(amount), priceSuffix: amount && raw.kind === 'package' ? '/tháng' : '', source: root.dataset.fptPackageSource || 'pricecard' });
  }
  function sync() {
    const shown=groups.filter(visible);
    shown.forEach(group => {
      const region = group.dataset.ftmGroup === 'package' ? (rule.locked ? group.dataset.ftmResolvedRegion||rule.first : selected) : 'toan-quoc';
      group.dataset.ftmRegion = region; group.dataset.fptCurrentLocation = region;
      group.dataset.fptCurrentLabel = (regions[region] || {}).label || 'Toàn quốc';
      group.dataset.fptRegionLocked = rule.locked ? '1' : '0';
      [...group.querySelectorAll('[data-ftm-product]')].filter(root=>root.closest('[data-ftm-group]')===group).forEach(root => { root.dataset.ftmRegion = root.dataset.ftmFixedRegion || region; const d = data(root); root.hidden = d.unavailable; [...root.querySelectorAll('[data-ftm-price]')].filter(el=>el.closest('[data-ftm-product]')===root).forEach(el => text(el,d.price)); [...root.querySelectorAll('[data-ftm-suffix]')].filter(el=>el.closest('[data-ftm-product]')===root).forEach(el => text(el,d.priceSuffix)); root.dataset.quotedAmount = d.amount; });
    });
    shown.flatMap(group=>[...group.querySelectorAll('[data-ftm-table-region]')].filter(el=>el.closest('[data-ftm-group]')===group)).forEach(label=>{const r=label.closest('.ftm-group').dataset.ftmRegion;text(label,r==='toan-quoc'?'Giá tham khảo toàn quốc':'Giá tham khảo tại '+window.FTMRegion.priceLabel(r));});
    sortTables(shown);

    window.FTMQuickView?.sync();
    document.querySelectorAll('[data-ftm-location]').forEach(el => { if (!rule.locked) el.value = selected; el.title=el.selectedOptions[0]?.textContent || ''; });
  }
  function sortTables(shown) {
    if(!Array.isArray(shown))shown=groups.filter(visible);
    shown.flatMap(group=>[...group.querySelectorAll('.ftm-table-heading th')].filter(el=>el.closest('[data-ftm-group]')===group)).forEach(cell=>{const span=Number(cell.closest('table').dataset.ftmPriceColumns||1)+(window.matchMedia('(max-width:600px)').matches?2:3);if(cell.colSpan!==span)cell.colSpan=span;});
    shown.flatMap(group=>[...group.querySelectorAll('[data-ftm-sort]')].filter(el=>el.closest('[data-ftm-group]')===group)).forEach(select=>{
      select.closest('.ftm-group').querySelectorAll('tbody').forEach(body=>{
        const rows=Array.from(body.querySelectorAll(':scope > tr[data-ftm-product]'));
        const values=rows.map(row=>({row,amount:data(row).amount,order:Number(row.dataset.ftmOrder)}));
        const previous=tableStates.get(body);
        if(previous && previous.mode===select.value && values.length===previous.values.length && values.every((v,i)=>v.row===previous.values[i].row && v.amount===previous.values[i].amount && v.order===previous.values[i].order)) return;
        values.sort((a,b)=>{
          if(select.value==='default') return a.order-b.order;
          const pa=a.amount,pb=b.amount;
          if(!pa || !pb) return (!pa)-(!pb) || a.order-b.order;
          return (select.value==='asc'?pa-pb:pb-pa) || a.order-b.order;
        });
        // Do not move rows when the requested order already matches the DOM.
        if(values.some((v,i)=>v.row!==rows[i])) values.forEach(v=>body.append(v.row));
        tableStates.set(body,{mode:select.value,values});
      });
      if(!select.dataset.ftmBound) { select.dataset.ftmBound='1'; select.addEventListener('change',sortTables); }
    });
  }
  function cleanupCarousels() {
    carouselWaiting.forEach(track=>{if(!track.isConnected){carouselViewport?.unobserve(track);carouselWaiting.delete(track);}});
    carousels.forEach((item,track)=>{if(!track.isConnected){item.destroy();carousels.delete(track);}});
    window.FTMQuickView?.cleanup();
    if(tooltipButton && !tooltipButton.isConnected) hideTooltip();
  }
  const carouselPending=new Set();let carouselFrame=0;
  function flushCarousels(){
    cancelAnimationFrame(carouselFrame);carouselFrame=0;
    const work=[...carouselPending].filter(job=>job.track.isConnected).map(job=>[job,job.measure()]);
    carouselPending.clear();work.forEach(([job,metrics])=>job.paint(metrics));
  }
  function mountCarousel(track) {
      carouselViewport?.unobserve(track);carouselWaiting.delete(track);
      if(!track.isConnected)return;
      if(carousels.has(track)){carousels.get(track).refresh();return;}
      track.dataset.ftmCarouselReady='1';
      const controller=new AbortController();
      const listen=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:controller.signal});
      const tools=track.parentElement.querySelector('.ftm-scroll-tools');
      const pill=tools && tools.querySelector('.ftm-scroll-pill');
      const measure=()=>({width:track.clientWidth,total:track.scrollWidth,left:track.scrollLeft});
      const paint=({width,total,left})=>{
        const max=total-width,overflow=width>0&&max>2;
        if(track.classList.contains('ftm-overflow')!==overflow)track.classList.toggle('ftm-overflow',overflow);
        if(!tools)return;
        if(tools.hidden!==!overflow)tools.hidden=!overflow;
        if(pill){
          const progress=overflow?Math.max(0,Math.min(1,left/max)):0;
          const value=String(Math.round(progress*1000)),label=Math.round(progress*100)+'%';
          const thumb=Math.max(24,Math.min(64,128*width/Math.max(1,total)))+'px';
          if(pill.value!==value)pill.value=value;
          if(pill.getAttribute('aria-valuetext')!==label)pill.setAttribute('aria-valuetext',label);
          if(pill.style.getPropertyValue('--ftm-thumb-width')!==thumb)pill.style.setProperty('--ftm-thumb-width',thumb);
        }
      };
      const job={track,measure,paint};
      const update=()=>{carouselPending.add(job);if(!carouselFrame)carouselFrame=requestAnimationFrame(flushCarousels);};
      if(pill) {
        listen(pill,'input',()=>{ track.style.scrollSnapType='none'; track.scrollLeft=(track.scrollWidth-track.clientWidth)*Number(pill.value)/1000; });
        const finish=()=>{ track.style.scrollSnapType=''; update(); };
        listen(pill,'change',finish); listen(pill,'blur',finish); listen(pill,'pointercancel',finish);
      }
      let drag=null;
      listen(track,'pointerdown',event=>{
        if(event.pointerType!=='mouse' || event.button!==0 || event.target.closest('button,a,input,select,textarea,.ftm-quick')) return;
        drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:track.scrollLeft,moved:false};
      });
      listen(track,'pointermove',event=>{
        if(!drag || drag.id!==event.pointerId) return;
        const dx=event.clientX-drag.x;
        if(!drag.moved && (Math.abs(dx)<6 || Math.abs(dx)<Math.abs(event.clientY-drag.y))) return;
        if(!drag.moved) { drag.moved=true; track.setPointerCapture(event.pointerId); track.classList.add('ftm-dragging'); track.style.scrollSnapType='none'; }
        event.preventDefault(); track.scrollLeft=drag.left-dx;
      });
      const endDrag=()=>{ if(!drag) return; const old=drag; drag=null; if(old.moved) { draggedUntil=Date.now()+250; if(track.hasPointerCapture(old.id)) track.releasePointerCapture(old.id); track.classList.remove('ftm-dragging'); track.style.scrollSnapType=''; update(); } };
      listen(track,'pointerup',endDrag); listen(track,'pointercancel',endDrag); listen(track,'lostpointercapture',endDrag);
      listen(track,'pointerleave',()=>{if(drag && !drag.moved) drag=null;});
      listen(track,'dragstart',event=>event.preventDefault());
      listen(track,'scroll',update,{passive:true});
      listen(track,'keydown',event=>{ if(event.target!==track || !['ArrowLeft','ArrowRight'].includes(event.key)) return; event.preventDefault(); track.scrollBy({left:(event.key==='ArrowLeft'?-1:1)*track.clientWidth*.8,behavior:'smooth'}); });
      const observer=window.ResizeObserver?new ResizeObserver(update):null;
      let observed=new Set();
      function refresh(){
        const children=new Set(track.children);
        if(observer){observed.forEach(card=>{if(!children.has(card))observer.unobserve(card);});observer.observe(track);children.forEach(card=>observer.observe(card));}
        observed=children;update();
      }
      listen(window,'resize',update,{passive:true});
      carousels.set(track,{refresh,destroy(){endDrag();controller.abort();observer?.disconnect();carouselPending.delete(job);if(!carouselPending.size){cancelAnimationFrame(carouselFrame);carouselFrame=0;}delete track.dataset.ftmCarouselReady;}});
      refresh();
  }
  function initCarousels(scope){
    cleanupCarousels();
    find(scope,'.ftm-carousel').filter(track=>!scope.matches?.('[data-ftm-group]')||track.closest('[data-ftm-group]')===scope).forEach(track=>{
      if(carousels.has(track)){carousels.get(track).refresh();return;}
      if(carouselViewport){if(!carouselWaiting.has(track)){carouselWaiting.add(track);carouselViewport.observe(track);}}
      else mountCarousel(track);
    });
  }
  function initMany(scopes) {
    document.documentElement.classList.add('ftm-tooltip-managed');
    for(const group of activeGroups)if(!group.isConnected)activeGroups.delete(group);
    // A legacy no-argument call refreshes active blocks, never mounts the full page.
    const candidates=new Set();
    for(const scope of scopes)if(scope!==document||!window.FTMAssets){
      const found=find(scope,'[data-ftm-group]'),owner=scope.closest?.('[data-ftm-group]');
      if(owner&&!found.includes(owner))found.unshift(owner);
      found.filter(group=>visible(group)&&(group===scope||group===owner||!window.FTMAssets||window.FTMAssets.near(group))).forEach(group=>candidates.add(group));
    }
    candidates.forEach(group=>{activeGroups.add(group);if(group.dataset.ftmCatalogReady!=='1')group.dataset.ftmCatalogReady='1';initCarousels(group);});
    groups=[...activeGroups];
    window.FTMRegion.init(true);
    rule=window.FTMRegion.rule;selected=window.FTMRegion.selected;
    // Resolve order against every lightweight group marker, including unopened tabs.
    document.querySelectorAll('[data-ftm-group="package"]').forEach((group,i)=>{if(activeGroups.has(group))group.dataset.ftmResolvedRegion=rule.locations[i];});
    sync();
    flushCarousels();
    document.dispatchEvent(new Event('fptPriceHydrated'));
  }
  function init(scope=document){initMany([scope]);}
  function closeQuick(focus) { window.FTMQuickView?.close(focus); }
  window.addEventListener('click', event => {
    if(Date.now()<draggedUntil && event.target instanceof Element && event.target.closest('.ftm-carousel')) {event.preventDefault();event.stopImmediatePropagation();return;}
    const target = event.target instanceof Element ? event.target : null; if (!target) return;
    const note = target.closest('.ftm-note-toggle'); if (note) { const open=note.parentElement.classList.toggle('is-open'); if(open) showTooltip(note); else hideTooltip(); return; }
    const more = target.closest('[data-ftm-more]');
    if (more) { event.preventDefault(); window.FTMQuickView?.open(more.closest('[data-ftm-product]'), more); return; }
    const register = target.closest('[data-ftm-register]');
    if (!register) {
      // Anywhere else on a card acts as its "Xem them" button.
      const card = target.closest('.ftm-card[data-ftm-product]');
      if (card && !target.closest('a,button,input,select,label,.ftm-note,.ftm-quick')) card.querySelector('[data-ftm-more]')?.click();
      return;
    }
    const root = register.closest('[data-ftm-product]'); if (!root) return;
    closeQuick(false);
    event.preventDefault(); event.stopImmediatePropagation();
    window.FTMRegistration.open({ item: data(root), quote: region => data(root, region), trigger: register, source: 'pricecard' });
  }, true);
  document.addEventListener('mouseover', event => { const button=event.target.closest && event.target.closest('.ftm-note-toggle'); if(button && tooltipButton!==button) showTooltip(button); });
  document.addEventListener('mouseout', event => { const button=event.target.closest?.('.ftm-note-toggle');if(tooltipButton && button===tooltipButton && !button.contains(event.relatedTarget) && !button.parentElement.classList.contains('is-open')) hideTooltip(); });
  document.addEventListener('focusin', event => { if(event.target.matches('.ftm-note-toggle')) showTooltip(event.target); });
  document.addEventListener('focusout', event => { if(event.target.matches('.ftm-note-toggle')) hideTooltip(); });
  document.addEventListener('scroll', hideTooltip, { capture:true, passive:true });
  window.addEventListener('resize',hideTooltip);
  window.matchMedia('(max-width:600px)').addEventListener('change',sortTables);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeQuick(true); hideTooltip(); document.querySelectorAll('.ftm-note.is-open').forEach(el => el.classList.remove('is-open')); } });
  document.addEventListener('fptLocationChanged', event => {
    if(!rule || event.detail?.source!=='ftm')return;
    if(!rule.locked && regions[event.detail.location] && event.detail.location!==selected){selected=event.detail.location;sync();}
  });
  document.addEventListener('fptAddressChosen',()=>{if(rule)sync();});
  document.addEventListener('ftmRegionRuleChanged',()=>init());
  window.FTMCatalog = { data, displayText, init, initMany, pageRule, closeQuick, cleanup(){cleanupCarousels();for(const group of activeGroups)if(!group.isConnected)activeGroups.delete(group);groups=[...activeGroups];}, containsGroup:group=>groups.includes(group) };
  if (!window.FTMAssets) if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>init()); else init();
})();
