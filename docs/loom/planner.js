import { MAX_EDGE, MAX_STOCK, MAX_GOAL, MIN_CUT, SEAM, STEP, CM, INCH, cutValue, integer, finishedSide, fail } from './units.js';
import { ROLES, DESIGNS, designId, ids, checkMask, checkInput, metrics, nextId } from './patterns.js';
const area = r=>r.w*r.h;
const byNumber = (a,b)=>+a.id.slice(1)- +b.id.slice(1);
const sorted = items=>items.slice().sort(byNumber);
const sum = ns=>ns.reduce((a,b)=>a+b,0);

// Human-readable reconciliation mark. Never relied on as proof or authorization.
export function mark(s) {
  const body=[s.goal,s.size,s.mask.join('/'),...sorted(s.stock).map(f=>[f.id,f.role,f.ink,f.w,f.h].join(','))].join('|');
  let a=31,b=7;
  for(const ch of body){ a=(a*37+ch.charCodeAt(0))%46649; b=(b*41+a)%46633; }
  return [a,b].map(i=>i.toString(36).toUpperCase().padStart(3,'0')).join('-');
}
// Each variant fills a rectangular prefix and at most one short strip.
// The remaining area is partitioned into at most three disjoint rectangles.
// Transposition changes the order of strips, never the print orientation.
function variant(f, n, u, transposed, sideFirst) {
  const [W,H]=transposed?[f.h,f.w]:[f.w,f.h];
  const span=Math.min(n,Math.floor(W/u));
  const full=Math.floor(n/span), tail=n%span;
  const w=span*u,y=full*u,end=y+(tail?u:0);
  const scraps=[];
  const keep=(x,y,w,h)=>{
    if(w && h) scraps.push(transposed?{x:y,y:x,w:h,h:w}:{x,y,w,h});
  };
  if (sideFirst) {
    keep(w,0,W-w,H);
    if(tail) keep(tail*u,y,w-tail*u,u);
    keep(0,end,w,H-end);
  } else {
    keep(w,0,W-w,y);
    if(tail) keep(tail*u,y,W-tail*u,u);
    keep(0,end,W,H-end);
  }
  const score=scraps.map(area).sort((a,b)=>b-a);
  return {span,full,tail,transposed,sideFirst,scraps,score};
}
function pathFor(f,n,u) {
  const vs=[variant(f,n,u,false,false),variant(f,n,u,false,true),variant(f,n,u,true,false),variant(f,n,u,true,true)];
  vs.sort((a,b)=>(b.score[0]||0)-(a.score[0]||0)||a.score.length-b.score.length||
    (a.full+Number(!!a.tail))-(b.full+Number(!!b.tail))||(b.score[1]||0)-(a.score[1]||0));
  const { score, ...chosen }=vs[0];
  return chosen;
}
// A minimal number of stock pieces is necessary and sufficient. Consume the
// largest yields until the last piece, then use the smallest that covers the rest.
function allocate(stock,need,u) {
  const qty={};
  for(const f of stock) qty[f.id]=0;
  for(const r of ROLES) {
    let left=need[r];
    const rows=stock.filter(f=>f.role===r).map(f=>({...f,cap:Math.floor(f.w/u)*Math.floor(f.h/u)}))
      .filter(f=>f.cap).sort((a,b)=>b.cap-a.cap||area(a)-area(b)||byNumber(a,b));
    while (left>0) {
      if(!rows.length) fail('capacity');
      const f=rows[0].cap>=left?rows.filter(v=>v.cap>=left).sort((a,b)=>a.cap-b.cap||area(a)-area(b)||byNumber(a,b))[0]:rows[0];
      qty[f.id]=Math.min(left,f.cap);
      left-=qty[f.id];
      if(left) rows.shift();
    }
  }
  return qty;
}
export function plan(s) {
  checkInput(s);
  const info=metrics(s), u=s.size, N=s.mask.length, count=info.count;
  const need=Object.fromEntries(ROLES.map(r=>[r,count*info.per[r]]));
  const qty=allocate(s.stock,need,u);
  const stock=sorted(s.stock);
  const sheets=stock.map(f=>{
    const n=qty[f.id], cols=Math.floor(f.w/u),rows=Math.floor(f.h/u);
    const path=n?pathFor(f,n,u):{span:0,full:0,tail:0,transposed:false,sideFirst:false,scraps:[{x:0,y:0,w:f.w,h:f.h}]};
    const cells=[];
    for(let k=0;k<n;k++){
      const major=Math.floor(k/path.span),minor=k%path.span;
      const x=path.transposed?major:minor,y=path.transposed?minor:major;
      cells.push({id:f.id,role:f.role,ink:f.ink,x:x*u,y:y*u});
    }
    return {...f,cols,rows,capacity:cols*rows,take:n,path,cells};
  });
  const pools=Object.fromEntries(ROLES.map(r=>[r,sheets.filter(f=>f.role===r).flatMap(f=>f.cells)]));
  const cursor={A:0,B:0,C:0};
  const bags=Array.from({length:count},(_,i)=>{
    const pieces=[],sources={};
    for (const [place,r] of Array.from(s.mask.join('')).entries()) {
      const cell=pools[r][cursor[r]++];
      cell.bag=i+1; cell.place=place;
      pieces.push(cell);
      sources[cell.id]=(sources[cell.id]||0)+1;
    }
    const ready=Object.keys(sources).every(id=>s.cut.includes(id));
    return {no:i+1,pieces,sources,ready,packed:s.packed.includes(i+1)};
  });
  const active=sheets.filter(f=>f.take>0);
  if ((!s.locked&&(s.cut.length||s.packed.length))||(s.locked&&!count)||
      new Set(s.cut).size!==s.cut.length||s.cut.some(id=>!active.some(f=>f.id===id))||
      new Set(s.packed).size!==s.packed.length||s.packed.some(no=>!bags.some(b=>b.no===no&&b.ready))) fail('progress');
  const offcuts=sheets.flatMap(f=>f.path.scraps.map((box,i)=>({...box,from:f.id,role:f.role,ink:f.ink,part:i+1,uncut:f.take===0})));
  const total=sum(stock.map(area)),used=count*N*N*u*u,remaining=sum(offcuts.map(area));
  if (total!==used+remaining) fail('partition');
  return {...info,code:mark(s),id:designId(s.mask),N,sheets,active,bags,offcuts,need,
    size:u,goal:s.goal,total,used,remaining,finished:finishedSide(N,u),untrimmed:finishedSide(N,u)+2*SEAM,
    cutCount:sum(active.filter(f=>s.cut.includes(f.id)).map(f=>f.take)),
    pieces:count*N*N,done:s.locked&&s.packed.length===count};
}

