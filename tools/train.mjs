// Build the public intent model from the author-written training set only.
import { readFile,writeFile } from 'node:fs/promises';
import { features, vector } from '../docs/network/vector.js';
import { training } from './corpus.mjs';
const labels=Object.keys(training);
const docs=[],df=new Map();
for(const [label,key] of labels.entries())for (const q of training[key]){
  const f=features(q);
  if(!f.size)throw Error('Empty feature vector: '+q);
  for(const k of f.keys())df.set(k,1+(df.get(k)||0));
  docs.push({label,f});
}
const index=Object.fromEntries([...df.keys()].sort().map((k,id)=>[k,[id,Math.round((Math.log((1+docs.length)/(1+df.get(k)))+1)**.7*100)]]));
const model={version:'weft-1',labels,index,samples:docs.map(({label,f})=>[label,...vector(f,index)])};
const data=JSON.stringify(model)+'\n';
const target=new URL('../docs/network/weft.json',import.meta.url);
if(process.argv.includes('--check')){
  if(await readFile(target,'utf8')!==data)throw Error('Stale model. Run npm run train.');
}else await writeFile(target,data);
console.log({examples:model.samples.length,features:df.size,topics:labels.length,bytes:Buffer.byteLength(data)});
