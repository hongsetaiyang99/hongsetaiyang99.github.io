'use strict';
// TSL publishes one small Markdown file per corporation, with a complete match table.
const feedRoot = 'https://raw.githubusercontent.com/CapricanDRJ/HadesStarCommunityData/main/content/corp/';
function parseResults(markdown, id, base) {
  if (!markdown.includes('Corporation ID: ' + id)) throw Error('Wrong corporation');
  const count = Number(markdown.match(/^\| Total Matches \| (\d+) \|/m)?.[1]);
  const history = markdown.split('### Match History')[1] || '';
  const pattern = /^\|[^\n|]*\| (\d{4}\/\d\d\/\d\d) \| (\d+)\s*-\s*(\d+) \| \[(.*)\]\(https:\/\/ws\.tsl\.rocks\/corp\/[a-f0-9]+\/\) \|\s*$/gm;
  const used = new Set();
  const rows = Array.from(history.matchAll(pattern), m => {
    const date = m[1].replaceAll('/','-');
    const name = m[4].replace(/\\(.)/g,'$1');
    const own = Number(m[2]), rival = Number(m[3]);
    // Older snapshots used the visitor's local date. Retain dated links and Wiki ratings.
    const i = base.findIndex((r,i) => !used.has(i) && r[1] === name && r[2] === own && r[3] === rival && Math.abs(Date.parse(r[0])-Date.parse(date)) <= 86400000);
    if (i >= 0) {used.add(i); return base[i];}
    return [date,name,own,rival,null,null,'tsl'];
  });
  if (!rows.length || count !== rows.length || rows.length < base.length) throw Error('Incomplete match history');
  return rows;
}
if (typeof module !== 'undefined') module.exports = {feedRoot,parseResults};