// Largest size in a sewing convention that supplies the whole target.
// The predicate is monotone. This is not an area-based estimate.
export function largestFit(s,unit='in') {
  const step=unit==='cm'?CM/10:STEP;
  const lo=Math.ceil(MIN_CUT/step), hi=Math.floor((s.size-1)/step);
  let a=lo,b=hi;
  while(a<=b){
    const m=Math.floor((a+b)/2);
    if(metrics(s,m*step).count>=s.goal)a=m+1;
    else b=m-1;
  }
  return b>=lo?b*step:null;
}
function strips(n, u, role) {
  const cap=Math.floor(MAX_EDGE/u), parts=[];
  while(n>0) {
    const k=Math.min(n,cap);
    parts.push({w:k*u,h:u,role,pieces:k});
    n-=k;
  }
  return parts;
}
export function options(s,unit='in') {
  checkInput(s);
  const info=metrics(s), n=s.mask.length;
  const patterns=ids.filter(key=>DESIGNS[key].length===n && key!==designId(s.mask)).map(key=>{
    const mask=DESIGNS[key], m=metrics(s,s.size,mask);
    const diff=Array.from(s.mask.join('')).filter((c,k)=>mask.join('')[k]!==c).length;
    return {key,count:m.count,diff,mask};
  }).filter(p=>p.count>info.count).sort((a,b)=>b.count-a.count||a.diff-b.diff);
  const size=info.count<s.goal?largestFit(s,unit):null;
  const request=ROLES.flatMap(r=>strips(info.shortage[r],s.size,r));
  return {patterns,size,finished:size?finishedSide(n,size):null,
    strips:request,extraSlots:Math.max(0,request.length+s.stock.length-MAX_STOCK)};
}

