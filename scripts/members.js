'use strict';

// A joining date or an alias alone doesn't document a contribution.
function hasContribution(person) {
  return person.contributions?.some(entry => entry.trim()) || false;
}
function contributionBadge(person) {
  const filled = hasContribution(person);
  return element('span', filled ? '贡献已填写' : '贡献待填写',
    'crew-status ' + (filled ? 'filled' : 'pending'));
}
function serviceBand({group, role, account}) {
  const badge=element('span','现役 · '+role,'service-band');
  badge.title=(account ? account+' · ' : '')+group+'现役玩家 · '+role;
  return badge;
}
function nameKey(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u0f00-\u0fff\p{P}\s]/gu, '');
}
function profileView(profile, person) {
  document.title = person.name + ' · 红色太阳成员档案';
  profile.replaceChildren(element('p','特别鸣谢 · 贡献成员','event-date'),element('h1',person.name));
  if (person.epithet) profile.append(element('p','「'+person.epithet+'」','member-quote'));
  if (person.groups?.length) profile.append(element('p',person.groups.join(' · '),'crew-affiliation'));
  if (person.service) {
    const {group, account}=person.service;
    const line=element('p', (account || person.name)+' · '+group,'service-line');
    line.append(serviceBand(person.service));
    profile.append(line);
  }
  if (person.groupNote) profile.append(element('p',person.groupNote));
  if (person.aliases.length) profile.append(element('p','其他称呼与账号　'+person.aliases.join('、')));
  if (person.nameNote) profile.append(element('p',person.nameNote,'crew-note'));
  if (person.bio) {
    profile.append(element('h2','团内经历'));
    for (const paragraph of person.bio.split('\n')) profile.append(element('p',paragraph));
  }
  const heading = element('h2','主要贡献');
  heading.append(contributionBadge(person));
  profile.append(heading);
  if (hasContribution(person)) profile.append(element('p',person.contributions.join(' · ')));
  else profile.append(element('p','已收录在特别鸣谢名单中，具体贡献待补记。'));
  if (person.history?.length) {
    const list=element('ul',undefined,'member-events');
    for (const [anchor,label] of person.history) {
      const item=element('li'), link=element('a',label,'profile-ref');
      link.href='history.html#'+encodeURIComponent(anchor);
      item.append(link);
      list.append(item);
    }
    profile.append(element('h2','相关团史'),list);
  }
}
function memberCard(person, group) {
  const card = element('a',undefined,'member-card');
  card.href = 'member.html?id=' + encodeURIComponent(person.id);
  const post=person.service;
  const account=post?.group===group && post.account;
  card.append(element('strong',account || person.name));
  if (person.epithet) card.append(element('span','「'+person.epithet+'」','member-quote'));
  if (account) card.append(element('span',person.name+' 的账号'));
  else if (person.aliases.length) card.append(element('span',person.aliases.join(' · ')));
  if (person.groups?.length>1) card.append(element('span',person.groups.join(' · '),'crew-affiliation'));
  card.append(contributionBadge(person));
  if (post && post.group===group) card.append(serviceBand(post));
  return card;
}
function rosterView(grid, people) {
  const search = document.querySelector('#member-search');
  const count = document.querySelector('#member-count');
  const groups = [['红色太阳','红色太阳'],['白虹贯日','白虹贯日'],['unknown','归属待确认']];
  const state = {group:'all', status:'all'};
  const statusButtons = [...document.querySelectorAll('.roster-filter [data-status]')];
  const groupButtons = [...document.querySelectorAll('.roster-filter [data-group]')];
  const selected=new URLSearchParams(location.search).get('group');
  if (selected && groupButtons.some(b=>b.dataset.group===selected && selected!=='unknown')) {
    state.group=selected;
    groupButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===selected)));
  }
  const entries = people.map(p=>({
    person:p,
    names:[p.name,...p.aliases,p.service?.account || '',...(p.searchNames||[]),p.epithet || ''].map(nameKey),
    groups:p.groups?.length ? p.groups : ['unknown'],
    status:hasContribution(p) ? 'filled' : 'pending'
  }));
  const unknown = groupButtons.find(button=>button.dataset.group==='unknown');
  if (unknown) unknown.hidden=!entries.some(entry=>entry.groups.includes('unknown'));
  function display() {
    const term = nameKey(search.value);
    const matches = entries.filter(e=>e.names.some(n=>n.includes(term)) &&
      (state.group==='all'||e.groups.includes(state.group)));
    const filled = matches.filter(e=>e.status==='filled').length;
    const totals = {all:matches.length,filled,pending:matches.length-filled};
    for (const b of statusButtons) {
      const key=b.dataset.status;
      b.textContent=({all:'全部',filled:'已填写',pending:'待填写'})[key]+' '+totals[key];
    }
    const shown=matches.filter(e=>state.status==='all'||state.status===e.status);
    if (term) shown.sort((a,b)=>Number(b.names[0]===term)-Number(a.names[0]===term));
    grid.replaceChildren();
    for (const [key,title] of groups) {
      // Keep one profile per player, using the current account in its own group.
      const rows=shown.filter(e=>(state.group==='all' ? e.person.service?.group || e.groups[0] : state.group)===key);
      if (!rows.length) continue;
      const serving=rows.filter(e=>e.person.service?.group===key);
      const other=rows.filter(e=>e.person.service?.group!==key);
      const ranks=['首席干事','干事','高级成员','成员'];
      const rank=e=>ranks.indexOf(e.person.service.role);
      serving.sort((a,b)=>rank(a)-rank(b));
      function sectionFor(label,items) {
        if (!items.length) return;
        const section=element('section',undefined,'crew-group');
        const heading=element('h2',label);
        heading.append(element('small',items.length+' 位'));
        const cards=element('div',undefined,'member-grid');
        cards.append(...items.map(e=>memberCard(e.person,key)));
        section.append(heading,cards);
        grid.append(section);
      }
      sectionFor(title+' · 现役玩家',serving.filter(e=>!e.person.service.developing));
      sectionFor(title+' · 成长中的成员',serving.filter(e=>e.person.service.developing));
      sectionFor(title+(serving.length?' · 其他贡献成员':''),other);
    }
    count.textContent=shown.length ? '共 '+shown.length+' 位成员。跨团成员只计一次。右下角标出本次确认的白虹贯日现役玩家及职务。'
      : '没有匹配的成员，试试其他名字或放宽筛选条件。';
  }
  for(const [key,buttons] of [['status',statusButtons],['group',groupButtons]]) {
    for(const button of buttons) button.addEventListener('click',()=>{
      state[key]=button.dataset[key];
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      display();
    });
  }
  search.addEventListener('input',display);
  display();
}
async function loadRoster() {
  const grid=document.querySelector('#member-grid');
  const profile=document.querySelector('#profile-card');
  if (!grid && !profile) return;
  try {
    const response=await fetch('members.json',{cache:'no-cache'});
    if (!response.ok) throw Error('roster');
    const people=await response.json();
    if (profile) {
      const id=new URLSearchParams(location.search).get('id');
      const person=people.find(p=>p.id===id || p.formerIds?.includes(id));
      if (!person) {profile.textContent='名录中没有这份档案，请返回名录按名字查找。';return;}
      if (person.id!==id) history.replaceState(null,'','?id='+encodeURIComponent(person.id));
      profileView(profile,person);
    } else rosterView(grid,people);
  } catch {
    (profile || grid).textContent='成员资料暂时无法加载，请刷新重试。';
  }
}
loadRoster();
