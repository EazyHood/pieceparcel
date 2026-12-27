import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {parseRemnants,compareRemnants,verify,remnantHeader} from '../docs/parcel-check.mjs';
import {packet,csvGroups,csvStock,offcutsCSV,stockCSV} from '../docs/loom/files.js';
import {plan,offcutGroups,change,reuse} from '../docs/loom/planner.js';
import {sample,empty} from '../docs/loom/patterns.js';
import {locate} from '../docs/network/facts.js';
import {INCH,MAX_EDGE} from '../docs/loom/units.js';

const load=file=>readFileSync(new URL('../docs/examples/'+file,import.meta.url),'utf8');
const example=JSON.parse(load('five-kits.json'));
const csv=load('offcuts.csv');
const changed=csv.replace('53.34,17.78','59.69,17.78');
const before=csv.trimEnd().split(/\r?\n/);
function fails(action,reason,line){
  assert.throws(action,e=>e.reason===reason&&(line===undefined||e.line===line));
}
function table(...lines){return [remnantHeader,...lines].join('\r\n')+'\r\n'}
function finish(s){
  const p=plan(s);assert(p.count);
  return {...s,locked:true,cut:p.active.map(a=>a.id),packed:p.bags.map(b=>b.no)};
}

test('the inventory header fixes the unit for both axes of every row',()=>{
  const table=(u,x,y)=>'id,role,width_'+u+',height_'+u+',print\nF1,A,8,9,2\nF2,B,'+x+','+y+',1';
  for(const [u,mixed] of [['cm','12in'],['cm','12 in'],['cm','12"'],['cm','12″'],['in','12 cm'],['in','12CM']]){
    for(const pair of [[mixed,'9'],['9',mixed]]){
      for(const read of [csvGroups,csvStock])
        assert.throws(()=>read(table(u,...pair)),e=>e.code==='csvUnit'&&e.detail==='3');
    }
  }
  assert.equal(csvStock(table('cm','12','9'))[1].w,240000);
  assert.equal(csvStock(table('cm','12cm','9 cm'))[1].w,240000);
  assert.equal(csvStock(table('in','1 1/2 in','9″'))[1].w,76200);
  assert.equal(csvStock(table('in','12','9'))[1].w,609600);
});

