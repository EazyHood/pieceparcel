import { INCH, fail, integer, MAX_STOCK, MAX_EDGE, MAX_GOAL, cutValue } from './units.js';

export const ROLES = ['A','B','C'];
export const INKS = [
  ['#125663','#5a9695','Tide','Marea'], ['#dd551e','#ffc756','Paprika','Pimentón'],
  ['#f4e5be','#ba9573','Oat','Avena'], ['#453777','#a2a0d5','Iris','Lirio'],
  ['#84984c','#dfeea0','Fern','Helecho'], ['#bf3e4c','#ffc1a3','Berry','Mora'],
  ['#365d9d','#b6c6f3','Cobalt','Cobalto'], ['#f7bf36','#fff2c0','Honey','Miel'],
  ['#e9a9a8','#a84740','Guava','Guayaba']
];
export const DESIGNS = {
  bloom: ['CCACC','CABAC','ABBBA','CABAC','CCACC'],
  halo: ['CCACC','CABAC','ABABA','CABAC','CCACC'],
  spool: ['AAAAA','CAAAC','CCBCC','CAAAC','AAAAA'],
  river: ['ACBCA','CABAC','BCAAB','ABCBA','CABCA'],
  steps: ['ABCC','CABC','CCAB','BCCA'],
  window: ['ACA','CBC','ACA']
};
export const ids = Object.keys(DESIGNS);
export const VER = 'pieceparcel/1';
export const designId = mask => ids.find(k=>DESIGNS[k].join('')===mask.join('')) || 'custom';
export const use = mask => Object.fromEntries(ROLES.map(role=>[role,mask.join('').split(role).length-1]));
export function plain(o,keys,code='format') {
  if (!o || typeof o!=='object' || Array.isArray(o) || Object.getPrototypeOf(o)!==Object.prototype
      || Object.keys(o).length!==keys.length || !keys.every(k=>Object.hasOwn(o,k))) fail(code);
  return o;
}
export function checkMask(rows) {
  if (!Array.isArray(rows) || rows.length<3 || rows.length>7) fail('mask');
  for (const r of rows) if (typeof r!=='string'|| r.length!==rows.length || /[^ABC]/.test(r)) fail('mask');
  return rows;
}
export function checkStock(items) {
  if (!Array.isArray(items) || items.length>MAX_STOCK) fail('stock');
  const seen=new Set();
  for (const f of items) {
    plain(f,['id','role','w','h','ink'],'fabric');
    if (typeof f.id!=='string'|| !/^F[1-9]\d?$/.test(f.id)||+f.id.slice(1)>MAX_STOCK||seen.has(f.id)) fail('id');
    seen.add(f.id);
    if (!ROLES.includes(f.role)) fail('role');
    integer(f.w,1,MAX_EDGE,'edge');
    integer(f.h,1,MAX_EDGE,'edge');
    integer(f.ink,0,INKS.length-1,'ink');
  }
  return items;
}
export function checkInput(s) {
  plain(s,['version','sample','goal','size','mask','stock','locked','cut','packed']);
  if (s.version!==VER || typeof s.sample!=='boolean' || typeof s.locked!=='boolean') fail('format');
  integer(s.goal,1,MAX_GOAL,'goal');
  cutValue(s.size);
  checkMask(s.mask);
  checkStock(s.stock);
  if (!Array.isArray(s.cut)||s.cut.length>s.stock.length||!Array.isArray(s.packed)||s.packed.length>s.goal) fail('progress');
  return s;
}
export function sample() {
  return {
    version: VER, sample:true, goal:5, size:3.5*INCH, mask:[...DESIGNS.bloom],
    stock:[['A',21,14,0],['A',24.5,10.5,0],['B',27,10.5,1],['B',15,3.25,1],['C',28,29,2]]
      .map(([role,w,h,ink],i)=>({id:'F'+(i+1),role,w:w*INCH,h:h*INCH,ink})),
    locked:false,cut:[],packed:[]
  };
}
export const empty = () => ({...sample(),sample:false,stock:[]});
export function nextId(items) {
  for(let i=1;i<=MAX_STOCK;i++) if(!items.some(s=>s.id==='F'+i)) return 'F'+i;
  fail('stock');
}
export function metrics(s, size=s.size, mask=s.mask) {
  const per = use(mask), available={A:0,B:0,C:0}, shortage={},surplus={};
  let capacity=Infinity;
  for (const f of s.stock) available[f.role]+=Math.floor(f.w/size)*Math.floor(f.h/size);
  for (const r of ROLES) {
    if (per[r]) capacity=Math.min(capacity,Math.floor(available[r]/per[r]));
    shortage[r]=Math.max(0,s.goal*per[r]-available[r]);
  }
  const count=Math.min(s.goal,capacity);
  for (const r of ROLES) surplus[r]=available[r]-count*per[r];
  return {per,available,shortage,surplus,capacity,count};
}
