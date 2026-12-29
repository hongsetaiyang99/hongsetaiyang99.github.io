(() => {
  'use strict';
  const api='https://sol-ruber-gallery.archedwasp6.chatgpt.site';
  const en=document.documentElement.lang.startsWith('en');
  const t=(a,b)=>en?b:a;
  const sections={
    classic:t('旧星留影','Early days'),
    game:t('游戏掠影','In the field'),
    modules:t('模组图鉴','Module cards')
  };
  const prefix='sol-ruber.photo.';
  const gallery=document.querySelector('#gallery');
  const $=id=>document.getElementById('sr-'+id);
  const make=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el};
  const box=make('dialog','');
  box.className='sr-dialog';box.setAttribute('aria-labelledby','sr-heading');
  box.innerHTML=`<form id="sr-form">
    <h2 id="sr-heading">${t('分享图片','Share a photo')}</h2>
    <p id="sr-destination"></p>
    <input id="sr-file" type="file" accept="image/jpeg,image/png,image/webp" aria-label="${t('选择图片','Select image')}">
    <img id="sr-preview" alt="${t('图片预览','Preview')}" hidden>
    <label>${t('标题（选填）','Title (optional)')}<input id="sr-title" maxlength="80" autocomplete="off"></label>
    <p>${t('发布后所有人都能看到。只有这个浏览器能撤回，清除网站数据会丢失撤回凭证。','Everyone can see posted images. Only this browser can withdraw them. Clearing site data removes that ability.')}</p>
    <span role="status" id="sr-feedback"></span>
    <footer><button type="button" id="sr-cancel">${t('取消','Cancel')}</button><button class="sr-primary" id="sr-submit">${t('公开发布','Post publicly')}</button></footer>
    </form>`;
  document.body.append(box);
  const preview=$('preview'),fileInput=$('file'),form=$('form'),feedback=$('feedback');
  let blob=null,previewURL='',busy=false,seq=0;
  function previewFile(f){
    if(previewURL)URL.revokeObjectURL(previewURL);
    blob=f;preview.hidden=!f;$('submit').disabled=!f;
    if(f){previewURL=URL.createObjectURL(f);preview.src=previewURL}
    else preview.removeAttribute('src');
  }
  // Standard JPEG APP15 segment. Older viewers still see an ordinary photo.
  async function attachCard(jpeg,card){
    const json=new TextEncoder().encode('SR01'+JSON.stringify(card));
    const size=json.length+2;
    if(size>8192)throw Error();
    const start=new Uint8Array(await jpeg.slice(0,6).arrayBuffer());
    const at=start[3]===224 ? 4+start[4]*256+start[5] : 2;
    return new Blob([jpeg.slice(0,at),new Uint8Array([255,239,size>>8,size&255]),json,jpeg.slice(at)],{type:'image/jpeg'});
  }
  async function prepare(file,card){
    const version=++seq;
    previewFile(null);
    if(!file)return;
    feedback.textContent=t('正在处理图片…','Preparing image…');
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>24*1024*1024)throw Error();
      const img=new Image(),url=URL.createObjectURL(file);
      img.src=url;
      try{await img.decode()}finally{URL.revokeObjectURL(url)}
      const canvas=make('canvas','');
      const scale=Math.min(1,2304/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#0e1827';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      for(const quality of [.93,.84,.72,.55,.36]){
        const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(version!==seq)return;
        if(result&&result.size<=1790000){
          const ready=card?await attachCard(result,card):result;
          if(version!==seq)return;
          previewFile(ready);feedback.textContent='';return}
      }
      throw Error();
    }catch{if(version===seq)feedback.textContent=t('请选一张 24 MB 以内的 JPG、PNG 或 WebP 图片。','Choose a JPG, PNG or WebP up to 24 MB.')}
  }
  let destination;
  window.openGalleryPost=(file,album,card)=>{
    destination=gallery?album:'modules';
    form.reset();
    $('destination').textContent=t('发布到「'+sections[destination]+'」','Posting to '+sections[destination]);
    feedback.textContent='';
    fileInput.hidden=!!file;
    previewFile(null);box.showModal();
    if(file)prepare(file,card);
  };
  fileInput.onchange=()=>prepare(fileInput.files[0]);
  $('cancel').onclick=()=>box.close();
  box.oncancel=e=>{if(busy)e.preventDefault()};
  box.onclose=()=>{seq++;previewFile(null);form.reset()};
  function lock(flag){
    busy=flag;
    for(const control of form.elements)control.disabled=flag;
  }
  async function request(path,data){
    const opts={credentials:'omit',cache:'no-store'};
    if(data){
      opts.method='POST';opts.body=new FormData();
      for(const [k,v] of Object.entries(data))opts.body.append(k,v);
    }
    const res=await fetch(api+path,opts);
    if(!res.ok)throw Error(String(res.status));
    return res.json();
  }
  function proof(key){try{return localStorage.getItem(prefix+key)}catch{return null}}
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!blob||busy)return;
    const group=destination,title=$('title').value.trim();
    const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
    const pending=prefix+'pending.'+token.slice(0,16);
    try{localStorage.setItem(pending,token)}
    catch{feedback.textContent=t('无法保存撤回凭证，请允许网站存储后再发布。','Enable site storage to keep your withdrawal key.');return}
    lock(true);feedback.textContent=t('正在发布…','Posting…');
    try{
      const {key}=await request('/publish',{group,title,token,image:blob});
      localStorage.setItem(prefix+key,token);
      box.close();
      if(gallery){albums.get(group).reload()}
      else{
        const msg=document.querySelector('#sk-msg');
        const link=make('a',t('已发布，查看或撤回 ↗','Posted. View or withdraw ↗'));
        link.href='memories.html#'+group;msg.replaceChildren(link);
      }
    }catch(e){
      feedback.textContent=e.message==='429'?t('发布太频繁，请稍后再试。','Please wait a minute before posting again.'):t('发布未确认，请检查网络和相册。','Post not confirmed. Check your connection and album.');
    }finally{lock(false);localStorage.removeItem(pending)}
  };
  const viewer=make('dialog','');
  viewer.id='sr-view';viewer.className='sr-dialog sr-view';
  viewer.setAttribute('aria-label',t('查看大图','View image'));
  viewer.innerHTML=`<div class="sr-head"><p></p>
    <button id="sr-scale" aria-label="${t('放大图片','Zoom in')}">＋</button>
    <button id="sr-close" aria-label="${t('关闭','Close')}" autofocus><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M5 19L19 5"/></svg></button>
    </div><div id="sr-scroll"><div id="sr-art"></div></div>`;
  document.body.append(viewer);
  const classicClose=document.querySelector('.photo-viewer [data-close]');
  if(classicClose)classicClose.replaceChildren($('close').firstElementChild.cloneNode(true));
  const art=$('art'),zoom=$('scale'),pane=$('scroll');
  let magnification=1;
  function scale(value){
    magnification=value;art.classList.toggle("fit",value===1);
    art.style.width=value*100+'%';
    if(value===1)zoom.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>';
    else zoom.textContent=value+'×';
    zoom.setAttribute('aria-label',value===4?t('恢复原大小','Reset zoom'):t('放大图片','Zoom in'));
  }
  zoom.onclick=()=>scale(magnification===4?1:magnification*2);
  $('close').onclick=()=>viewer.close();
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
  viewer.onclose=()=>art.replaceChildren();
  window.showGalleryImage=(src,title,svg)=>{
    const img=new Image();
    if(src)img.src=src;
    img.alt=title||'';
    viewer.querySelector('p').textContent=title||'';
    art.replaceChildren(svg||img);scale(1);
    viewer.showModal();pane.scrollTo(0,0);
    return img;
  };
  if(!gallery)return;
  // Two pre-SVG cards. Each transcription can be read only with its matching
  // JPEG, so withdrawing the post also removes the gallery's data source.
  const legacy={
    "375253": "ncf0lwFpsMAiZVod6nO/1d/vny1MVEvV7ncOG9bsVXU124/dejQngIa8zkJ8r/WET+XJuaVbQCFTFcgxymr9BIZobBMserM/D9WzLYe5li2dJNB64qIOrGF1zbDGqXq2ocdOLzkgegCbwb5bIurY3IFe2zODrFKlFvPXhJcB0UMqhJvDPL3XEMjl6seIqjk0d5ec8IRIhA9SN14sGnKI8xvxvfYopag9aOYD+mWFyAm+FOz6Jt9R2cJJ3swNcd4Ek8mJKl+CGfA4NyfQq4QXlaoVsdYntZiHYisHpXmtPTB9Gf4Y2gSKFM0XkHRXqBMCuam+FmugwU4AuA8XOl4qrnzoDsMzsjquPYGibHcPSsIxt9/sxTbMQzk0JRL/4co/5adufIf0YwrCLf50xiKS/dNH8OcS+MZuZ6aIfOLBLKOy3OQIdiBc07Jk4re+1JHwxRG0oA4Gh8COG4JHugwgeC4g4TCnJrMqyNLRdqhzwTdi7lJE0Xfv8oTf0OcVvRyMf5a6oZNCr2z/Cx6SRc62ShipA7FNY/Rw7z+eF6v05YH7iuOae+q4LsMzxW5MDxFqFWBNics47mbZdeNYmx3a1jjr7ldIVJMVNVj2SIBf1SG4UfYIhPhdQv4phOf+mFLqnd836zD+L6kQM+MYoIfdtsiFPCCnU4awPQVTIpkBymsB+jXcT3pQBwVEyqpi+253/yKm5vUSOhj+iFD5HFd9Wwg7kDbwtXvkMuCSTXUXJuUJuRD8iCHu328SJiKUxrZCcTl61+UFFSk3fTrMbdB34rGA114oGzmyU5nAlq1+0tt5wbtnh0Myb3/wDPRQwhzWwdAERCfxRDWzgXiEox+4ytH5p8bVaC2WqKVzWNLUIDsjMYYEEfT2jw5eH1wUm45UtEnAQZ0w40yhzXyl7Qtr27zydX1PQjUOrs1YMCJiub1RWMOfmdcqYPfYOlOLm5BmQOjjz82GZ51T2wv6Ftc6iDTBEoAzl7RXQIScvxMVDSCofDZOw5j++RmABddXPAJmFG3gPb9gNfJZSMjWKCFybKgtVYW2tnZcYS0ANah/PCIBzPJ0cbaK7ivb+i4R3SigL2kynhXcIw3lO3jjQQTmiKylTLhY2zyDgqlGQGHIIr4NhCaZs6qME0cT3XiFVzGLQE1WuxaHsQMtBQfF5DtthzuC6s/FSaX07pdW6KUyjP8BVC2eZbjyILwpUj9UT0Ck5ir+TJvfeoJeQR0b2dbjKeaaMnnZHS5wlItlUo7VIwO+93I5C4dYM4tHcXEv0uQRzIx/Mcrpu8a6B+JWOV+RmCE1PVw6h8dk9oakwSfbCrc6pAms+KwJWXSvaSwKUdcz7ILn9a02qOg0mjD1Rr6u9LevVFmcjd7hKD8a36sjitLP+uHaqLL3zT6H8xukTHVYP89oSgB0KMVbgg6DGS3+UOMfhw4KTHKpTjxb3mVFXrYYU1XQAd5XQ4fk7FWOFjdgT3W3BsF2/s2MTRymKva3Acpc3EOR+lz59noaxyA0qRp/H/dFCQYZTRN1nRJdaeXFMQf9dzD9dJEmE39PBYoDQ1mg1bCwnsatt1OxsuyCIUju8uqgqCyVqfDoc3yzvLSRsuMA/3ieaJcT8mBbS5Bq45lG4C46kSho3cQzwDKsaBiw48HmIoEhZWh8oUKN9UXSpPGbvi1VYAuS/b/4Et4XeW72u+OPrkJ19zV4nSKotPnp",
    "394005": "9jFqS2JDW2RF/IrU/3c7/SMOwWrT/YaXrt4W0Fa3JlPtgTuCKavNH12xAtClnwfA2qyelpRTcTKp4VcYHkso85x/b2WNLHNCtJDDvLDNSkOCciTDKBM07EomptpmjcS46+kMRgqxx/Eq5R3OPyJrWFdw6WgFWC7PBoIHZm5CdyFSEZQLEN0ik8xRFaTw62flhr6r7ZZ40woUCfwoZrbHkALChLiSjgqRDgPuRPCEF+bcuSnJUBdx1JRokf7xj0rWvvFP/rhx7KnJNw9YR9lSXgdfYNd7DF25qVoZ0wBgAu1f2jErdgjWYR+S2NLAxXyh0kKZ3t6gTovK//MtQ/fKwEm5c2is0AKwHPWRcK/4oVfXdulcPMZA+jGoXQXqx8Gnu7zgTDgSWE7lx2k1e/X9YWIejyEgCwepioesI0HBKdCkHmqgSLhIWwicpBcS94G9rW2WyUAp2aLOBkEsPZR6RhfFuHafg3bm3p16+0GYlxyOaHG4AFLC9axyhdTbUH9wpRbCI2ixUO7VnDRTWcG99B9DZQp5QdZHWcTyw2CyeYJSoJt4lbOO9QBRRMs8LuxptpfqbbZMKw0vQYzMFn8c/YIX7JBAdO1yMMmUtbzW9fuxkXUu5DLo74MdX06wgnb7hLoIO7WTX5LH3k7mVqAjmBTP+Fm2y2ybuj27X1XcqCOEJmk0sP6kUZdgqjAc5vEz3FFI0WKrYZA8ij5IhHyurcfQ1TwRgVeSDzIYdx94ro+Etg6B/lN+35hk3DqQfSafkBD5RrFYuvk1H8GNGRDOgLV7TZ98WbtM8HjEqBeppKfQYzAlY9KpMSWWRU7XGMYEHId2E4EpXsUHKPmoOdpSmZoC3FQ5GWJOAyvGufRdv2rgOumXboephelbk6l7pWjfImSh0xB0QNB3fXOH84IsO9z1FF0jsMp9t1nkJLa7e5tU/35Ht4lI7XxLxLe8F9m8YDdZlq9+507PMbzESSN0zjZfyUtbLtYWJR0jRHa2/J/0JRaNYlLqxKZBB+CQRy0G6fZ+K4010HEVIl1k1Lkthh39z1YoJY86yBFKIvM4i5TD5ZytqNO1BqMDAxL6oUcNas1JkPPY14d69nTCuhw+rlp83oM1+FYBDey6HYk+nKC7DgMMFQ0139ak4lT6Fye93YthTrL7+Rzqy15Ug0bUuyrmhZ5ggzflzYJ+sW0EKahq7aQQm3/k/tPGawIIJHDB0qRW1+JFmR8uEqH9kV+mb/GhzQJscCUDLTQ3pWzX7J8jmTSceTKzwENQkCWCk9MozvpJzkGg3EmGDGhhGWztPGAi9StoY0vnd7HB5UwAr1zDnbU5eJs4dzzkGjadkmKHRf4L/umTyMTh/gBllhh1ER/CjgOaQ3x+pXxdtedXiYtdIvoAuYUPR9Bb5NXfanChV7vRSzSO5BOwsJypBWDxn3L4DultBzC1pUlks/QyX4GvYxzP1idg6grPXj9SHoRMzBit9yfamqj6WgHt5lcJrBhI+Rexl8mm/TFhNoS1tNN1hLwLIz8L1SfSwWMWpEjg8kbvznAMkzVx4KP6uUn7zC6vcj/rup+VX+PsyCzPZ1dRK8RfdYhyNox/icsmL/mBBnpDvg5NOyaC5AKPOlgHj1EoCPdsNA3lYZ6BvbM5Zz+BcIW0jVjSmBofAKIv8fWyHHR+Qyl81ffQCvREzEhUdAcnoeE1xJLi+ry2JQs74Y90bweM4uQCRiYQr/qk/Qm8EKugGyZlrDEgoZR8qWd5Ktk07UF9MxJA9O4DLgINZKGEd5g7U4RseWP/I+citXlOa0jHYArXECIV7VPezDgBtmNEsWtt3yV2lJRKIaAh3L9TPXpnObO8PaQgCCuin7d/sRM8bKK++lJhD+qo/gZZxF+VkQrDa5wZTpSilK8MNQ=="
};
  async function cardFromPhoto(src){
    const res=await fetch(src,{credentials:'omit',cache:'no-store'});
    if(!res.ok)return;
    const bytes=new Uint8Array(await res.arrayBuffer());
    const decoder=new TextDecoder();
    let pos=2;
    while(pos<bytes.length-8&&bytes[pos]===255&&bytes[pos+1]>=224&&bytes[pos+1]<=239){
      const size=bytes[pos+2]*256+bytes[pos+3];
      if(size<2||pos+2+size>bytes.length)return;
      if(bytes[pos+1]===239&&size<=8192&&decoder.decode(bytes.subarray(pos+4,pos+8))==='SR01'){
        return window.moduleCard(JSON.parse(decoder.decode(bytes.subarray(pos+8,pos+2+size))));
      }
      pos+=size+2;
    }
    const record=legacy[bytes.length];
    if(!record)return;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['decrypt']);
    const data=Uint8Array.from(atob(record),c=>c.charCodeAt(0));
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12));
    return window.moduleCard(JSON.parse(decoder.decode(plain)));
  }
  // Upload IDs provide stable, varied frame colours and angles.
  function tint(el,seed){
    let h=2166136261;
    for(const ch of seed)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
    el.style.setProperty('--photo-hue',h%360);
    el.style.setProperty('--tilt',((h&256?1:-1)*(.55+(h%135)/100))+'deg');
  }
  document.querySelectorAll('#classic-board .photo').forEach(el=>tint(el,el.getAttribute('href')));
  const albums=new Map();
  const board=make('div','');
  board.className='wrap sr-board';
  gallery.append(board);
  const tools=make('div',''),tabs=make('div',''),share=make('button','＋ '+t('分享图片','Share a photo'));
  tools.className='sr-tools';share.className='sr-primary';
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',t('相册分区','Albums'));
  tools.append(tabs,share);board.append(tools);
  let active;
  share.onclick=()=>window.openGalleryPost(null,active);
  function select(group,write=false){
    active=group;
    for(const [key,{tab,panel}] of albums){
      tab.setAttribute('aria-selected',String(key===group));
      tab.tabIndex=key===group?0:-1;panel.hidden=key!==group;
    }
    const current=albums.get(group);
    if(!current.loaded){current.loaded=true;current.reload()}
    if(write){
      history.replaceState(null,'','#'+group);
      window.dispatchEvent(new Event('hashchange'));
    }
  }
  tabs.onkeydown=e=>{
    const i=Object.keys(sections).indexOf(active),n=tabs.children.length;
    const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();tabs.children[next].click();tabs.children[next].focus();
  };
  // Measure the unrotated print again on image load, wrapping, or a column change.
  const prints=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const height=target.offsetHeight;
      if(!height)continue;
      // Limit corner overhang to 9px even on very tall phone captures.
      target.style.setProperty('--tilt-limit',Math.atan(18/height)+'rad');
      target.style.gridRowEnd='span '+Math.ceil((height+32)/4);
    }
  });
  function album(group){
    const panel=make('section',''),tab=make('button',sections[group]);
    tab.id='album-'+group;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',group);
    tab.onclick=()=>select(group,true);tabs.append(tab);
    panel.id=group;panel.className='sr-album';panel.hidden=true;
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
    board.append(panel);
    const grid=make('div',''),state=make('div',''),more=make('button',t('查看更多','Load more'));
    grid.className='sr-grid';state.className='sr-state';more.className='sr-more';
    state.setAttribute('role','status');
    panel.append(grid,state,more);
    if(group==='classic')panel.append(document.getElementById('classic-board'));
    let cursor=null,run=0;
    function tile({key,title,date}){
      if(!new RegExp('^'+group+'/[0-9]{13}-[a-f0-9-]{36}$').test(key))return;
      const figure=make('figure',''),open=make('button',''),img=new Image();
      tint(figure,key);figure.dataset.photo=key;
      img.loading='lazy';img.alt=title||sections[group];img.src=api+'/'+key;
      open.append(img);
      open.onclick=async()=>{
        const fallback=window.showGalleryImage(img.src,title);
        if(group!=='modules')return;
        try{
          const vector=await cardFromPhoto(img.src);
          if(vector&&viewer.open&&art.firstChild===fallback)art.replaceChildren(vector);
        }catch{/* A plain upload or unavailable metadata keeps its original image. */}
      };
      const cap=make('figcaption','');
      if(title)cap.append(make('strong',title));
      cap.append(make('time',new Date(date).toLocaleDateString(en?'en-GB':'zh-CN')));
      if(proof(key)){
        const del=make('button',t('撤回','Withdraw'));
        del.onclick=async()=>{
          if(!confirm(t('从公开相册撤回这张图片？','Remove this image from the public gallery?')))return;
          del.disabled=true;
          try{
            await request('/withdraw',{key,token:proof(key)});
            localStorage.removeItem(prefix+key);
            prints.unobserve(figure);figure.remove();
            if(!grid.childElementCount)load();
          }catch{del.disabled=false;state.textContent=t('撤回失败，请检查网络和发布凭证。','Could not withdraw. Check your connection and browser data.')}
        };
        cap.append(del);
      }
      figure.append(cap,open);grid.append(figure);prints.observe(figure);
    }
    async function load(append=false){
      const thisRun=++run;
      if(!append){for(const f of grid.children)prints.unobserve(f);grid.replaceChildren();cursor=null}
      more.hidden=true;state.textContent=t('加载中…','Loading…');
      try{
        const result=await request('/photos?group='+group+(cursor?'&cursor='+encodeURIComponent(cursor):''));
        if(thisRun!==run)return;
        result.photos.forEach(tile);
        cursor=result.cursor;more.hidden=!cursor;
        state.textContent=!grid.childElementCount&&group!=='classic'?
          group==='modules'?t('还没有人晒过模组。','No module cards yet.'):t('还没有游戏截图，来发第一张吧。','Share the first screenshot from your game.'):'';
        if(group==='modules'&&!grid.childElementCount){
          const a=make('a',t('去生成模组图 ↗','Make a module card ↗'));a.href='skills.html';state.append(' ',a);
        }
      }catch{
        if(thisRun!==run)return;
        state.textContent=t('暂时无法读取玩家分享的图片。','Community photos are unavailable. ');
        const retry=make('button',t('重试','Retry'));retry.onclick=()=>load(append);state.append(retry);
      }
    }
    more.onclick=()=>load(true);
    albums.set(group,{reload:load,tab,panel});
  }
  Object.keys(sections).forEach(album);
  function fromHash(){
    const target=location.hash.slice(1);
    if(albums.has(target))select(target);
    else select('classic');
  }
  fromHash();
  if(location.hash==='#'+active)board.scrollIntoView({behavior:'instant'});
  addEventListener('hashchange',fromHash);
})();
