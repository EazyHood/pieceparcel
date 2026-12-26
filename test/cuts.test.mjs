import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INCH, CM, MIN_CUT, MAX_CUT, STEP, measure, readLength, editable, dim } from '../docs/loom/units.js';
import { DESIGNS, sample, empty, metrics, checkStock, checkMask } from '../docs/loom/patterns.js';
import { plan, change, largestFit, options, reuse } from '../docs/loom/planner.js';
import { tickets, stockCSV, csvStock, packet, makePattern, loadPattern } from '../docs/loom/files.js';
import { verify } from '../docs/parcel-check.mjs';
import { Bench, readSheet, KEY } from '../docs/loom/bench.js';

const alter=(s,type,value)=>change(s,{type,value});
const asJSON=o=>JSON.parse(JSON.stringify(o));
const ok=s=>verify(asJSON(packet(s)));
test('Bloom needs 25 paprika squares, only 21 fit despite 130 available squares',()=>{
  const s=sample(), p=plan(s);
  assert.deepEqual(p.available,{A:45,B:21,C:64});
  assert.deepEqual(p.shortage,{A:0,B:4,C:0});
  assert.equal(p.sheets[3].take,0);
  assert.equal(p.sheets[3].capacity,0);
  assert.equal(p.capacity,4);
  assert.equal(p.finished,15*INCH);
  assert.equal(p.untrimmed,15.5*INCH);
  assert.equal(p.pieces,100);
  assert.equal(ok(s).pieces,100);
  assert.equal(tickets(s).trim().split('\n').length,101);
});
test('Every repair fixes the stated shortage, with different tradeoffs',()=>{
  const s=sample(), o=options(s);
  assert.deepEqual(o.patterns.map(t=>[t.key,t.count,t.diff]),[['halo',5,1]]);
  const halo=alter(s,'design','halo');
  assert.equal(plan(halo).finished,15*INCH);
  assert.deepEqual(plan(halo).need,{A:45,B:20,C:60});
  assert.equal(ok(halo).kits,5);
  assert.equal(o.size,3.25*INCH);assert.equal(o.finished,13.75*INCH);
  assert.equal(ok(alter(s,'size',o.size)).kits,5);
  assert.equal(ok(alter(s,'size',o.size+STEP)).kits,4);
  assert.equal(largestFit(s,'cm'),8.2*CM);
  assert.equal(ok(alter(s,'size',largestFit(s,'cm'))).kits,5);
  const [{role,w,h}]=o.strips;
  assert.equal(w,14*INCH);
  assert.equal(h,3.5*INCH);
  assert.equal(ok(alter(s,'saveFabric',{role,w,h,ink:1})).kits,5);
  assert.equal(ok(alter(s,'saveFabric',{role,w:w-1,h,ink:1})).kits,4);
});
test('Every sixteenth and arbitrary metric stock round trip without silent rounding',()=>{
  for(let n=1;n<=160*16;n++)for(const u of ['in','cm']){
    const t=n*STEP;
    assert.equal(readLength(editable(t,u),u),t);
    assert.equal(readLength(dim(t,u),u),t);
  }
  for(let n=1;n<160*INCH;n+=1817)for(const u of ['in','cm'])assert.equal(readLength(editable(n,u),u),n);
  assert.equal(readLength('8,89 cm','in'),3.5*INCH);
  assert.equal(measure('3⅜'),3.375*INCH);
  for(const v of ['1/0','2/2','-12','1e3','3 1/3',0,161,'0.001','1.2.3',Infinity,'','1 / 4','00000','0x4'])assert.throws(()=>measure(v));
});
test('Capacity is not the request cap and blank batches are valid but cannot be locked',()=>{
  const s=alter(sample(),'goal',1);assert.equal(plan(s).capacity,4);assert.equal(plan(s).count,1);
  assert.equal(ok(empty()).pieces,0);assert.throws(()=>alter(empty(),'lock'));
  const a={...empty(),mask:['AAA','AAA','AAA'],stock:[sample().stock[0]]};
  assert.equal(ok(a).kits,2);assert.equal(plan(a).per.B,0);
});
test('Check-offs require their exact sources, unlock is impossible with physical progress',()=>{
  const locked=alter(alter(sample(),'design','halo'),'lock');
  assert.throws(()=>alter(locked,'size',MIN_CUT));
  assert.throws(()=>change(locked,{type:'pack',no:1,value:true}));
  let s=locked;
  const p=plan(s);
  for (const {id} of p.active) {
    s=change(s,{type:'cut',id,value:true});ok(s);
  }
  assert.throws(()=>alter(s,'unlock'));
  for(const b of p.bags)s=change(s,{type:'pack',no:b.no,value:true});
  assert.equal(plan(s).done,true);assert.equal(ok(s).packed,5);
  assert.throws(()=>change(s,{type:'cut',id:'F3',value:false}));
  assert.equal(plan(reuse(s)).total,p.remaining);assert.equal(plan(reuse(s)).used,0);
  assert.deepEqual(readSheet(asJSON(packet(s))).sheet,s);
  assert.throws(()=>reuse(locked));
});
test('Malformed worksheets and altered physical receipts do not load',()=>{
  const w=packet(sample());
  for(const breakIt of [
    o=>o.sheets[0].cuts[1].x=0, o=>o.sheets[0].cuts[0].x=-1,
    o=>o.bags[0].from[0]='F2',o=>o.sheets[0].cuts[0].slot=1,
    o=>o.sheets[0].cuts[1].bag=99,o=>o.sheets[0].cuts.pop(),o=>o.sheets[3].offcuts[0].w--,
    o=>o.sheets[3].offcuts.push(o.sheets[3].offcuts[0]),o=>o.worksheet.packed=[1],
    o=>o.worksheet.size=0,o=>o.worksheet.mask[1]='ABC',o=>o.worksheet.goal=1e200,
    o=>o.worksheet.stock[4].id='F1',o=>o.worksheet.stock[2].role='A', o=>o.batch='BAD-BAD',
    o=>o.worksheet.stock[0].w+=1, o=>o.block.raw--, o=>o.block.finished--,
    o=>o.worksheet.sample='yes',o=>o.worksheet.name='x',o=>o.worksheet.stock[0].ink=-1,
    o=>o.worksheet.stock[0].id=['F1'],o=>o.count=0,o=>o.bags[0].no=10,o=>o.worksheet.locked=1
  ]){const copy=asJSON(w);breakIt(copy);assert.throws(()=>verify(copy),String(breakIt));assert.throws(()=>readSheet(copy));}
  const alt=asJSON(w);alt.sheets[0].cuts.reverse();
  assert.equal(verify(alt).valid,true);assert.throws(()=>readSheet(alt),/different/);
});
test('CSV stock and open patterns have strict fields and no evaluated expressions',()=>{
  const s=sample();
  assert.deepEqual(csvStock(stockCSV(s)),s.stock);
  assert.deepEqual(csvStock('id,role,width_in,height_in,print\nF1,A,21,14,1'),[s.stock[0]]);
  for(const row of ['F1,A,3.5,0,1','=ROW(),A,5,9,2','F2,B,<svg>,1,2','F2,z,5,5,4','F1,B,3,5,2\nF1,A,2,2,2'])assert.throws(()=>csvStock('id,role,width_in,height_in,print\n'+row));
  for(const m of Object.values(DESIGNS))assert.deepEqual(loadPattern(makePattern(m)),m);
  assert.throws(()=>checkMask(['ABC','ABC','AB$']));
  assert.throws(()=>checkStock([{...s.stock[0],id:'F00'}]));
});
test('Three hundred independent cutters including awkward offcuts and coordinate boundaries',()=>{
  let rng=478159;const rand=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(n*rng/4294967296);};
  for(let i=0;i<300;i++){
    const n=3+rand(5), s=empty();
    s.goal=1+rand(24); s.size=MIN_CUT+rand(MAX_CUT-MIN_CUT+1);
    s.mask=Array.from({length:n},()=>Array.from({length:n},()=>'ABC'[rand(3)]).join(''));
    s.stock=Array.from({length:rand(19)},(_,j)=>({id:'F'+(j+1),role:'ABC'[j%3],w:1+rand(INCH*90),h:1+rand(INCH*90),ink:rand(9)}));
    const p=plan(s);ok(s);
    for(const r of 'ABC'){
      const sorted=p.sheets.filter(f=>f.role===r).map(f=>f.capacity).sort((x,y)=>y-x);
      const used=p.active.filter(f=>f.role===r).length;
      if(used)assert.ok(sorted.slice(0,used-1).reduce((x,y)=>x+y,0)<p.need[r]);
    }
    for(const unit of ['in','cm']){
      const t=unit==='in'?STEP:CM/10;
      let best=0;
      for(let a=Math.floor((s.size-1)/t)*t;a>=MIN_CUT;a-=t)if(metrics(s,a).count===s.goal){best=a;break;}
      assert.equal(largestFit(s,unit)||0,best);
    }
    assert.deepEqual(csvStockSafe(s),s.stock);
  }
  function csvStockSafe(s){return s.stock.length?csvStock(stockCSV(s)):[];}
});
test('Maximum batch conserves exact area with 96 source rectangles and 1176 pieces',()=>{
  const s=empty();s.goal=24;s.mask=Array(7).fill('AAAAAAA');s.size=MIN_CUT;
  s.stock=Array.from({length:96},(_,i)=>({id:'F'+(i+1),role:'A',ink:0,w:160*INCH,h:160*INCH}));
  const p=ok(s);assert.equal(p.pieces,1176);assert.ok(Number.isSafeInteger(p.areaTicks2));assert.ok(JSON.stringify(packet(s)).length<1e6);
});
test('Versioned commits reject a stale preview from another tab before any change',async()=>{
  const cache=new Map(),storage={getItem:k=>cache.get(k)??null,setItem:(k,x)=>cache.set(k,x)};
  const a=new Bench(storage),b=new Bench(storage);
  await a.commit({type:'goal',value:4});const v=a.version;
  await assert.rejects(()=>b.commit({type:'size',value:INCH*4}),/stale/);
  assert.equal(b.sheet.goal,4);assert.equal(b.version,v);
  await a.commit({type:'undo'});assert.equal(a.sheet.goal,5);
  await a.commit({type:'redo'});assert.equal(a.sheet.goal,4);
  await assert.rejects(()=>a.commit({type:'size',value:INCH*4},v),/stale/);
  await a.commit({type:'lock'});await assert.rejects(()=>a.commit({type:'undo'}),/history/);
  const copy=new Bench(storage);assert.equal(copy.sheet.locked,true);
  cache.set(KEY,'broken');const c=new Bench(storage);assert.equal(c.problem,'damaged');
  await assert.rejects(()=>c.commit({type:'sample'}),/damaged/);
  c.useMemory();await c.commit({type:'blank'});assert.equal(cache.get(KEY),'broken');
});
test('A failed save does not change the in-memory plan',async()=>{
  const b=new Bench({getItem:()=>null,setItem(){throw new Error('full');}});
  await assert.rejects(()=>b.commit({type:'goal',value:9}),/storage/);assert.equal(b.sheet.goal,5);
});
