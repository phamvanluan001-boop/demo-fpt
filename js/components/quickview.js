(function () {
  'use strict';
  let active=null;
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
  // Card flip: turn to the edge, swap the two faces, then turn the rest of the way.
  const HALF_TURN=210,reducedMotion=matchMedia('(prefers-reduced-motion: reduce)'),flips=new WeakMap();
  // A turning card moves its own snap edge, and the carousel would scroll after it.
  // Hold snapping while any card in the track is turning.
  const held=new Map();
  function holdSnap(track) {
    if(!track)return ()=>{};
    held.set(track,(held.get(track)||0)+1);track.style.scrollSnapType='none';
    return ()=>{const left=held.get(track)-1;if(left)held.set(track,left);else{held.delete(track);track.style.scrollSnapType='';}};
  }
  function flip(card,direction,swap,instant=false) {
    flips.get(card)?.finish();
    if(instant||reducedMotion.matches||!card.animate||!card.matches('.ftm-card')){swap();return;}
    const resting=getComputedStyle(card).transform,base=resting==='none'?'':resting+' ';
    const turn=(angle,scale)=>({transform:base+'perspective(1600px) rotateY('+angle+'deg) scale('+scale+')'});
    // Timers drive the swap, so the content never depends on frames being painted.
    const releaseSnap=holdSnap(card.closest('.ftm-carousel'));
    let swapped=false,animation=card.animate([turn(0,1),turn(90*direction,.93)],{duration:HALF_TURN,easing:'ease-in',fill:'forwards'});
    const show=()=>{if(!swapped){swapped=true;swap();}};
    const run={finish(){clearTimeout(run.timer);flips.delete(card);animation.cancel();show();releaseSnap();}};
    flips.set(card,run);
    run.timer=setTimeout(()=>{
      show();animation.cancel();
      animation=card.animate([turn(-90*direction,.93),turn(0,1)],{duration:HALF_TURN*1.3,easing:'cubic-bezier(.2,.7,.3,1)'});
      run.timer=setTimeout(run.finish,HALF_TURN*1.3);
    },HALF_TURN);
  }
  function close(focus=false,instant=false) {
    if(!active)return;
    const state=active;active=null;
    state.trigger.setAttribute('aria-expanded','false');
    flip(state.card,-1,()=>{
      state.originals.forEach(row=>{row.node.inert=row.inert;row.node.style.visibility=row.visibility;});
      state.panel.remove();
      if(focus&&state.trigger.isConnected)state.trigger.focus({preventScroll:true});
    },instant);
  }
  function sync() {
    if(!active)return;
    const d=window.FTMCatalog.data(active.card);
    active.price.textContent=d.price+' '+d.priceSuffix;active.note.textContent=d.locationNote;
  }
  function content(state,d) {
    state.extra.replaceChildren();
    (d.bundles||[]).forEach(item=>{
      const figure=el('figure'),img=el('img');img.src=item.image;img.alt=item.title||'';img.loading='lazy';
      figure.append(img,el('figcaption','',item.title));state.extra.append(figure);
    });
    const core=window.FTMCatalog.data(state.card);
    if(core.download||core.upload)state.extra.append(el('p','','↓ Download: '+core.download+' · ↑ Upload: '+core.upload));
    if(d.intro)state.extra.append(el('p','',d.intro));
    const list=el('ul');(d.points||[]).forEach(point=>list.append(el('li','',point)));state.extra.append(list);
    state.actions.querySelector('.ftm-detail-link')?.remove();
    if(d.detailUrl){const link=el('a','ftm-button ftm-more ftm-detail-link','Xem chi tiết');link.href=d.detailUrl;state.actions.append(link);}
    state.actions.hidden=!state.actions.childElementCount;
  }
  // Static page: details come from the card itself, no server request.
  function load(state) {
    const core=window.FTMCatalog.data(state.card);
    const points=Array.from(state.card.querySelectorAll('li'),item=>item.textContent.trim()).filter(Boolean);
    content(state,{...core,points});
  }
  function open(card,trigger) {
    if(!card)return;
    if(active?.card===card){close(true);return;}
    close();window.FPTPackageInlineRegister?.close();
    const d=window.FTMCatalog.data(card),panel=el('section','ftm-quick'),header=el('header'),body=el('div','ftm-quick-body');
    panel.tabIndex=-1;panel.setAttribute('aria-label','Xem nhanh '+d.packageName);
    const back=el('button','ftm-quick-close','‹ Quay lại');back.type='button';back.onclick=()=>close(true);
    header.append(el('h3','',d.packageName),back);panel.append(header);
    const price=el('strong','',d.price+' '+d.priceSuffix);price.dataset.ftmPrice='';
    const note=el('p','',d.locationNote),extra=el('div','ftm-quick-extra');extra.style.display='contents';
    body.append(price,note,extra);panel.append(body);
    const actions=el('div','ftm-quick-actions'),original=card.querySelector('[data-ftm-register]');
    if(original){const button=el('button','ftm-button ftm-register',original.textContent);button.type='button';button.onclick=()=>{close(false,true);original.click();};actions.append(button);}
    if(d.detailUrl){const link=el('a','ftm-button ftm-more ftm-detail-link','Xem chi tiết');link.href=d.detailUrl;actions.append(link);}
    actions.hidden=!actions.childElementCount;panel.append(actions);
    // Clicking an empty part of the back turns the card over again.
    panel.addEventListener('click',event=>{if(!event.target.closest('a,button')&&!flips.has(card)&&!String(getSelection()))close(true);});
    flips.get(card)?.finish();
    const originals=Array.from(card.children).map(node=>({node,inert:node.inert,visibility:node.style.visibility}));
    active={card,trigger,panel,price,note,extra,actions,originals};trigger.setAttribute('aria-expanded','true');
    load(active);
    flip(card,1,()=>{
      originals.forEach(row=>{row.node.inert=true;row.node.style.visibility='hidden';});
      card.append(panel);panel.focus({preventScroll:true});
    });
  }
  window.FTMQuickView={open,close,sync,cleanup(){if(active&&!active.card.isConnected)close(false,true);}};
})();
