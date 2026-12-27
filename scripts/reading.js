(function(){
  'use strict';
  const search=document.querySelector('#journal-query');
  if (search) {
    const index=JSON.parse(document.querySelector('#journal-index').textContent);
    const entries=Array.from(document.querySelectorAll('.journal-entry'), article=>{
      const link=article.querySelector('h2 a');
      const snippet=document.createElement('p');
      snippet.className='journal-hit';
      article.insertBefore(snippet,article.querySelector('.underlink'));
      return {article,snippet,summary:article.querySelector('h2+p'),
        text:index[link.getAttribute('href')],meta:article.textContent.toLowerCase()};
    });
    function update() {
      const term=search.value.trim().toLowerCase();
      let hits=0;
      for(const {article,snippet,summary,text,meta} of entries) {
        const start=term ? text.toLowerCase().indexOf(term) : -1;
        article.hidden=!!term && start<0 && !meta.includes(term);
        if (!article.hidden) hits++;
        snippet.hidden=start<0;
        summary.hidden=start>=0;
        snippet.textContent='';
        if (start>=0) {
          const mark=document.createElement('mark'), end=start+term.length;
          mark.textContent=text.slice(start,end);
          snippet.append((start>25?'…':'')+text.slice(Math.max(0,start-25),start),mark,
            text.slice(end,end+50)+(text.length>end+50?'…':''));
        }
      }
      document.querySelector('#journal-count').textContent=hits ? '共 '+hits+' 篇' : '没有找到相关文章';
    }
    update();
    search.addEventListener('input',update);
    document.querySelector('.journal-find').hidden=false;
  }
  const viewer=document.querySelector('.photo-viewer');
  if (!viewer || !viewer.showModal) return;
  const cards=Array.from(document.querySelectorAll('.photo-board .photo'));
  const full=viewer.querySelector('img');
  const [,prev,next]=viewer.querySelectorAll('button');
  let position=0;
  function show(i) {
    position=(i+cards.length)%cards.length;
    const card=cards[position];
    full.src=card.href;
    full.alt=card.querySelector('img').alt;
    viewer.querySelector('a').href=card.href;
    viewer.querySelector('span').textContent=card.querySelector('span').lastChild.textContent+'　'+(position+1)+' / '+cards.length;
  }
  cards.forEach((card,i)=>card.addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
  prev.onclick=()=>show(position-1);
  next.onclick=()=>show(position+1);
  viewer.addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft') prev.click();
    if (e.key==='ArrowRight') next.click();
  });
  let x,y;
  full.addEventListener('touchstart',e=>{
    x=e.touches.length===1?e.touches[0].clientX:null;
    y=e.touches[0].clientY;
  },{passive:true});
  full.addEventListener('touchend',e=>{
    if (x==null || e.touches.length) return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5) show(position+(dx<0?1:-1));
    x=null;
  },{passive:true});
})();
