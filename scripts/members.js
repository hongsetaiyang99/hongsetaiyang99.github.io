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
const ranks=['首席干事','干事','高级成员','成员'];
function services(person) {
  return [person.service,...(person.otherServices || [])].filter(Boolean);
}
function serviceBand({group, role, account, state='现役'}) {
  const badge=element('span',state+' · '+role,'service-band');
  badge.dataset.role=role;
  badge.title=[account,group,state,role].filter(Boolean).join(' · ');
  return badge;
}
function nameKey(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u0f00-\u0fff\p{P}\s]/gu, '');
}
function profileView(profile, person) {
  document.title = person.name + ' · 红色太阳成员档案';
  $('#crew-name').textContent=person.name;
  if(person.epithet) $('#crew-caption').textContent='「'+person.epithet+'」';
  profile.replaceChildren();
  if (person.groups?.length) profile.append(element('p',person.groups.join(' · '),'crew-affiliation'));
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
function cardExcerpt(person,account) {
  const bio=person.bio?.trim() || person.contributions?.join(' · ') || person.groupNote || '';
  if (!account) return bio;
  // Start at the account's own entry when several names share a biography.
  const parts=bio.split(/(?<=[。！？])|\n/u).map(s=>s.trim()).filter(Boolean);
  const i=parts.findIndex(s=>nameKey(s).includes(nameKey(account)));
  if (i>=0) return parts.slice(i).join('');
  return person.groupNote || bio;
}
function measureExcerpts(items) {
  const clipped=items.map(el=>el.scrollHeight>el.clientHeight+1);
  items.forEach((el,i)=>el.classList.toggle('fades',clipped[i]));
}
const excerptObserver=typeof ResizeObserver==='function' ?
  new ResizeObserver(batch=>measureExcerpts(batch.map(entry=>entry.target))) : null;
function memberCard({person,post}) {
  const card=element('a',undefined,'member-card');
  card.href='member.html?id='+encodeURIComponent(person.id);
  const account=post?.account;
  card.append(element('strong',account || person.name));
  const notes=account ? [person.name+' 的账号'] : [
    person.epithet && '「'+person.epithet+'」',
    ...person.aliases,
    !post && person.groups?.length>1 && person.groups.join(' · ')
  ].filter(Boolean);
  if (notes.length) {
    const meta=element('span',notes.join(' · '),'card-alias');
    meta.title=meta.textContent;
    card.append(meta);
  }
  const excerpt=element('span',cardExcerpt(person,account).replace(/\n+/g,' '),'card-excerpt');
  excerpt.setAttribute('aria-hidden','true');
  card.append(excerpt,contributionBadge(person));
  if (post) card.append(serviceBand(post));
  return card;
}
function rosterView(grid, people) {
  const search = document.querySelector('#member-search');
  const count = document.querySelector('#member-count');
  const groups = ['红色太阳','白虹贯日'];
  const state = {group:'all', status:'all'};
  const statusButtons = [...document.querySelectorAll('.roster-filter [data-status]')];
  const groupButtons = [...document.querySelectorAll('.roster-filter [data-group]')];
  const selected=new URLSearchParams(location.search).get('group');
  if (groups.includes(selected)) {
    state.group=selected;
    groupButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===selected)));
  }
  // Show each ranked account in its own group, with one biography per person.
  const entries = people.flatMap(person=>{
    const posts=services(person);
    const names=[person.name,...person.aliases,...(person.searchNames||[]),person.epithet || ''].map(nameKey);
    return (posts.length ? posts : [null]).map(post=>({
      person, post, names, name:nameKey(post?.account || person.name),
      group:post?.group || person.groups[0],
      status:hasContribution(person) ? 'filled' : 'pending'
    }));
  });
  function display() {
    const term = nameKey(search.value);
    const direct = new Set(entries.filter(e=>e.name.includes(term)).map(e=>e.person));
    const matches = entries.filter(e=>{
      if (state.group!=='all' && e.group!==state.group) return false;
      if (!term || e.name.includes(term)) return true;
      // A former name can identify a player even if no current account matches it.
      return !direct.has(e.person) && e.names.some(n=>n.includes(term));
    });
    const filled = matches.filter(e=>e.status==='filled').length;
    const totals = {all:matches.length,filled,pending:matches.length-filled};
    for (const b of statusButtons) {
      const key=b.dataset.status;
      b.textContent=({all:'全部',filled:'已填写',pending:'待填写'})[key]+' '+totals[key];
    }
    const shown=matches.filter(e=>state.status==='all'||state.status===e.status);
    const rank=e=>e.post ? ranks.indexOf(e.post.role)+(e.post.state ? ranks.length : 0) : 2*ranks.length;
    shown.sort((a,b)=>Number(b.name===term)-Number(a.name===term) || rank(a)-rank(b));
    excerptObserver?.disconnect();
    grid.replaceChildren();
    for (const group of groups) {
      const rows=shown.filter(e=>e.group===group);
      if (!rows.length) continue;
      const section=element('section',undefined,'crew-group');
      const heading=element('h2',group);
      heading.append(element('small',rows.length+' 个账号'));
      const cards=element('div',undefined,'member-grid');
      cards.append(...rows.map(memberCard));
      section.append(heading,cards);
      grid.append(section);
    }
    const excerpts=Array.from(grid.querySelectorAll('.card-excerpt'));
    if (excerptObserver) excerpts.forEach(el=>excerptObserver.observe(el));
    else measureExcerpts(excerpts);
    const unique=new Set(shown.map(e=>e.person.id)).size;
    count.textContent=shown.length ? '共 '+shown.length+' 个账号，'+unique+' 份成员档案。同一人的不同账号共用一份档案。'
      : '没有匹配的成员，试试其他名字或放宽筛选条件。';
  }
  for(const [key,buttons] of [['status',statusButtons],['group',groupButtons]]) {
    for(const button of buttons) button.addEventListener('click',()=>{
      state[key]=button.dataset[key];
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      display();
    });
  }
  document.fonts?.ready.then(()=>measureExcerpts(Array.from(grid.querySelectorAll('.card-excerpt'))));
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
