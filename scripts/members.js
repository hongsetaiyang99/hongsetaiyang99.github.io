(function () {
'use strict';
const $ = selector => document.querySelector(selector);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// A joining date or an alias alone doesn't document a contribution.
function hasContribution(person) {
  return person.contributions && person.contributions.some(entry => entry.trim()) || false;
}
function contributionBadge(person) {
  const filled = hasContribution(person);
  return element('span', filled ? '贡献已填写' : '贡献待填写',
    'crew-status ' + (filled ? 'filled' : 'pending'));
}

function services(person) {
  return [person.service,...(person.otherServices || [])].filter(Boolean);
}
function serviceBand({group, role, account, state='现役'}) {
  const badge=element('span',state+' · '+role,'service-band');
  badge.dataset.role=role;
  badge.title=[account,group,state,role].filter(Boolean).join(' · ');
  return badge;
}
function profileView(profile, person) {
  document.title = person.name + ' · 红色太阳成员档案';
  $('#crew-name').textContent=person.name;
  if(person.epithet) $('#crew-caption').textContent='「'+person.epithet+'」';
  profile.textContent='';
  if (person.groups && person.groups.length) profile.append(element('p',person.groups.join(' · '),'crew-affiliation'));
  for (const post of services(person)) {
    const {group, account}=post;
    const line=element('p', (account || person.name)+' · '+group,'service-line');
    line.append(serviceBand(post));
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
  else profile.append(element('p','名字先记在这儿，团里的经历以后再补。'));
  if (person.history && person.history.length) {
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
function measureExcerpts(items) {
  const clipped=items.map(el=>el.scrollHeight>el.clientHeight+1);
  items.forEach((el,i)=>el.classList.toggle('fades',clipped[i]));
}
const excerptObserver=typeof ResizeObserver==='function' ?
  new ResizeObserver(batch=>measureExcerpts(batch.map(entry=>entry.target))) : null;
// Keep the HTML cards in place even if filtering or network requests fail.
function nameKey(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u0f00-\u0fff\s\u0021-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u007e·、。「」【】“”‘’…—]/g, '');
}
function rosterView(grid) {
  const search = $('#member-search');
  const state = {group:'all',status:'all'};
  const selected = new URLSearchParams(location.search).get('group');
  const sections = Array.from(grid.querySelectorAll('.crew-group'));
  if (sections.some(s => s.dataset.teamName === selected)) state.group=selected;
  const entries = Array.from(grid.querySelectorAll('.member-card'), card => ({
    card, name:nameKey(card.querySelector('strong').textContent),
    names:card.dataset.names.split('|'), id:card.getAttribute('href'),
    group:card.closest('.crew-group').dataset.teamName
  }));
  const status = Array.from(document.querySelectorAll('button[data-status]'));
  const group = Array.from(document.querySelectorAll('button[data-group]'));
  const excerpts = Array.from(grid.querySelectorAll('.card-excerpt'));
  function display() {
    const term = nameKey(search.value);
    const direct = new Set(entries.filter(e=>e.name.includes(term)).map(e=>e.id));
    const totals={all:0,filled:0,pending:0}, seen=new Set();
    let count=0;
    for (const e of entries) {
      const matches = (state.group==='all' || e.group===state.group) &&
        (!term || e.name.includes(term) || (!direct.has(e.id) && e.names.some(n=>n.includes(term))));
      const mark=e.card.dataset.status;
      if (matches) { totals.all++; totals[mark]++; }
      const show=matches && (state.status==='all' || state.status===mark);
      e.card.hidden=!show;
      e.card.style.order=term && e.name===term ? '-1' : '';
      if (show) { seen.add(e.id); count++; }
    }
    for (const section of sections) {
      const n=section.querySelectorAll('.member-card:not([hidden])').length;
      section.hidden=!n;
      section.querySelector('small').textContent=n+' 个账号';
    }
    for (const b of status) {
      const key=b.dataset.status;
      b.textContent=({all:'全部',filled:'已填写',pending:'待填写'})[key]+' '+totals[key];
    }
    for(const b of status.concat(group))
      b.setAttribute('aria-pressed', String(b.dataset.status===state.status || b.dataset.group===state.group));
    $('#member-count').textContent=count ? '共 '+count+' 个账号，'+seen.size+' 份成员档案。同一人的不同账号共用一份档案。'
      : '没找到这个人。换个名字或小号试试，也可以清掉筛选条件。';
    if (!excerptObserver) measureExcerpts(excerpts);
  }
  for (const b of status.concat(group)) b.addEventListener('click',()=>{
    const key=b.dataset.status ? 'status':'group';
    state[key]=b.dataset[key];
    display();
  });
  search.addEventListener('input',display);
  if (excerptObserver) excerpts.forEach(el=>excerptObserver.observe(el));
  if (document.fonts) document.fonts.ready.then(()=>measureExcerpts(excerpts));
  display();
}
const grid=$('#member-grid'), profile=$('#profile-card');
if (grid) rosterView(grid);
if (profile) {
  const id=new URLSearchParams(location.search).get('id');
  const people=JSON.parse($('#crew-data').textContent);
  const person=people.find(p=>p.id===id || (p.formerIds || []).includes(id));
  if (person) {
    profileView(profile,person);
    if (person.id!==id) history.replaceState(null,'','?id='+encodeURIComponent(person.id));
  } else profile.textContent='没找到这份档案。回名录搜一下名字试试。';
}
})();
