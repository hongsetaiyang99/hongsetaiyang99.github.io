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
  async function prepare(file){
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
        if(result&&result.size<=1800000){previewFile(result);feedback.textContent='';return}
      }
      throw Error();
    }catch{if(version===seq)feedback.textContent=t('请选一张 24 MB 以内的 JPG、PNG 或 WebP 图片。','Choose a JPG, PNG or WebP up to 24 MB.')}
  }
  let destination;
  window.openGalleryPost=file=>{
    destination=gallery?current:'modules';
    form.reset();
    $('destination').textContent=t('发布到「'+sections[destination]+'」','Posting to '+sections[destination]);
    feedback.textContent='';
    fileInput.hidden=!!file;
    previewFile(null);box.showModal();
    if(file)prepare(file);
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
      if(gallery){location.hash=group;load(group)}
      else{
        const msg=document.querySelector('#sk-msg');
        const link=make('a',t('已发布，查看或撤回 ↗','Posted. View or withdraw ↗'));
        link.href='memories.html#'+group;msg.replaceChildren(link);
      }
    }catch(e){
      feedback.textContent=e.message==='429'?t('发布太频繁，请稍后再试。','Please wait a minute before posting again.'):t('发布未确认，请检查网络和相册。','Post not confirmed. Check your connection and album.');
    }finally{lock(false);localStorage.removeItem(pending)}
  };
  if(!gallery)return;
  // The upload UUID is random. Keep its hue through theme changes and reloads.
  function tint(el,seed){
    let h=2166136261;
    for(const ch of seed)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
    el.style.setProperty('--photo-hue',h%360);
  }
  document.querySelectorAll('#classic-board .photo').forEach(el=>tint(el,el.getAttribute('href')));
  gallery.innerHTML=`<div class="wrap">
    <div class="sr-tools"><nav aria-label="${t('相册','Albums')}">${Object.entries(sections).map(([k,v])=>`<a href="#${k}" data-album="${k}">${v}</a>`).join('')}</nav>
      <button class="sr-primary" id="sr-add">＋ ${t('分享图片','Share a photo')}</button></div>
    <div id="sr-grid"></div><div id="sr-state" role="status"></div>
    <button id="sr-more" hidden>${t('查看更多','Load more')}</button>
    <dialog class="sr-dialog sr-view" id="sr-view"><button id="sr-close" aria-label="${t('关闭','Close')}">×</button><img alt=""><p></p></dialog>
  </div>`;
  const grid=$('grid'),state=$('state'),more=$('more'),viewer=$('view');
  const classic=document.getElementById('classic-board');
  let current='',cursor=null,run=0;
  function fromHash(){
    const key=location.hash.slice(1);
    return Object.hasOwn(sections,key)?key:'classic';
  }
  $('add').onclick=()=>window.openGalleryPost();
  viewer.onclick=()=>viewer.close();
  function tile({key,title,date}){
    if(!new RegExp('^'+current+'/[0-9]{13}-[a-f0-9-]{36}$').test(key))return;
    const figure=make('figure',''),open=make('button',''),img=new Image();
    tint(figure,key);
    img.loading='lazy';img.alt=title||sections[current];img.src=api+'/'+key;
    open.append(img);
    open.onclick=()=>{
      viewer.querySelector('img').src=img.src;
      viewer.querySelector('img').alt=img.alt;
      viewer.querySelector('p').textContent=title;
      viewer.showModal();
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
          figure.remove();
          if(!grid.childElementCount)load(current);
        }catch{del.disabled=false;state.textContent=t('撤回失败，请检查网络和发布凭证。','Could not withdraw. Check your connection and browser data.')}
      };
      cap.append(del);
    }
    figure.append(open,cap);grid.append(figure);
  }
  async function load(group,append=false){
    const thisRun=++run;
    current=group;
    classic.hidden=group!=='classic';
    gallery.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.dataset.album===group?'page':'false'));
    if(!append){grid.replaceChildren();cursor=null}
    more.hidden=true;state.textContent=t('加载中…','Loading…');
    try{
      const result=await request('/photos?group='+group+(cursor?'&cursor='+encodeURIComponent(cursor):''));
      if(thisRun!==run)return;
      result.photos.forEach(tile);
      cursor=result.cursor;more.hidden=!cursor;
      state.textContent=!grid.childElementCount&&classic.hidden?
        group==='modules'?t('还没有人晒过模组。','No module cards yet.'):t('还没有游戏截图，来发第一张吧。','Share the first screenshot from your game.'):'';
      if(group==='modules'&&!grid.childElementCount){
        const a=make('a',t('去生成模组图 ↗','Make a module card ↗'));a.href='skills.html';state.append(' ',a);
      }
    }catch{
      if(thisRun!==run)return;
      state.textContent=t('暂时无法读取玩家分享的图片。','Community photos are unavailable. ');
      const retry=make('button',t('重试','Retry'));retry.onclick=()=>load(group,append);state.append(retry);
    }
  }
  more.onclick=()=>load(current,true);
  window.addEventListener('hashchange',()=>{if(current!==fromHash())load(fromHash())});
  load(fromHash());
})();
