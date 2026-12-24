(function(){
  'use strict';
  let state, dialog, previousOverflow='';
  const node=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;};
  const regions=()=>window.FTM_CONFIG?.regions||{};
  const label=()=>state.rule.locked?state.rule.label:regions()[state.selected]?.label;

  function openDialog(button){
    if(state.rule.locked||dialog)return;
    const box=dialog=node('dialog','ftm-region-dialog');box.setAttribute('aria-labelledby','ftm-region-title');box.tabIndex=-1;box.autofocus=true;
    const header=node('header'),title=node('h2','','Chọn địa chỉ lắp đặt');title.id='ftm-region-title';
    const close=node('button','ftm-region-close');close.type='button';close.setAttribute('aria-label','Đóng chọn địa chỉ');close.onclick=()=>box.close();
    close.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l16 16M20 4L4 20"/></svg>';
    header.append(title,close);
    const notice=node('p','ftm-region-notice');
    notice.innerHTML='<span aria-hidden="true">📍</span><span>Tỉnh/Thành phố đã cập nhật theo địa giới sau sáp nhập. Bạn chọn thêm <strong>phường/xã</strong> để được hỗ trợ đúng nơi lắp đặt.</span>';
    const lead=node('p','ftm-region-lead','Bạn vui lòng xác nhận vị trí lắp đặt để cập nhật giá cước và ưu đãi chính xác nhất');
    const province=node('select'),ward=node('select');province.setAttribute('aria-label','Tỉnh/Thành phố');ward.setAttribute('aria-label','Phường/Xã');
    const status=node('p','ftm-region-status');status.setAttribute('role','status');status.hidden=true;
    const retry=node('button','ftm-region-retry','Tải lại danh sách phường/xã');retry.type='button';retry.hidden=true;
    const confirm=node('button','ftm-region-confirm','Xác nhận');confirm.type='button';
    box.append(header,notice,lead,province,ward,status,retry,confirm);document.body.append(box);

    let rows=null,failed=false;
    const code=()=>regions()[province.value]?.province;
    // If the ward list cannot be loaded, the province alone still sets the price.
    const refresh=()=>{confirm.disabled=!province.value||(!ward.value&&!failed);};
    function fillWards(value=''){
      const wards=rows?.find(row=>String(row.code)===code())?.wards||[];
      ward.replaceChildren(new Option('Chọn phường/xã',''),...wards.map(item=>new Option(item.name,String(item.code))));
      ward.disabled=!wards.length;ward.value=value;ward.dispatchEvent(new Event('change'));
    }
    async function loadWards(){
      failed=false;retry.hidden=true;status.hidden=false;status.textContent='Đang tải danh sách phường/xã…';refresh();
      try{rows=await window.FTMPlaces.load(window.FTM_CONFIG.locationsUrl);status.hidden=true;}
      catch(_){failed=true;status.textContent='Chưa tải được phường/xã. Bạn vẫn có thể xác nhận tỉnh/thành phố để xem giá.';retry.hidden=false;}
      if(dialog!==box)return;
      const known=window.FTMRegion.address;fillWards(known&&known.provinceCode===code()?known.wardCode:'');
    }
    province.append(new Option('Chọn tỉnh/thành phố',''),...window.FTMRegion.provinceOptions());
    province.value=regions()[state.selected]?.province?state.selected:'';
    ward.append(new Option('Chọn phường/xã',''));ward.disabled=true;
    window.FTMAddressPicker.mount(province,'Chọn tỉnh/thành phố');window.FTMAddressPicker.mount(ward,'Chọn phường/xã');
    province.addEventListener('change',()=>fillWards());ward.addEventListener('change',refresh);
    retry.onclick=loadWards;
    confirm.onclick=()=>{const region=province.value,address={provinceCode:code(),wardCode:ward.value,wardName:ward.value?ward.selectedOptions[0].textContent:''};box.close();state.choose(region);window.FTMRegion.setAddress(address);};

    // Keep the dialog centred in the visible area while the on-screen keyboard is open.
    const view=window.visualViewport,watching=new AbortController();
    const place=()=>{if(!view)return;box.style.setProperty('--ftm-view-height',view.height+'px');box.style.setProperty('--ftm-view-bottom',Math.max(0,innerHeight-view.height-view.offsetTop)+'px');};
    ['resize','scroll'].forEach(type=>view?.addEventListener(type,place,{signal:watching.signal}));place();

    let pressedOutside=false;
    const outside=event=>{const r=box.getBoundingClientRect();return event.target===box&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom);};
    box.addEventListener('pointerdown',event=>{pressedOutside=outside(event);});
    box.addEventListener('click',event=>{if(pressedOutside&&outside(event))box.close();});
    box.addEventListener('close',()=>{watching.abort();box.remove();dialog=null;window.FTMAddressPicker.cleanup();document.body.style.overflow=previousOverflow;button.setAttribute('aria-expanded','false');button.focus({preventScroll:true});},{once:true});
    button.setAttribute('aria-expanded','true');previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';box.showModal();box.focus({preventScroll:true});loadWards();
  }

  window.FTMLocation={mount(next){
    const changed=state&&(state.rule.locked!==next.rule.locked||state.rule.first!==next.rule.first);state=next;if(changed&&dialog?.open)dialog.close();
    document.querySelectorAll('[data-ftm-location-wrap]').forEach(wrap=>{
      let button=wrap.querySelector('.ftm-location-trigger');
      if(!button){button=node('button','ftm-location-trigger');button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');wrap.append(button);wrap.classList.add('is-enhanced');}
      button.onclick=()=>openDialog(button);button.textContent=label();button.title=label();button.disabled=state.rule.locked;button.setAttribute('aria-label','Khu vực giá: '+label());
    });
    document.querySelectorAll('[data-ftm-location-open]').forEach(button=>{button.textContent=label();button.disabled=state.rule.locked;button.onclick=()=>openDialog(button);});
    document.querySelectorAll('[data-ftm-location-hint]').forEach(el=>{el.textContent=el.dataset.ftmCustomHint || (state.rule.locked?'Giá áp dụng cho khu vực của trang này.':'Chọn để thay đổi theo khu vực của bạn nhé.');});
  }};
})();