export function change(s,op) {
  const p=plan(s), next=structuredClone(s);
  const editable=['dimensions','goal','size','mask','design','saveFabric','remove','replaceStock'];
  if (s.locked && editable.includes(op.type)) fail('locked');
  if (editable.includes(op.type)) next.sample=false;
  switch(op.type) {
    case 'dimensions':
      next.goal=integer(op.goal,1,MAX_GOAL,'goal');
      next.size=cutValue(op.size);break;
    case 'goal': next.goal=integer(op.value,1,MAX_GOAL,'goal');break;
    case 'size': next.size=cutValue(op.value);break;
    case 'mask': next.mask=checkMask([ ...op.value ]);break;
    case 'design':
      if(!ids.includes(op.value))fail('mask');
      next.mask=[...DESIGNS[op.value]];break;
    case 'saveFabric': {
      const f=op.value, index=s.stock.findIndex(v=>v.id===op.id);
      if(op.id&&index<0) fail('missing');
      const id=op.id||nextId(s.stock);
      const out={id,role:f.role,w:f.w,h:f.h,ink:f.ink};
      if(index<0) next.stock.push(out);
      else next.stock[index]=out;
      break;
    }
    case 'replaceStock': next.stock=structuredClone(op.value);break;
    case 'remove':
      if(!s.stock.some(f=>f.id===op.id)) fail('missing');
      next.stock=next.stock.filter(f=>f.id!==op.id);break;
    case 'lock':
      if(s.locked||!p.count) fail('lock');
      next.locked=true;break;
    case 'unlock':
      if(!s.locked||s.cut.length||s.packed.length) fail('unlock');
      next.locked=false;break;
    case 'cut': {
      if(!s.locked||!p.active.some(f=>f.id===op.id)||typeof op.value!=='boolean') fail('progress');
      if(!op.value&&p.bags.some(b=>b.packed&&b.sources[op.id])) fail('unpack');
      next.cut=next.cut.filter(id=>id!==op.id);
      if(op.value) next.cut.push(op.id);break;
    }
    case 'pack': {
      if(!s.locked||!p.bags.some(b=>b.no===op.no&&b.ready)||typeof op.value!=='boolean') fail('ready');
      next.packed=next.packed.filter(k=>k!==op.no);
      if(op.value) next.packed.push(op.no);break;
    }
    default: fail('operation');
  }
  plan(next);
  return next;
}
// The order is also used for fabric labels on the paper sheets and CSV.
export const destination=i=>({group:1+Math.floor(i/MAX_STOCK),id:'F'+(i%MAX_STOCK+1)});
export function offcutGroups(p) {
  const groups=[];
  for(const [i,r] of p.offcuts.entries()){
    const {id,group}=destination(i);
    (groups[group-1]??=[]).push({id,role:r.role,ink:r.ink,w:r.w,h:r.h});
  }
  return groups;
}
export function reuse(s,group) {
  const p=plan(s);
  if(!p.done) fail('finish');
  const groups=offcutGroups(p);
  if(group==null&&groups.length>1)fail('divide');
  const stock=groups.length?groups[integer(group??1,1,groups.length,'divide')-1]:[];
  return {...s,sample:false,stock,locked:false,cut:[],packed:[]};
}
