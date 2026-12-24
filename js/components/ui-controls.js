(() => {
  'use strict';
  const cfg=window.FTM_UI||{},stacks=new Map(),pending=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const components='.stack-scroll-x,.fpt-hub-anchor,[data-fpt-registration-steps],[data-ftm-form]';
  const catalogSelector='[data-ftm-group],.ftm-location-prompt,[data-ftm-location-wrap],[data-fpt-location-wrap],[data-ftm-product],.ftm-carousel,[data-ftm-sort]';
  let scheduled=0,catalogPending=false,navigationPending=false,environmentPending=false;
  function find(scope,selector){return (scope.matches?.(selector)?[scope]:[]).concat([...scope.querySelectorAll(selector)]);}
  function stack(root){
    if(stacks.has(root)){stacks.get(root).layout();return;}
    const dots=document.createElement('nav');dots.className='ftm-stack-dots';dots.setAttribute('aria-label','Trang danh sách');root.after(dots);root.dataset.ftmDots='1';
    if(!root.id)root.id='ftm-stack-'+crypto.randomUUID();
    let stops=[],frame=0,observed=new Set();
    function paint(){frame=0;let current=0;stops.forEach((x,i)=>{if(Math.abs(x-root.scrollLeft)<Math.abs(stops[current]-root.scrollLeft))current=i;});[...dots.children].forEach((button,i)=>{const value=String(i===current);if(button.getAttribute('aria-current')!==value)button.setAttribute('aria-current',value);});}
    function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
    const observer=window.ResizeObserver?new ResizeObserver(layout):null;
    function layout(){
      if(dots.previousElementSibling!==root)root.after(dots);
      const children=new Set(root.children);
      if(observer){observed.forEach(c=>{if(!children.has(c))observer.unobserve(c);});children.forEach(c=>{if(!observed.has(c))observer.observe(c);});}
      observed=children;
      if(!root.clientWidth){dots.hidden=true;return;}
      const max=Math.max(0,root.scrollWidth-root.clientWidth),next=[0],rect=root.getBoundingClientRect();
      children.forEach(child=>{const x=Math.min(max,Math.max(0,child.getBoundingClientRect().left-rect.left+root.scrollLeft));if(x-next[next.length-1]>=root.clientWidth*.8)next.push(x);});
      if(max-next[next.length-1]>2)next.push(max);dots.hidden=max<=2;
      if(JSON.stringify(next)!==JSON.stringify(stops)){
        stops=next;dots.replaceChildren();stops.forEach((x,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Đến trang '+(i+1));b.setAttribute('aria-controls',root.id);b.onclick=()=>root.scrollTo({left:x,behavior:reduced.matches?'auto':'smooth'});dots.append(b);});
      }
      paint();
    }
    observer?.observe(root);root.addEventListener('scroll',schedule,{passive:true});
    stacks.set(root,{layout,destroy(){observer?.disconnect();cancelAnimationFrame(frame);root.removeEventListener('scroll',schedule);dots.remove();delete root.dataset.ftmDots;}});layout();
  }
  function legacyNavigation(){
    if(!cfg.autoNavigation || document.querySelector('.fpt-hub-anchor'))return;
    const defs=[['net','Internet Cá Nhân'],['combo','Combo Truyền Hình FPT'],['game','Internet Game Thủ'],['wifi7','WiFi 7'],['dn','Internet Doanh Nghiệp']];
    const find=id=>document.getElementById(id)||document.querySelector('.scroll-to[data-link="#'+id+'"],a[name="'+id+'"]');
    if(!defs.every(([id])=>find(id)))return;
    const targets=defs.map(([id])=>find(id)).sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1),first=targets[0];
    const nav=document.createElement('nav');nav.className='fpt-hub-anchor ftm-navigation';nav.setAttribute('aria-label','Điều hướng nhóm gói');
    const row=document.createElement('div');row.className='fpt-hub-anchor__scroller';
    defs.forEach(([id,label])=>{const a=document.createElement('a');a.className='fpt-hub-anchor__link';a.href='#'+id;a.textContent=label;row.append(a);});nav.append(row);(first.closest('.tabbed-content')||first).before(nav);
  }
  function cleanup(){
    stacks.forEach((item,root)=>{if(!root.isConnected||!root.matches('.stack-scroll-x')){item.destroy();stacks.delete(root);}});
    window.fptCleanupUiUtils?.();window.FTMStepsCleanup?.();window.FTMNavigationCleanup?.();window.FTMCatalog?.cleanup();
  }
  function init(scope){
    window.fptInitUiUtils?.(scope);
    if(cfg.stack)find(scope,'.stack-scroll-x').forEach(stack);
    if(!window.FTMAssets){window.FTMNavigationInit?.(scope);window.FTMStepsInit?.(scope);window.FTMFormInit?.(scope);}
  }
  function flush(){
    scheduled=0;cleanup();
    if(catalogPending){catalogPending=false;window.FTMCatalog?.init();}
    const scopes=[...pending].filter(root=>root.isConnected);pending.clear();
    scopes.filter(root=>!scopes.some(other=>other!==root&&other.contains(root))).forEach(init);
    if(navigationPending){navigationPending=false;legacyNavigation();window.FTMNavigationInit?.();environmentPending=true;}
    if(environmentPending){environmentPending=false;window.FTMStepsRefreshEnvironment?.();}
  }
  function schedule(){if(!scheduled)scheduled=requestAnimationFrame(flush);}
  function queue(node){
    if(node.nodeType!==1 || !node.isConnected)return;
    if(node.matches(components)||node.querySelector(components))pending.add(node);
    const owner=node.parentElement?.closest('.stack-scroll-x,[data-fpt-registration-steps],.fpt-hub-anchor');if(owner)pending.add(owner);
  }
  function boot(){
    if(window.FTMAssets){legacyNavigation();return;}
    init(document);legacyNavigation();window.FTMNavigationInit?.();
    new MutationObserver(records=>{
      let relevant=false;
      const removedFrom=new Map();records.forEach(r=>r.removedNodes.forEach(node=>removedFrom.set(node,r.target)));
      records.forEach(record=>{
        const nodes=[...record.addedNodes,...record.removedNodes].filter(n=>n.nodeType===1);if(!nodes.length)return;
        nodes.forEach(node=>{
          const rowMove=node.matches('[data-ftm-product]')&&record.target.nodeName==='TBODY'&&removedFrom.get(node)===record.target&&node.parentElement===record.target;
          if(!rowMove&&(node.matches(catalogSelector)||node.querySelector(catalogSelector))){catalogPending=true;relevant=true;}
          if(node.matches(components+',.fpt-hub-anchor__holder')||node.querySelector(components)){relevant=true;queue(node);}
          if(node.matches('[id],.scroll-to,a[name],.fpt-hub-anchor')||node.querySelector('[id],.scroll-to,a[name],.fpt-hub-anchor')){navigationPending=true;relevant=true;}
          if(node.matches('.header-wrapper,.ftm-cta')||node.querySelector('.header-wrapper,.ftm-cta')){environmentPending=true;relevant=true;}
        });
        const owner=record.target.closest?.('.stack-scroll-x,[data-fpt-registration-steps],.fpt-hub-anchor');
        if(owner&&!record.target.closest?.('.ftm-stack-dots')){pending.add(owner);relevant=true;}
      });
      if(relevant)schedule();
    }).observe(document.body,{childList:true,subtree:true});
  }
  document.addEventListener('fptLazyRegionLoaded',event=>{const scope=event.detail?.content;if(scope?.querySelectorAll&&!window.FTMAssets){queue(scope);catalogPending=true;navigationPending=true;schedule();}});
  window.addEventListener('resize',()=>{stacks.forEach(item=>item.layout());},{passive:true});
  window.FTMUIInit=scope=>{cleanup();init(scope?.querySelectorAll?scope:document);};
  window.FTMUILegacyNavigation=legacyNavigation;
  window.FTMUICleanup=cleanup;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
