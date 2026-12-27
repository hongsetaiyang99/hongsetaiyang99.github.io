'use strict';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const navToggle = $('.menubtn');
const navigation = $('#main-nav');
const menus=$$('details',navigation);
function closeMenus(except) {
  for (const menu of menus) if (menu!==except) menu.open=false;
}
function toggleMenu(open) {
  if (!open) closeMenus();
  navigation.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  $('use', navToggle).setAttribute('href', open ? '#i-close' : '#i-menu');
}
navToggle.addEventListener('click', () => toggleMenu(!navigation.classList.contains('open')));
// Let the browser follow each anchor before the menu can disappear.
// In Safari, pressing a link can blur the summary with no relatedTarget.
for (const menu of menus) {
  const summary=$('summary',menu);
  let leaveTimer, openedByHover=false;
  menu.addEventListener('pointerenter', event => {
    if (event.pointerType!=='mouse') return;
    clearTimeout(leaveTimer);
    closeMenus(menu);
    if (!menu.open) {
      menu.open=true;
      openedByHover=true;
    }
  });
  menu.addEventListener('pointerleave', event => {
    if (event.pointerType!=='mouse') return;
    clearTimeout(leaveTimer);
    leaveTimer=setTimeout(()=>{
      if (!menu.querySelector('a:focus-visible')) menu.open=false;
      openedByHover=false;
    },180);
  });
  summary.addEventListener('click', event => {
    clearTimeout(leaveTimer);
    closeMenus(menu);
    // A click immediately following mouse entry should leave the choices visible.
    if (event.detail>0 && openedByHover && menu.open) event.preventDefault();
    openedByHover=false;
  });
}
document.addEventListener('focusin', event => {
  if (event.target.closest('a,button,input,select,textarea,[tabindex],summary') &&
      !navigation.contains(event.target)) closeMenus();
});
document.addEventListener('keydown', event => {
  const expanded=menus.find(menu=>menu.open);
  if (event.key === 'Escape' && expanded) {
    expanded.open=false;
    $('summary',expanded).focus();
    return;
  }
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    navToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (navigation.contains(event.target)) return;
  closeMenus();
  if (navigation.classList.contains('open') && !event.target.closest('.topbar')) toggleMenu(false);
});
// Reset an open menu when the browser restores a previous page from cache.
document.defaultView?.addEventListener('pageshow', event => {
  if (event.persisted) toggleMenu(false);
});
function markSelection(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
}
const sceneLabels = [
  ['赤星破晓','RED DAWN'],
  ['行星灯火','CITY LIGHTS'],
  ['星港暮色','STARPORT']
];
const scenes = $$('[data-scene]');
if(scenes.length){
 const vista=$('.vista'), sky=$$('.sky',vista),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let current=0, startPoint, visible=true, anim;
 function schedule(){
   if(!anim)return;
   if(reduced.matches){anim.pause();anim.currentTime=7999}
   else if(visible&&!document.hidden)anim.play();
   else anim.pause();
 }
 function selectScene(index){
   current=(index+scenes.length)%scenes.length;
   sky.forEach((el,i)=>el.classList.toggle('is-on',current===i));
   $('#scene-name').textContent=sceneLabels[current][0];
   $('#scene-en').textContent=sceneLabels[current][1];
   $('#scene-number').textContent='0'+(current+1);
   markSelection(scenes,scenes[current]);
   scenes.forEach((btn,i)=>btn.classList.toggle('complete',i<current));
   if(anim){anim.onfinish=null;anim.cancel()}
   anim=$('i',scenes[current]).animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:8000,fill:'both'});
   anim.onfinish=()=>selectScene(current+1);
   schedule();
 }
 scenes.forEach((btn,i)=>btn.onclick=()=>selectScene(i));
 vista.addEventListener('touchstart',e=>{startPoint=e.touches.length===1?e.touches[0]:null},{passive:true});
 vista.addEventListener('touchend',e=>{
   if(!startPoint)return;
   const dx=e.changedTouches[0].clientX-startPoint.clientX,dy=e.changedTouches[0].clientY-startPoint.clientY;
   if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy))selectScene(current+(dx<0?1:-1));
   startPoint=null;
 },{passive:true});
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',()=>selectScene(current));
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(vista);
 selectScene(0);
}
function openDialog(dialog) {
  toggleMenu(false);
  dialog.showModal();
  document.body.classList.add('modal-open');
}
$$('dialog').forEach(dialog => {
  $('[data-close]', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.classList.remove('modal-open'));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
});
$$('[data-sources]').forEach(button => button.addEventListener('click', () => openDialog($('#source-dialog'))));
$('#copy-name')?.addEventListener('click', async () => {
  const name = '红色太阳';
  let copied = false;
  try {
    await navigator.clipboard.writeText(name);
    copied = true;
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents($('.copy-target'));
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    if (copied) selection.removeAllRanges();
  }
  $('#copy-name span').textContent = copied ? '已复制' : '复制名称';
  $('#copy-name use').setAttribute('href', copied ? '#i-check' : '#i-copy');
  $('#copy-status').textContent = copied ? '已复制「红色太阳」，去游戏里粘贴就行。' : '名称已选中，请使用系统的复制功能。';
});

