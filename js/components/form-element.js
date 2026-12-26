(() => {
  'use strict';
  const cfg=window.FTM_FORM||{},mounted=new WeakSet(),waiting=new Set();
  const viewport=window.IntersectionObserver?new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)mount(entry.target);}),{rootMargin:'300px 0px'}):null;
  const places=()=>window.FTMPlaces.load(cfg.places);
  function mount(form){
    viewport?.unobserve(form);waiting.delete(form);
    if(mounted.has(form))return;let schema;try{schema=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(form.dataset.config),c=>c.charCodeAt(0))));}catch(_){return;}mounted.add(form);form.dataset.ready='1';
    const status=form.querySelector('.ftm-form-status'),submit=form.querySelector('[type=submit]'),retry=form.querySelector('.ftm-form-retry'),province=form.elements.namedItem('province'),ward=form.elements.namedItem('ward');let rows=[],pending=false,loaded=!province;
    function message(text,error=false){status.hidden=!text;status.textContent=text;status.classList.toggle('is-error',error);}
    function options(select,items,label){select.replaceChildren(new Option(label,''));items.forEach(item=>select.add(new Option(item.name,String(item.code))));select.disabled=false;}
    // Cities first (Hà Nội and Hồ Chí Minh on top), then provinces, with the former provinces as hints.
    function provinces(){
      const names=new Map(rows.map(row=>[String(row.code),row.name])),regions=window.FTM_CONFIG.regions;
      const items=window.FTMRegion.provinceOptions().map(option=>{option.value=regions[option.value].province;option.textContent=names.get(option.value);return option;});
      const isCity=option=>option.textContent.startsWith('Thành phố');
      province.replaceChildren(new Option('Chọn Tỉnh / Thành phố',''),...items.filter(isCity),...items.filter(option=>!isCity(option)));province.disabled=false;
    }
    function syncWard(){if(!ward)return;const p=rows.find(row=>String(row.code)===province.value);options(ward,p?.wards||[],'Chọn Phường / Xã');ward.disabled=!p;}
    function prefill(){const known=window.FTMRegion?.address;if(!known||!rows.some(row=>String(row.code)===known.provinceCode))return;province.value=known.provinceCode;province.dispatchEvent(new Event('change'));if(ward){ward.value=known.wardCode;ward.dispatchEvent(new Event('change'));}}
    let addressPending=null;
    function load(){
      if(loaded||!province)return Promise.resolve();if(addressPending)return addressPending;
      addressPending=(async()=>{submit.disabled=true;retry.hidden=true;message('Đang tải danh sách địa chỉ…');try{rows=await places();if(!form.isConnected)return;provinces();syncWard();loaded=true;message('');prefill();}catch(_){loaded=false;message('Chưa tải được địa chỉ. Vui lòng thử lại.',true);retry.hidden=false;}finally{submit.disabled=false;addressPending=null;}})();return addressPending;
    }
    if(province){
      province.disabled=false;window.FTMAddressPicker.mount(province,'Tìm tỉnh/thành');if(ward)window.FTMAddressPicker.mount(ward,'Tìm phường/xã');province.addEventListener('change',syncWard);retry.onclick=load;
      form.addEventListener('focusin',load);form.addEventListener('pointerdown',load,{passive:true});
      const reuse=()=>{if(form.isConnected&&!form.dataset.submitted)loaded?prefill():load();};
      document.addEventListener('fptAddressChosen',reuse);
      if(form.contains(document.activeElement)||window.FTMRegion?.address)load();
    }
    const phone=form.elements.namedItem('phone');phone.addEventListener('input',()=>phone.setCustomValidity(''));
    const services=[...form.querySelectorAll('[name="services[]"]')];services.forEach(input=>input.addEventListener('change',()=>services[0].setCustomValidity('')));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(pending||form.dataset.submitted)return;
      if(!loaded){await load();if(!loaded||!form.isConnected)return;}
      const digits=phone.value.replace(/\D/g,'').replace(/^84/,'0');phone.setCustomValidity(/^[+\d\s().-]+$/.test(phone.value.trim())&&/^0\d{9}$/.test(digits)?'':'Vui lòng nhập số điện thoại hợp lệ.');
      if(services.length)services[0].setCustomValidity(schema.field_services==='required'&&!services.some(i=>i.checked)?'Vui lòng chọn dịch vụ.':'');
      if(!form.reportValidity())return;
      const values={};Object.keys(schema).filter(k=>k.startsWith('field_')&&schema[k]!=='hidden').forEach(k=>{const name=k.slice(6),input=form.elements.namedItem(name);values[name]=name==='services'?services.filter(i=>i.checked).map(i=>i.value):input?.type==='checkbox'?(input.checked?'1':''):input?.tagName==='SELECT'?(input.value?input.selectedOptions[0].textContent:''):input?.value||'';});
      const payload={values,website:form.elements.namedItem('website').value,pageUrl:location.href};
      pending=true;submit.disabled=true;form.setAttribute('aria-busy','true');message('Đang gửi thông tin…');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
      try{const response=await window.sendForm(payload,controller.signal);const result=await response.json();if(!response.ok||result.success!==true)throw Error(result.message||'Chưa gửi được thông tin.');form.dataset.submitted='1';const success=document.createElement('p');success.className='ftm-form-success';success.tabIndex=-1;success.setAttribute('role','status');success.textContent=result.message;form.replaceChildren(success);success.focus({preventScroll:true});}
      catch(error){message(error.name==='AbortError'?'Chưa xác nhận được kết quả. Vui lòng chờ một phút hoặc gọi số điện thoại ở cuối trang.':error.message,true);submit.disabled=false;}
      finally{clearTimeout(timer);pending=false;form.removeAttribute('aria-busy');}
    });
  }
  function cleanup(){waiting.forEach(form=>{if(!form.isConnected){viewport?.unobserve(form);waiting.delete(form);}});}
  function init(scope,force=false){
    cleanup();scope=scope?.querySelectorAll?scope:document;
    const forms=[...scope.querySelectorAll('[data-ftm-form]')];if(scope.matches?.('[data-ftm-form]'))forms.unshift(scope);
    forms.forEach(form=>{if(mounted.has(form))return;if(force||!viewport)mount(form);else if(!waiting.has(form)){waiting.add(form);viewport.observe(form);}});
  }
  window.FTMFormInit=init;window.FTMFormCleanup=cleanup;
  if(!window.FTMAssets)if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
