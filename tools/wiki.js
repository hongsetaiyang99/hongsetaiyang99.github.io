(() => {
  const $ = (s, el=document) => el.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const index = $('#wk-index');
  if (index) {
    const data = JSON.parse(index.textContent);
    const form = $('.wk-find'), query = form.elements.q, edition = form.elements.edition;
    const clear = $('.wk-info button'), chips = all('[data-topic]'), groups = all('.wk-group');
    const rows = all('.wk-group article');
    const norm = s => s.toLowerCase().replace(/[\s’'_.–-]+/g,'');
    const params = new URLSearchParams(location.search);
    let topic = chips.find(c=>c.dataset.topic===params.get('topic'))?.dataset.topic || '';
    query.value = params.get('q') || '';
    edition.value = params.get('edition') || '';
    const lookup = rows.map(row => {
      const [title,heads,content] = data[row.dataset.key];
      return {row, title:norm(title), heads:heads.map(([id,s])=>[id,s,norm(s)]), text:norm(content)};
    });
    function filter(update=true) {
      const q = norm(query.value.trim());
      let total=0;
      chips.forEach(b=>b.setAttribute('aria-pressed',b.dataset.topic===topic));
      for (const {row,title,heads,text} of lookup) {
        const match = q ? heads.filter(h=>h[2].includes(q)) : [];
        row.hidden = !!((topic && row.closest('section').id!=='topic-'+topic) ||
          (edition.value && row.dataset.kind!==edition.value) ||
          (q && !title.includes(q) && !match.length && !text.includes(q)));
        if (row.hidden) continue;
        total++;
        const hits = $('.wk-hits',row), link = $('a',row);
        hits.replaceChildren();
        const seen = new Set();
        for (const [id,name] of match) {
          if (!id || seen.has(id)) continue;
          seen.add(id);
          const a=document.createElement('a');
          a.href=link.href+'#'+id;
          a.textContent=name+' ↗';
          hits.append(a);
        }
        hits.hidden = !hits.childElementCount;
        row.style.order=title.includes(q)?0:match.length?1:2;
      }
      for (const g of groups) g.hidden=!$('article:not([hidden])',g);
      $('.wk-info span').textContent=total;
      $('.wk-empty').hidden=!!total;
      clear.hidden=!(query.value || topic || edition.value);
      $('.wk-feature').hidden=!clear.hidden;
      if (update) {
        const u=new URL(location.href);
        for(const [k,v] of Object.entries({q:query.value,topic,edition:edition.value}))
          v ? u.searchParams.set(k,v) : u.searchParams.delete(k);
        u.hash='';
        history.replaceState(null,'',u);
        const lang=$('a.language');
        if(lang) lang.href=lang.pathname+u.search;
      }
    }
    form.onsubmit=e=>{e.preventDefault();filter();};
    query.oninput=edition.onchange=()=>filter();
    clear.onclick=()=>{topic='';form.reset();query.value='';edition.value='';filter();query.focus()};
    chips.forEach(c=>c.onclick=()=>{topic=c.dataset.topic;filter()});
    filter(false);
    return;
  }
  const menu=$('.wk-reader details');
  if (menu) {
    const compact=matchMedia('(max-width: 900px)');
    const size=()=>menu.open=!compact.matches;
    size(); compact.addEventListener('change',size);
    const links=all('.wk-reader aside details a');
    const nodes=links.map(a=>document.getElementById(a.hash.slice(1)));
    menu.addEventListener('click',e=>{if(compact.matches && e.target.closest('a'))menu.open=false});
    let last, pending;
    function mark(){
      pending=false;
      const cutoff=compact.matches?160:120;
      const i=nodes.findLastIndex(n=>n && n.getBoundingClientRect().top<=cutoff);
      if(last===links[i])return;
      last?.removeAttribute('aria-current');
      last=links[i];
      if(!last)return;
      last.setAttribute('aria-current','location');
      if(!compact.matches){
        const panel=last.parentElement;
        const dy=last.getBoundingClientRect().top-panel.getBoundingClientRect().top;
        if(dy<0 || dy+last.offsetHeight>panel.clientHeight)panel.scrollTop+=dy-80;
      }
    }
    addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(mark)}},{passive:true});
    mark();
  }
  for(const img of all('.wk-body img')){
    function fallback(){
      const a=document.createElement(img.closest('a')?'span':'a');
      a.className='wk-failed';
      if(img.width && img.height){
        a.style.width=img.width+'px';
        a.style.height=img.height+'px';
      }
      a.textContent=img.alt || 'Wiki ↗';
      a.href=img.src;a.rel='noreferrer';
      img.replaceWith(a);
    }
    if(img.complete && !img.naturalWidth)fallback();
    else img.addEventListener('error',fallback,{once:true});
  }
})();
