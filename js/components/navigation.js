/* Hub navigation: native touch, compact sticky mode and tab-aware Scroll To. */
(function () {
  'use strict';
  const instances=new Map();
  // Space between the fixed bars and a section title after a jump, in px.
  const TITLE_GAP=24;
  // Lazy content above can still move the title; keep correcting for this long (ms).
  const SETTLE=800;
  function init(navElement) {
    const config = { autoInsert: false };
    const definitions = config.links || [];
    let nav = navElement;
    // A complete hub can recover its menu after uploading theme files alone.
    if (!nav && config.autoInsert && definitions.length && definitions.every(function (entry) { return resolveTarget(entry.id); })) {
      const targets = definitions.map(function (entry) { return resolveTarget(entry.id); });
      targets.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
      let before = targets[0];
      const panel = panelChain(before)[0];
      if (panel) before = panel.closest('.tabbed-content') || before;
      nav = document.createElement('nav');
      nav.className = 'fpt-hub-anchor';
      nav.setAttribute('aria-label', 'Điều hướng nhóm gói Internet FPT');
      const row = document.createElement('div'); row.className = 'fpt-hub-anchor__scroller';
      definitions.forEach(function (entry) {
        const link = document.createElement('a'); link.className = 'fpt-hub-anchor__link';
        link.href = '#' + entry.id; link.textContent = entry.label; row.append(link);
      });
      nav.append(row); before.before(nav);
    }
    if (!nav || instances.has(nav)) return;
    upgrade(nav);
    const scroller = nav.querySelector('.fpt-hub-anchor__scroller');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const links = Array.from(nav.querySelectorAll('.fpt-hub-anchor__link'));
    function resolveTarget(id) {
      const byId = document.getElementById(id);
      if (byId) return byId;
      const named = Array.from(document.getElementsByName(id)).find(function (element) { return element.matches('a'); });
      if (named) return named.closest('.scroll-to') || named;
      return Array.from(document.querySelectorAll('.scroll-to[data-link]')).find(function (element) {
        try { return decodeURIComponent(element.dataset.link.replace(/^#/, '')) === id; } catch (_) { return false; }
      }) || null;
    }
    const items = links.map(function (link) {
      const url = new URL(link.href, location.href);
      if (!url.hash) return null;
      let id;
      try { id = decodeURIComponent(url.hash.slice(1)); } catch (_) { return null; }
      const section = resolveTarget(id);
      const local = url.origin === location.origin && url.pathname === location.pathname;
      const legacy = ['fptofficial.vn', 'www.fptofficial.vn', 'wifi.fptofficial.vn'].includes(url.hostname) &&
        ['/', '/internet-fpt/'].includes(url.pathname) && definitions.some(function (entry) { return entry.id === id; });
      if (!local && !(legacy && section)) return null;
      if (section) { link.setAttribute('href', '#' + encodeURIComponent(id)); section.setAttribute('data-fpt-hub-target', ''); }
      return section ? { link: link, section: section } : null;
    }).filter(Boolean);
    if (!items.length || !scroller) return;
    // The packages stop where this element starts; past it no menu entry is current.
    const end = document.querySelector('[data-fpt-hub-end]');
    function linkTarget(link){
      try{const url=new URL(link.href,location.href);return url.hash&&url.origin===location.origin&&url.pathname===location.pathname?resolveTarget(decodeURIComponent(url.hash.slice(1))):null;}catch(_){return null;}
    }
    const bindings=links.map(link=>({link,href:link.href,target:linkTarget(link)}));
    nav.dataset.fptHubReady = '1';
    const controller=new AbortController();let destroyed=false;
    function listen(target,type,fn,options){target.addEventListener(type,fn,Object.assign({},typeof options==='boolean'?{capture:options}:options,{signal:controller.signal}));}
    const previous = nav.querySelector('[data-fpt-hub-previous]');
    const next = nav.querySelector('[data-fpt-hub-next]');
    // Keep the original flow height; portal the fixed menu beyond UX Builder clipping.
    const origin = document.createElement('div');
    origin.className = 'fpt-hub-anchor__holder';
    nav.before(origin); origin.append(nav);
    const headers = Array.from(document.querySelectorAll('#header, .header-wrapper, #header .header-main, #header .header-bottom, [data-fpt-preview-header]'));
    let frame = 0, current = null, offset = 0, destination = null, animation = null;
    let navigationId = 0;
    let gestureUntil = 0, drag = null, suppressClick = false, dragFrame = 0, pendingLeft = 0;

    function visible(element) {
      return element.isConnected && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
    }
    function panelChain(element) {
      const panels = [];
      for (let parent = element; parent; parent = parent.parentElement) {
        if (parent.matches('[role="tabpanel"]') || (parent.matches('.panel') && parent.parentElement && parent.parentElement.matches('.tab-panels'))) panels.unshift(parent);
      }
      return panels;
    }
    function controlsPanel(control, panel) {
      if ((control.getAttribute('aria-controls') || '').split(/\s+/).includes(panel.id)) return true;
      try { return decodeURIComponent(new URL(control.getAttribute('href'), location.href).hash.slice(1)) === panel.id; } catch (_) { return false; }
    }
    function tabControl(panel) {
      const owner = panel.closest('.tabbed-content');
      const scope = owner || document;
      return Array.from(scope.querySelectorAll('[role="tab"], .nav > li > a, button[aria-controls]')).find(function (control) {
        return (!owner || control.closest('.tabbed-content') === owner) && controlsPanel(control, panel);
      }) || null;
    }
    function frameReady() { return new Promise(function (resolve) { requestAnimationFrame(function () { requestAnimationFrame(resolve); }); }); }
    function revealTabControl(control) {
      const row = control && control.closest('[role="tablist"], .nav');
      if (!row || row.scrollWidth <= row.clientWidth + 2) return;
      const box = control.getBoundingClientRect(), clip = row.getBoundingClientRect();
      if (box.left < clip.left || box.right > clip.right) row.scrollBy({ left: box.left - clip.left - (clip.width - box.width) / 2, behavior: 'instant' });
    }
    function fallbackOpen(panel, control) {
      // Only a recognized tab group is changed; unrelated tabs on the page stay intact.
      const siblings = Array.from(panel.parentElement.children).filter(function (element) { return element.matches('.panel, [role="tabpanel"]'); });
      const flatsome = panel.parentElement.matches('.tab-panels') && !!panel.closest('.tabbed-content');
      siblings.forEach(function (sibling) {
        const active = sibling === panel;
        sibling.classList.toggle('active', active); sibling.setAttribute('aria-hidden', String(!active));
        if (active) { sibling.hidden = false; sibling.inert = false; }
        else if (!flatsome) sibling.hidden = true;
        const trigger = tabControl(sibling);
        if (trigger) {
          trigger.setAttribute('aria-selected', String(active)); trigger.tabIndex = active ? 0 : -1;
          if (trigger.parentElement.matches('li')) trigger.parentElement.classList.toggle('active', active);
        }
      });
      document.dispatchEvent(new CustomEvent('fptHubTabOpened', { detail: { panelId: panel.id, controlId: control.id || '' } }));
    }
    async function openTarget(element, request) {
      for (const panel of panelChain(element)) {
        if (request !== navigationId) return false;
        const control = tabControl(panel);
        if (visible(panel)) { revealTabControl(control); continue; }
        if (!control || control.matches(':disabled, [aria-disabled="true"]')) return false;
        // Let Flatsome perform its own activation and widget lifecycle first.
        control.click();
        await frameReady();
        if (request !== navigationId) return false;
        if (!visible(panel)) { fallbackOpen(panel, control); await frameReady(); }
        if (!visible(panel)) return false;
        revealTabControl(control);
      }
      await frameReady();
      return request === navigationId && visible(element);
    }
    // Each marker sits right before its title block; land on the title itself.
    function landing(item) {
      const title = item.section.nextElementSibling?.querySelector('h1,h2,h3');
      return title && visible(title) ? title : item.section;
    }

    function behavior() { return reduced.matches ? 'instant' : 'smooth'; }
    function interacting() { return !!drag || performance.now() < gestureUntil; }
    function arrowMetrics(){return {max:scroller.scrollWidth-scroller.clientWidth,left:scroller.scrollLeft};}
    function paintArrows({max,left}) {
      if (previous) { if(previous.hidden!==(max<=2))previous.hidden=max<=2;if(previous.disabled!==(left<=2))previous.disabled=left<=2; }
      if (next) { if(next.hidden!==(max<=2))next.hidden=max<=2;if(next.disabled!==(left>=max-2))next.disabled=left>=max-2; }
      if(scroller.classList.contains('is-draggable')!==(max>2))scroller.classList.toggle('is-draggable',max>2);
    }
    function updateArrows(){paintArrows(arrowMetrics());}
    function property(element,name,value){if(element.style.getPropertyValue(name)!==value)element.style.setProperty(name,value);}
    function reveal(link, force) {
      if (!link || (!force && interacting())) return;
      const box = link.getBoundingClientRect(), container = scroller.getBoundingClientRect();
      if (box.left < container.left + 3 || box.right > container.right - 3) {
        scroller.scrollBy({ left: box.left - container.left - (container.width - box.width) / 2, behavior: behavior() });
      }
    }
    function mark(item, force) {
      if (item !== current) {
        current = item;
        links.forEach(function (link) { link.removeAttribute('aria-current'); });
        if (item) { item.link.setAttribute('aria-current', 'location'); reveal(item.link, force); }
      } else if (force && item) reveal(item.link, true);
    }
    function measure() {
      let edge = 0;
      headers.forEach(function (element) {
        const style = getComputedStyle(element), box = element.getBoundingClientRect();
        const pinned = style.position === 'fixed' || style.position === 'sticky' || element.closest('.stuck');
        if (pinned && style.visibility !== 'hidden' && box.height && box.bottom > 0 && box.top <= edge + 1) edge = Math.max(edge, box.bottom);
      });
      // Round toward the header, avoiding a fractional-pixel gap on mobile.
      const pixels = window.devicePixelRatio || 1;
      const top = origin.getBoundingClientRect().top;
      const wasPinned = nav.classList.contains('is-pinned');
      const pinned = wasPinned ? top <= edge + 2 : top < edge - 1;
      let height=nav.getBoundingClientRect().height,arrows=arrowMetrics();
      property(nav,'--fpt-hub-top',(Math.floor(edge * pixels) / pixels)+'px');
      if (wasPinned !== pinned) {
        nav.classList.toggle('is-pinned', pinned);
        if (pinned) document.body.append(nav); else origin.append(nav);
        // The compact menu has a different size. Re-read only on this transition.
        height=nav.getBoundingClientRect().height;arrows=arrowMetrics();
      }
      offset = Math.ceil(edge + height + TITLE_GAP);
      property(document.documentElement,'--fpt-hub-scroll-offset',offset+'px');
      paintArrows(arrows);
      if (wasPinned !== pinned && current) reveal(current.link);
    }
    function spy() {
      if (destination) { mark(destination); return; }
      const sorted = positions().sort((a,b)=>a.top-b.top);
      if (!sorted.length) { mark(null); return; }
      let selected = null;
      sorted.forEach(function (row) { if (row.top <= offset + 2) selected = row.item; });
      if (!selected && sorted[0].top < innerHeight * .72) selected = sorted[0].item;
      const last = sorted[sorted.length - 1].item;
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) selected = last;
      if (end && end.getBoundingClientRect().top <= offset + 2) selected = null;
      mark(selected);
    }
    function positions(){return items.filter(item=>visible(item.section)).map(item=>({item,top:landing(item).getBoundingClientRect().top}));}
    function schedule() {
      if (destroyed || frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0; measure(); spy();
        // Flatsome moves its fixed header with transforms: ResizeObserver does
        // not fire for those frames. Follow until the header finishes moving.
        if (headers.some(function (element) {
          return element.getAnimations && element.getAnimations().some(function (motion) { return motion.pending || motion.playState === 'running'; });
        })) schedule();
      });
    }
    function targetTop(item) {
      const goal = scrollY + landing(item).getBoundingClientRect().top - offset;
      return Math.max(0, Math.min(goal, document.documentElement.scrollHeight - innerHeight));
    }
    function cancelAnimation() {
      navigationId++;
      if (animation) cancelAnimationFrame(animation.frame);
      animation = null; destination = null;
    }
    async function go(item, updateHistory) {
      if(destroyed)return;
      cancelAnimation();
      const request = navigationId;
      destination = item; mark(item, true);
      if (!await openTarget(item.section, request)) {
        if (request === navigationId) { destination = null; schedule(); }
        return;
      }
      measure();
      if (updateHistory && location.hash !== item.link.hash) history.pushState(null, '', item.link.hash);
      if (!item.section.hasAttribute('tabindex')) item.section.tabIndex = -1;
      item.section.focus({ preventScroll: true });
      mark(item, true);
      const state = { start: scrollY, time: performance.now(), frame: 0,
        duration: reduced.matches ? 0 : Math.min(680, 360 + Math.abs(targetTop(item) - scrollY) * .1) };
      animation = state;
      function tick(time) {
        if (animation !== state) return;
        if (!visible(item.section)) { cancelAnimation(); schedule(); return; }
        measure();
        const progress = state.duration ? Math.min(1, (time - state.time) / state.duration) : 1;
        const eased = progress < .5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        const goal = targetTop(item);
        const top = state.start + (goal - state.start) * eased;
        if (Math.abs(top - scrollY) > .5) window.scrollTo({ top: top, behavior: 'instant' });
        if (time - state.time >= state.duration + SETTLE) {
          animation = null; destination = null; mark(item); reveal(item.link); schedule();
        } else state.frame = requestAnimationFrame(tick);
      }
      state.frame = requestAnimationFrame(tick);
    }
    items.forEach(function (item) {
      listen(item.link,'click', function (event) {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); event.stopPropagation(); go(item, true);
      });
    });
    // The dots on the right edge land the same way as the menu.
    listen(document,'click', function (event) {
      const dot = event.target.closest?.('.scroll-to-bullets a');
      const item = dot && items.find(function (entry) { return entry.link.hash === dot.hash; });
      if (!item || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault(); event.stopPropagation(); go(item, true);
    }, true);
    function step(direction) {
      gestureUntil = performance.now() + 700;
      scroller.scrollBy({ left: direction * scroller.clientWidth * .75, behavior: behavior() });
    }
    if (previous) listen(previous,'click', function () { step(-1); });
    if (next) listen(next,'click', function () { step(1); });

    // Touch remains native, including vertical page scroll and horizontal momentum.
    listen(scroller,'touchstart', function () { gestureUntil = Infinity; }, { passive: true });
    function touchFinished() { gestureUntil = performance.now() + 900; }
    listen(scroller,'touchend', touchFinished, { passive: true });
    listen(scroller,'touchcancel', touchFinished, { passive: true });
    listen(scroller,'wheel', function (event) { if (Math.abs(event.deltaX) > 0 || event.shiftKey) gestureUntil = performance.now() + 900; }, { passive: true });

    // Mouse drag works over links; short movements still count as an ordinary click.
    listen(scroller,'pointerdown', function (event) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || event.ctrlKey || event.metaKey || scroller.scrollWidth <= scroller.clientWidth + 2) return;
      suppressClick = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: scroller.scrollLeft, moved: false };
    });
    listen(scroller,'pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy))) return;
      if (!drag.moved) {
        drag.moved = true; suppressClick = true; cancelAnimation();
        scroller.setPointerCapture(event.pointerId); scroller.classList.add('is-dragging');
      }
      event.preventDefault();
      pendingLeft = drag.left - dx;
      if (!dragFrame) dragFrame = requestAnimationFrame(function () { dragFrame = 0; scroller.scrollLeft = pendingLeft; });
    });
    function endDrag() {
      if (!drag) return;
      if (dragFrame) { cancelAnimationFrame(dragFrame); dragFrame = 0; scroller.scrollLeft = pendingLeft; }
      const state = drag; drag = null;
      if (scroller.hasPointerCapture(state.id)) scroller.releasePointerCapture(state.id);
      scroller.classList.remove('is-dragging');
      if (state.moved) gestureUntil = performance.now() + 900;
      setTimeout(function () { suppressClick = false; }, 120);
    }
    listen(window,'pointerup', endDrag);
    listen(window,'pointercancel', endDrag);
    listen(scroller,'lostpointercapture', endDrag);
    listen(scroller,'dragstart', function (event) { event.preventDefault(); });
    listen(scroller,'click', function (event) { if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    listen(scroller,'scroll', updateArrows, { passive: true });
    listen(nav,'transitionend', function (event) { if (event.target === nav && event.propertyName === 'height') { measure(); if (current) reveal(current.link); } });
    listen(window,'scroll', schedule, { passive: true });
    listen(window,'wheel', cancelAnimation, { passive: true });
    listen(window,'touchstart', cancelAnimation, { passive: true });
    listen(window,'keydown', function (event) { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) cancelAnimation(); });
    listen(window,'resize', function (event) { if (event.isTrusted) cancelAnimation(); schedule(); if (current) reveal(current.link); });
    listen(window,'hashchange', function () { const item = items.find(function (item) { return item.link.hash === location.hash; }); if (item) go(item, false); });
    const observer = new ResizeObserver(schedule);
    observer.observe(nav);
    const panels = new Set(items.flatMap(function (item) { return panelChain(item.section); }));
    const panelObserver = new MutationObserver(schedule);
    panels.forEach(function (panel) { panelObserver.observe(panel, { attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden', 'style'] }); observer.observe(panel); });
    const headerObserver = new MutationObserver(schedule);
    headers.forEach(function (element) {
      observer.observe(element);
      headerObserver.observe(element, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      ['transitionrun', 'transitionend', 'transitioncancel', 'animationstart', 'animationend', 'animationcancel'].forEach(function (type) { listen(element,type, schedule); });
    });
    function loaded() {
      const item = items.find(function (item) { return item.link.hash === location.hash; });
      if (item) go(item, false); else schedule();
    }
    if (document.readyState === 'complete') loaded(); else listen(window,'load', loaded, { once: true });
    instances.set(nav,{origin,stale(){return links.length!==nav.querySelectorAll('.fpt-hub-anchor__link').length || bindings.some(b=>!nav.contains(b.link)||b.href!==b.link.href||b.target!==linkTarget(b.link));},destroy(){
      destroyed=true;cancelAnimation();endDrag();cancelAnimationFrame(frame);cancelAnimationFrame(dragFrame);
      controller.abort();observer.disconnect();panelObserver.disconnect();headerObserver.disconnect();
      delete nav.dataset.fptHubReady;nav.classList.remove('is-pinned');
      // A portaled menu belongs to its holder, even while it lives under body.
      if(origin.isConnected && (nav.parentElement===origin || nav.parentElement===document.body))origin.replaceWith(nav);
      else {if(!origin.isConnected && nav.parentElement===document.body)nav.remove();origin.remove();}
    }});
    schedule();

    function upgrade(menu) {
      const row = menu.querySelector('.fpt-hub-anchor__scroller');
      if (!row) return;
      if (!row.parentElement.classList.contains('fpt-hub-anchor__inner')) {
        const inner = document.createElement('div'); inner.className = 'fpt-hub-anchor__inner';
        row.before(inner); inner.append(row);
      }
      if (!row.id) {
        let number = 1;
        while (document.getElementById('fpt-hub-scroller-' + number)) number++;
        row.id = 'fpt-hub-scroller-' + number;
      }
      function arrow(previous) {
        const attribute = previous ? 'data-fpt-hub-previous' : 'data-fpt-hub-next';
        let button = menu.querySelector('[' + attribute + ']');
        if (!button) {
          button = document.createElement('button'); button.type = 'button';
          button.className = 'fpt-hub-anchor__arrow'; button.setAttribute(attribute, '');
          button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="' + (previous ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6') + '"/></svg>';
          if (previous) row.before(button); else row.after(button);
        }
        button.setAttribute('aria-controls', row.id);
        button.setAttribute('aria-label', previous ? 'Xem nhóm gói phía trước' : 'Xem nhóm gói tiếp theo');
      }
      arrow(true); arrow(false);
      row.querySelectorAll('.fpt-hub-anchor__link').forEach(function (link) {
        let id;
        try { id = decodeURIComponent(new URL(link.href, location.href).hash.slice(1)); } catch (_) { return; }
        const definition = definitions.find(function (entry) { return entry.id === id; });
        const label = definition ? definition.label : link.textContent.trim();
        link.setAttribute('aria-label', label);
        if (!link.querySelector('.fpt-hub-anchor__label--full')) {
          link.textContent = '';
          const full = document.createElement('span'); full.className = 'fpt-hub-anchor__label--full'; full.textContent = label;
          const short = document.createElement('span'); short.className = 'fpt-hub-anchor__label--short'; short.textContent = definition ? definition.short : label;
          link.append(full, short);
        }
      });
    }
  }
  function cleanup() {
    instances.forEach((item,nav)=>{if(!nav.isConnected || !item.origin.isConnected){item.destroy();instances.delete(nav);}});
  }
  function refresh() {
    cleanup();
    instances.forEach((item,nav)=>{if(item.stale()){item.destroy();instances.delete(nav);if(nav.isConnected)init(nav);}});
  }
  function boot(scope) {
    scope=scope?.querySelectorAll?scope:document;refresh();
    if(scope.matches?.('.fpt-hub-anchor'))init(scope);
    scope.querySelectorAll('.fpt-hub-anchor').forEach(init);
  }
  window.FTMNavigationCleanup=cleanup;
  window.FTMNavigationRefresh=refresh;
  window.FTMNavigationInit=boot;
  if (!window.FTMAssets) if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
})();
