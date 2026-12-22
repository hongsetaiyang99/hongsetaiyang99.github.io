'use strict';
async function loadRoster() {
  const grid = document.querySelector('#member-grid');
  const profile = document.querySelector('#profile-card');
  if (!grid && !profile) return;
  try {
    const response = await fetch('members.json',{cache:'no-cache'});
    if (!response.ok) throw Error('roster');
    const people = await response.json();
    if (profile) {
      const id = new URLSearchParams(location.search).get('id');
      const person = people.find(p => p.id === id || p.formerIds?.includes(id));
      if (person && person.id !== id) history.replaceState(null,'','?id='+encodeURIComponent(person.id));
      if (!person) { profile.textContent = '名录中没有这份档案，请返回名录按名字查找。'; return; }
      document.title = person.name + ' · 红色太阳成员档案';
      profile.replaceChildren(element('p','特别鸣谢 · 贡献成员','event-date'), element('h1',person.name));
      if (person.epithet) profile.append(element('p','「'+person.epithet+'」','member-quote'));
      if (person.aliases.length) profile.append(element('p','其他称呼与账号　' + person.aliases.join('、')));
      if (person.bio) {
        profile.append(element('h2','团内经历'));
        for (const paragraph of person.bio.split('\n')) profile.append(element('p',paragraph));
      }
      else profile.append(element('p','收录于红色太阳特别鸣谢名单。个人事迹待补记。'));
      if (person.contributions?.length) {
        profile.append(element('h2','主要贡献'),element('p',person.contributions.join(' · ')));
      }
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
      return;
    }
    const search = document.querySelector('#member-search');
    function display() {
      const term = search.value.trim().toLocaleLowerCase();
      const filtered = people.filter(p => [p.name,...p.aliases,p.epithet || ''].some(s => s.toLocaleLowerCase().includes(term)));
      // Prioritize exact character names when a name also appears as somebody else's alias.
      if (term) filtered.sort((a,b)=>Number(b.name.toLocaleLowerCase()===term)-Number(a.name.toLocaleLowerCase()===term));
      grid.replaceChildren(...filtered.map(person => {
        const a = element('a',undefined,'member-card');
        a.href = 'member.html?id=' + encodeURIComponent(person.id);
        a.append(element('strong',person.name));
        if (person.epithet) a.append(element('span','「'+person.epithet+'」','member-quote'));
        if (person.aliases.length) a.append(element('span',person.aliases.join(' · ')));
        return a;
      }));
      document.querySelector('#member-count').textContent = filtered.length ? filtered.length + ' 位贡献成员' : '没有匹配的成员，试试其他名字。';
    }
    search.addEventListener('input',display);
    display();
  } catch {
    (profile || grid).textContent = '成员资料暂时无法加载，请刷新重试。';
  }
}
loadRoster();
