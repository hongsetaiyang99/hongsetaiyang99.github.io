(()=>{
'use strict';
const en=document.documentElement.lang.startsWith('en'),t=(zh,eng)=>en?eng:zh;
const panel=document.getElementById('quantum'),$=id=>panel.querySelector('#q-'+id);
const set=(id,value)=>$(id).textContent=value;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
function secret(key){
  try{
    let s=localStorage.getItem(key);
    if(!/^[0-9a-f]{64}$/.test(s)){s=hex(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem(key,s)}
    return s
  }catch{return hex(crypto.getRandomValues(new Uint8Array(32)))}
}
const token=secret('qs.device'),viewer=/^#watch=([a-f0-9]{64})$/.exec(location.hash)?.[1];
const api='https://sol-ruber-gallery.archedwasp6.chatgpt.site/quantum/';
async function call(path,body){
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),10000);
  try{
    const r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',signal:ac.signal,body:JSON.stringify(body)});
    if(!r.ok)throw Error(String(r.status));
    return await r.json()
  }finally{clearTimeout(timer)}
}
const clock=ms=>new Date(ms).toLocaleTimeString(en?'en-GB':'zh-CN',{hour12:false});
const roles={standby:t('待命','Ready'),battle:t('战斗','Combat'),mine:t('采矿','Mining'),transport:t('运输','Transport'),boost:t('神器增幅','Boosting')};
const states={online:t('在线','Online'),offline:t('离线','Offline'),unknown:t('未知','Unknown')};
const failed=t('同步失败，正在重试。','Connection lost. Retrying.');
const tabs=[t('行动报到','Check-ins'),t('游戏在线观测','Game presence')];
panel.innerHTML=`
<nav class="q-nav">${tabs.map((x,i)=>`<button id="q-t${i}">${x}</button>`).join('')}</nav>
<section id="q-check">
 <div class="q-signal"><i></i><div><h2 id="q-news"></h2><p id="q-summary"></p></div><div><strong id="q-count">—</strong><small>${t('报到在线','Active here')}</small></div><div><strong id="q-total">—</strong><small>${t('所需槽位','Slots requested')}</small></div></div>
 <div class="q-line"><h2>${t('红色太阳 · 行动名单','Sol Ruber · Crew')}</h2><small id="q-sync" role="status"></small><button class="q-main" id="q-open"></button></div>
 <form id="q-form" hidden>
 <label>${t('游戏昵称','In-game name')}<input id="q-name" autocomplete="off" maxlength="32" required></label>
 <label>${t('当前行动','Activity')}<select id="q-role">${Object.entries(roles).map(([v,s])=>`<option value="${v}">${s}</option>`).join('')}</select></label>
 <label>${t('需要几个槽位','Slots needed')}<input id="q-slots" type="number" min="0" max="80" value="0" required></label>
 <button class="q-main">${t('公开报到','Check in publicly')}</button>
 <p>${t('昵称、行动、槽位和报到时间将公开显示。请只填自己的信息。可随时撤回，停止更新 24 小时后自动隐藏。','Name, activity, slots and check-in time are public. Only enter your own details. Withdraw any time. Inactive entries disappear after 24 hours.')}</p>
 </form>
 <div class="q-line" id="q-own" hidden><span id="q-who"></span><button id="q-leave">${t('离开','Leave')}</button><button id="q-forget">${t('撤回记录','Remove entry')}</button></div>
 <p id="q-error" role="alert"></p>
 <div id="q-list"></div>
 <p>${t('这里统计主动报到的队员。保持本页打开，每 30 秒更新一次。超过 100 秒未收到信号会标为过期。槽位为队员申报数，游戏内余量请看冰行星。','Only voluntary check-ins appear here. Keep this tab open to check in every 30 seconds. Signals expire after 100 seconds. Slot requests are self-reported. Check the Ice Planet for availability.')}</p>
 <a class="underlink" href="ice-planet.html">${t('团刊 · 冰行星的槽位怎么分','Journal · Sharing Ice Planet slots')} ↗</a>
</section>
<section id="q-watch" hidden>
 <div class="q-line"><h2>${t('红色太阳 · 成员状态','Sol Ruber · Member status')}</h2><small id="q-time"></small></div>
 <p id="q-desc"></p>
 <div id="q-observed"></div>
 <div id="q-studio" hidden>
 <div class="q-line"><button id="q-start" class="q-main">${t('选择游戏窗口','Select game window')}</button><button id="q-stop" hidden>${t('停止观测','Stop capture')}</button><button id="q-share" hidden></button><button id="q-end" hidden>${t('停止同步','Stop sharing')}</button></div>
 <p id="q-msg" role="status"></p><input id="q-url" readonly hidden aria-label="${t('只读观测链接','Read-only link')}">
 <div id="q-setup" hidden>
 <p>${t('先各点一次已知在线和离线的状态色，取色时避开文字边缘。再填昵称，拖框选中该行固定不变的名字，点它旁边的状态灯。逐行添加，保持列表位置不变。','Sample one online and one offline indicator, away from text edges. Enter a name, drag around its static text, then click its status dot. Repeat per row and keep the list still.')}</p>
 <div class="q-line"><button id="q-on">${t('取在线色','Sample online')}</button><button id="q-off">${t('取离线色','Sample offline')}</button><input id="q-player" maxlength="32" placeholder="${t('成员昵称','Player name')}" aria-label="${t('成员昵称','Player name')}"><button id="q-add">${t('框选名字','Mark name')}</button><button id="q-clear">${t('清除标记','Reset markers')}</button></div>
 <p id="q-hint" role="status"></p>
 <canvas id="q-view"></canvas>
 </div></div>
</section>`;
function tab(i){
  $('watch').hidden=!i;$('check').hidden=!!i;
  tabs.forEach((_,k)=>$('t'+k).setAttribute('aria-pressed',String(i===k)))
}
tab(viewer||location.hash==='#observe'?1:0);
for(const i of [0,1])$('t'+i).onclick=()=>{
  tab(i);
  if(!viewer){
    history.replaceState(null,'',location.pathname+location.search+(i?'#observe':''));
    window.dispatchEvent(new Event('hashchange'))
  }
};
function table(id,labels,items,empty){
  const el=$(id);el.replaceChildren();
  if(!items.length){el.className='q-empty';el.textContent=empty;return}
  el.className='q-grid';
  const row=(fields,kind='')=>{
    const line=document.createElement('div');line.className=kind;
    line.style.setProperty('--n',labels.length);
    fields.forEach((s,i)=>{
      const cell=document.createElement('span');cell.textContent=s;cell.dataset.label=labels[i];line.append(cell)
    });el.append(line)
  };
  row(labels,'q-thead');items.forEach(([kind,...values])=>row(values,kind))
}
let last=null,offset=0,active=false,working=false,bad=false,lastPulse=0;
function render(){
  const now=Date.now()+offset,rows=last?.rows||[],live=r=>!r.left&&now-r.seen<100000;
  const current=rows.filter(live),fresh=current.filter(r=>now-r.joined<600000),me=rows.find(r=>r.mine);
  set('news',fresh.length?t('最近 10 分钟有 '+fresh.length+' 位队员报到',fresh.length+' checked in over the last 10 min'):t('量子星行动报到','Quantum Star check-ins'));
  set('summary',fresh.length?fresh.slice(0,4).map(r=>r.name).join(' · ')+(fresh.length>4?' …':''):t('队友报到后，这里会显示最新动态。','New check-ins will appear here.'));
  set('count',last?current.length:'—');set('total',last?current.reduce((n,r)=>n+r.slots,0):'—');
  set('sync',bad?failed:last?t('更新于 ','Updated ')+clock(last.now):t('正在同步…','Connecting…'));
  set('open',me&&live(me)?t('修改行动','Edit activity'):t('＋ 我要报到','＋ Check in'));
  $('own').hidden=!me;$('leave').hidden=!me||!live(me);
  set('who',me?t('我的报到 · ','My check-in · ')+me.name:'');
  table('list',[t('玩家名','Player'),t('报到时间','Checked in'),t('行动','Activity'),t('槽位需求','Slots'),t('报到状态','Check-in')],
    rows.slice().sort((a,b)=>Number(live(b))-Number(live(a))||b.joined-a.joined).map(r=>[live(r)?'online':'',r.name,
      new Date(r.joined).toLocaleString(en?'en-GB':'zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}),
      roles[r.role],r.slots,live(r)?t('报到在线','Active here'):r.left?t('已离开','Left'):t('信号过期','Expired')]),
      bad?failed:last?t('还没有队员报到。','No check-ins yet.'):t('正在同步…','Connecting…'))
}
async function update(action='read',data={}){
  if(working)return;
  working=true;
  for(const b of panel.querySelectorAll('#q-own button,#q-form button'))b.disabled=true;
  try{
    last=await call('roster',{action,token,...data});offset=last.now-Date.now();bad=false;
    let own=last.rows.find(r=>r.mine);
    active=!!own&&!own.left&&last.now-own.seen<100000;
    if(action!=='read'){set('error','');lastPulse=Date.now();$('form').hidden=true}
  }catch(e){
    if(e.message==='410'){active=false;set('error',t('信号已过期，请重新报到。','Signal expired. Check in again.'))}
    else if(e.message==='409')set('error',t('该昵称已报到，请核对昵称。','This name is already active.'))
    else if(e.message==='400')set('error',t('请检查昵称和槽位。','Check the name and slots.'))
    else{bad=true;if(action!=='read'&&action!=='pulse')set('error',t('操作未确认，请重试。','Action unconfirmed. Please retry.'))}
  }finally{working=false;for(const b of panel.querySelectorAll('#q-own button,#q-form button'))b.disabled=false;render()}
}
$('open').onclick=()=>{
  $('form').hidden=!$('form').hidden;
  const me=last?.rows.find(r=>r.mine);
  if(me){$('name').value=me.name;$('role').value=me.role;$('slots').value=me.slots}
  if(!$('form').hidden)$('name').focus()
};
$('form').onsubmit=e=>{e.preventDefault();update('join',{name:$('name').value.trim(),role:$('role').value,slots:Number($('slots').value)})};
$('leave').onclick=()=>update('leave');$('forget').onclick=()=>update('forget');
render();update();
setInterval(()=>{if(active&&Date.now()-lastPulse>=28000)update('pulse');else if(!document.hidden&&!$('check').hidden)update();if(bad)render()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();update()}});
function observed(rows){
  const n=type=>rows.filter(r=>r.state===type).length;
  set('time',rows.length?Object.entries(states).map(([k,v])=>v+' '+n(k)).join('  ·  '):'');
  table('observed',[t('成员','Member'),t('窗口识别','Window reading')],rows.map(r=>[r.state,r.name,states[r.state]]),t('暂无可确认的游戏状态。','No game statuses available.'))
}
observed([]);
if(viewer){
  const pull=async()=>{
    try{
      const r=await call('watch',{room:viewer,action:'read'});
      observed(r.rows);
      set('desc',r.rows.length?t('游戏窗口取色识别，仅供参考 · ','Window colour detection · ')+clock(r.time):t('分享已结束或信号已过期。','Sharing ended or signal expired.'))
    }catch{observed([]);set('desc',failed)}
  };
  pull();setInterval(pull,12000);return
}
$('studio').hidden=false;
const support=!!navigator.mediaDevices?.getDisplayMedia;
$('start').disabled=!support;
set('desc',t('需要游戏名单里有两种能区分在线、离线的固定颜色。仅观测标记过的可见行，列表滚动或颜色不明时显示未知。画面只在本机处理。','Requires distinct online and offline colours in the game roster. Only marked, visible rows are read. Moved rows and unclear signals show as unknown. Video stays on your device.'));
if(!support)set('msg',t('请在支持窗口共享的电脑浏览器上设置观测。手机可以打开只读链接。','Set up capture on a desktop browser with window sharing. Phones can open the viewer link.'));
const video=document.createElement('video'),canvas=$('view'),ctx=canvas.getContext('2d',{willReadFrequently:true});
video.muted=true;video.playsInline=true;
let track=null,mode='',marks=[],on,off,rect,origin,observerKey,room,sharing=false,flight=null,lastFrame=0,lastVideo=-1;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function color([x,y]){
  const d=ctx.getImageData(x-1,y-1,3,3).data;
  return [0,1,2].map(k=>Math.round(Array.from({length:9},(_,i)=>d[i*4+k]).reduce((a,b)=>a+b)/9))
}
function fingerprint([x,y,w,h]){
  const a=ctx.getImageData(x,y,w,h).data,mask=[];
  for(let i=0;i<a.length;i+=4)mask.push((a[i]+a[i+1]*2+a[i+2])/4);
  return mask
}
function check(m){
  if(!track||track.muted||video.readyState<2||Date.now()-lastFrame>5000||canvas.width!==video.videoWidth||canvas.height!==video.videoHeight)return 'unknown';
  const sample=fingerprint(m.box);
  let changed=0;
  for(let i=0;i<sample.length;i++)if(Math.abs(sample[i]-m.sample[i])>38)changed++;
  if(changed>sample.length*.035)return 'unknown';
  const c=color(m.point),limit=Math.min(55,distance(on,off)*.30);
  return distance(c,on)<limit?'online':distance(c,off)<limit?'offline':'unknown'
}
function draw(){
  if(!track||video.readyState<2)return;
  if(video.currentTime!==lastVideo){lastVideo=video.currentTime;lastFrame=Date.now()}
  ctx.drawImage(video,0,0,canvas.width,canvas.height)
}
function scan(){
  draw();
  const rows=marks.map(m=>{
    const state=check(m),confirmed=state===m.prev?state:'unknown';
    m.prev=state;return {name:m.name,state:confirmed}
  });
  observed(rows);return rows
}
function hint(msg){set('hint',msg)}
function reset(){
  marks=[];on=off=origin=rect=null;mode='';
  for(const id of ['on','off'])$(id).style.borderColor='';
  hint(t('先点「取在线色」，再点画面中的在线标记。','Select “Sample online”, then click an online marker.'));observed([])
}
function coord(e){
  let b=canvas.getBoundingClientRect();
  return [Math.max(1,Math.min(canvas.width-2,Math.floor((e.clientX-b.left)*canvas.width/b.width))),Math.max(1,Math.min(canvas.height-2,Math.floor((e.clientY-b.top)*canvas.height/b.height)))]
}
for(const k of ['on','off'])$(k).onclick=()=>{
  mode=k;hint(k==='on'?t('点画面中的在线标记中心。','Click the centre of an online indicator.'):t('点画面中的离线标记中心。','Click the centre of an offline indicator.'))
};
$('add').onclick=()=>{
  if(!on||!off||distance(on,off)<55)return hint(t('请重取两种明显不同的颜色。','Sample two clearly different colours.'));
  if(!$('player').value.trim())return hint(t('请先输入昵称。','Enter a name first.'));
  mode='box';hint(t('紧贴成员昵称拖出矩形，避开状态灯和数字。','Drag a tight rectangle around the name only.'))
};
canvas.onpointerdown=e=>{if(mode==='box'){canvas.setPointerCapture(e.pointerId);origin=coord(e)}};
canvas.onpointermove=e=>{
  if(!origin)return;
  const [x,y]=coord(e);draw();ctx.strokeStyle='#ffe39c';ctx.lineWidth=2;ctx.strokeRect(...origin,x-origin[0],y-origin[1])
};
canvas.onpointercancel=()=>{origin=null};
canvas.onpointerup=e=>{
  const point=coord(e);draw();
  if(mode==='box'&&origin){
    const [x,y]=origin;origin=null;
    rect=[Math.min(x,point[0]),Math.min(y,point[1]),Math.abs(x-point[0]),Math.abs(y-point[1])];
    if(rect[2]<10||rect[3]<6||rect[2]*rect[3]>80000)return hint(t('请只框住昵称，再试一次。','Select just the name and try again.'));
    const vals=fingerprint(rect);
    if(Math.max(...vals)-Math.min(...vals)<45)return hint(t('没有识别到文字，请重新框选。','No contrast detected. Select the name again.'));
    mode='light';hint(t('点同一行的状态灯中心。','Click the status indicator in that row.'))
  }else if(mode==='on'||mode==='off'){
    const c=color(point);if(mode==='on')on=c;else off=c;
    $(mode).style.borderColor='rgb('+c.join(',')+')';mode='';
    hint(on&&off?t('输入昵称后点「框选名字」。','Enter a name and select “Mark name”.'):t('再采集另一种颜色。','Now sample the other colour.'))
  }else if(mode==='light'){
    const name=$('player').value.trim();
    if(!name)return hint(t('请补上昵称。','Enter a name.'));
    marks=marks.filter(m=>m.name!==name);
    marks.push({name,box:rect,point,sample:fingerprint(rect)});
    $('player').value='';mode='';scan();$('share').hidden=false;
    hint(t('已添加。可以继续标记下一位，同名会替换原标记。','Added. Mark another player, or repeat a name to replace it.'))
  }
};
setInterval(()=>{if(track&&!origin)scan()},1500);
function shareLabel(){set('share',sharing?t('复制只读链接','Copy viewer link'):t('分享观测','Share readings'))}
shareLabel();
async function broadcast(){
  if(!sharing||flight||!track||!marks.length)return;
  const rows=scan();
  flight=call('watch',{action:'sync',room,token:observerKey,rows});
  try{await flight;if(sharing)set('msg',t('团内链接同步中 · ','Sharing via link · ')+clock(Date.now()))}
  catch{if(sharing)set('msg',failed)}finally{flight=null}
}
setInterval(broadcast,15000);
$('share').onclick=async()=>{
  if(!track||!marks.length)return;
  if(!sharing){
    if(!confirm(t('持链接者可查看已标记的昵称和状态，包括之后新增的标记。确认已获得队员同意并开始分享？','Anyone with this link can view marked names and statuses, including new markers. Start sharing with the players’ permission?')))return;
    observerKey=hex(crypto.getRandomValues(new Uint8Array(32)));
    room=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('observer:'+observerKey)));
    sharing=true;$('end').hidden=false;shareLabel();
    $('url').value=location.origin+location.pathname+'#watch='+room;$('url').hidden=false;await broadcast()
  }
  if(sharing)try{await navigator.clipboard.writeText($('url').value);set('msg',t('只读链接已复制，请查看同步时间。','Viewer link copied. Check the sync time.'))}catch{$('url').select()}
};
async function unshare(){
  if(!sharing)return;
  sharing=false;$('end').hidden=$('url').hidden=true;shareLabel();
  const drop={action:'stop',room,token:observerKey};$('share').disabled=true;
  try{await flight?.catch(()=>{});await call('watch',drop);set('msg',t('已停止同步。','Sharing stopped.'))}
  catch{set('msg',t('信号将在 90 秒内过期。','Signal expires within 90 seconds.'))}finally{$('share').disabled=false}
}
function stop(){
  unshare();track?.stop();track=null;video.srcObject=null;canvas.width=1;reset();
  $('setup').hidden=$('stop').hidden=$('share').hidden=true;$('start').hidden=false
}
$('end').onclick=unshare;$('stop').onclick=stop;$('clear').onclick=()=>{unshare();reset();$('share').hidden=true};
window.addEventListener('pagehide',stop);
$('start').onclick=async()=>{
  $('start').disabled=true;
  try{
    const stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'window',frameRate:{ideal:3,max:5}},audio:false});
    track=stream.getVideoTracks()[0];track.onended=stop;video.srcObject=stream;await video.play();
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    $('start').hidden=true;$('stop').hidden=$('setup').hidden=false;set('msg','');reset();draw()
  }catch{stop();set('msg',t('未能开始观测，请允许共享游戏窗口。','Could not start capture. Allow sharing of the game window.'))}
  finally{$('start').disabled=false}
}
})();
