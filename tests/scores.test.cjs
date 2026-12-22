const test=require('node:test');
const assert=require('node:assert/strict');
const {parseTSL,applyWiki,readRecords}=require('../scripts/feed.js');
const {parseWiki}=require('../tools/sync-results.cjs');
const md=[
  'Corporation ID: abc',
  '### Whitestar Bonus ✅ 38%',
  '| ELO Regular | 1392 🔺 (5)|',
  '| ELO Competitive | 1471 🔺 (4)|',
  '| Total Matches | 2 |',
  '| Streak Record | 7 |',
  '### Match History',
  '| ✅ | 2026/12/16 | 33-0 | [A](https://ws.tsl.rocks/corp/abc/) |',
  '| ❌ | 2026/12/09 | 0-1 | [B](https://ws.tsl.rocks/corp/def/) |'
].join('\n');
const sample={name:'Example',elo:'1,700',results:'1 / 1 / 0',games:[
  ['Dec 15, 2026','W','33 × 0','A','1,414','+5'],
  ['Dec 9, 2026','L','0 × 1','B','1,446','−17']
]};
const wiki=parseWiki(sample,'Example');
const tsl=parseTSL(md,'abc',[]);
test('separate TSL ratings, bonus and record streak',()=>{
  assert.deepEqual(tsl.stats,{regular:1392,competitive:1471,bonus:38,streak:7});
  assert.throws(()=>parseTSL(md,'wrong',[]));
  assert.throws(()=>parseTSL(md.replace('2 |','3 |'),'abc',[]));
});
test('backfill without changing dated links, including Unicode minus',()=>{
  const rows=applyWiki(tsl.rows,wiki);
  assert.deepEqual(rows[0],['2026-12-16','A',33,0,1414,5,'wiki']);
  assert.equal(rows[1][5],-17);
  assert.deepEqual(parseTSL(md,'abc',rows).rows,rows);
  assert.equal(wiki.elo,1700);
});
test('Wiki publishes first, TSL catches up without double counting',()=>{
  const first=applyWiki(tsl.rows.slice(1),wiki);
  assert.equal(first.length,2);
  assert.deepEqual(parseTSL(md,'abc',first).rows,first);
});
test('same-day opponents are matched independently and old ratings survive',()=>{
  const rows=[['2026-12-16','B',33,0,1600,-2,'wiki'],...tsl.rows];
  const rated=applyWiki(rows,{...wiki,rows:wiki.rows.slice(0,1)});
  assert.equal(rated[0][4],1600);
  assert.equal(rated[1][4],1414);
  assert.equal(rated[2][4],null);
});
test('reject incomplete or unrelated Wiki pages',()=>{
  assert.throws(()=>parseWiki(sample,'Other'));
  assert.throws(()=>parseWiki({...sample,games:[]},'Example'));
  assert.throws(()=>applyWiki(tsl.rows,{rows:[['2026-12-15','C',33,0,1500,6,'wiki']],total:2}));
});
test('records are parsed as JSON without executing downloaded code',()=>{
  assert.deepEqual(readRecords('const matches = [[1]];\nunknown();'),{matches:[[1]]});
});
test('no streak field and a draw with a positive Wiki delta',()=>{
  const history=md.replace('| Streak Record | 7 |','').replace('33-0','0-0');
  const parsed=parseTSL(history,'abc',[]);
  assert.equal(parsed.stats.streak,0);
  const scores=parseWiki({...sample,results:'0 / 1 / 1',games:[
    ['Dec 15, 2026','D','0 × 0','A','1,538','+4'],sample.games[1]
  ]},'Example');
  assert.deepEqual(applyWiki(parsed.rows,scores)[0].slice(2,6),[0,0,1538,4]);
});