const initialData={matches,sources,branchMatches,branchSources,empireMatches,empireSources,
  littleMatches,littleSources,eventMatches,eventSources};
const corporations=Object.fromEntries(Object.entries(groupNames).map(([key,name])=>[key,{
  key,name,matches:initialData[matchKey(key)],sources:initialData[sourceKey(key)],stats:ratings[key]||{}
}]));
// Retain the owner of each match, including games on the same day.
const owners=new WeakMap();
const allTeams=Object.values(corporations);
corporations.all={name:'全部集团',matches:[],stats:{}};
function mergeReports(){
  const rows=[];
  for(const team of allTeams){
    for(const row of team.matches){
      owners.set(row,team);
      rows.push(row);
    }
  }
  corporations.all.matches=rows.sort((a,b)=>b[0].localeCompare(a[0]));
}
mergeReports();
const archiveParams = new URLSearchParams(location.search);
const pageName=document.body.dataset.page;
const requestedGroup=pageName==='archive' ? (archiveParams.get('corp') || (archiveParams.has('match')?'main':'all')) : pageName;
let corpKey=Object.hasOwn(corporations,requestedGroup) ? requestedGroup : 'main';
function showSources() {
  const corp=corporations[corpKey];
  const block=$('#source-dialog .source-list');
  block.replaceChildren();
  for(const team of corpKey==='all'?allTeams:[corp]){
    for(const [key,label] of [['wiki','Hades’ Star Wiki'],['tsl','TSL']]){
      const link=element('a');
      link.target='_blank';link.rel='noopener';link.href=team.sources[key];
      link.append(element('b',corpKey==='all'?team.name:label),element('span',corpKey==='all'?label:key==='wiki'?'集团与对手 Elo、单场分数变化':'比分、常规与竞技评分、白星加成和连胜纪录'));
      block.append(link);
    }
  }
  $$('[data-source]').forEach(link=>{if(corp.sources)link.href=corp.sources[link.dataset.source]});
  $('#source-title').textContent=corp.name+' · 数据来源';
}
showSources();
const formatNumber = value => value==null ? '—' : value.toLocaleString('en-US');
const signed = n=>n>0 ? '+'+n : String(n);
function ratingLine(row) {
  if (row[4]==null) return row[0]>=owners.get(row).matches[0][0] ? '等待 Wiki 评分' : '暂无 Wiki 评分';
  return '对手 Elo '+formatNumber(row[4])+' · 我方 Elo '+signed(row[5]);
}
let selectedRecord;

