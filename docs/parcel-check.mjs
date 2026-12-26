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
