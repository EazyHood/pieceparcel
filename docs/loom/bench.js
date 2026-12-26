import { sample, empty, checkInput } from './patterns.js';
import { plan, change, reuse } from './planner.js';
import { packet } from './files.js';
import { verify } from '../parcel-check.mjs';
import { fail } from './units.js';

export const KEY='pieceparcel.worksheet.v1';
const stamp = () => 'v'+globalThis.crypto.randomUUID();
const copy = x=>structuredClone(x);
export function readSheet(input) {
  const report=verify(input);
  const s=input.worksheet;
  checkInput(s);
  // Accept only our canonical cutting path for a partially completed job.
  // The portable verifier can also check other non-overlapping layouts.
  const canonical=packet(s);
  const same=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&
    Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&
    Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
  if(!same(input,canonical)) fail('different');
  return {report,sheet:copy(s)};
}
// Compare the actual recipe. A printed code is a convenience, not identity.
export function compareProgress(local,incoming) {
  const recipe=s=>JSON.stringify([s.goal,s.size,s.mask,
    s.stock.map(({id,w,h,role,ink})=>[id,w,h,role,ink]).sort((a,b)=>+a[0].slice(1)- +b[0].slice(1))]);
  const same=recipe(local)===recipe(incoming);
  const diff=(a,b)=>a.filter(k=>!same||!b.includes(k));
  const backCuts=diff(local.cut,incoming.cut),backBags=diff(local.packed,incoming.packed);
  const newCuts=diff(incoming.cut,local.cut),newBags=diff(incoming.packed,local.packed);
  const loss=!!(backCuts.length||backBags.length||(local.locked&&!incoming.locked));
  return {same,backCuts,backBags,newCuts,newBags,loss,canCombine:same&&local.locked&&incoming.locked&&loss&&!!(newCuts.length||newBags.length)};
}
export class Bench {
  constructor(storage=null,locks=null,listen=()=>{}) {
    this.storage=storage;this.locks=locks;this.listeners=new Set();
    this.problem='';this.undoStack=[];this.redoStack=[];
    this.set(sample(),'v-sample');
    this.saved=false;
    if(storage) {
      try {this.reload();}
      catch {this.problem='damaged';}
    }
    listen(e=>{
      if(!this.storage||(e.key!==KEY&&e.key!==null)||this.problem)return;
      try {
        if(this.reload()){
          this.undoStack=[];this.redoStack=[];
          this.notify('other');
        }
      }catch{this.problem='damaged';this.notify('damaged');}
    });
  }
  set(s,version){
    this.plan=plan(s); this.sheet=copy(s); this.version=version;
  }
  parse(raw) {
    if(raw===null)return {version:'v-sample',s:sample()};
    if(typeof raw!=='string'||raw.length>40000)fail('damaged');
    const obj=JSON.parse(raw);
    if(!/^v[0-9a-f-]{36}$/.test(obj.version))fail('damaged');
    plan(obj.s);
    return obj;
  }
  reload() {
    const {version,s}=this.parse(this.storage.getItem(KEY));
    if(version===this.version)return false;
    this.set(s,version);this.saved=version!=='v-sample';
    return true;
  }
  on(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn);}
  notify(reason){
    for(const fn of this.listeners){
      try{fn(reason);}catch{console.warn('A workbench view could not refresh.');}
    }
  }
  preview(op) {
    switch(op.type) {
      case 'blank':return empty();
      case 'sample':return sample();
      case 'load':{
        const incoming=readSheet(op.packet).sheet;
        const diff=compareProgress(this.sheet,incoming);
        if(op.combine===true){
          if(!diff.canCombine)fail('stale');
          const combined={...this.sheet,cut:[...this.sheet.cut,...diff.newCuts],packed:[...this.sheet.packed,...diff.newBags]};
          plan(combined);return copy(combined);
        }
        if(diff.loss&&op.allowLoss!==true)fail('regress');
        return incoming;
      }
      case 'reuse':return reuse(this.sheet,op.group);
      case 'undo':if(!this.undoStack.length) fail('history');return copy(this.undoStack.at(-1));
      case 'redo':if(!this.redoStack.length) fail('history');return copy(this.redoStack.at(-1));
      default:return change(this.sheet,op);
    }
  }
  persist(op,v) {
    if(this.problem)fail(this.problem);
    if(this.storage){
      let changed;
      try{changed=this.reload();}catch{this.problem='damaged';this.notify('damaged');fail('damaged');}
      if(changed){this.undoStack=[];this.redoStack=[];this.notify('other');}
    }
    if(v!==this.version) fail('stale');
    const next=this.preview(op), version=stamp();
    const report=verify(packet(next));
    if(this.storage){
      try {this.storage.setItem(KEY,JSON.stringify({version,s:next}));}
      catch{fail('storage');}
    }
    // Never let history jump over physical check-offs or a locked sheet.
    if(this.sheet.locked||next.locked||['load','sample','blank','reuse'].includes(op.type)){
      this.undoStack=[];this.redoStack=[];
    }else if(op.type==='undo'){
      this.undoStack.pop();this.redoStack.push(copy(this.sheet));
    }else{
      if(op.type==='redo')this.redoStack.pop();
      else this.redoStack=[];
      this.undoStack.push(copy(this.sheet));
      if(this.undoStack.length>24)this.undoStack.shift();
    }
    this.set(next,version);this.saved=!!this.storage;
    this.notify(op.type);
    return {version,report};
  }
  commit(op,v=this.version) {
    const safe=copy(op), write=()=>this.persist(safe,v);
    if(this.storage&&this.locks)return this.locks.request(KEY,write);
    return Promise.resolve().then(write);
  }
  useMemory() {
    this.storage=null;this.problem='';this.saved=false;this.version=stamp();this.notify('memory');
  }
}
export function browserBench(){
  let storage=null;
  try{storage=window.localStorage;}catch{ /* Tab only. */ }
  return new Bench(storage,navigator.locks,fn=>window.addEventListener('storage',fn));
}