let pageSize = 10;
try {
  const saved = Number(localStorage.getItem('redsun-page-size'));
  if ([10,15,20].includes(saved)) pageSize = saved;
} catch {}
let currentPage = 1;
let outcome = 'all';
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function openMatch(record) {
  selectedRecord=record;
  const [date, opponent, own, rival, elo, delta, source] = record;
  $('#match-meta').textContent = date.replaceAll('-','.') + '   /   ' + (own === rival ? '平局' : own > rival ? '胜利' : '失利');
  $('#match-own').textContent = owners.get(record).name;
  $('#match-own').dataset.team = owners.get(record).key;
  $('#match-rival').textContent = opponent;
  $('#match-score').replaceChildren(element('span',own),element('small','圣物比分'),element('span',rival));
  $('#score-share').style.width = ((own + rival) ? own / (own + rival) * 100 : 50) + '%';
  const sourceName = source === 'wiki' ? 'Hades’ Star Wiki' : 'TSL 战史';
  const facts = elo == null ? [['Wiki Elo',ratingLine(record)]] : [['对手 Elo',formatNumber(elo)],['我方 Elo 变化',signed(delta)]];
  facts.push(['记录来源',sourceName]);
  $('#match-dl').replaceChildren(...facts.map(([label,value]) => {
    const item = element('div');
    item.append(element('dt',label),element('dd',value));
    return item;
  }));
  $('#match-source').href = owners.get(record).sources[source];
  if (!$('#match-dialog').open) openDialog($('#match-dialog'));
}
function matchRow(record) {
  const [date,opponent,own,rival] = record;
  const tr = element('tr');
  const score = element('td',undefined,'match-score-cell');
  score.append(String(own),element('span',' : '),String(rival));
  const status = element('td');
  status.append(element('span',own === rival ? '平局' : own > rival ? '胜利' : '失利', own === rival ? 'outcome draw' : own > rival ? 'outcome' : 'outcome loss'));
  const cell = element('td');
  const details = element('button',undefined,'row-detail');
  details.type = 'button';
  details.setAttribute('aria-label',date + ' ' +owners.get(record).name+' 对阵 ' + opponent + ' 的战报');
  details.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg>';
  cell.append(details);
  const name = element('td',opponent,'op-name');
  const info=element('span',undefined,'row-info');
  const day=element('time',date.replaceAll('-','.'),'short-date');
  day.dateTime=date;
  info.append(day);
  if(corpKey==='all'){
    const team=owners.get(record);
    const label=element('small',team.name,'our-team');
    label.dataset.team=team.key;
    info.append(label);
  }
  name.prepend(info);
  name.append(element('small',ratingLine(record),'match-rating'));
  tr.append(element('td',date.replaceAll('-','.')),name,score,status,cell);
  tr.addEventListener('click', () => {
    details.focus({preventScroll:true});
    openMatch(record);
  });
  return tr;
}
function renderArchive() {
  const term = $('#opponent').value.trim().toLocaleLowerCase();
  const month = $('#month').value;
  const filtered = corporations[corpKey].matches.filter(([date,opponent,own,rival]) => {
    const correctOutcome = outcome === 'all' || (outcome === 'win' ? own > rival : outcome === 'draw' ? own === rival : own < rival);
    return correctOutcome && date.startsWith(month) && opponent.toLocaleLowerCase().includes(term);
  });
  const pages = Math.ceil(filtered.length / pageSize);
  currentPage = Math.max(1,Math.min(currentPage,pages));
  const start = (currentPage - 1) * pageSize;
  const slice = filtered.slice(start,start + pageSize);
  $('#match-rows').replaceChildren(...slice.map(matchRow));
  $('#empty').hidden = filtered.length > 0;
  $('#range').textContent = filtered.length ? '显示 ' + (start + 1) + '–' + (start + slice.length) + '，共 ' + filtered.length + ' 场' : '共 0 场';
  $('#page').textContent = pages ? currentPage + ' / ' + pages : '0 / 0';
  $('#prev').disabled = currentPage <= 1;
  $('#next').disabled = currentPage >= pages;
}
function setupArchive() {
  const size = $('#page-size');
  size.value = String(pageSize);
  size.addEventListener('change', () => {
    pageSize = Number(size.value);
    try { localStorage.setItem('redsun-page-size', String(pageSize)); } catch {}
    currentPage = 1;
    renderArchive();
  });
  const outcomes = $$('[data-outcome]');
  outcomes.forEach(button => button.addEventListener('click', () => {
    outcome = button.dataset.outcome;
    currentPage = 1;
    markSelection(outcomes,button);
    renderArchive();
  }));
  $('#opponent').addEventListener('input',() => {currentPage = 1; renderArchive();});
  $('#prev').addEventListener('click',() => {currentPage--; renderArchive();});
  $('#next').addEventListener('click',() => {currentPage++; renderArchive();});
  $('#reset-filter').addEventListener('click',() => {
    $('#opponent').value = '';
    $('#month').value = '';
    outcomes[0].click();
    $('#opponent').focus();
  });

  const monthSelect = $('#month');
  const corpButtons = $$('[data-corp]');
  function showCorporation() {
    const corp = corporations[corpKey];
    const selectedMonth = monthSelect.value;
    const rows = corp.matches;
    const wins = rows.filter(row => row[2] > row[3]).length;
    const losses = rows.filter(row => row[2] < row[3]).length;
    $('#archive-corp-name').textContent = corp.name;
    $('#archive-corp-name').href=corpKey==='all'?'#history':corpKey==='main'?'corporation.html':corpKey+'.html';
    $('.table-wrap thead th:nth-child(2)').textContent=corpKey==='all'?'我方 / 对手集团':'对手集团';
    $('#archive-cutoff').textContent = rows[0][0].replaceAll('-','.');
    $('#stat-games').textContent = rows.length;
    $('#stat-wins').textContent = wins;
    $('#stat-losses').textContent = losses;
    $('#stat-draws').textContent = rows.length - wins - losses;
    const months = [...new Set(rows.map(record => record[0].slice(0,7)))];
    monthSelect.replaceChildren(new Option('全部月份',''));
    months.forEach(month => monthSelect.add(new Option(month.replace('-', ' / '),month)));
    if (months.includes(selectedMonth)) monthSelect.value = selectedMonth;
    markSelection(corpButtons,corpButtons.find(button => button.dataset.corp === corpKey));
    renderArchive();
  }
  corpButtons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.corp === corpKey) return;
    monthSelect.value = '';
    corpKey = button.dataset.corp;
    currentPage = 1;
    outcome = 'all';
    markSelection(outcomes,outcomes[0]);
    $('#opponent').value = '';
    const nextUrl = new URL(location.href);
    nextUrl.search = '';nextUrl.hash='';
    if (corpKey !== 'all') nextUrl.searchParams.set('corp',corpKey);
    pendingLink=false;
    showSources();
    history.replaceState(null,'',nextUrl);
    showCorporation();
  }));
  monthSelect.addEventListener('change', () => {currentPage = 1; renderArchive();});
  let pendingLink=archiveParams.has('match');
  function refreshArchive() {
    showCorporation();
    const rows=corporations[corpKey].matches;
    if ($('#match-dialog').open && selectedRecord) {
      const updated=rows.find(r=>owners.get(r)===owners.get(selectedRecord) && sameGame(r,selectedRecord));
      if (updated) openMatch(updated);
    } else if (pendingLink) {
      const url=new URLSearchParams(location.search);
      const linked=rows.find(r=>r[0]===url.get('match') && r[1]===url.get('opponent'));
      if (linked) {pendingLink=false;openMatch(linked);}
    }
  }
  document.addEventListener('scores-updated',refreshArchive);
  refreshArchive();
}
if ($('#match-rows')) setupArchive();

