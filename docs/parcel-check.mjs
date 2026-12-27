/**
 * Parcel Check · MIT · EazyHood
 * Standalone geometric witness verifier. No dependencies, DOM, network, planner,
 * regeneration or trusted measurements beyond the supplied worksheet.
 * Coordinates and dimensions use half-micrometre integer ticks. Slots start at 1.
 */
export function verify(packet) {
  const req=(ok,what)=>{if(!ok)throw new Error(what)};
  const num=(n,max,min=1)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const shape=(o,names)=>{
    const keys=names.split(' ');
    req(o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&
        Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),'Unexpected fields in '+keys[0]);
  };
  const list=(xs,min,max,what)=>req(Array.isArray(xs)&&xs.length>=min&&xs.length<=max,what);
  const known=(xs,test,what)=>{
    req(new Set(xs).size===xs.length,what);
    for(const x of xs)req(test(x),what);
  };
  shape(packet,'schema units batch worksheet block count sheets bags');
  req(packet.schema==='pieceparcel-packet/1'&&packet.units==='0.5um','Unsupported version or unit');
  const s=packet.worksheet;
  shape(s,'version sample goal size mask stock locked cut packed');
  req(s.version==='pieceparcel/1'&&typeof s.sample==='boolean'&&typeof s.locked==='boolean','Worksheet header');
  req(num(s.goal,24)&&num(s.size,508000,76200),'Requested quantity or cut size');
  list(s.mask,3,7,'Block size');
  const n=s.mask.length,u=s.size;
  for(const row of s.mask)req(typeof row==='string'&&row.length===n&&/^[ABC]+$/.test(row),'Pattern row');
  shape(packet.block,'finished raw');
  const finished=n*(u-25400);
  req(packet.block.finished===finished&&packet.block.raw===finished+25400,'Seam allowance');
  list(s.stock,0,96,'Stock');
  const ids=new Map(),cap={A:0,B:0,C:0},demand={A:0,B:0,C:0};
  for(const a of s.mask.join(''))demand[a]++;
  for(const f of s.stock) {
    shape(f,'id role w h ink');
    req(typeof f.id==='string'&&/^F[1-9]\d?$/.test(f.id)&&Number(f.id.slice(1))<=96&&!ids.has(f.id),'Fabric ID');
    req(['A','B','C'].includes(f.role)&&num(f.ink,8,0)&&num(f.w,8128000)&&num(f.h,8128000),'Fabric bounds');
    ids.set(f.id,f);
    cap[f.role]+=Math.trunc(f.w/u)*Math.trunc(f.h/u);
  }
  const feasible=k=>Object.keys(cap).every(r=>k*demand[r]<=cap[r]);
  const k=packet.count;
  req(num(k,s.goal,0)&&feasible(k)&&(k===s.goal||!feasible(k+1)),'Incomplete yield');
  req(!s.locked||k>0,'No kit to lock');
  list(packet.sheets,ids.size,ids.size,'Sheet count');
  list(packet.bags,k,k,'Bag count');
  const seen=new Set(), active=new Set(), slots=Array(k*n*n).fill(null);
  let material=0,unused=0,pieces=0;
  for(const sheet of packet.sheets){
    shape(sheet,'id offcuts cuts');
    const f=ids.get(sheet.id);
    req(f&&!seen.has(sheet.id),'Missing or repeated sheet');
    seen.add(f.id);
    material+=f.w*f.h;
    list(sheet.cuts,0,k*n*n-pieces,'Cut count');
    list(sheet.offcuts,0,3,'Offcut count');
    const boxes=[];
    let area=0;
    function add(x,y,w,h) {
      req(num(x,f.w,0)&&num(y,f.h,0)&&num(w,f.w)&&num(h,f.h)&&x+w<=f.w&&y+h<=f.h,'Bounds '+f.id);
      for(const q of boxes) req(x+w<=q.x||x>=q.x+q.w||y+h<=q.y||y>=q.y+q.h,'Overlap '+f.id);
      boxes.push({x,y,w,h});area+=w*h;
    }
    for(const c of sheet.cuts){
      shape(c,'x y bag slot');
      req(num(c.bag,k)&&num(c.slot,n*n),'Bag or slot on '+f.id);
      req(f.role===s.mask[Math.trunc((c.slot-1)/n)][(c.slot-1)%n],'Wrong print role '+f.id);
      const key=(c.bag-1)*n*n+c.slot-1;
      req(slots[key]===null,'Repeated slot in bag '+c.bag);
      slots[key]=f.id;
      active.add(f.id);
      add(c.x,c.y,u,u);
      pieces++;
    }
    for(const r of sheet.offcuts) {
      shape(r,'x y w h');
      add(r.x,r.y,r.w,r.h);
      unused+=r.w*r.h;
    }
    req(area===f.w*f.h,'Unaccounted fabric on '+f.id);
  }
  req(pieces===slots.length&&unused+pieces*u*u===material,'Material balance');
  list(s.cut,0,active.size,'Cut progress');
  list(s.packed,0,k,'Packing progress');
  known(s.cut,id=>s.locked&&active.has(id),'Progress on unplanned sheet');
  known(s.packed,no=>s.locked&&num(no,k),'Progress on unplanned bag');
  for(let i=0;i<k;i++){
    const b=packet.bags[i];
    shape(b,'no from');
    list(b.from,n*n,n*n,'Kit length');
    req(b.no===i+1,'Bag sequence');
    for(let j=0;j<n*n;j++){
      req(b.from[j]===slots[i*n*n+j],'Source mismatch in bag '+b.no);
      req(!s.packed.includes(b.no)||s.cut.includes(b.from[j]),'Packed before cutting');
    }
  }
  // The short printed mark is for cross-checking labels, never for authentication.
  const records=Array.from(ids.values()).sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
  let a=31,b=7;
  for(const c of [s.goal,s.size,s.mask.join('/'),...records.map(f=>[f.id,f.role,f.ink,f.w,f.h].join(','))].join('|')){
    a=(a*37+c.charCodeAt())%46649;
    b=(b*41+a)%46633;
  }
  req(packet.batch===[a,b].map(x=>x.toString(36).padStart(3,'0')).join('-').toUpperCase(),'Batch mark');
  return {valid:true,batch:packet.batch,kits:k,packed:s.packed.length,pieces,sheets:seen.size,areaTicks2:material,unusedTicks2:unused};
}

