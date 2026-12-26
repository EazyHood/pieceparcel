import test from 'node:test';
import assert from 'node:assert/strict';
import { INCH } from '../docs/loom/units.js';
import { plan, reuse, offcutGroups, options, change } from '../docs/loom/planner.js';
import { csvGroups, csvStock, offcutsCSV, stockCSV, packet } from '../docs/loom/files.js';
import { empty, sample } from '../docs/loom/patterns.js';
import { Bench, compareProgress } from '../docs/loom/bench.js';
import { verify } from '../docs/parcel-check.mjs';
import { paper } from '../docs/loom/paper.js';

const done=s=>{
  const p=plan(s);
  return {...s,locked:true,cut:p.active.map(a=>a.id),packed:p.bags.map(a=>a.no)};
};
test('108 or 180 offcuts can all return in labeled groups from one CSV',()=>{
  for(const total of [54,90]){
    const mask=Array(3).fill(total===54?'ABC':'AAA');
    const side=(total===54?3.75:8)*INCH, size=(total===54?2:5)*INCH;
    const s=done({...empty(),size,goal:total/9,mask,stock:Array.from({length:total},(_,i)=>
      ({id:'F'+(i+1),role:mask[0][i%3],ink:i%9,w:side,h:side}))});
    const p=plan(s), csv=offcutsCSV(s),groups=csvGroups(csv);
    assert.equal(verify(packet(s)).packed,total/9);
    assert.equal(p.offcuts.length,2*total);
    assert.deepEqual(groups.map(g=>g.length),[96,total*2-96]);
    assert.deepEqual(groups,offcutGroups(p));
    assert.throws(()=>csvStock(csv),/divide/);
    assert.throws(()=>reuse(s),/divide/);
    assert.equal(groups.reduce((a,g,i)=>{
      const recycled=reuse(s,i+1);
      assert.deepEqual(csvStock(csv,i+1),recycled.stock);
      return a+plan(recycled).total;
    },0),p.remaining);
    if(total===54)assert.equal(p.remaining/INCH/INCH,543.375);
    const html=paper(s,p,{u:'in'});
    assert.match(html,/G2 · F1</);
    assert.doesNotMatch(html,/G\d · F97/);
    assert.throws(()=>csvGroups(csv.replace('1,F1,1,','4,F1,1,')),/csvLine/);
  }
});
test('Both empty and single-group files round trip. Capacity advice declares needed slots',()=>{
  assert.deepEqual(csvStock(stockCSV(empty())),[]);
  const s=done(sample());
  assert.deepEqual(csvStock(offcutsCSV(s)),reuse(s).stock);
  const full=sample();
  while(full.stock.length<96)full.stock.push({id:'F'+(full.stock.length+1),role:'A',ink:0,w:INCH,h:INCH});
  assert.equal(options(full).extraSlots,1);
});
test('Concurrent handoffs require an explicit decision and cannot combine different recipes',async()=>{
  const a=new Bench(),b=new Bench();
  await a.commit({type:'lock'});await b.commit({type:'lock'});
  const initial=packet(a.sheet);
  await a.commit({type:'cut',id:'F1',value:true});
  await b.commit({type:'cut',id:'F2',value:true});
  const request={type:'load',packet:packet(b.sheet)};
  await assert.rejects(()=>a.commit(request),/regress/);
  assert.deepEqual(a.sheet.cut,['F1']);
  assert.deepEqual(compareProgress(a.sheet,b.sheet),{same:true,canCombine:true,loss:true,backCuts:['F1'],newCuts:['F2'],backBags:[],newBags:[]});
  await a.commit({...request,combine:true});
  assert.deepEqual(a.sheet.cut,['F1','F2']);
  const other=done(change(sample(),{type:'design',value:'halo'}));
  assert.throws(()=>a.preview({type:'load',packet:packet(other),combine:true}),/stale/);
  assert.throws(()=>a.preview({type:'load',packet:initial}),/regress/);
  await a.commit({type:'load',packet:packet(done(sample()))});
  assert.throws(()=>a.preview({type:'load',packet:initial}),/regress/);
  await a.commit({type:'load',packet:initial,allowLoss:true});
  assert.deepEqual(a.sheet,initial.worksheet);
});
test('Changing target and size together takes a single undo step',async()=>{
  const b=new Bench();
  await b.commit({type:'dimensions',size:INCH*3,goal:6});
  assert.equal(b.sheet.goal,6);assert.equal(b.sheet.size,INCH*3);
  await b.commit({type:'undo'});
  assert.deepEqual(b.sheet,sample());
});
