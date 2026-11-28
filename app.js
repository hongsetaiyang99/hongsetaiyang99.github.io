'use strict';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const sourceLinks = {...sources, branchWiki:branchSources.wiki, branchTsl:branchSources.tsl};
$$('[data-source]').forEach(link => { link.href = sourceLinks[link.dataset.source]; });

const navToggle = $('.menubtn');
const navigation = $('#main-nav');
function toggleMenu(open) {
  navigation.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  $('use', navToggle).setAttribute('href', open ? '#i-close' : '#i-menu');
}
navToggle.addEventListener('click', () => toggleMenu(!navigation.classList.contains('open')));
navigation.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    navToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (navigation.classList.contains('open') && !event.target.closest('.topbar')) toggleMenu(false);
});
function markSelection(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
}
const sceneLabels = [
  ['战列舰巡航','BATTLESHIP PATROL'],
  ['采矿舰作业','MINING OPERATION'],
  ['运输舰编队','TRANSPORT CONVOY']
];
const scenes = $$('[data-scene]');
scenes.forEach(button => button.addEventListener('click', () => {
  const index = Number(button.dataset.scene);
  const hero = $('.hero');
  if (index !== 0) $('.space-scene.second').classList.add('ready');
  hero.classList.toggle('alternate',index !== 0);
  hero.classList.toggle('freighter',index === 2);
  $('#scene-name').textContent = sceneLabels[index][0];
  $('#scene-en').textContent = sceneLabels[index][1];
  markSelection(scenes,button);
}));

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
  $('#copy-status').textContent = copied ? '已复制「红色太阳」，可在游戏中粘贴。' : '名称已选中，请使用系统的复制功能。';
});

const corporations = {
  main:{name:'红色太阳', matches, sources},
  branch:{name:'白虹贯日', matches:branchMatches, sources:branchSources}
};
const archiveParams = new URLSearchParams(location.search);
let corpKey = archiveParams.get('corp') === 'branch' ? 'branch' : 'main';
const pageSize = 8;
let currentPage = 1;
let outcome = 'all';
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function openMatch(record) {
  const [date, opponent, own, rival, elo, delta, source] = record;
  $('#match-meta').textContent = date.replaceAll('-','.') + '   /   ' + (own > rival ? '胜利' : '失利');
  $('#match-own').textContent = corporations[corpKey].name;
  $('#match-rival').textContent = opponent;
  $('#match-score').replaceChildren(element('span',own),element('small','圣物比分'),element('span',rival));
  $('#score-share').style.width = ((own + rival) ? own / (own + rival) * 100 : 0) + '%';
  const sourceName = source === 'wiki' ? 'Hades’ Star Wiki' : 'TSL 战史';
  const facts = elo === null ? [] : [['对手 ELO',elo.toLocaleString('en-US')],['本场 ELO 变化',(delta > 0 ? '+' : '') + delta]];
  facts.push(['记录来源',sourceName]);
  $('#match-dl').replaceChildren(...facts.map(([label,value]) => {
    const item = element('div');
    item.append(element('dt',label),element('dd',value));
    return item;
  }));
  $('#match-source').href = corporations[corpKey].sources[source];
  openDialog($('#match-dialog'));
}
function matchRow(record) {
  const [date,opponent,own,rival] = record;
  const tr = element('tr');
  const score = element('td',undefined,'match-score-cell');
  score.append(String(own),element('span',' : '),String(rival));
  const status = element('td');
  status.append(element('span',own > rival ? '胜利' : '失利', own > rival ? 'outcome' : 'outcome loss'));
  const cell = element('td');
  const details = element('button',undefined,'row-detail');
  details.type = 'button';
  details.setAttribute('aria-label',date + ' 对阵 ' + opponent + ' 的战报');
  details.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg>';
  cell.append(details);
  tr.append(element('td',date.replaceAll('-','.')),element('td',opponent,'op-name'),score,status,cell);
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
    const correctOutcome = outcome === 'all' || (outcome === 'win' ? own > rival : own < rival);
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
    const rows = corp.matches;
    const wins = rows.filter(row => row[2] > row[3]).length;
    const losses = rows.filter(row => row[2] < row[3]).length;
    $('#archive-corp-name').textContent = corp.name;
    $('#archive-cutoff').textContent = rows[0][0].replaceAll('-','.');
    $('#stat-games').textContent = rows.length;
    $('#stat-wins').textContent = wins;
    $('#stat-losses').textContent = losses;
    $('#stat-draws').textContent = rows.length - wins - losses;
    const months = [...new Set(rows.map(record => record[0].slice(0,7)))];
    monthSelect.replaceChildren(new Option('全部月份',''));
    months.forEach(month => monthSelect.add(new Option(month.replace('-', ' / '),month)));
    markSelection(corpButtons,corpButtons.find(button => button.dataset.corp === corpKey));
    renderArchive();
  }
  corpButtons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.corp === corpKey) return;
    corpKey = button.dataset.corp;
    currentPage = 1;
    outcome = 'all';
    markSelection(outcomes,outcomes[0]);
    $('#opponent').value = '';
    const nextUrl = new URL(location.href);
    nextUrl.search = '';
    if (corpKey === 'branch') nextUrl.searchParams.set('corp','branch');
    history.replaceState(null,'',nextUrl);
    showCorporation();
  }));
  monthSelect.addEventListener('change', () => {currentPage = 1; renderArchive();});
  showCorporation();
  const linkedMatch = corporations[corpKey].matches.find(row => row[0] === archiveParams.get('match') && row[1] === archiveParams.get('opponent'));
  if (linkedMatch) openMatch(linkedMatch);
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
  ['HYDROGEN COLLECTION','从氢开始','采矿舰驶向小行星带收集氢。选定采矿区域后，先确认从矿区到目标行星的航线。','miner','采矿舰'],
  ['PLANET DELIVERY','让行星生成圣物','采矿舰将氢送到白星行星，加快圣物生成。运输队可以据此安排到达时间。','miner','采矿舰'],
  ['RELIC LOADING','装进运输舰','有了可装载的圣物，运输舰就能前往行星。在装载完成之前，护航舰还要留意接近行星的对手。','transport','运输舰'],
  ['JUMP HOME','穿过星门','运输舰带着圣物穿过星门，这趟航行才算得分。战列舰的掩护能为队友留出最后的返航窗口。','battleship','战列舰']
];
const steps = $$('[data-step]');
steps.forEach(button => button.addEventListener('click', () => {
  const [tag,title,copy,ship,name] = phases[Number(button.dataset.step)];
  $('#phase-en').textContent=tag;
  $('#phase-title').textContent=title;
  $('#phase-copy').textContent=copy;
  $('#phase-art').src='assets/'+ship+'-restored.webp';
  $('#phase-art').alt=name;
  $('#phase-link').href='fleet.html#'+ship;
  $('#phase-link').textContent='查看'+name;
  markSelection(steps,button);
}));
