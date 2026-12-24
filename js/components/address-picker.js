(() => {
  'use strict';
  const mounted=new WeakMap();let active=null,sequence=0,positionFrame=0;
  const normalize=value=>value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  function close(){cancelAnimationFrame(positionFrame);positionFrame=0;if(!active)return;const state=active;active=null;state.close();}
  function schedulePosition(){if(active&&!positionFrame)positionFrame=requestAnimationFrame(()=>{positionFrame=0;active?.position();});}
  // search:false gives a plain dropdown: same list, no typing and no on-screen keyboard.
  function mount(select,placeholder,{search=true}={}){
    if(!select)return;if(mounted.has(select)){mounted.get(select).sync();return;}
    const input=document.createElement('input'),wrap=document.createElement('span'),id='ftm-address-'+(++sequence);
    wrap.className='ftm-address-picker';input.className='ftm-address-input';input.type='text';input.id=id;input.placeholder=placeholder;input.autocomplete='off';input.spellcheck=false;
    input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete',search?'list':'none');if(!search){input.classList.add('is-select');input.inputMode='none';input.addEventListener('beforeinput',event=>event.preventDefault());}input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',id+'-list');input.setAttribute('aria-haspopup','listbox');
    if(select.getAttribute('aria-labelledby'))input.setAttribute('aria-labelledby',select.getAttribute('aria-labelledby'));
    else input.setAttribute('aria-label',select.getAttribute('aria-label')||select.closest('label')?.textContent.trim()||placeholder);
    const label=select.labels?.[0]||select.closest('label');if(label){label.htmlFor=id;if(!input.hasAttribute('aria-labelledby')){label.id||=id+'-label';input.setAttribute('aria-labelledby',label.id);input.removeAttribute('aria-label');}}
    select.before(wrap);wrap.append(select,input);select.classList.add('ftm-address-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    let popup=null,rows=[],index=-1;
    function position(){
      if(!popup)return;if(!input.isConnected){close();return;}
      const rect=input.getBoundingClientRect(),view=window.visualViewport,bottom=view?view.offsetTop+view.height:innerHeight,top=view?.offsetTop||0;
      const below=bottom-rect.bottom-12,above=rect.top-top-12,up=below<160&&above>below,height=Math.max(60,Math.min(284,up?above:below));
      const width=Math.min(rect.width,innerWidth-16)+'px',left=Math.max(8,Math.min(rect.left,innerWidth-rect.width-8))+'px',maxHeight=height+'px';
      // Only a changed width needs remeasurement after wrapping option text.
      const widthChanged=popup.style.width!==width;
      let contentHeight=up&&!widthChanged?popup.scrollHeight:0;
      if(widthChanged)popup.style.width=width;
      if(up&&widthChanged)contentHeight=popup.scrollHeight;
      const y=(up?Math.max(top+8,rect.top-Math.min(contentHeight,height)-5):rect.bottom+5)+'px';
      if(popup.style.left!==left)popup.style.left=left;if(popup.style.maxHeight!==maxHeight)popup.style.maxHeight=maxHeight;
      if(popup.style.top!==y)popup.style.top=y;
    }
    function sync(){input.disabled=select.disabled;input.setAttribute('aria-required',String(select.required));if(active?.select!==select)input.value=select.value?select.selectedOptions[0]?.textContent||'':'';if(select.disabled&&active?.select===select)close();}
    function choose(option){select.value=option.value;input.setCustomValidity('');input.value=option.textContent;close();select.dispatchEvent(new Event('change',{bubbles:true}));input.focus({preventScroll:true});}
    function highlight(next){index=next;rows.forEach((row,i)=>row.classList.toggle('is-active',i===index));if(rows[index]){input.setAttribute('aria-activedescendant',rows[index].id);rows[index].scrollIntoView({block:'nearest'});}else input.removeAttribute('aria-activedescendant');}
    function render(query=''){
      popup.replaceChildren();rows=[];index=-1;input.removeAttribute('aria-activedescendant');
      const tokens=normalize(query.trim()).split(/\s+/).filter(Boolean);
      [...select.options].filter(o=>o.value&&!o.disabled&&tokens.every(t=>normalize(o.textContent+' '+(o.dataset.search||'')).includes(t))).forEach((option,i)=>{
        const row=document.createElement('div');row.className='ftm-address-option';row.id=id+'-option-'+i;row.setAttribute('role','option');row.setAttribute('aria-selected',String(option.selected));row.textContent=option.textContent;
        if(option.dataset.hint){const hint=document.createElement('small');hint.textContent=option.dataset.hint;row.append(hint);}
        row.addEventListener('pointerdown',event=>event.preventDefault());row.onclick=()=>choose(option);row.dataset.value=option.value;popup.append(row);rows.push(row);
      });
      if(!rows.length){const empty=document.createElement('p');empty.className='ftm-address-empty';empty.setAttribute('role','status');empty.textContent='Không tìm thấy kết quả.';popup.append(empty);}
      position();
    }
    function open(){
      if(input.disabled||active?.select===select)return;close();popup=document.createElement('div');popup.className='ftm-address-options';popup.id=id+'-list';popup.setAttribute('role','listbox');popup.setAttribute('aria-label',placeholder);
      (input.closest('dialog')||document.body).append(popup);
      if(typeof popup.showPopover==='function'){popup.setAttribute('popover','manual');popup.showPopover();}
      active={select,input,popup,position,close(){if(typeof popup?.hidePopover==='function'){try{popup.hidePopover();}catch(_){}}popup?.remove();popup=null;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');sync();}};
      input.setAttribute('aria-expanded','true');render();
      const current=rows.findIndex(row=>row.getAttribute('aria-selected')==='true');if(current>=0)highlight(current);
    }
    input.addEventListener('click',()=>{if(!search&&active?.select===select)close();else open();});
    input.addEventListener('input',()=>{input.setCustomValidity('');if(select.value){select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));}open();render(input.value);});
    input.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&active?.select===select){event.preventDefault();event.stopPropagation();close();return;}
      if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();open();highlight(Math.max(0,Math.min(rows.length-1,index+(event.key==='ArrowDown'?1:-1))));}
      if(!search&&(event.key===' '||event.key==='Enter')&&active?.select!==select){event.preventDefault();open();return;}
      if((event.key==='Enter'||(!search&&event.key===' '))&&active?.select===select){event.preventDefault();if(rows[index])choose([...select.options].find(o=>o.value===rows[index].dataset.value));}
      if(event.key==='Tab'&&active?.select===select)close();
    });
    select.addEventListener('change',sync);
    select.addEventListener('invalid',event=>{event.preventDefault();input.setCustomValidity('Vui lòng chọn một mục trong danh sách.');input.focus();input.reportValidity();open();});
    select.form?.addEventListener('reset',()=>queueMicrotask(()=>{if(active?.select===select)close();input.setCustomValidity('');sync();}));
    new MutationObserver(()=>{sync();if(active?.select===select)render(input.value);}).observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','required']});
    mounted.set(select,{sync});sync();
  }
  document.addEventListener('pointerdown',event=>{if(active&&!active.input.contains(event.target)&&!active.popup.contains(event.target))close();});
  document.addEventListener('scroll',event=>{if(active&&!active.popup.contains(event.target))schedulePosition();},{capture:true,passive:true});
  window.addEventListener('resize',schedulePosition);window.visualViewport?.addEventListener('resize',schedulePosition);
  window.FTMAddressPicker={mount,cleanup(){if(active&&!active.input.isConnected)close();}};
})();
