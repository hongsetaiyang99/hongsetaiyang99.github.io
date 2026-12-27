const readingBar=$('#reading-line'),eras=$$('.era-links a');
const eraBlocks=eras.map(a=>document.getElementById(a.hash.slice(1)));
let pending=false;
function progress(){
 pending=false;
 document.body.classList.toggle('scrolled',scrollY>16);
 const length=document.documentElement.scrollHeight-innerHeight;
 readingBar.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,length)))+')';
 if(!eras.length)return;
 const y=Math.max(155,innerHeight*.32);
 let active=0;
 eraBlocks.forEach((section,i)=>{if(section.getBoundingClientRect().top<=y)active=i});
 if(length-scrollY<2)active=eras.length-1;
 eras.forEach((a,i)=>{
   if(i===active)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
 });
}
function updateScroll(){if(!pending){pending=true;requestAnimationFrame(progress)}}
window.addEventListener('scroll',updateScroll,{passive:true});
window.addEventListener('resize',updateScroll);
new ResizeObserver(updateScroll).observe(document.body);
document.fonts.ready.then(updateScroll);
progress();

// One shared page-view counter across all production pages. No visitor identifiers.
(() => {
 const counter=$('#views');
 const mirror=window.frameElement?.classList.contains('phone-content');
 const site='hongsetaiyang99.github.io';
 if(counter && location.hostname===site && window===window.top){
   const stat=counter.parentElement;
   let total=0;
   async function updateViews(action){
     const controller=new AbortController();
     const timer=setTimeout(()=>controller.abort(),10000);
     try {
       const res=await fetch('https://abacus.jasoncameron.dev/'+action+'/'+site+'/redsun-pageviews-v1',{
         credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal,
         keepalive:action==='hit'
       });
       if(!res.ok) return false;
       const {value}=await res.json();
       if(!Number.isSafeInteger(value) || value<1) return false;
       total=Math.max(total,value);
       counter.textContent=total.toLocaleString('zh-CN');
       return true;
     } catch {
       return false;
     } finally {
       clearTimeout(timer);
     }
   }
   async function countPage(){
     stat.hidden=false;
     // A timed-out write may already have succeeded. Retry only the read.
     if(!await updateViews('hit') && !await updateViews('get') && !total){
       counter.textContent='暂不可用';
     }
   }
   if(document.prerendering) document.addEventListener('prerenderingchange',countPage,{once:true});
   else countPage();
   window.addEventListener('pageshow',e=>{if(e.persisted)updateViews('get')});
 }

 // Open a genuine mobile viewport. Keep page navigation, query strings and deep links
 // in the address bar while the desktop shortcut stays active.
 const wide=matchMedia('(min-width:740px)');
 let panel;
 function toggle(){
   if(mirror){window.parent.postMessage('rs-desktop',location.origin);return}
   if(panel?.open){panel.close();return}
   if(!wide.matches||document.querySelector('dialog[open]'))return;
   panel=document.createElement('dialog');
   panel.className='phone-display';
   panel.setAttribute('aria-label','手机视图');
   const btn=document.createElement('button');
   btn.innerHTML='返回桌面版 <kbd>M</kbd>';
   btn.onclick=()=>panel.close();
   const phone=document.createElement('iframe');
   phone.title='手机视图';
   phone.className='phone-content';
   phone.src=location.href;
   phone.onload=()=>{
     phone.focus();
     const doc=phone.contentDocument;
     if(!doc)return;
     // Display the parent's result even when the phone opens before the fetch ends.
     const copy=doc.getElementById('views');
     if(counter && copy){
       function syncViews(){
         copy.parentElement.hidden=counter.parentElement.hidden;
         copy.textContent=counter.textContent;
       }
       syncViews();
       const observer=new MutationObserver(syncViews);
       observer.observe(counter,{childList:true});
       panel.addEventListener('close',()=>observer.disconnect(),{once:true});
     }
     doc.addEventListener('click',event=>{
       const a=event.target.closest('a[href]');
       if(!a||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||a.target==='_blank'||a.origin!==location.origin)return;
       if(a.pathname===location.pathname && a.search===location.search)return;
       event.preventDefault();
       try{sessionStorage.setItem('redsun-phone','1')}catch{}
       location.assign(a.href);
     });
   };
   panel.addEventListener('close',()=>{
     let url;
     try{url=new URL(phone.contentWindow.location.href)}catch{}
     panel.remove();
     panel=null;
     if(url && url.origin===location.origin && url.href!==location.href){
       if(url.pathname===location.pathname && url.search===location.search)location.hash=url.hash;
       else location.replace(url.href);
     }
   },{once:true});
   panel.append(btn,phone);
   document.body.append(panel);
   panel.showModal();
 }
 window.addEventListener('message',e=>{
   if(e.origin===location.origin && e.data==='rs-desktop' && panel?.querySelector('iframe').contentWindow===e.source)toggle();
 });
 function onKey(e){
   if(e.code!=='KeyM'||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return;
   toggle();
 }
 window.addEventListener('keydown',onKey);
 $('iframe[title="红色太阳互动星图"]')?.addEventListener('load',e=>e.target.contentWindow.addEventListener('keydown',onKey));
 wide.addEventListener('change',()=>{if(!wide.matches)panel?.close()});
 if(window===window.top){
   try{
     if(sessionStorage.getItem('redsun-phone')==='1'){
       sessionStorage.removeItem('redsun-phone');
       toggle();
     }
   }catch{}
 }
})();