/**
 * Offcut receipts use the same integer lattice as the JSON packet.
 * parseRemnants checks the CSV on its own. compareRemnants additionally
 * reconciles each label with a verified parent packet. No planner is loaded.
 */
export const remnantHeader='group,original,part,id,role,left_cm,top_cm,width_cm,height_cm,print';
const sourceKey=r=>r.from+'.'+r.part;
const labelKey=r=>r.group+'.'+r.id;
const checkID=s=>/^F[1-9]\d?$/.test(s)&&Number(s.slice(1))<=96;
const traceMax=8128000;  // 160 in, in half-micrometre ticks
function conflict(reason,line=0,values={}){
  const code=line?'csvLine':'csv';
  const err=new Error(code+(line?' '+line:'')+' '+reason);
  Object.assign(err,{code,detail:line?String(line):'',reason,line},values);
  throw err;
}
function measureCm(text,line,zeroAllowed,field){
  // Decimal centimetres only. 0.00005 cm is the smallest representable step.
  if(!/^(?:\d{1,3}(?:\.\d{1,5})?|\.\d{1,5})$/.test(text))conflict('measure',line,{field});
  const [whole,decimal='']=text.split('.');
  const ticks=(Number(whole)*100000+Number(decimal.padEnd(5,'0')))/5;
  if(!Number.isSafeInteger(ticks)||ticks>traceMax||(!zeroAllowed&&!ticks))conflict('measure',line,{field});
  return ticks;
}
function crossing(p,q){
  const x=Math.max(p.x,q.x),y=Math.max(p.y,q.y);
  const w=Math.min(p.x+p.w,q.x+q.w)-x,h=Math.min(p.y+p.h,q.y+q.h)-y;
  return w>0&&h>0?{x,y,w,h}:null;
}
export function parseRemnants(text){
  if(typeof text!=='string'||text.length>32000)conflict('size');
  const lines=text.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
  if(lines.shift().toLowerCase().replace(/\s/g,'')!==remnantHeader)conflict('header');
  if(lines.length>288)conflict('many');
  const all=[],byParent=new Map(),byLabel=new Map(),groups=new Set();
  for(const [i,lineText] of lines.entries()){
    const line=i+2;
    const fields=lineText.split(',').map(s=>s.trim());
    const [group,from,part,id,role,left,top,width,height,ink]=fields;
    if(fields.length!==10||!/^[1-3]$/.test(group)||!checkID(from)||!/^[1-3]$/.test(part)||
       !checkID(id)||!/^[ABC]$/.test(role)||!/^[1-9]$/.test(ink))conflict('format',line);
    const row={line,group:Number(group),from,part:Number(part),id,role,
      x:measureCm(left,line,true,'x'),y:measureCm(top,line,true,'y'),
      w:measureCm(width,line,false,'w'),h:measureCm(height,line,false,'h'),ink:Number(ink)-1};
    if(row.x+row.w>traceMax||row.y+row.h>traceMax)conflict('edge',line,{row});
    const siblings=byParent.get(from)||[];
    // Check the entire fabric before dividing the file into stock groups.
    for(const prior of siblings){
      const context={row,prior};
      if(prior.part===row.part)conflict('source',line,context);
      if(prior.role!==row.role||prior.ink!==row.ink)conflict('print',line,context);
      const intersection=crossing(prior,row);
      if(intersection)conflict('overlap',line,{...context,intersection});
    }
    const duplicate=byLabel.get(labelKey(row));
    if(duplicate)conflict('destination',line,{row,prior:duplicate});
    siblings.push(row);byParent.set(from,siblings);
    byLabel.set(labelKey(row),row);groups.add(row.group);
    all.push(row);
  }
  if(groups.size&&groups.size!==Math.max(...groups))conflict('groups');
  return all;
}
function listed(packet){
  const list=[], rows=new Map(packet.sheets.map(a=>[a.id,a]));
  // G1 F1 through G3 F96 are fixed in numeric fabric order, then array order.
  for(const f of [...packet.worksheet.stock].sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)))){
    const sheet=rows.get(f.id);
    sheet.offcuts.forEach((r,i)=>list.push({
      from:f.id,part:i+1,group:Math.trunc(list.length/96)+1,id:'F'+(list.length%96+1),
      role:f.role,ink:f.ink,x:r.x,y:r.y,w:r.w,h:r.h,whole:sheet.cuts.length===0&&sheet.offcuts.length===1
    }));
  }
  return list;
}
export function compareRemnants(packet,csv){
  const source=verify(packet);
  const rows=parseRemnants(csv), expected=listed(packet);
  const targets=new Map(expected.map(item=>[sourceKey(item),item]));
  const actual=new Map();
  for(const row of rows){
    const wanted=targets.get(sourceKey(row));
    if(!wanted)conflict('extra',row.line,{row});
    for(const field of ['group','id','role','ink','x','y','w','h']){
      if(row[field]!==wanted[field])conflict('mismatch',row.line,{row,wanted,field});
    }
    actual.set(sourceKey(row),row.line);
  }
  for(const wanted of expected)if(!actual.has(sourceKey(wanted)))conflict('missing',0,{wanted});
  const records=expected.map(w=>({...w,line:actual.get(sourceKey(w))}));
  const areaTicks2=records.reduce((sum,r)=>sum+r.w*r.h,0);
  if(areaTicks2!==source.unusedTicks2)conflict('balance');
  const finished=packet.worksheet.locked&&source.kits>0&&source.kits===source.packed;
  return {batch:source.batch,records,areaTicks2,groups:Math.ceil(records.length/96),finished};
}
