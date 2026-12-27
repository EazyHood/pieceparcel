import { remnantHeader, parseRemnants } from '../parcel-check.mjs';
import { fail, measure } from './units.js';
import { checkMask, checkStock, plain } from './patterns.js';
import { plan, destination } from './planner.js';

export function stockCSV(s) {
  // A fixed decimal cm column is exact for every representable length.
  return ['id,role,width_cm,height_cm,print',...s.stock.map(f=>[f.id,f.role,f.w/20000,f.h/20000,f.ink+1].join(','))].join('\r\n')+'\r\n';
}
export function isRemnantList(text){
  return typeof text==='string'&&text.split('\n',1)[0].toLowerCase().replace(/\s/g,'')===remnantHeader;
}
export function csvGroups(text) {
  if(typeof text!=='string'||text.length>32000)fail('csv');
  if(isRemnantList(text)){
    const groups=[[]];
    for(const r of parseRemnants(text)){
      (groups[r.group-1]??=[]).push({id:r.id,role:r.role,w:r.w,h:r.h,ink:r.ink});
    }
    return groups.map(checkStock);
  }
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const header=lines.shift().trim().toLowerCase().replace(/\s/g,'');
  let u;
  if(header==='id,role,width_cm,height_cm,print')u='cm';
  else if(header==='id,role,width_in,height_in,print')u='in';
  else fail('csv');
  const stock=[];
  for(const [i,l] of lines.entries()){
    try {
      const fields=l.split(',').map(f=>f.trim());
      const [id,role,w,h,pr]=fields;
      if(fields.length!==5||!/^[1-9]$/.test(pr))fail('csv');
      const wrong=u==='in'?/cm$/i:/(?:in|["″])$/i;
      if(wrong.test(w)||wrong.test(h))fail('csvUnit',String(i+2));
      stock.push(checkStock([{id,role,w:measure(w,u),h:measure(h,u),ink:Number(pr)-1}])[0]);
    }catch(e){
      if(e.code==='csvUnit')throw e;
      fail('csvLine',String(i+2));
    }
  }
  return [checkStock(stock)];
}
export function csvStock(text,group) {
  const groups=csvGroups(text);
  if(group==null&&groups.length>1)fail('divide');
  if(group!==undefined&&(!Number.isInteger(group)||!groups[group-1]))fail('csv');
  return groups[(group??1)-1];
}
export const makePattern = mask=>({schema:'square-pattern/1',rows:checkMask(mask)});
export function loadPattern(data) {
  plain(data,['schema','rows'],'mask');
  if(data.schema!=='square-pattern/1')fail('mask');
  return checkMask(data.rows);
}
export function packet(s) {
  const p=plan(s);
  return {schema:'pieceparcel-packet/1',units:'0.5um',batch:p.code,worksheet:structuredClone(s),
    block:{finished:p.finished,raw:p.untrimmed}, count:p.count,
    sheets:p.sheets.map(f=>({id:f.id,offcuts:f.path.scraps,cuts:f.cells.map(c=>({x:c.x,y:c.y,bag:c.bag,slot:c.place+1}))})),
    bags:p.bags.map(b=>({no:b.no,from:b.pieces.map(c=>c.id)}))};
}
export const cutKey = (n,no) =>String.fromCharCode(65+Math.floor(no/n))+(no%n+1);
export function tickets(s) {
  const p=plan(s);
  return ['batch,bag,slot,role,fabric,left_cm,top_cm,cut_cm',
    ...p.bags.flatMap(b=>b.pieces.map(c=>[p.code,b.no,cutKey(p.N,c.place),c.role,c.id,c.x/20000,c.y/20000,p.size/20000].join(',')))
  ].join('\r\n')+'\r\n';
}
export function offcutsCSV(s) {
  const p=plan(s);
  return [remnantHeader,
    ...p.offcuts.map((r,i)=>[destination(i).group,r.from,r.part,destination(i).id,r.role,r.x/20000,r.y/20000,r.w/20000,r.h/20000,r.ink+1].join(','))
  ].join('\r\n')+'\r\n';
}
export function download(data, file, type='application/json') {
  const body=typeof data==='string'?data:JSON.stringify(data,null,2)+'\n';
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=file;
  document.body.append(a);
  a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
