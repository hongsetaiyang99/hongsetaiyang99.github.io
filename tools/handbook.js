(() => {
  const nav=document.querySelector('.fg-toc');
  const button=nav.querySelector('button');
  const label=button.querySelector('span');
  const links=[...nav.querySelectorAll('a')];
  const sections=links.map(link=>document.querySelector(link.hash));
  const close=()=>button.setAttribute('aria-expanded','false');
  nav.classList.add('enhanced');
  button.onclick=()=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link)return;
    close();
    const target=document.querySelector(link.hash);
    target.tabIndex=-1;
    target.focus({preventScroll:true});
  });
  document.addEventListener('click',e=>{if(!nav.contains(e.target))close()});
  nav.addEventListener('keydown',e=>{if(e.key==='Escape'){close();button.focus()}});
  nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))close()});
  const bar=document.querySelector('.topbar');
  let active=-1;
  function update(){
    const line=bar.offsetHeight+button.offsetHeight+60;
    let i=0;
    while(i+1<sections.length&&sections[i+1].getBoundingClientRect().top<=line)i++;
    if(i===active)return;
    if(active>=0)links[active].removeAttribute('aria-current');
    active=i;
    const link=links[i];
    link.setAttribute('aria-current','location');
    label.textContent=link.lastChild.textContent;
    if(!button.offsetHeight){
      const list=link.parentElement;
      if(link.offsetTop<list.scrollTop||link.offsetTop+link.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=link.offsetTop-list.clientHeight/2;
    }
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  update();
})();
