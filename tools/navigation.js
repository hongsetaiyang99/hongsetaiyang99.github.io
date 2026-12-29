(() => {
  const link=document.querySelector('a.language');
  if(!link)return;
  const button=document.createElement('button');
  button.id='back-to-top';
  button.type='button';
  button.title=document.documentElement.lang.startsWith('en')?'Back to top':'返回顶部';
  button.setAttribute('aria-label',button.title);
  button.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14M5 15l7-7 7 7M12 8v13"/></svg>';
  document.body.append(button);
  function update(){
    button.hidden=scrollY<Math.min(Math.max(360,innerHeight*.75),Math.max(240,(document.documentElement.scrollHeight-innerHeight)*.8));
  }
  button.onclick=()=>{
    link.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  for(const name of ['scroll','pageshow','resize'])addEventListener(name,update,{passive:true});
  update();

  const target=link.getAttribute('href');
  function sync(){link.href=target+location.search+location.hash}
  sync();
  addEventListener('hashchange',sync);
  const key='rs-reading-position'+(window===top?'':'-phone');
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const blocks='main :is(section,article,h2,h3,p,blockquote,li,tr,.photo,.member-card,.recent-row,.sr-grid figure,.sk-tools,#sk-share)';
  const height=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const filters=['#sk-tabs button','button[data-status]','button[data-group]'];
  // Match the element crossing the reading line, allowing translations to wrap differently.
  function snapshot(){
    const line=Math.max(105,innerHeight*.24);
    const items=all(blocks);
    let anchor,offset,best=Infinity;
    for(const el of items){
      const r=el.getBoundingClientRect();
      if(!r.height||r.bottom<0||r.top>innerHeight)continue;
      const score=Math.max(0,r.top-line,line-r.bottom)*10+Math.min(r.height,2000)*.01;
      if(score<best){anchor=el;offset=r;best=score}
    }
    const kind=anchor?.matches('.sk-item')?'.sk-item':anchor?.matches('.member-card')?'.member-card':
      anchor?.matches('.photo')?'.photo':anchor?.tagName;
    const siblings=kind?all('main '+kind):[];
    const input=document.querySelector('#member-search,#sk-search');
    return {url:link.href,time:Date.now(),ratio:scrollY/height(),bottom:height()-scrollY<2,
      id:anchor?.id,photo:anchor?.dataset.photo,kind,index:siblings.indexOf(anchor),
      y:offset?.top,line,within:offset&&offset.height>innerHeight*.6?(line-offset.top)/offset.height:null,
      buttons:filters.map(s=>all(s).findIndex(b=>b.getAttribute('aria-pressed')==='true')),
      search:input?.value,open:all('main details').map(el=>el.open)};
  }
  link.addEventListener('click',e=>{
    sync();
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    try{localStorage.setItem('rs-language',link.hreflang)}catch{}
    try{sessionStorage.setItem(key,JSON.stringify(snapshot()))}catch{}
  });
  let pos;
  try{
    pos=JSON.parse(sessionStorage.getItem(key));
    if(!pos||pos.url!==location.href||Date.now()-pos.time>60000)return;
    sessionStorage.removeItem(key);
  }catch{return}
  filters.forEach((s,i)=>{
    const b=all(s)[pos.buttons[i]];
    if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
  });
  const input=document.querySelector('#member-search,#sk-search');
  if(input&&pos.search){input.value=pos.search;input.dispatchEvent(new Event('input',{bubbles:true}))}
  all('main details').forEach((el,i)=>{if(i<pos.open.length)el.open=pos.open[i]});
  let active=true;
  function restore(){
    if(!active)return;
    const el=document.getElementById(pos.id)|| (pos.photo?all('[data-photo]').find(e=>e.dataset.photo===pos.photo):
      pos.kind&&all('main '+(pos.kind.startsWith(".")?"."+CSS.escape(pos.kind.slice(1)):CSS.escape(pos.kind)))[pos.index]);
    const r=el?.getBoundingClientRect();
    let y=pos.ratio*height();
    if(pos.bottom)y=height();
    else if(!pos.ratio)y=0;
    else if(r?.height)y=scrollY+r.top-(pos.within==null?pos.y:pos.line-pos.within*r.height);
    window.scrollTo({top:y,behavior:'instant'});
    update();
  }
  // Re-align after web fonts and lazy images settle, never fight a user's scroll.
  const ro=window.ResizeObserver?new ResizeObserver(restore):null;
  function stop(){active=false;ro?.disconnect()}
  for(const name of ['pointerdown','touchstart','wheel','keydown','pagehide'])addEventListener(name,stop,{once:true,passive:true});
  ro?.observe(document.body);
  restore();
  requestAnimationFrame(restore);
  addEventListener('load',restore,{once:true});
  addEventListener('pageshow',restore,{once:true});
  document.fonts?.ready.then(restore);
  setTimeout(stop,5000);
})();
