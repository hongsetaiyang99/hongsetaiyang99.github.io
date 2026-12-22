'use strict';
const fs = require('node:fs');
const recordsFile = require('node:path').join(__dirname, '../data/records.js');
const {groupNames,matchKey,sourceKey,feedRoot,readRecords,parseTSL,applyWiki} = require('../scripts/feed.js');

// Run in a browser so that the site's local dates and rendered tables are available.
function extractWiki() {
  const fields = Object.fromEntries(Array.from(document.querySelectorAll('dt'),dt=>
    [dt.textContent.trim().toUpperCase(),dt.nextElementSibling?.textContent.trim()]));
  const table = [...document.querySelectorAll('table')].find(t=>/Opponent ELO/i.test(t.tHead?.textContent || t.rows[0]?.textContent));
  return {
    name:document.querySelector('h1')?.textContent.trim(),
    elo:fields.ELO, results:fields['W / L / D'],
    games: Array.from(table?.tBodies[0]?.rows || [],r=>Array.from(r.cells,c=>c.textContent.trim()))
  };
}
function parseWiki(raw,name) {
  const number = value=>Number(value?.replaceAll(',','').replace('−','-').trim() || NaN);
  const elo = number(raw.elo);
  const counts = raw.results?.split('/').map(number);
  if (raw.name?.replace(/[\u200b\ufeff]/g,'').trim()!==name || !Number.isInteger(elo) || elo<=0 || counts?.length!==3 ||
      !counts.every(v=>Number.isInteger(v)&&v>=0) || !raw.games.length) throw Error('Incomplete Wiki profile');
  const total = counts.reduce((a,b)=>a+b,0);
  const rows = raw.games.map(([date,,score,opponent,rating,change])=>{
    const time = Date.parse(date+' UTC');
    const points = score.split(/[×x]/).map(number);
    const rivalElo=number(rating), delta=number(change);
    if (!Number.isFinite(time) || !opponent || points.length!==2 ||
        ![...points,rivalElo,delta].every(Number.isInteger) || rivalElo<=0) throw Error('Invalid Wiki row');
    return [new Date(time).toISOString().slice(0,10),opponent,...points,rivalElo,delta,'wiki'];
  });
  if (rows.length>total) throw Error('Inconsistent Wiki count');
  return {rows,total,elo,date:rows[0][0]};
}
async function fetchWiki(browser,url,name) {
  if (!browser) throw Error('Chrome unavailable');
  const page=await browser.newPage({locale:'en-US', timezoneId:'UTC'});
  try {
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
    if (response.status()>=400) throw Error('HTTP '+response.status());
    const rows=page.locator('table tbody tr').first();
    try {
      await rows.waitFor({state:'attached',timeout:20000});
      await page.getByText('W / L / D',{exact:true}).first().waitFor({state:'attached',timeout:10000});
    } catch {
      const heading=await page.title().catch(()=>'unavailable');
      throw Error('No ratings table (HTTP '+response.status()+', title '+JSON.stringify(heading.slice(0,80))+')');
    }
    const result=parseWiki(await page.evaluate(extractWiki),name);
    console.log(name+' Wiki: '+result.elo+' Elo, '+result.total+' matches, '+result.rows.length+' recent ratings');
    return result;
  } finally { await page.close(); }
}
async function sync() {
  const data=readRecords(fs.readFileSync(recordsFile,'utf8'));
  data.ratings ??= {};
  const local = process.argv[2];
  let browser;
  if (!local) {
    try {
      browser=await require('playwright-core').chromium.launch({channel:'chrome',headless:!process.env.DISPLAY});
    } catch (err) { console.warn('::warning::Wiki browser unavailable',err.message); }
  }
  let failures=0;
  try {
    for (const [group,name] of Object.entries(groupNames)) {
      const key=matchKey(group),source=sourceKey(group);
      const url=data[source].wiki;
      const id=url.split('/').pop();
      const stats=data.ratings[group] ??= {};
      try {
        let md;
        if (local) md=fs.readFileSync(local+'/'+group+'.md','utf8');
        else {
          const response=await fetch(feedRoot+id+'/index.md',{signal:AbortSignal.timeout(20000)});
          if (!response.ok) throw Error('TSL returned '+response.status);
          md=await response.text();
        }
        const tsl=parseTSL(md,id,data[key]);
        data[key]=tsl.rows;
        stats.tsl=tsl.stats;
        console.log(name+' TSL: '+tsl.rows.length+' matches');
      } catch (err) { failures++; console.warn('::warning::'+name+' TSL: '+err.message); }
      try {
        const wiki=local ? parseWiki(JSON.parse(fs.readFileSync(local+'/'+group+'.json','utf8')),name)
          : await fetchWiki(browser,url,name);
        if (wiki.total<(stats.wiki?.total||0)) throw Error('Older Wiki data');
        data[key]=applyWiki(data[key],wiki);
        stats.wiki={elo:wiki.elo,date:wiki.date,total:wiki.total};
      } catch (err) { failures++; console.warn('::warning::'+name+' Wiki: '+err.message); }
    }
  } finally { await browser?.close(); }
  if (failures===2*Object.keys(groupNames).length) throw Error('No sources available');
  fs.writeFileSync(recordsFile,Object.entries(data).map(([k,v])=>'const '+k+' = '+JSON.stringify(v)+';').join('\n')+'\n');
}
if (require.main===module) sync().catch(err=>{console.error(err);process.exitCode=1;});
module.exports={extractWiki,parseWiki,fetchWiki};
