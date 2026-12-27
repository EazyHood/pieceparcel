import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from '../tools/portable-check.mjs';
import {packet,offcutsCSV,csvStock,csvGroups} from '../docs/loom/files.js';
import {compareRemnants,verify} from '../docs/parcel-check.mjs';
import {readSheet} from '../docs/loom/bench.js';
import {squareCm} from '../docs/loom/remnant-text.js';
import {empty} from '../docs/loom/patterns.js';
import {plan,reuse} from '../docs/loom/planner.js';
import {MAX_EDGE,MIN_CUT,MAX_CUT} from '../docs/loom/units.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const source=name=>readFileSync(new URL('../docs/examples/'+name,import.meta.url),'utf8');
test('practice packets carry the sample flag, one list and two different progress states',()=>{
  const csv=source('offcuts.csv');
  for(const [name,n] of [['five-kits.json',2],['packed-example.json',5]]){
    const data=JSON.parse(source(name));
    const check=compareRemnants(data,csv);
    const {sheet}=readSheet(data);
    assert.equal(sheet.sample,true);
    assert.equal(sheet.packed.length,n);
    assert.equal(check.finished,n===5);
    assert.equal(check.areaTicks2,423870120000);
    assert.equal(squareCm(check.areaTicks2),'1059.6753 cm²');
    assert.equal(squareCm(1,'es'),'0,0000000025 cm²');
    assert.throws(()=>squareCm(0.2),RangeError);
  }
});
test('portable build binds all resources to the document with an exact script hash',async()=>{
  const output=await build();
  const script=output.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
  const hash=createHash('sha256').update(script).digest('base64');
  assert(output.includes("script-src 'sha256-"+hash+"'"));
  assert(output.includes("connect-src 'none'"));
  assert(!/<(?:script|img|link) [^>]*(href|src)="(?:https?:|\.{1,2}\/)/.test(output));
  assert.equal(output.match(/<script\b/g).length,1);
  assert.equal(output.match(/font\/woff2;base64/g).length,3);
  assert(!/sessionStorage|localStorage|indexedDB|new WebSocket|fetch\(/.test(script));
  assert(!/runtime\/|loom\/planner|\.hocon/.test(script));
  assert(output.includes('Permission is hereby granted'));
  assert(output.includes('SIL OPEN FONT LICENSE'));
  assert(script.includes('function compareRemnants('));
  assert(output.length<4_500_000);
});
test('command-line cross-check returns machine-readable results or fails without a partial pass',()=>{
  const run=(...args)=>spawnSync(process.execPath,['tools/verify.mjs',...args],{cwd:root,encoding:'utf8'});
  const name='docs/examples/five-kits.json';
  assert.equal(JSON.parse(run(name).stdout).pieces,125);
  const match=run(name,'docs/examples/offcuts.csv');
  assert.equal(match.status,0);
  assert.deepEqual(JSON.parse(match.stdout).offcuts,{matched:true,rectangles:5,groups:1,
    area:'1059.6753 cm²',allBagsRecorded:false});
  for(const args of [[name,'docs/examples/workshop.csv'],[name,'no-such-private-file'],['docs/examples/labels.csv'],[name,'','','']]){
    const bad=run(...args);
    assert.equal(bad.status,1);assert.equal(bad.stdout,'');
    assert(!bad.stderr.includes('no-such-private-file'));
    assert(!bad.stderr.includes('batch,bag,slot'));
  }
});
test('512 generated plans preserve area and stock through a shuffled receipt, including partial yields',t=>{
  let seed=0xbaf17,nRows=0,nWhole=0,nGroups=0,complete=0,partial=0,mutations=0;
  const rnd=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
  const range=n=>Array.from({length:n},(_,i)=>i);
  const mix=arr=>{
    for(let i=arr.length-1;i>0;i--){const j=rnd(i+1);[arr[j],arr[i]]=[arr[i],arr[j]]}
    return arr;
  };
  for(let i=0;i<512;i++){
    const k=3+rnd(5),size=MIN_CUT+rnd(MAX_CUT-MIN_CUT+1);
    const mask=range(k).map(()=>range(k).map(()=>'ABC'[rnd(3)]).join(''));
    const edge=()=>Math.min(MAX_EDGE,Math.max(1,size*rnd(7)+rnd(size)));
    const stock=mix(range(96)).slice(0,1+rnd(96))
      .map(j=>({id:'F'+(j+1),role:'ABC'[rnd(3)],ink:rnd(9),w:edge(),h:edge()}));
    const s={...empty(),size,goal:1+rnd(24),mask,stock};
    const p=plan(s);
    if(p.count>0&&i%2){
      s.locked=true;s.cut=p.active.map(a=>a.id);
      s.packed=range(i%3?p.count:rnd(p.count)).map(j=>j+1);
    }
    const parent=packet(s),csv=offcutsCSV(s);
    const [header,...lines]=csv.trimEnd().split(/\r?\n/);
    const shuffled=[header,...mix(lines)].join('\n');
    const read=compareRemnants(parent,shuffled);
    assert.deepEqual(verify(parent).unusedTicks2,read.areaTicks2);
    // Count independently with integer products outside the planner's number type.
    const total=stock.reduce((a,f)=>a+BigInt(f.w)*BigInt(f.h),0n);
    const used=BigInt(parent.count*k*k)*BigInt(size)**2n;
    assert.equal(BigInt(read.areaTicks2),total-used);
    assert.equal(read.finished,s.locked&&p.count>0&&s.packed.length===p.count);
    if(read.finished)complete++;
    if(p.count&&p.count<s.goal)partial++;
    nRows+=read.records.length;
    nWhole+=read.records.filter(r=>r.whole).length;
    nGroups+=read.groups>1;
    const groups=csvGroups(shuffled);
    for(let group=1;group<=read.groups;group++){
      const sort=arr=>arr.slice().sort((x,y)=>Number(x.id.slice(1))-Number(y.id.slice(1)));
      assert.deepEqual(sort(groups[group-1]),csvStock(csv,group));
      if(read.finished)assert.deepEqual(sort(groups[group-1]),reuse(s,group).stock);
    }
    if(lines.length){
      const first=lines[0].split(',');
      first[5]=String((Math.round(Number(first[5])*20000)+1)/20000);
      const changed=[header,first.join(','),...lines.slice(1)].join('\n');
      assert.throws(()=>compareRemnants(parent,changed),e=>['edge','overlap','mismatch','measure'].includes(e.reason));
      mutations++;
    }
  }
  assert(nRows>10000&&nWhole>0&&complete>0&&partial>0&&nGroups>0);
  t.diagnostic(JSON.stringify({nRows,nWhole,nGroups,complete,partial,mutations}));
});