$$('.ship-view').forEach(view => {
  const modes = $$('[data-mode]', view);
  const art = $('.ship-stage img', view);
  modes.forEach(button => button.addEventListener('click', () => {
    const original = button.dataset.mode === 'game';
    art.src = 'assets/' + view.dataset.ship + (original ? '-game.png?v=2' : '-restored.webp');
    art.alt = view.dataset.name + (original ? '俯视原图' : '高清舰影');
    view.classList.toggle('original', original);
    markSelection(modes,button);
  }));
});
const phases = [
  ['HYDROGEN COLLECTION','去哪儿采氢','先跟队友定好往哪颗行星送氢，再挑附近的小行星带。矿多的地方要是离得远，来回一趟也费时间。','miner','采矿舰'],
  ['PLANET DELIVERY','把氢送到行星上','氢送到了，行星上的圣物就能出得快些。记得告诉开运输舰的队友，免得人家白等。','miner','采矿舰'],
  ['RELIC LOADING','装进运输舰','看一眼圣物还要多久才出，再安排运输舰过去。装货要花时间，先问问护航的队友能守到几点。','transport','运输舰'],
  ['JUMP HOME','穿过星门','运输舰得带着圣物过星门，团里才能拿到分。回程要是有人拦路，赶紧叫战列舰来接。','battleship','战列舰']
];
const stageArt=[
 ['miner-restored.webp','驶向小行星带的采矿舰'],
 ['hs-city-lights.webp','接收氢的行星'],
 ['transport-restored.webp','准备装载圣物的运输舰'],
 ['hs-blue-gate.webp','舰队跃出白星的星门']
];
const steps = $$('[data-step]');
steps.forEach(button => button.addEventListener('click', () => {
  const [tag,title,copy,ship,name] = phases[Number(button.dataset.step)];
  $('#phase-en').textContent=tag;
  $('#phase-title').textContent=title;
  $('#phase-copy').textContent=copy;
  const [file,description]=stageArt[Number(button.dataset.step)];
  $('#phase-art').src='assets/'+file;
  $('#phase-art').alt=description;
  $('#phase-art').classList.toggle('gate',button.dataset.step==='3');
  $('#phase-link').href='fleet.html#'+ship;
  $('#phase-link').textContent='查看'+name;
  markSelection(steps,button);
}));

