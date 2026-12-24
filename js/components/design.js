(() => {
  'use strict';
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),meters=new Map(),groups=new Map();
  // One observer and frame callback for all gauges; each keeps its own start time.
  const running=new Set(),speedTargets=new WeakMap();let speedFrame=0;
  const speedObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting&&entry.intersectionRatio>=.15){const state=speedTargets.get(entry.target);if(state)startSpeed(state);}});
  },{threshold:.15}):null;
  const sweep=1100,total=1480,clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const format=(value,progress)=>{
    const mbps=progress>=1?value:Math.floor(value*progress);
    return mbps>=1000?Number((mbps/1000).toFixed(3))+' Gbps':mbps+' Mbps';
  };
  function render(state,elapsed){
    const progress=elapsed<=sweep?ease(clamp(elapsed/sweep)):1-(1-state.target)*(1-Math.pow(1-clamp((elapsed-sweep)/(total-sweep)),3));
    const angle=-180+180*progress,radians=angle*Math.PI/180;
    state.needle.setAttribute('transform','rotate('+angle+' 50 50)');
    state.arc.setAttribute('d','M8 50 A42 42 0 0 1 '+(50+42*Math.cos(radians))+' '+(50+42*Math.sin(radians)));
    state.arc.setAttribute('visibility',progress>0?'visible':'hidden');
    const duration=state.target===1?sweep:total;
    const fraction=state.element.dataset.ftmCountup==='0'||elapsed>=duration?1:.999999*ease(clamp(elapsed/duration));
    const downText=format(state.down,fraction),upText=format(state.up,fraction);
    if(state.downNode.textContent!==downText)state.downNode.textContent=downText;
    if(state.upNode.textContent!==upText)state.upNode.textContent=upText;
  }
  function unwatchSpeed(state){speedObserver?.unobserve(state.targetNode);speedTargets.delete(state.targetNode);}
  function stopSpeed(state){running.delete(state);if(!running.size){cancelAnimationFrame(speedFrame);speedFrame=0;}}
  function finish(state){stopSpeed(state);state.started=true;unwatchSpeed(state);render(state,total);}
  function tickSpeeds(now){
    speedFrame=0;
    for(const state of running){
      if(!state.element.isConnected){running.delete(state);continue;}
      state.startTime??=now;
      const duration=state.target===1?sweep:total,elapsed=Math.min(duration,now-state.startTime);
      render(state,elapsed);if(elapsed>=duration)running.delete(state);
    }
    if(running.size)speedFrame=requestAnimationFrame(tickSpeeds);
  }
  function startSpeed(state){
    if(state.started)return;
    state.started=true;unwatchSpeed(state);
    if(motion.matches||document.hidden){finish(state);return;}
    render(state,0);running.add(state);
    if(!speedFrame)speedFrame=requestAnimationFrame(tickSpeeds);
  }
  function mountSpeed(element){
    const down=Number(element.dataset.ftmDownload),up=Number(element.dataset.ftmUpload);
    const arc=element.querySelector('[data-ftm-speed-arc]'),needle=element.querySelector('[data-ftm-speed-needle]');
    const downNode=element.querySelector('[data-ftm-speed-download]'),upNode=element.querySelector('[data-ftm-speed-upload]');
    if(!Number.isFinite(down)||!Number.isFinite(up)||down<=0||up<=0||!arc||!needle||!downNode||!upNode)return null;
    const state={element,down,up,arc,needle,downNode,upNode,target:down<=300?1/3:down<=1000?2/3:1,started:false,startTime:null,targetNode:needle.closest('svg')||element};
    if(motion.matches)finish(state);
    else if(speedObserver){
      // Grid cards use display:contents on the semantic wrapper, which has
      // no intersection box. Observe the visible gauge in every layout.
      speedTargets.set(state.targetNode,state);speedObserver.observe(state.targetNode);
    }else startSpeed(state);
    return state;
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)[...running].forEach(finish);});
  motion.addEventListener('change',()=>{if(motion.matches)meters.forEach(finish);});

  function measureScale(group){
    const requested=Number(getComputedStyle(group).getPropertyValue('--ftm-scale'))||1;
    const available=group.clientWidth-8;
    const ratio=group.closest('.ftm-preview')?requested:Math.min(requested,Math.max(.1,available/360));
    return [group,ratio];
  }
  const scalePending=new Set();let scaleFrame=0;
  function flushScales(){
    cancelAnimationFrame(scaleFrame);scaleFrame=0;
    const work=[...scalePending].filter(group=>group.isConnected).map(measureScale);scalePending.clear();
    work.forEach(([group,ratio])=>group.querySelectorAll('.ftm-card').forEach(card=>{if(card.closest('.ftm-group')===group&&card.style.getPropertyValue('--ftm-live-scale')!==String(ratio))card.style.setProperty('--ftm-live-scale',ratio);}));
  }
  function queueScale(group){scalePending.add(group);if(!scaleFrame)scaleFrame=requestAnimationFrame(flushScales);}
  const highlightLists=new Map(),highlightPending=new Set();let highlightFrame=0;
  function flushHighlights(){
    highlightFrame=0;
    // Measure every dirty list before writing any scrollbar styles.
    const work=[...highlightPending].filter(state=>state.list.isConnected).map(state=>[state,state.measure()]);
    highlightPending.clear();work.forEach(([state,metrics])=>state.paint(metrics));
  }
  function highlights(group){
    group.querySelectorAll('.ftm-card > .ftm-highlights').forEach(list=>{
      if(highlightLists.has(list))return;
      const wrapper=document.createElement('div'),track=document.createElement('span'),thumb=document.createElement('span');
      wrapper.className='ftm-highlights-wrap';track.className='ftm-highlights-track';thumb.className='ftm-highlights-thumb';track.setAttribute('aria-hidden','true');
      list.before(wrapper);wrapper.append(list,track);track.append(thumb);
      const measure=()=>({h:list.clientHeight,total:list.scrollHeight,top:list.scrollTop});
      const paint=({h,total,top})=>{
        const overflow=total>h+1;
        if(track.hidden!==!overflow)track.hidden=!overflow;
        if(overflow){if(list.tabIndex!==0)list.tabIndex=0;if(!list.hasAttribute('aria-label'))list.setAttribute('aria-label','Ưu điểm sản phẩm — cuộn để xem thêm');}
        else{if(list.hasAttribute('tabindex'))list.removeAttribute('tabindex');if(list.hasAttribute('aria-label'))list.removeAttribute('aria-label');}
        const size=Math.min(h,Math.max(16,h*h/Math.max(1,total)));
        const height=size+'px',transform='translateY('+((h-size)*top/Math.max(1,total-h))+'px)';
        if(thumb.style.height!==height)thumb.style.height=height;if(thumb.style.transform!==transform)thumb.style.transform=transform;
      };
      const update=()=>{highlightPending.add(state);if(!highlightFrame)highlightFrame=requestAnimationFrame(flushHighlights);};
      list.addEventListener('scroll',update,{passive:true});
      const observer=window.ResizeObserver?new ResizeObserver(update):null;
      observer?.observe(list);Array.from(list.children).forEach(el=>observer?.observe(el));
      const state={list,measure,paint,destroy(){observer?.disconnect();list.removeEventListener('scroll',update);highlightPending.delete(state);if(!highlightPending.size){cancelAnimationFrame(highlightFrame);highlightFrame=0;}}};
      highlightLists.set(list,state);highlightPending.add(state);
    });
  }
  function cleanup(){
    for(const [el,state] of highlightLists)if(!el.isConnected){state.destroy();highlightLists.delete(el);}
    for(const [el,state] of meters)if(!el.isConnected){stopSpeed(state);unwatchSpeed(state);meters.delete(el);}
    for(const [el,observer] of groups)if(!el.isConnected){observer?.disconnect();groups.delete(el);scalePending.delete(el);}
  }
  function mount(scope){
    const found=[...scope.querySelectorAll?.('[data-ftm-speed-meter]')||[]];
    if(scope.matches?.('[data-ftm-speed-meter]'))found.unshift(scope);
    for(const el of found){
      if(scope.matches?.('[data-ftm-group]')&&el.closest('[data-ftm-group]')!==scope)continue;
      if(meters.has(el))continue;
      const state=mountSpeed(el);if(state)meters.set(el,state);
    }
    const all=[...scope.querySelectorAll?.('.ftm-group')||[]];
    const parent=scope.closest?.('.ftm-group');if(parent)all.unshift(parent);
    if(scope.matches?.('.ftm-group'))all.unshift(scope);
    for(const group of new Set(all)){
      if(scope.matches?.('[data-ftm-group]')&&group!==scope)continue;
      if(!group.querySelector('.ftm-card'))continue;
      if(!groups.has(group)){
        const observer=window.ResizeObserver?new ResizeObserver(()=>queueScale(group)):null;
        observer?.observe(group);
        groups.set(group,observer);
      }
      scalePending.add(group);highlights(group);
    }
  }
  function initMany(scopes){cleanup();scopes.forEach(mount);flushScales();cancelAnimationFrame(highlightFrame);flushHighlights();}
  function init(scope=document){initMany([scope]);}
  function palette(group,color,number){
    if(!CSS.supports('color',color))return;
    number=number||getComputedStyle(group).getPropertyValue('--ftm-price').trim()||'#ff6600';
    if(!CSS.supports('color',number)||['transparent','currentcolor'].includes(number.toLowerCase()))number='#ff6600';
    const mix=(p,other)=>'color-mix(in srgb,'+color+' '+p+'%,'+other+')';
    const vars={base:color,primary:color,price:number,title:"#27313f",text:mix(12,'#28313d'),card:mix(1,'white'),'card-hover':'white','speed-bg':'#f7f7f8','speed-text':number,'speed-icon':'#454545',check:'#454545',button:color,'button-text':'white','button-hover':mix(82,'white'),more:'white','more-text':color,'more-hover':mix(7,'white')};
    Object.entries(vars).forEach(([key,value])=>group.style.setProperty('--ftm-'+key,value));
  }
  window.FTMDesign={init,initMany,cleanup,palette,refresh:()=>{groups.forEach((_,group)=>scalePending.add(group));flushScales();}};
  if(!window.FTMAssets)if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(),{once:true});else init();
})();
