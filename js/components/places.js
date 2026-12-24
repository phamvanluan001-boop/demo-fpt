(() => {
  'use strict';
  // Share both in-flight and successful requests across all registration forms.
  // Failed requests are evicted so every form's retry button remains useful.
  const requests=new Map();
  function load(url){
    const key=new URL(url,document.baseURI).href;
    if(requests.has(key))return requests.get(key);
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
    const task=fetch(key,{credentials:'same-origin',signal:controller.signal}).then(response=>{
      if(!response.ok)throw new Error('Không tải được địa chỉ.');return response.json();
    }).then(rows=>{
      if(!Array.isArray(rows)||!rows.length||rows.some(row=>!row||row.code==null||typeof row.name!=='string'||!Array.isArray(row.wards)||row.wards.some(ward=>!ward||ward.code==null||typeof ward.name!=='string')))throw new Error('Dữ liệu địa chỉ không hợp lệ.');
      return rows.slice().sort((a,b)=>a.name.localeCompare(b.name,'vi'));
    }).catch(error=>{requests.delete(key);throw error;}).finally(()=>clearTimeout(timer));
    requests.set(key,task);return task;
  }
  window.FTMPlaces={load};
})();
