(() => {
  'use strict';
  const config=window.FTM_CONFIG||{},regions=config.regions||{};
  let selected='toan-quoc',rule=pageRule([]),address=null;
  // Khu vực đã chọn được nhớ trong thẻ trình duyệt đang mở, để không mất khi chuyển giữa trang chủ và trang tin.
  if(!rule.locked&&config.rememberLocation){try{const saved=JSON.parse(sessionStorage.getItem('fpt_location'));if(regions[saved?.region]){selected=saved.region;address=saved.address;}}catch(_){}}
  function remember(){if(config.rememberLocation){try{sessionStorage.setItem('fpt_location',JSON.stringify({region:selected,address}));}catch(_){}}}
  function pageRule(locations){
    const server=config.pageRule||{},live=config.builderPreview===true,explicit=locations.find(key=>key!=='toan-quoc'&&regions[key]);
    const fallback=live?(regions[server.fallback]?server.fallback:'toan-quoc'):(server.locked?server.first:'toan-quoc');
    const first=!live&&server.locked&&server.source==='shortcode'?server.first:(explicit||fallback),family=regions[first]?.family||'toan-quoc';
    const resolved=locations.map(location=>['ha-noi','tp-hcm'].includes(family)&&regions[location]?.family===family?location:first);
    const label=!live&&server.locked&&server.first===first?server.label:(new Set(resolved).size>1?(family==='ha-noi'?'Hà Nội':'TP.HCM'):regions[first]?.label);
    return {first,family,locations:resolved,label,locked:family!=='toan-quoc'};
  }
  function mount(){
    document.querySelectorAll('[data-ftm-location]').forEach(select=>{
      const signature=rule.locked?rule.first+'|'+rule.label:'unlocked';
      if(select.dataset.ftmChoices!==signature){
        const choices=rule.locked?[[rule.first,{label:rule.label}]]:Object.entries(regions);
        select.replaceChildren(...choices.map(([key,item])=>new Option(item.label,key)));select.dataset.ftmChoices=signature;
      }
      select.disabled=rule.locked;select.value=rule.locked?rule.first:selected;select.title=select.selectedOptions[0]?.textContent||'';
    });
    // Show a lightweight dialog trigger immediately, even before the location module loads.
    document.querySelectorAll('[data-ftm-location-wrap]').forEach(wrap=>{
      let button=wrap.querySelector('.ftm-location-trigger');
      if(!button){button=document.createElement('button');button.type='button';button.className='ftm-location-trigger';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');wrap.append(button);}
      wrap.classList.add('is-enhanced');button.textContent=rule.locked?rule.label:(regions[selected]?.label||'Toàn quốc');button.title=button.textContent;button.disabled=rule.locked;button.setAttribute('aria-label','Khu vực giá: '+button.textContent);
    });
    document.querySelectorAll('[data-ftm-location-open]').forEach(button=>{button.textContent=rule.locked?rule.label:(regions[selected]?.label||'Toàn quốc');button.disabled=rule.locked;});
    document.querySelectorAll('[data-ftm-location-hint]').forEach(el=>{el.textContent=el.dataset.ftmCustomHint||(rule.locked?'Giá áp dụng cho khu vực của trang này.':'Chọn để thay đổi theo khu vực của bạn nhé.');});
    window.FTMLocation?.mount({rule,selected,choose});
  }
  function choose(value,notify=true){
    if(rule.locked||!regions[value]||value===selected)return;
    selected=value;mount();
    remember();
    if(notify)document.dispatchEvent(new CustomEvent('fptLocationChanged',{detail:{location:value,source:'ftm'}}));
  }
  // Hà Nội and Hồ Chí Minh have two price columns: one for "phường", one for "xã" (and "đặc khu").
  // Until a ward is known, the "phường" column is used.
  function ward(region){return regions[region]?.price&&address?.wardName&&address.provinceCode===regions[region].province?address.wardName:'';}
  function rural(region){const name=ward(region);return !!name&&!name.startsWith('Phường');}
  function priceKey(region){const key=regions[region]?.price;return key?(rural(region)?key.replace('noi-thanh','ngoai-thanh'):key):region;}
  function priceLabel(region){const label=regions[region]?.label||'Toàn quốc';return regions[region]?.price?label+(ward(region)?' – '+ward(region):' (giá tại phường)'):label;}
  // Provinces after the merger, for the address dialog and the registration dialog.
  // Former province names stay searchable.
  const ALIASES={'tp-hcm':'tphcm hcm sai gon','ha-noi':'hn'};
  function provinceOptions(){
    const first=key=>key==='ha-noi'||key==='tp-hcm';
    return Object.entries(regions).filter(([,item])=>item.province)
      .sort(([a,x],[b,y])=>first(b)-first(a)||x.label.localeCompare(y.label,'vi'))
      .map(([key,item])=>{
        const option=new Option(item.label,key);
        if(item.merged)option.dataset.hint='Gồm: '+item.merged.join(', ');
        option.dataset.search=(item.merged||[]).join(' ')+' '+(ALIASES[key]||'');
        return option;
      });
  }
  // The address picked in the location dialog, reused to prefill the registration forms.
  function setAddress(value){address=value;remember();document.dispatchEvent(new CustomEvent('fptAddressChosen'));}
  function init(silent=false){
    const next=pageRule([...document.querySelectorAll('[data-ftm-group="package"]')].map(group=>group.dataset.ftmRequestedRegion));
    const changed=JSON.stringify(rule)!==JSON.stringify(next);rule=next;
    if(rule.locked)selected=rule.first;else if(config.builderPreview)selected='toan-quoc';
    document.querySelectorAll('[data-fpt-location-wrap]:not([data-ftm-location-wrap])').forEach(wrap=>{
      const replacement=document.createElement('div');replacement.className='ftm-location';replacement.dataset.ftmLocationWrap='';
      const label=document.createElement('span');label.textContent='Khu vực';const select=document.createElement('select');select.dataset.ftmLocation='';select.setAttribute('aria-label','Chọn khu vực giá');replacement.append(label,select);wrap.replaceWith(replacement);
    });
    mount();if(changed&&silent!==true)document.dispatchEvent(new CustomEvent('ftmRegionRuleChanged'));
  }
  document.addEventListener('change',event=>{if(event.target.matches?.('[data-ftm-location]'))choose(event.target.value);});
  document.addEventListener('fptLocationChanged',event=>{if(event.detail?.source==='ftm')choose(event.detail.location,false);});
  window.FTMRegion={init,pageRule,choose,setAddress,priceKey,priceLabel,provinceOptions,get address(){return address;},get rule(){return rule;},get selected(){return selected;}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(),{once:true});else init();
})();