function updateScorePanels() {
  const rows = corporations.main.matches;
  function totals(list) {
    const wins=list.filter(r=>r[2]>r[3]).length;
    const losses=list.filter(r=>r[2]<r[3]).length;
    return {wins,losses,rate:Math.round(100*wins/list.length),draws:list.length-wins-losses};
  }
  function matchLink(row,key) {
    const q=new URLSearchParams({match:row[0],opponent:row[1]});
    if (key && key!=='main') q.set('corp',key);
    return 'archive.html?'+q;
  }
  const m=totals(rows);
  const stats=$$('.stats .stat strong');
  if (stats.length===4) {
    $('.stats').setAttribute('aria-label','红色太阳白星战绩');
    [rows.length,m.wins,m.rate+'%',formatNumber(corporations.main.stats.wiki?.elo)].forEach((v,i)=>stats[i].textContent=v);
  }
  const list=$('.recent-list');
  if (list) {
    $('.recent-section .section-head a').textContent='全部 '+corporations.all.matches.length+' 场战报';
    list.replaceChildren(...rows.slice(0,3).map(r=>{
      const a=element('a',undefined,'recent-row'); a.href=matchLink(r,false);
      a.append(element('time',r[0].replaceAll('-','.')),element('strong',r[1]),element('b',r[2]+' : '+r[3]),element('span',r[2]===r[3]?'平局':r[2]>r[3]?'胜利':'失利','outcome '+(r[2]<r[3]?'loss':r[2]===r[3]?'draw':'win')));
      $('strong',a).append(element('small',ratingLine(r),'match-rating'));
      return a;
    }));
  }
  if(pageName==='corporation'){
    const numbers=$$('.branch-metric-row b');
    [rows.length,m.wins,m.rate+'%',formatNumber(corporations.main.stats.wiki?.elo)].forEach((v,i)=>numbers[i].textContent=v);
    $$('.branch-metric-row span')[1].textContent='胜场 · '+m.losses+' 负 '+m.draws+' 平';
    $('.branch-metrics p').textContent='红色太阳 · 最近一场 '+rows[0][0];
  }
  const profile=$('.branch-score') ? corporations[corpKey] : corporations.branch;
  const branch=profile.matches, last=branch[0], b=totals(branch);
  const summary=$('.branch-summary');
  if (summary) {
    $('small',summary).textContent='最近一场 '+last[0];
    $('strong',summary).textContent=b.wins+' 胜　'+b.losses+' 负';
    $(':scope > span',summary).textContent=branch.length+' 场白星 · '+b.rate+'% 胜率 · Wiki Elo '+formatNumber(corporations.branch.stats.wiki?.elo);
  }
  const {wiki,tsl}=corporations[corpKey].stats;
  $$('[data-rating]').forEach(el=>{
    const field=el.dataset.rating;
    const value=field==='wiki' ? wiki?.elo : tsl?.[field];
    const suffix=field==='streak' ? ' 场' : field==='bonus' ? '%' : '';
    el.textContent=value==null ? '—' : formatNumber(value)+suffix;
  });
  if ($('.branch-score')) {
    const recent=branch.slice(0,5), form=totals(recent);
    $('.identity-grid .lead').textContent='近 '+recent.length+' 场 · '+form.wins+' 胜 '+form.losses+' 负 '+form.draws+' 平';
    $('.branch-score .match-rating').textContent=ratingLine(last);
    $('.branch-metrics p').textContent=profile.name+' · 最近一场 '+last[0];
    const counts=$$('.branch-metric-row b');
    [branch.length,b.wins,b.rate+'%',formatNumber(wiki?.elo)].forEach((v,i)=>counts[i].textContent=v);
    $$('.branch-metric-row span')[1].textContent='胜场 · '+b.losses+' 负 '+b.draws+' 平';
    $('.identity-grid a.underlink').textContent='查看全部 '+branch.length+' 场战报';
    $('.branch-score h3').textContent=profile.name+' 对阵 '+last[1];
    $('.branch-score b').textContent=last[2]+' : '+last[3];
    $('.branch-score time').textContent=last[0];
    $('.branch-score a').href=matchLink(last,corpKey);
  }
}
if (['index','corporation','archive'].includes(pageName) || $('.branch-score')) {
  const checks={};
  const syncing=new Set();
  function status() {
    const el=$('#sync-status');
    if (!el) return;
    if (corpKey==='all') {
      const checked=Object.values(checks);
      const success=checked.filter(x=>x.startsWith('TSL 已核对')).length;
      el.textContent=checked.length<allTeams.length?'正在核对各集团战报':
        success===allTeams.length?'已核对全部 '+success+' 个集团的 TSL 战报':
        (allTeams.length-success)+' 个集团暂用已保存战绩';
      return;
    }
    const {stats,matches}=corporations[corpKey];
    const wiki=stats.wiki;
    const info=wiki ? 'Wiki 已收录 '+wiki.total+' 场'+(wiki.total<matches.length?'，新场次待评分':'') : 'Wiki 暂无评分';
    el.textContent=[checks[corpKey]||'正在核对 TSL',info].join(' · ');
  }
  async function read(url) {
    const res=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw Error('Feed unavailable');
    return res.text();
  }
  async function refresh() {
    const group=corpKey;
    if (syncing.has(group) || syncing.has('all') || document.hidden) return;
    syncing.add(group);
    try {
      const snapshot=read('records.js').then(readRecords).catch(()=>null);
      const entries=Object.entries(corporations).filter(([key])=>key!=='all' && (group==='all' || key===group || (key==='branch' && $('.branch-summary'))));
      let changed=false;
      await Promise.all(entries.map(async ([key,corp])=>{
        const id=corp.sources.wiki.split('/').pop();
        const [data,md]=await Promise.all([snapshot,read(feedRoot+id+'/index.md').catch(()=>null)]);
        const before=JSON.stringify([corp.matches,corp.stats]);
        const cached=data?.[matchKey(key)];
        const next=data?.ratings?.[key];
        if (Array.isArray(cached) && cached.length && next?.wiki && next.wiki.total>=(corp.stats.wiki?.total||0)) {
          if (cached.length>=corp.matches.length) {
            corp.matches=cached;
            corp.stats={...next};
          } else {
            // The browser may already have newer TSL scores than the scheduled snapshot.
            corp.matches=applyWiki(corp.matches,{rows:cached.filter(r=>r[4]!=null),total:next.wiki.total});
            corp.stats.wiki=next.wiki;
          }
        }
        try {
          const tsl=parseTSL(md||'',id,corp.matches);
          corp.matches=tsl.rows;
          corp.stats.tsl=tsl.stats;
          checks[key]='TSL 已核对 '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
        } catch { checks[key]='TSL 暂用已保存战绩'; }
        if (!next?.wiki) checks[key]+=' · Wiki 暂用已保存评分';
        if (before!==JSON.stringify([corp.matches,corp.stats])) changed=true;
      }));
      mergeReports();
      if (changed) {
        updateScorePanels();
        document.dispatchEvent(new Event('scores-updated'));
      }
    } finally { syncing.delete(group); status(); }
  }
  $$('.corp-picker button').forEach(btn=>btn.addEventListener('click',()=>{status();refresh();}));
  updateScorePanels(); status(); refresh();
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) refresh();});
}