test('F3 illustration rejects two uses of the same patch across all CSV paths',()=>{
  assert.notEqual(changed,csv);
  const source=structuredClone(example);
  assert.equal(compareRemnants(source,csv).records.length,5);
  assert.equal(compareRemnants(source,csv).finished,false);
  const dx=Number((2.5*INCH)),dy=3.5*INCH;
  for(const fn of [parseRemnants,csvGroups,csvStock,t=>compareRemnants(source,t)]){
    assert.throws(()=>fn(changed),error=>{
      assert.equal(error.code,'csvLine');assert.equal(error.reason,'overlap');
      assert.equal(error.row.from,'F3');assert.equal(error.prior.line,2);assert.equal(error.line,3);
      assert.deepEqual(error.intersection,{x:24.5*INCH,y:7*INCH,w:dx,h:dy});
      assert.equal(error.intersection.w*error.intersection.h/4e8,56.4515);
      return true;
    });
  }
  assert.deepEqual(source,example);
  assert.equal(verify(source).valid,true);
});
test('canonical receipt checks each coordinate, source and label, even when area alone matches',()=>{
  const good=compareRemnants(example,csv);
  assert.equal(good.areaTicks2,verify(example).unusedTicks2);
  assert.equal(good.groups,1);
  assert.equal(good.records[2].whole,true);
  assert.equal(good.records[2].from,'F4');
  assert.deepEqual(good.records.map(r=>r.line),[2,3,4,5,6]);
  const reverse=table(...before.slice(1).reverse());
  assert.deepEqual(compareRemnants(example,reverse).records.map(r=>r.line),[6,5,4,3,2]);
  const reordered=structuredClone(example);
  reordered.sheets.reverse();reordered.worksheet.stock.reverse();
  assert.deepEqual(compareRemnants(reordered,csv),good);
  const scale=csv.replace('53.34,17.78','53.34000,17.78000');
  assert.deepEqual(compareRemnants(example,'\uFEFF'+scale),good);
  for (const [field,find,repl] of [
    ['x','53.34','53.33995'],['y','17.78','17.77995'],['w','6.35','6.34995'],['h','26.67','26.66995'],
    ['role','F3,B,0,0','F3,A,0,0'],['ink','8.255,2','8.255,3'],['id','1,F4,1,F3','1,F4,1,F6'],
    ['group','1,F4,1,F3','2,F4,1,F3']
  ]){
    const alt=csv.replace(find,repl);assert.notEqual(alt,csv);
    assert.throws(()=>compareRemnants(example,alt),e=>e.reason==='mismatch'&&e.field===field&&e.wanted.from===e.row.from);
  }
  fails(()=>compareRemnants(example,table(...before.slice(2))),'missing');
  fails(()=>compareRemnants(example,csv+'1,F1,1,F7,A,0,0,1,1,1\n'),'extra');
  fails(()=>compareRemnants(example,remnantHeader),'missing');
  const invalid=structuredClone(example);invalid.sheets[0].cuts[0].x=invalid.worksheet.stock[0].w;
  assert.throws(()=>compareRemnants(invalid,csv),/Bounds/);
});
test('edges may touch across groups but an overlap of even one tick is rejected',()=>{
  const first='1,F1,1,F1,A,0,0,3.81,3.81,2';
  const right='2,F1,2,F1,A,3.81,0,1,1,2';
  const lower='2,F1,3,F2,A,0,3.81,3.81,3.81,2';
  const good=table(first,right,lower);
  assert.deepEqual(csvGroups(good).map(g=>g.length),[1,2]);
  fails(()=>csvGroups(good.replace('3.81,0,1,1','3.80995,0,1,1')),'overlap',3);
  fails(()=>csvStock(good.replace('F2,A,0,3.81','F2,A,0,3.80995'),1),'overlap',4);
  fails(()=>csvGroups(good.replace('2,F1,2','2,F1,1')),'source',3);
  fails(()=>csvGroups(good.replace('3,F2,A','3,F1,A')),'destination',4);
  fails(()=>csvGroups(good.replace('2,F1,A','2,F1,B')),'print',3);
  fails(()=>csvGroups(good.replace(',1,1,2',',1,1,9')),'print',3);
  fails(()=>csvGroups(table(right)),'groups');
  for(const v of ['0.00001','1.234567','1 in','NaN','+1','-1','0.12E3','.','407','-0','Infinity','']) {
    fails(()=>parseRemnants(table(first.replace(',0,0,',','+v+',0,'))),'measure',2);
  }
  fails(()=>parseRemnants(table(first.replace('3.81,3.81','0,1'))),'measure',2);
  fails(()=>csvGroups(table('1,F1,1,F1,A,406.4,0,0.00005,1,1')),'edge',2);
  const t=table('1,F1,1,F1,A,406.39995,0.00000,0.00005,1,1');
  assert.equal(parseRemnants(t)[0].x,MAX_EDGE-1);
  assert.equal(parseRemnants(t)[0].w,1);
  for(const v of ['F0','F00','F97','F96x','F01','f1','F+2','F3.1'])fails(()=>csvGroups(table(first.replace('F1',v))),'format',2);
  fails(()=>parseRemnants('a'.repeat(32001)),'size');
  fails(()=>parseRemnants(stockCSV(sample())),'header');
  assert.deepEqual(csvStock(stockCSV(sample())),sample().stock);
  assert.deepEqual(csvStock('id,role,width_in,height_in,print\nF1,A,1 1/2,2.5,1'),[{id:'F1',role:'A',w:76200,h:127000,ink:0}]);
});
test('each of 288 labels is unique without losing a parent split between groups',()=>{
  // Independent equivalent zero-yield packet, partitioned into three strips per sheet.
  const s={...empty(),stock:Array.from({length:96},(_,i)=>({id:'F'+(i+1),role:'A',w:3,h:1,ink:0}))};
  const p=packet(s),lines=[];
  for(const [i,sheet]of p.sheets.entries()){
    sheet.offcuts=Array.from({length:3},(_,x)=>({x,y:0,w:1,h:1}));
    for(let k=0;k<3;k++){
      const j=i*3+k;
      lines.push([1+Math.floor(j/96),sheet.id,k+1,'F'+(1+j%96),'A',k/20000,0,1/20000,1/20000,1].join(','));
    }
  }
  const all=table(...lines), proof=compareRemnants(p,all);
  assert.equal(proof.records.length,288);
  assert(proof.records.every(r=>!r.whole));
  assert.equal(proof.finished,false);
  assert.deepEqual(csvGroups(all).map(g=>g.length),[96,96,96]);
  assert.equal(proof.areaTicks2,288);
  fails(()=>parseRemnants(all+lines[0]),'many');
});
test('ordinary planner output survives the complete, empty, 108 and 180 part workflows',()=>{
  const e=empty();assert.deepEqual(compareRemnants(packet(e),offcutsCSV(e)).records,[]);
  const fit=finish({...empty(),goal:1,mask:['AAA','AAA','AAA'],size:INCH*2,stock:[{id:'F1',role:'A',w:6*INCH,h:6*INCH,ink:0}]});
  assert.deepEqual(compareRemnants(packet(fit),offcutsCSV(fit)).records,[]);
  assert.equal(compareRemnants(packet(fit),offcutsCSV(fit)).finished,true);
  for(const n of [54,90]){
    const width=3.75*INCH,stock=Array.from({length:n},(_,i)=>({id:'F'+(i+1),role:'A',w:width,h:width,ink:i%9}));
    const s=finish({...empty(),goal:n/9,mask:['AAA','AAA','AAA'],size:2*INCH,stock});
    const text=offcutsCSV(s),proof=compareRemnants(packet(s),text);
    assert.equal(proof.records.length,2*n);assert.equal(proof.groups,2);
    assert.equal(proof.finished,true);
    assert.deepEqual(csvGroups(text),offcutGroups(plan(s)));
    for (const g of [1,2])assert.deepEqual(csvStock(text,g),reuse(s,g).stock);
  }
  const halo=finish(change(sample(),{type:'design',value:'halo'}));
  const planned=compareRemnants(packet(halo),offcutsCSV(halo));
  assert.equal(planned.finished,true);assert.equal(planned.records.length,5);
});
test('every old and new code of a 180-label plan resolves to the same strip',()=>{
  const n=90,width=3.75*INCH;
  const stock=Array.from({length:n},(_,i)=>({id:'F'+(i+1),role:'A',w:width,h:width,ink:i%9}));
  const s=finish({...empty(),goal:n/9,mask:['AAA','AAA','AAA'],size:2*INCH,stock});
  const rows=compareRemnants(packet(s),offcutsCSV(s)).records;
  assert.equal(rows.length,180);
  for(const r of rows){
    const a=locate(s,'cm',{topic:'offcuts',fabric:r.from,part:r.part});
    const b=locate(s,'cm',{topic:'offcuts',fabric:r.id,group:r.group});
    assert(a.ok&&a.allPacked&&a.rectangles===1);
    assert.deepEqual(a,b);
    assert.deepEqual(a.labels,[{source:r.from,part:r.part,group:r.group,id:r.id}]);
    assert(a.fact.includes(r.from+' · R'+r.part+' → G'+r.group+' · '+r.id));
  }
  assert.equal(locate(s,'cm',{topic:'offcuts',group:2}).rectangles,84);
  assert.equal(locate(s,'cm',{topic:'offcuts',group:1}).labels.length,8);
  for(const args of [{group:3},{part:4},{fabric:'F97'},{part:2},{fabric:'F5',part:1,group:1},{bag:1},{group:-1},{slot:'G1'}])
    assert.equal(locate(s,'cm',{topic:'offcuts',...args}).ok,false);
});
