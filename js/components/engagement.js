(function () {
  'use strict';
  const mobile=matchMedia('(max-width:849px)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
  let packageBlocked=false, frame=0, idleTimer=0, lastY=scrollY, lastMotionAt=-Infinity;
  let bars=[];const barBindings=new Map();
  const revealed=new WeakSet();
  function region() { return document.querySelector('[data-ftm-location]')?.value || document.querySelector('[data-ftm-group="package"]')?.dataset.ftmRegion || 'toan-quoc'; }
  function progress() { const range=document.documentElement.scrollHeight-innerHeight;return range>0?scrollY/range:0; }
  function syncBars() {
    clearTimeout(idleTimer);
    const elapsed=performance.now()-lastMotionAt;
    let wait=0,visibilityChanged=false;
    const blocked=packageBlocked||document.body.classList.contains('ftm-package-dock-visible')||!!document.querySelector('dialog[open],.fpt-register-modal.is-open')||document.hidden;
    bars.forEach(bar=>{
      const current=bar.dataset.ftmCta===(mobile.matches?'mobile':'desktop');
      if(current && !revealed.has(bar) && (bar.dataset.reveal==='always'||progress()>=.1))revealed.add(bar);
      const show=current&&revealed.has(bar)&&!blocked;
      if(bar.classList.contains('is-visible')!==show){visibilityChanged=true;bar.classList.toggle('is-visible',show);}
      if(bar.inert===show)bar.inert=!show;if(bar.getAttribute('aria-hidden')!==String(!show))bar.setAttribute('aria-hidden',String(!show));
      const delay=Math.max(500,Math.min(5000,Number(bar.dataset.expandDelay)||1800));
      const hold=elapsed<delay;
      bar.classList.toggle('is-compact',bar.dataset.mode==='bar'&&show&&hold&&bar.dataset.compact==='1'&&!bar.matches(':focus-within')&&!(fine.matches&&bar.matches(':hover')));
      if(bar.dataset.mode==='bar'&&current&&show&&hold&&bar.dataset.compact==='1')wait=delay-elapsed;
    });
    if(wait>0)idleTimer=setTimeout(syncBars,wait+20);
    if(visibilityChanged)window.FTMOrb?.sync();
  }
  function onScroll() {
    const nextY=scrollY;
    if(Math.abs(nextY-lastY)<.5)return;
    lastY=nextY;lastMotionAt=performance.now();
    if(frame||!bars.some(bar=>bar.dataset.ftmCta===(mobile.matches?'mobile':'desktop')&&(!revealed.has(bar)||(bar.dataset.mode==='bar'&&bar.dataset.compact==='1'))))return;
    frame=requestAnimationFrame(()=>{
      frame=0;syncBars();
    });
  }
  function open(options) {
    if(window.FTMRegistration&&window.FTMAddressPicker)return window.FTMRegistration.open(options);
    const trigger=options.trigger;trigger?.setAttribute('aria-busy','true');
    window.FTMAssets?.load('registration').then(()=>window.FTMRegistration.open(options)).catch(()=>{if(trigger){trigger.title='Chưa tải được form. Bấm lại để thử.';}}).finally(()=>trigger?.removeAttribute('aria-busy'));
  }
  function close(){window.FTMRegistration?.close();}
  document.addEventListener('click',event=>{const button=event.target.closest('[data-ftm-cta-action]');if(!button||button.closest('.ftm-cta-preview,.ftm-basic-preview'))return;const action=button.dataset.ftmCtaAction;if(button.getAttribute('aria-disabled')==='true'){event.preventDefault();return;}if(action==='register'){event.preventDefault();open({trigger:button,source:'floating_cta'});}});
  // Buttons that open the quick-register, callback or upgrade dialog.
  document.addEventListener('click',function(event){
    var trigger = event.target.closest('[data-fpt-lead-action]');
    if(!trigger)return;
    var action = trigger.dataset.fptLeadAction;
    if(!['quick-register','callback','upgrade'].includes(action))return;
    event.preventDefault();
    open({trigger,callback:action==='callback',upgrade:action==='upgrade',source:trigger.dataset.fptLeadSource||'signup-block'});
  });
  function cleanup(){
    barBindings.forEach((controller,bar)=>{if(!bar.isConnected){controller.abort();barBindings.delete(bar);}});bars=[...barBindings.keys()];
  }
  function init(scope=document){
    scope=scope?.querySelectorAll?scope:document;cleanup();
    const found=[...scope.querySelectorAll('[data-ftm-cta]:not(.ftm-cta-preview)')];if(scope.matches?.('[data-ftm-cta]:not(.ftm-cta-preview)'))found.unshift(scope);
    found.forEach(bar=>{if(barBindings.has(bar))return;const controller=new AbortController(),options={signal:controller.signal};barBindings.set(bar,controller);['pointerenter','pointerleave','focusin'].forEach(type=>bar.addEventListener(type,syncBars,options));bar.addEventListener('focusout',()=>requestAnimationFrame(syncBars),options);});
    bars=[...barBindings.keys()];syncBars();window.FTMOrb?.init(scope);
  }
  document.addEventListener('fptPackageDockVisibility',event=>{packageBlocked=!!event.detail?.blocked;syncBars();});
  document.addEventListener('visibilitychange',()=>syncBars());
  new MutationObserver(records=>{if(records.some(record=>record.attributeName==='open'||(record.type==='childList'&&Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(el=>el.nodeType===1&&el.matches('dialog')))))syncBars();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',()=>syncBars());window.addEventListener('pageshow',()=>syncBars());mobile.addEventListener('change',()=>syncBars());
  document.addEventListener('ftmContactVisibility',syncBars);
  window.FTMContact={open,close,region,init,cleanup};init();
})();
