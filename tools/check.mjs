// Run from the repository root. No npm dependency or browser required.
import {readFile,readdir,stat} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {join,relative,resolve,sep} from 'node:path';
import {parseHocon} from '../docs/runtime/hocon.js';
import {AgentNetwork,validateNetwork} from '../docs/runtime/kernel.js';
import {workshopActions} from '../docs/site-actions.js';
import {probe} from '../docs/network/probe.js';
const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const read=p=>readFile(p,'utf8');
const json=async p=>JSON.parse(await read(p));
const digest=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
function run(...args){
  const r=spawnSync(process.execPath,args,{stdio:'inherit'});
  if(r.error)throw r.error;
  if(r.status!==0)process.exit(r.status??1);
}
async function files(dir){
  const list=await readdir(dir,{withFileTypes:true});
  const children=await Promise.all(list.map(f=>f.name==='LEEME.md'?[]:
    f.isDirectory()?files(join(dir,f.name)):[join(dir,f.name)]));
  return children.flat().sort();
}
async function graph(dir){
  const manifest=await json(join(dir,'agent-manifest.json'));
  const entry=manifest.networks[0];
  const hocon=parseHocon(await read(join(dir,entry.name+'.hocon')));
  const network=await json(join(dir,entry.hocon));
  const assembled=new AgentNetwork(structuredClone(network),entry.name);
  const result=validateNetwork(assembled);
  assert.deepEqual(result.errors,[]);
  assert.equal(assembled.findFrontMan(),entry.front_man);
  for(const tool of hocon.tools){
    const target=network.tools.find(t=>t.name===tool.name);
    assert(target);
    assert.deepEqual(tool.tools,target.tools);
    assert.equal(tool.instructions,target.instructions);
  }
  if(manifest.actions){
    const declared=workshopActions({}).map(a=>[a.name,a.effect]);
    for(const [name,effect] of declared){
      assert(manifest.actions.agentTools.includes(name));
      assert(manifest.actions.effects[effect].includes(name));
      assert(network.tools.some(t=>t.name==='website_'+name));
    }
    const r=probe(manifest,network,'https://eazyhood.github.io/pieceparcel');
    assert(r.every(row=>row.pass));
    console.log(r.length+' runtime guard checks passed');
  }
  console.log(entry.name,entry.front_man,network.tools.length,'agents and action bindings');
}
const all=await files('docs');
assert(all.some(f=>f.endsWith('.nojekyll')));
const inside=new Set(all.map(p=>resolve(p)));
let links=0;
for(const path of all){
  const portable=path.split(sep).join('/');
  assert(!/\.env|\.log$|\.pem$|Thumbs\.db|desktop\.ini|\.local$/.test(portable));
  assert((await stat(path)).size<2500000);
  if(portable.startsWith('docs/runtime/'))continue;
  if(path.endsWith('.json'))await json(path);
  if(!/\.(html|css|m?js)$/.test(path))continue;
  const text=await read(path);
  assert(!/([A-Z]:[\\/]Users[\\/]|[Dd]:[\\/]IA[\\/]|sk-[A-Za-z0-9_-]{21,}|github_pat_[a-zA-Z0-9]{10,})/.test(text),'Unexpected local value in '+path);
  const regex=path.endsWith('.html')?/(?:href|src)="([.][^"]+)"/g:
    path.endsWith('.css')?/url\(["']?([.][^"')]+)["']?\)/g:/(?:\bfrom\s*|\bimport\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
  for(const [,target] of text.matchAll(regex)){
    const dest=resolve(path,'..',target.split(/[?#]/)[0]);
    assert(inside.has(dest)||inside.has(join(dest,'index.html')),path+' → '+target);
    links++;
  }
}
const sums=await json('tools/runtime-files.json');
for(const [file,expected] of Object.entries(sums))assert.equal(await digest(join('docs/runtime',file)),expected,file);
assert.equal(Object.keys(sums).length,(await files('docs/runtime')).length);
console.log(all.length+' public files, '+links+' local references, '+Object.keys(sums).length+' upstream files');
await graph('docs');
await graph('docs/selvedge');
run('tools/train.mjs','--check');
run('tools/evaluate.mjs');
run('tools/examples.mjs','--check');
run('tools/verify.mjs','docs/examples/five-kits.json','docs/examples/offcuts.csv');
run('--test','--test-concurrency=1',...(await files('test')).filter(p=>p.endsWith('.test.mjs')));
