'use strict';
// TSL's public source files include the complete history, bonus and both TSL ratings.
const feedRoot = 'https://raw.githubusercontent.com/CapricanDRJ/HadesStarCommunityData/main/content/corp/';
const groupNames = {main:'红色太阳',branch:'白虹贯日',empire:'神圣群星帝国',little:'小红色太阳',event:'红色太阳·红活团'};
const matchKey = key=>key==='main'?'matches':key+'Matches';
const sourceKey = key=>key==='main'?'sources':key+'Sources';
function readRecords(text) {
  return Object.fromEntries([...text.matchAll(/^const (\w+) = (.*);$/gm)].map(m=>[m[1],JSON.parse(m[2])]));
}
function sameGame(a,b) {
  return a[1].normalize()===b[1].normalize() && a[2]===b[2] && a[3]===b[3] &&
    Math.abs(Date.parse(a[0])-Date.parse(b[0]))<=86400000;
}
// Consume each match once. Prefer an exact date, then allow one day for local time.
function pairGames(rows, other) {
  const available = new Set(other);
  const pairs = new Map();
  for (const exact of [true,false]) {
    for (const row of rows) {
      if (pairs.has(row)) continue;
      const found = other.find(r=>available.has(r) && (!exact || r[0]===row[0]) && sameGame(row,r));
      if (found) { pairs.set(row,found); available.delete(found); }
    }
  }
  return {pairs,available};
}
function parseTSL(markdown,id,base) {
  if (!markdown.includes('Corporation ID: '+id)) throw Error('Wrong corporation');
  const count = Number(markdown.match(/^\| Total Matches \| (\d+) \|/m)?.[1]);
  const history = markdown.split('### Match History')[1] || '';
  const pattern = /^\|[^\n|]*\| (\d{4}\/\d\d\/\d\d) \| (\d+)\s*-\s*(\d+) \| \[(.*)\]\(https:\/\/ws\.tsl\.rocks\/corp\/[a-f0-9]+\/\) \|\s*$/gm;
  const rows = Array.from(history.matchAll(pattern), m =>
    [m[1].replaceAll('/','-'),m[4].replace(/\\(.)/g,'$1'),Number(m[2]),Number(m[3]),null,null,'tsl']);
  if (!rows.length || count!==rows.length || rows.length<base.length) throw Error('Incomplete TSL history');
  const {pairs} = pairGames(rows,base);
  // A profile without wins may omit the streak field entirely.
  let streak=0, longest=0;
  for (const row of rows) {
    streak=row[2]>row[3] ? streak+1 : 0;
    longest=Math.max(longest,streak);
  }
  const stats = {
    regular: Number(markdown.match(/^\| ELO Regular \| ([\d,]+)/m)?.[1].replaceAll(',','')),
    competitive: Number(markdown.match(/^\| ELO Competitive \| ([\d,]+)/m)?.[1].replaceAll(',','')),
    bonus: Number(markdown.match(/^### Whitestar Bonus .*?(\d+)%/m)?.[1]),
    streak: Number(markdown.match(/^\| Streak Record \| (\d+)/m)?.[1] ?? longest)
  };
  if (!Object.values(stats).every(Number.isFinite)) throw Error('Missing TSL statistics');
  // Retain historical date links and any previously verified Wiki ratings.
  return {rows:rows.map(row=>pairs.get(row)||row),stats};
}
function applyWiki(base, wiki) {
  const {pairs,available} = pairGames(base,wiki.rows);
  if (base.length && !pairs.size) throw Error('Unrelated Wiki history');
  const merged = base.map(row=>{
    const match=pairs.get(row);
    return match ? [...row.slice(0,4),match[4],match[5],'wiki'] : row;
  });
  // Wiki sometimes publishes first. Only add an unambiguous prefix of new games.
  const extra=wiki.total-base.length;
  if (extra>0 && extra===available.size && wiki.rows.slice(0,extra).every(r=>available.has(r))) {
    merged.unshift(...available);
  }
  return merged;
}
if (typeof module !== 'undefined') module.exports = {groupNames,matchKey,sourceKey,feedRoot,readRecords,parseTSL,applyWiki,sameGame};
