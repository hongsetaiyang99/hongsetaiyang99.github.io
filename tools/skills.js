(() => {
  'use strict';
  const root = document.getElementById('skills');
  const en = document.documentElement.lang.startsWith('en');
  const t = (zh,english) => en ? english : zh;
  const assets = new URL('assets/',document.currentScript.src).href;
  const {modules:icons,ships:hulls} = __ICONS__;
  const groups = Object.keys(icons);
  const colors = ['#fbb7c7','#65e1e9','#bafe9c','#ffae4d','#fff1a9','#b5a1ff'];
  const labels = ['武器','护盾','战斗','无人机','运输','采矿'];
  const ships = ['Battleship','Transport','Miner','Red Star Scanner'];
  const shipTitles = ['战列舰','运输舰','采矿舰','红星扫描仪'];
  const first = {'Chain Ray':6,'Rocket Launcher':6,Pulse:11,'Motion Shield':6,'Remote Bomb':4,
    'Cerberus Drone':6,'Delta Drones':11,'Drone Squad':11,'Cargo Rocket':11};
  const boosts = new Set(['Trade Burst','Crunch','Hydrogen Rocket','Laser','Rocket Launcher','Omega Shield',
    'Fortify','Delta Rocket','Rocket Drone','Cerberus Drone','Mirror Shield','Decoy Drone']);
  const modules = groups.flatMap(g => Object.keys(icons[g]));
  const zh = {
    "Laser": "激光",
    "Mass Battery": "大型火炮",
    "Battery": "火炮",
    "Dual Laser": "双重激光",
    "Barrage": "密集弹幕",
    "Dart Launcher": "达特发射器",
    "Chain Ray": "链式射线",
    "Rocket Launcher": "火箭发射器",
    "Pulse": "脉冲",
    "Alpha Shield": "阿尔法护盾",
    "Impulse Shield": "脉冲护盾",
    "Regenerating Shield": "再生护盾",
    "Omega Shield": "奥米加护盾",
    "Blast Shield": "防爆护盾",
    "Mirror Shield": "反射护盾",
    "Ally Shield": "同盟护盾",
    "Motion Shield": "运动护盾",
    "EMP": "电磁脉冲",
    "Solitude": "单枪匹马",
    "Fortify": "固若金汤",
    "Teleport": "瞬间传送",
    "Weapon Amplifier": "武器增幅器",
    "Destiny": "命中注定",
    "Barrier": "屏障",
    "Vengeance": "报仇雪恨",
    "Delta Rocket": "德尔塔火箭",
    "Leap": "信仰之跃",
    "Bond": "捆绑",
    "Suspend": "放缓时间",
    "Omega Rocket": "奥米加火箭",
    "Remote Bomb": "远程炸弹",
    "Decoy Drone": "诱饵无人机",
    "Repair Drone": "维修无人机",
    "Rocket Drone": "火箭无人机",
    "Laser Turret": "激光炮塔",
    "Cerberus Drone": "冥犬无人机",
    "Chain Ray Turret": "链式射线炮塔",
    "Delta Drones": "德尔塔无人机",
    "Drone Squad": "无人机战队",
    "Cargo Bay Extension": "货仓拓展",
    "Shipment Computer": "货运计算机",
    "Cargo Repair": "货物维修",
    "Rush": "急速货运",
    "Stealth": "潜行",
    "Trade Burst": "贸易爆发",
    "Shipment Drone": "货运无人机",
    "Red Star Life Extender": "红巨星生命延长",
    "Relic Drone": "圣物无人机",
    "Dispatch": "调度",
    "Cargo Rocket": "卸载火箭",
    "Mining Boost": "采矿增速",
    "Hydrogen Replicator": "氢气复制器",
    "Artifact Boost": "神器强化",
    "Remote Mining": "远程采矿",
    "Genesis": "创世纪",
    "Enrich": "矿藏富集",
    "Crunch": "矿物粉碎",
    "Hydrogen Upload": "氢气输送",
    "Hydrogen Rocket": "氢气火箭",
    "Blast Drone": "自爆无人机"
  };
  const all = [...ships,...modules];
  const limit = name => name===ships[3] ? 12 : ships.includes(name) ? 7 : 15;
  const hull = [0,4200,5000,6000,7000,8000,9000,10000];
  const cargo = [0,1,2,3,4,6,18,60];
  const extra = [0,1,2,3,4,5,6,7,9,11,13,16,18,22,26,40];
  const slots = (i,n) => i===0 ? [0,1,...Array([0,0,1,1,2,3,4,4][n]).fill(2),...Array(n===7?2:n>=3?1:0).fill(3)]
    : i===3 ? [] : Array(n).fill(i+3);
  const key = 'sol-ruber.skills.v1';
  const clean = s => {
    const plain = v => typeof v==='string' ? Array.from(v.trim()).slice(0,32).join('') : '';
    const d = {name:plain(s.name),corp:plain(s.corp),hide:!!s.hide,updated:Number.isFinite(s.updated)?s.updated:0,levels:{},light:{},dark:{}};
    for(const n of all){
      const v = s.levels?.[n];
      d.levels[n] = Number.isInteger(v) && v>=(first[n]||1) && v<=limit(n) ? v : +ships.includes(n);
      if(boosts.has(n)) for(const k of ['light','dark']){
        const b=s[k]?.[n];
        d[k][n]=d.levels[n] && Number.isInteger(b) && b>0 && b<=5 ? b : 0;
      }
    }
    return d;
  };
  const radar = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><g stroke="#89cfff" stroke-width="4" fill="none"><circle cx="40" cy="40" r="31"/><circle cx="40" cy="40" r="19"/><path d="M40 40L65 20"/></g><circle fill="#89cfff" cx="40" cy="40" r="5"/><circle fill="#ff747e" cx="51" cy="51" r="4"/></svg>');
  const palette=['#171923','#777780','#c6c4c6','#faf9fa'];
  const svgURL=(w,h,paths,tones)=>'data:image/svg+xml,'+encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`+
    paths.map((path,j)=>`<path fill="${tones[j]}" fill-rule="evenodd" d="${path}"/>`).join('')+'</svg>');
  const hullURLs=hulls.map(list=>list.map(([w,h,paths])=>svgURL(w,h,paths,palette)));
  function shipURL(i,n){return i===3 ? radar : hullURLs[i][n-1]}

  function iconURL(i,n){
    const [w,h,path]=icons[groups[i]][n];
    return svgURL(w,h,[path],[colors[i]]);
  }
  const glyphs=new Map();
  function glyph(url){
    if(!glyphs.has(url)){
      const icon=new DOMParser().parseFromString(decodeURIComponent(url.split(',')[1]),'image/svg+xml').documentElement;
      glyphs.set(url,icon);
    }
    return glyphs.get(url).cloneNode(true);
  }
  function stats(read){
    const slotText = x => x+t(' 个槽位',x===1?' slot':' slots');
    const lv = n => read().levels[n];
    const capacity = (level=lv('Transport')) => cargo[level]+extra[lv('Cargo Bay Extension')];
    const relics = () => Math.floor(capacity()/4)+lv('Relic Drone');
    const count = list => list.filter(lv).length+'/'+list.length;
    return {slotText,lv,capacity,relics,count};
  }
  // Gallery JPEGs carry only the values printed on the card. Never accept uploaded SVG markup.
  const ns='http://www.w3.org/2000/svg';
  const white='#f4f6ff', muted='#a7b6d3';
  const ctx=document.createElement('canvas').getContext('2d');
  const font=(weight,size)=>ctx.font=weight+' '+size+'px "Space Grotesk", HanSC, sans-serif';
  let serial=0;
  function artwork(data){
    const {slotText,lv,relics,count}=stats(()=>data);
    const svg=document.createElementNS(ns,'svg'),id='deck'+(++serial);
    svg.setAttribute('viewBox','0 0 2048 1132');
    svg.setAttribute('width',2048);svg.setAttribute('height',1132);
    svg.setAttribute('font-family','"Space Grotesk", HanSC, sans-serif');
    svg.innerHTML=`<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="915" cy="0" r="1330"><stop stop-color="#1b2d50"/><stop offset="1" stop-color="#060912"/></radialGradient></defs>`;
    function add(tag,attrs){
      const el=document.createElementNS(ns,tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      svg.append(el);return el;
    }
    function box(x,y,width,height,rx,fill,line,glow){
      const rect=add('rect',{x,y,width,height,rx,fill,stroke:line||'none'});
      if(glow)rect.style.filter='drop-shadow(0 0 6px '+line+')';
    }
    function label(text,x,y,size,color=white,weight=600,align='left',max=1950){
      font(weight,size);
      const width=ctx.measureText(text).width;
      const el=add('text',{x,y:y+size*.355,fill:color,'font-size':size,'font-weight':weight,
        'text-anchor':{left:'start',right:'end',center:'middle'}[align]});
      el.textContent=text;
      el.style.whiteSpace='pre';
      if(width>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}
      return width;
    }
    function stamp(url,x,y,size,opacity=1){
      const pos={x:x-size/2,y:y-size/2,width:size,height:size,opacity};
      const icon=glyph(url);
      for(const [k,v] of Object.entries(pos))icon.setAttribute(k,v);
      svg.append(icon);
    }
    box(0,0,2048,1132,0,'url(#'+id+')');
    label('SOL RUBER   /   SKILLS',52,63,19,'#ffb887',700);
    label(data.name||t('舰队档案','Fleet profile'),51,110,44,white,700);
    let px=51;
    for(const txt of [!data.hide&&data.corp,t('已解锁 ','')+count(modules)+t(' 个模组',' modules'),t('圣物容量 ','Relic capacity ')+relics(),data.day].filter(Boolean)){
      font(600,18);
      const w=Math.min(800,ctx.measureText(txt).width+24);
      box(px,149,w,30,14,'#ffffff12');
      label(txt,px+12,164,18,'#d4e1f8',600,'left',w-24);px+=w+10;
    }
    ships.forEach((n,i)=>{
      const v=lv(n),max=limit(n),y=215+i*192;
      box(51,y,320,177,17,'#0b1020','#35405a');
      box(69,y+18,97,97,21,'#161e30');
      stamp(shipURL(i,v),118,y+67,84);
      label(t(shipTitles[i],n.toUpperCase()),187,y+36,15,muted,700);
      const w=label(v,187,y+77,44,white,700);
      label('/ '+max,196+w,y+83,19,muted);
      const seg=170/max;
      for(let j=0;j<max;j++)box(187+seg*j,y+105,seg-3,10,5,j<v?i===3?'#90d8ff':'#ccd6f4':'#222c40');
      box(69,y+133,284,1,0,'#2a3042');
      if(i===3)label(t('最高可扫描红星等级 ','Scans Red Stars up to level ')+v,69,y+157,16,'#c4cfe6');
      else{
        const sq=slots(i,v);
        sq.forEach((j,k)=>box(69+k*24,y+149,17,17,4,colors[j]));
        label(slotText(sq.length),353,y+158,16,muted,600,'right');
      }
    });
    groups.forEach((g,i)=>{
      const y=215+i*130.5,c=colors[i],list=Object.keys(icons[g]);
      box(397,y+8,4,102,2,c);
      label(t(labels[i],g),415,y+46,20,c,700);
      label(count(list),415,y+72,16,muted);
      list.forEach((n,j)=>{
        const x=530+j*105,v=lv(n);
        box(x,y,97,118,15,v?c+Math.round(24+v*7).toString(16):'#ffffff04',v===15?c:'#ffffff25',v===15);
        stamp(iconURL(i,n),x+48.5,y+38,52,v?1:.23);
        label(v||'—',x+48.5,y+85,26,v?white:muted,700,'center');
        const badges=['light','dark'].filter(k=>data[k][n]);
        badges.forEach((k,r)=>{
          const cx=x+48.5+(r-(badges.length-1)/2)*30;
          box(cx-12,y+98,24,15,7,k==='light'?'#ffffff':'#ac9aff');
          label((k==='light'?'L':'D')+data[k][n],cx,y+105.5,11,'#091021',700,'center');
        });
      });
    });
    label(t('色块代表舰船槽位   ·   亮度随等级提升   ·   发光边框代表满级   ·   L / D 分别为亮、暗增幅','Squares show ship slots   ·   Brighter tiles mean higher levels   ·   Glowing edge = level 15   ·   L / D = Light / Dark boosts'),1996,1017,17,muted,500,'right');
    label('hongsetaiyang99.github.io/skills.html',51,1081,17,muted,500);
    return svg;
  }
  window.moduleCard=raw=>{
    if(!raw||typeof raw.day!=='string'||!/^\d{1,4}\/\d{1,2}\/\d{1,4}$/.test(raw.day)||
      !all.every(n=>Number.isInteger(raw.levels?.[n])))throw Error('Invalid module card');
    return artwork({...clean(raw),day:raw.day});
  };
  if(!root)return;
  const {slotText,lv,capacity,relics,count}=stats(()=>data);
  let data = clean({}), available = true;
  try{data=clean(JSON.parse(localStorage.getItem(key)||'{}'))}catch{available=false}
  const hero = t('模组','Modules');
  const $ = id => root.querySelector('#sk-'+id);
  const button = (id,txt,cls='') => `<button type="button" class="${cls}" id="sk-${id}">${txt}</button>`;
  const titles = [t('全部','All'),t('舰船','Ships'),t('空间站','Stations'),...groups.map((g,i)=>t(labels[i],g))];
  function control(n,k='levels'){
    const ship=ships.includes(n),boost=k!=='levels';
    const start=boost?1:first[n]||1;
    const max=boost?5:limit(n);
    const low=ship?1:0, top=max-start+1;
    const title=t(zh[n]||shipTitles[ships.indexOf(n)],n)+(boost?' '+(k==='light'?t('亮','Light'):t('暗','Dark')):'');
    const steps=max;
    const ticks=Array.from({length:steps},(_,i)=>`<i class="${i+1<start||i>=max?'sk-dash':''}"></i>`).join('');
    return `<div class="sk-control" data-field="${k}">
      <button aria-label="${title} −" data-step="-1">−</button>
      <div class="sk-track" style="--steps:${steps}" data-first="${start}" data-last="${max}"><span aria-hidden="true">${ticks}</span><input type="range" aria-label="${title}" min="${low}" max="${top}" value="${low}"></div>
      <button aria-label="${title} +" data-step="1">+</button></div>`;
  }
  function card(n,i){
    const j=ships.indexOf(n), ship=j>=0;
    const title=ship?t(shipTitles[j],n):t(zh[n],n);
    return `<article class="sk-item" data-name="${n}">
      <div class="sk-caption"><img alt="" width="44" height="44" src="${ship?shipURL(j,lv(n)):iconURL(i,n)}">
      <div><h3>${title}${ship||en?'':` <span>${n}</span>`}</h3><small></small></div><b></b></div>
      ${control(n)}
      ${ship?'<div class="sk-slots"></div><div class="sk-next"></div>':''}
      ${boosts.has(n)?`<details><summary></summary>${['light','dark'].map(k=>`<div class="sk-boost"><span>${k==='light'?t('亮','Light'):t('暗','Dark')} <b></b></span>${control(n,k)}</div>`).join('')}</details>`:''}
    </article>`;
  }
  const jump=document.createElement('a');
  jump.href='#sk-share';
  jump.textContent=t('查看分享图','View snapshot')+' ↓';
  document.querySelector('.mast-skills .wrap').append(jump);
  root.innerHTML=`
    <div class="wrap sk-work">
    <div class="sk-profile"><label>${t('游戏名','Player')}<input id="sk-name" maxlength="32" placeholder="${t('选填','Optional')}"></label>
    <label>${t('集团','Corporation')}<input id="sk-corp" maxlength="32" placeholder="${t('选填','Optional')}"></label>
    <div class="sk-total"><strong id="sk-count"></strong>${t('已解锁','Unlocked')}</div>
    <div class="sk-total"><strong id="sk-cap"></strong>${t('圣物容量','Relic capacity')}</div></div>
    <div class="sk-actions"><span id="sk-saved" role="status"></span>
    ${button('undo',t('撤销','Undo'))}${button('backup',t('备份','Back up'))}${button('restore',t('导入','Import'))}
    <input type="file" id="sk-file" accept=".json,application/json" hidden>${button('reset',t('重置','Reset'))}</div>
    <div class="sk-tools"><div id="sk-tabs">${titles.map((s,i)=>button('tab'+i,s)).join('')}</div>
    <input id="sk-search" type="search" aria-label="${t('搜索模组','Search modules')}" placeholder="${t('搜索模组','Search modules')}"></div>
    <div id="sk-empty" hidden>${t('没有匹配的模组。','No modules found.')} ${button('clear',t('清除筛选','Clear filters'))}</div>
    <section class="sk-set sk-fleet"><h2>${t('舰船与空间站','Ships & stations')}</h2>
    <div class="sk-grid">${ships.map(n=>card(n,-1)).join('')}</div></section>
    ${groups.map((g,i)=>`<section class="sk-set" style="--tone:${colors[i]}"><h2>${titles[i+3]} <small></small></h2>
    <div class="sk-grid">${Object.keys(icons[g]).map(n=>card(n,i)).join('')}</div></section>`).join('')}
    <section id="sk-share"><div class="sk-actions"><h2>${t('分享等级图','Share your skills')}</h2>
    <label><input type="checkbox" id="sk-hide"> ${t('隐藏名字和集团','Hide name and corporation')}</label></div>
    <div tabindex="0" aria-haspopup="dialog" id="sk-picture" role="button" aria-label="${t('舰船与模组等级图','Ship and module levels')}"></div>
    <div class="sk-actions">${button('copy',t('复制图片','Copy image'),'sk-primary')}${button('png',t('下载 PNG','Download PNG'))}${button('svg',t('下载矢量图 SVG','Download SVG'))}${button('text',t('复制文字','Copy text'))}<span role="status" id="sk-msg"></span></div>
    <p>${t('免登录，数据仅存于当前浏览器。换设备或清除浏览器数据前，请先备份。','No sign-in. Your data stays in this browser. Back up before clearing site data or switching devices.')}</p>
    <p>${t('模组图标与等级参考','Module icons and level reference')} · <a href="https://hstarhub.com/" rel="noopener" target="_blank">HStar Hub</a> · Hades’ Star</p></section></div>`;
  const cards=[...root.querySelectorAll('.sk-item')];
  const sets=[...root.querySelectorAll('.sk-set')];
  const history=[];
  function remember(){
    history.push(JSON.stringify(data));
    if(history.length>80)history.shift();
  }
  function updateItem(el){
    const n=el.dataset.name,v=lv(n),i=ships.indexOf(n);
    const small=el.querySelector('small');
    el.classList.toggle('sk-off',!v);
    el.classList.toggle('sk-max',v===limit(n));
    el.querySelector('b').textContent=v||'—';
    small.textContent=(first[n]?'Lv. '+first[n]+' – 15':'Lv. 1 – '+limit(n));
    if(v && n==='Cargo Bay Extension')small.textContent+=' · +'+extra[v]+' t';
    if(v && n==='Relic Drone')small.textContent+=' · '+v+t(' 份圣物',v===1?' relic':' relics');
    if(i>=0){
      const img=el.querySelector('img');
      if(img.src!==shipURL(i,v))img.src=shipURL(i,v);
      const info = x => [hull[x]+' '+t('耐久','HP'),capacity(x)+' t',slotText(x),'RS '+x][i];
      small.textContent= i===1 ? capacity()+' t · '+relics()+t(' 份圣物',' relics') : info(v);
      const sq=slots(i,v);
      el.querySelector('.sk-slots').innerHTML=i<3?sq.map(j=>`<i style="background:${colors[j]}" title="${titles[3+j]}"></i>`).join('')+'<span>'+slotText(sq.length)+'</span>':t('最高可扫描红星等级 ','Max Red Star level ')+v;
      el.querySelector('.sk-next').textContent=v===limit(n)?t('已满级','Max level'):t('下一级','Next')+' · '+info(v+1)+(i<2?' · '+slotText(slots(i,v+1).length):'');
    }
    if(boosts.has(n)){
      el.querySelector('summary').textContent=v?t('增幅','Boosts')+t('   亮 ','   L')+data.light[n]+t('   暗 ','   D')+data.dark[n]:t('解锁后可设置增幅','Unlock to set boosts');
      if(!v)el.querySelector('details').open=false;
    }
    for(const row of el.querySelectorAll('.sk-control')){
      const k=row.dataset.field,boost=k!=='levels',input=row.querySelector('input');
      const value=data[k][n];
      const pos=boost?value:v?v-(first[n]||1)+1:0;
      input.value=pos;
      input.setAttribute('aria-valuetext',value?'Lv. '+value:t('未解锁','Locked'));
      input.disabled=boost&&!v;
      row.firstElementChild.disabled=pos<=+input.min;
      row.lastElementChild.disabled=input.disabled||pos>=+input.max;
      const ticks=input.previousElementSibling.children;
      for(let j=0;j<ticks.length;j++)ticks[j].classList.toggle('lit',j<value);
      if(boost) row.parentElement.querySelector('b').textContent=value;
    }
  }
  function refresh(changed){
    for(const el of cards)if(!changed||changed===el||el.dataset.name==='Transport')updateItem(el);
    groups.forEach((g,i)=>sets[i+1].querySelector('h2 small').textContent=count(Object.keys(icons[g])));
    $('count').textContent=count(modules);
    $('cap').textContent=relics();
    $('undo').disabled=!history.length;
    $('saved').textContent=available?t('仅保存在此浏览器','Saved in this browser'):t('无法本地保存，请下载备份','Storage unavailable. Download a backup.');
    $('msg').textContent='';
    queueDraw();
  }
  function save(el){
    data.updated=Date.now();
    try{localStorage.setItem(key,JSON.stringify(data));available=true}catch{available=false}
    refresh(el);
  }
  function sync(){
    for(const k of ['name','corp'])$(k).value=data[k];
    $('hide').checked=data.hide;
  }
  let dragging=null;
  function setLevel(input,pos){
    const el=input.closest('article'),n=el.dataset.name,k=input.closest('.sk-control').dataset.field;
    pos=Math.max(+input.min,Math.min(+input.max,pos));
    const value=k==='levels'&&pos ? pos+(first[n]||1)-1 : pos;
    if(data[k][n]===value)return;
    if(dragging!==input)remember();
    data[k][n]=value;
    if(!lv(n)&&boosts.has(n))data.light[n]=data.dark[n]=0;
    save(el);
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-step]');
    if(b){
      const input=b.parentElement.querySelector('input');
      setLevel(input,+input.value+Number(b.dataset.step));
    }
    if(e.target.matches('.sk-off summary'))e.preventDefault();
  });
  root.addEventListener('pointerdown',e=>{
    const track=e.target.closest('.sk-track');
    if(!track||e.button!==0)return;
    const bar=track.querySelector('input');
    if(bar.disabled)return;
    bar.focus({preventScroll:true});
    track.setPointerCapture(e.pointerId);
    remember();
    dragging=bar;
    chooseTick(e);
  });
  function chooseTick(e){
    const track=dragging.parentElement;
    const r=track.getBoundingClientRect();
    const tick=Math.min(+track.dataset.last,Math.floor(dragging.previousElementSibling.childElementCount*(e.clientX-r.left)/r.width)+1);
    setLevel(dragging,tick<=0?0:Math.max(1,tick-track.dataset.first+1));
  }
  root.addEventListener('pointermove',e=>{
    if(dragging&&dragging.parentElement.hasPointerCapture(e.pointerId))chooseTick(e);
  });
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>dragging=null);
  root.addEventListener('input',e=>{if(e.target.type==='range')setLevel(e.target,+e.target.value)});
  for(const k of ['name','corp']){
    $(k).onfocus=()=>remember();
    $(k).oninput=()=>{data[k]=$(k).value.trim();save()};
  }
  $('hide').onchange=()=>{remember();data.hide=$('hide').checked;save()};
  $('undo').onclick=()=>{if(history.length){data=JSON.parse(history.pop());sync();save()}};
  $('reset').onclick=()=>{
    if(confirm(t('重置名字、舰船和所有模组等级？','Reset your profile, ships and all modules?'))){remember();data=clean({});sync();save();filter(0,true)}
  };
  let tab=0;
  function filter(id,clear=false){
    tab=id;
    if(clear)$('search').value='';
    const query=$('search').value.trim().toLowerCase();
    titles.forEach((_,i)=>$('tab'+i).setAttribute('aria-pressed',String(i===tab)));
    sets.forEach((section,j)=>{
      for(const el of section.querySelectorAll('article')){
        const cat=j?j+2:el.dataset.name===ships[3]?2:1;
        el.hidden=!!((tab&&cat!==tab)||!(el.dataset.name+' '+(zh[el.dataset.name]||'')+' '+el.querySelector('h3').textContent).toLowerCase().includes(query));
      }
      section.hidden=!section.querySelector('article:not([hidden])');
    });
    $('empty').hidden=sets.some(s=>!s.hidden);
  }
  titles.forEach((_,i)=>$('tab'+i).onclick=()=>filter(i));
  $('search').oninput=()=>filter(tab);
  $('clear').onclick=()=>filter(0,true);

  const player=()=>!data.hide&&data.name||t('舰队档案','Fleet profile');
  const date=()=>new Date(data.updated||Date.now()).toLocaleDateString(en?'en-GB':'zh-CN');
  function snapshot(){
    const {name,corp,hide,levels,light,dark}=data;
    return {day:date(),...(hide?{}:{name,corp}),levels:{...levels},light:{...light},dark:{...dark}};
  }
  const preview=$('picture');
  let frame=0;
  function queueDraw(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function draw(){
    frame=0;preview.replaceChildren(artwork(snapshot()));
  }
  preview.onclick=()=>window.showGalleryImage('',player(),artwork(snapshot()));
  preview.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();preview.click()}};
  // Embed type so exported files work without the website.
  const embedded=new Map();
  function inline(url){
    if(!embedded.has(url))embedded.set(url,fetch(url).then(async res=>{
      if(!res.ok)throw Error('Missing asset');
      const blob=await res.blob();
      return new Promise((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);
      });
    }).catch(e=>{embedded.delete(url);throw e}));
    return embedded.get(url);
  }
  async function vector(card,labels){
    await document.fonts.ready;
    const svg=artwork(card);
    if(labels){
      // SVG decoded as an image can paint before its embedded fonts load.
      // Draw its text with the document fonts for bitmap exports.
      for(const text of svg.querySelectorAll('text')){labels.push(text);text.remove()}
    }else{
      const style=document.createElementNS(ns,'style');
      const faces=[['Space Grotesk','SpaceGroteskVF','300 700'],['HanSC','HanSC-Bold','500 700']];
      style.textContent=(await Promise.all(faces.map(async ([family,file,weight])=>
        `@font-face{font-family:"${family}";font-weight:${weight};src:url("${await inline(assets+file+'.woff2')}") format("woff2")}`))).join('');
      svg.prepend(style);
    }
    return new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'});
  }
  function download(blob,file){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=file;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  $('backup').onclick=()=>download(new Blob([JSON.stringify({version:1,...data},null,2)],{type:'application/json'}),'sol-ruber-skills.json');
  $('restore').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const f=$('file').files[0];if(!f)return;
    $('file').value='';
    try{
      if(f.size>50000)throw Error();
      const v=JSON.parse(await f.text());
      if(v.version!==1||!all.every(n=>Number.isInteger(v.levels?.[n])))throw Error();
      if(confirm(t('用备份替换当前记录？','Replace current levels with this backup?'))){remember();data=clean(v);sync();save();filter(0,true)}
    }catch{alert(t('无法读取这份备份。','Invalid backup file.'))}
  };
  async function png(card=snapshot()){
    const labels=[],img=new Image(),url=URL.createObjectURL(await vector(card,labels));
    try{
      img.src=url;await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=4096;canvas.height=2264;
      const out=canvas.getContext('2d');
      out.scale(2,2);out.drawImage(img,0,0);
      for(const text of labels){
        const get=attr=>text.getAttribute(attr);
        out.font=get('font-weight')+' '+get('font-size')+'px "Space Grotesk", HanSC, sans-serif';
        out.fillStyle=get('fill');
        out.textAlign=get('text-anchor')==='middle'?'center':get('text-anchor');
        out.fillText(text.textContent,+get('x'),+get('y'),+get('textLength')||1950);
      }
      return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
    }finally{URL.revokeObjectURL(url)}
  }
  $('svg').onclick=async()=>{
    try{download(await vector(snapshot()),'sol-ruber-skills.svg')}catch{report(t('图片加载失败，请刷新。','Could not load images. Please reload.'))}
  };
  function report(txt){$('msg').textContent=txt}
  $('png').onclick=async()=>{
    try{download(await png(),'sol-ruber-skills.png')}catch{report(t('图片加载失败，请刷新。','Could not load images. Please reload.'))}
  };
  $('copy').onclick=async()=>{
    try{
      if(!window.ClipboardItem||!navigator.clipboard?.write)throw Error();
      await navigator.clipboard.write([new ClipboardItem({'image/png':png()})]);
      report(t('图片已复制，可以粘贴到聊天中。','Image copied. Paste it into chat.'));
    }catch{report(t('浏览器无法复制图片，请用「下载图片」。','Copy unavailable. Use Download PNG instead.'))}
  };
  const publish=document.createElement('button');
  publish.textContent=t('分享到模组图鉴','Share to Module cards');
  $('text').after(publish);
  publish.onclick=async()=>{
    try{const card=snapshot();window.openGalleryPost(await png(card),'modules',card)}
    catch{report(t('暂时无法打开分享窗口，请刷新。','Could not open the sharing dialog. Please reload.'))}
  };
  $('text').onclick=async()=>{
    const lines=[player(),!data.hide&&data.corp,date(),count(modules)+t(' 个模组',' modules')+' · '+t('圣物容量 ','Relic capacity ')+relics(),
      ships.map(n=>n+' '+lv(n)).join(' · ')];
    for(const g of groups){
      const list=Object.keys(icons[g]);
      lines.push(g+' '+count(list)+' — '+list.filter(lv).map(n=>n+' '+lv(n)+(data.light[n]?' L'+data.light[n]:'')+(data.dark[n]?' D'+data.dark[n]:'')).join(', '));
    }
    const txt=lines.filter(Boolean).join('\n');
    try{await navigator.clipboard.writeText(txt);report(t('文字已复制','Text copied'))}
    catch{window.prompt(t('选择并复制文字','Select and copy'),txt)}
  };
  sync();filter(0);refresh();draw();
  document.fonts.ready.then(queueDraw);
})();
