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
function nameKey(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u0f00-\u0fff\p{P}\s]/gu, '');
}
function profileView(profile, person) {
  document.title = person.name + ' · 红色太阳成员档案';
  profile.replaceChildren(element('p','特别鸣谢 · 贡献成员','event-date'),element('h1',person.name));
  if (person.epithet) profile.append(element('p','「'+person.epithet+'」','member-quote'));
  if (person.groups?.length) profile.append(element('p',person.groups.join(' · '),'crew-affiliation'));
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
function memberCard(person) {
  const card = element('a',undefined,'member-card');
  card.href = 'member.html?id=' + encodeURIComponent(person.id);
  card.append(element('strong',person.name));
  if (person.epithet) card.append(element('span','「'+person.epithet+'」','member-quote'));
  if (person.aliases.length) card.append(element('span',person.aliases.join(' · ')));
  if (person.groups?.length>1) card.append(element('span',person.groups.join(' · '),'crew-affiliation'));
  card.append(contributionBadge(person));
  return card;
}
function rosterView(grid, people) {
  const search = document.querySelector('#member-search');
  const count = document.querySelector('#member-count');
  const groups = [['红色太阳','红色太阳'],['白虹贯日','白虹贯日'],['unknown','归属待确认']];
  const state = {group:'all', status:'all'};
  const statusButtons = [...document.querySelectorAll('.roster-filter [data-status]')];
  const groupButtons = [...document.querySelectorAll('.roster-filter [data-group]')];
  const entries = people.map(p=>({
    person:p,
    names:[p.name,...p.aliases,...(p.searchNames||[]),p.epithet || ''].map(nameKey),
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
      // In the full list, a contributor appears once, under the first group.
      const rows=shown.filter(e=>(state.group==='all'?e.groups[0]:state.group)===key);
      if (!rows.length) continue;
      const section=element('section',undefined,'crew-group');
      const heading=element('h2',title);
      heading.append(element('small',rows.length+' 位'));
      const cards=element('div',undefined,'member-grid');
      cards.append(...rows.map(e=>memberCard(e.person)));
      section.append(heading,cards);
      grid.append(section);
    }
    count.textContent=shown.length ? '共 '+shown.length+' 位成员。按主要贡献的填写情况标记，跨团成员在总表中只列一次。'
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
