const fs = require('node:fs');
const {feedRoot,parseResults} = require('./feed.js');
async function sync() {
  const file = fs.readFileSync('records.js','utf8');
  const data = Object.fromEntries([...file.matchAll(/^const (\w+) = (.*);$/gm)].map(m=>[m[1],JSON.parse(m[2])]));
  for (const [key,source] of [['matches','sources'],['branchMatches','branchSources']]) {
    const id = data[source].wiki.split('/').pop();
    const local = process.argv[key === 'matches' ? 2 : 3];
    let markdown;
    if (local) markdown = fs.readFileSync(local,'utf8');
    else {
      const res = await fetch(feedRoot+id+'/index.md',{signal:AbortSignal.timeout(30000)});
      if (!res.ok) throw Error('Feed unavailable: '+res.status);
      markdown = await res.text();
    }
    data[key] = parseResults(markdown,id,data[key]);
  }
  fs.writeFileSync('records.js',Object.entries(data).map(([k,v])=>'const '+k+' = '+JSON.stringify(v)+';').join('\n')+'\n');
}
sync().catch(err=>{console.error(err);process.exitCode=1;});
