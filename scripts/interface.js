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

// Only page loads count. The mobile mirror and embedded tests do not inflate the count.
(() => {
 const key='redsun-device-views-v1';
 const counter=$('#views');
 function display(n) {
   counter.textContent=n.toLocaleString('zh-CN');
   counter.parentElement.hidden=false;
 }
 const mirror=window.frameElement?.classList.contains('phone-content');
 if (window===window.top || mirror) {
   try {
     const value=Number(localStorage.getItem(key));
     const count=(Number.isSafeInteger(value)&&value>=0 ? value : 0) + (mirror ? 0 : 1);
     if (!mirror) localStorage.setItem(key,String(count));
     display(count);
     window.addEventListener('storage', e=>{ if(e.key===key) display(Number(e.newValue)||0) });
     window.addEventListener('pageshow',e=>{ if(e.persisted)display(Number(localStorage.getItem(key))||0) });
   } catch {counter.parentElement.hidden=true}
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
