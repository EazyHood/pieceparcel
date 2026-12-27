import { measurement, inspect, explore, locate, preview, guard, wrapRefusal as refuse,
  fields as f, text, int, choose, schema } from './network/facts.js';
import { tr as t, errorLabel } from './loom/ui.js';

const edit=['goal','size','pattern','remove','add'];
const changeFields={...f,change:choose('Change exactly one field or one remnant.',edit)};
const speak=(en,es)=>refuse(t(en,es));
const stale=()=>refuse(errorLabel({code:'stale'}));
let activeDesk;
export function attachDesk(desk){activeDesk=desk;}
export function registerActions(actions){
  const desk=activeDesk;
  workshopActions(desk).forEach(a=>{
    if(!desk||a.effect!=='read'||a.name==='preview')return actions.register(a);
    actions.register({...a,execute:(...args)=>{
      if(!desk.current())return stale();
      const value=a.execute(...args);
      if(desk.current())desk.reads.push(value);
      return value;
    }});
  });
}

export function workshopActions(desk){
  if(!desk)return [measurement];
  const {b,v}=desk;
  return [measurement,{
    name:'inspect',effect:'read',
    description:'Read the current worksheet, bottlenecks, geometry, cutting and packing status, site limits or instructions. Includes the public Selvedge link. Does not mark physical work.',
    inputSchema:schema({topic:choose('Information needed.',['status','progress','seam','sew','guide','limits'])}),
    execute:a=>guard(()=>inspect(b.sheet,v.u,a.topic))
  },{
    name:'explore',effect:'read',
    description:'Explain shortages, same-size repairs and what fabric to bring. For a what-if include change and its field, e.g. remove + fabric, goal + goal, size + cut, pattern + pattern, add + role + width + height. A simulation may also include goal for that trial size or pattern. For a finished block, use finished with optional goal and omit change. Simulates a fresh batch even if locked. No save.',
    inputSchema:schema({...changeFields,finished:text('Finished side after joining, include in or cm.'),topic:choose('Goal of the comparison.',['why','fixes','bring'])}),
    execute:a=>guard(()=>explore(b.sheet,v.u,a))
  },{
    name:'locate',effect:'read',
    description:'Trace a square from a bag slot to the cutting coordinates, read the bag contents, find the yield and cutting instructions for one remnant, or list leftovers. For offcuts, F3 R2 is fabric F3 with part 2. G1 F2 is group 1 with destination fabric F2. Omit the group for a current fabric. Use topic fabric with fabric and cut for a new cut size. No physical check-off.',
    inputSchema:schema({topic:choose('Trace one kind of item.',['square','bag','fabric','cut','offcuts']),
      fabric:text('Current F code, or destination F code with group for offcuts.',3),
      group:int('Offcut destination group only. Omit part.',3),part:int('Offcut part of the current fabric only. Omit group.',3),
      cut:f.cut,bag:int('One-based bag number. Defaults to 1.',24),slot:text('One grid cell such as C3. Letter is row.',2)},['topic']),
    execute:a=>guard(()=>locate(b.sheet,v.u,a))
  },{
    name:'preview',effect:'read',
    description:'Check one proposed edit. Use goal + goal, size + cut, pattern + pattern, add + width + height + role, remove + fabric, or wheel + the number supplied by Selvedge this turn. Returns an exact preview reference. Never saves.',
    inputSchema:schema({...changeFields,change:choose('One edit requested by the visitor.',[...edit,'wheel']),
      wheel:int('Only an approved and verified Selvedge wheel from this turn.',6)},['change']),
    execute:a=>desk.stage(a)
  },{
    name:'apply',effect:'irreversible',
    description:'Save the exact edit from website_preview to the current worksheet only after browser confirmation. The reference must be from this same turn. Never use for advice, physical progress, or a retry.',
    inputSchema:schema({reference:text('Copy the exact reference returned by website_preview.',56)},['reference']),
    execute:(args,context)=>desk.apply(args,context)
  }];
}

// A preview belongs to one turn, exact revision, unit and worksheet. Its opaque
// ID is useless without a separate single-use permit held only by the page.
export class Desk{
  constructor({b,v,review,origin,hasDraft=()=>false}) {
    this.b=b;this.v=v;this.review=review;this.origin=origin;this.hasDraft=hasDraft;
    this.end();
  }
  begin(){
    this.end();
    this.live=true;this.version=this.b.version;this.unit=this.v.u;
    this.writing=false;this.reads=[];
    this.commitVersion=null;this.receipt=null;this.reason='';this.seen=false;
  }
  end(){
    this.live=false;
    this.permit=null;this.wheel=null;this.drafts=new Map();
  }
  current(){return this.live&&this.b.version===this.version&&this.unit===this.v.u&&!this.hasDraft();}
  stage(args){
    if(!this.current())return stale();
    if(this.seen||this.drafts.size>=8)return speak('Start a fresh request for another edit.','Haz una solicitud nueva para editar.');
    return guard(()=>{
      const {op,comparison,ok,reason}=preview(this.b,this.v.u,args,this.wheel);
      if(!op)return {ok,reason};
      const reference='p-'+crypto.randomUUID();
      const data={reference,version:this.version,op,comparison};
      this.drafts.set(reference,structuredClone(data));
      return {...comparison,reference,preview:true};
    });
  }
  async confirm(items){
    this.permit=null;
    if(items.length!==1||this.seen||!this.current()){
      this.reason=errorLabel({code:'stale'});return false;
    }
    const [{action,origin,effect,arguments:args}]=items;
    const data=this.drafts.get(args?.reference);
    if(!data||Object.keys(args).length!==1||action!=='apply'||origin!==this.origin||effect!=='irreversible'){
      this.reason=t('No matching preview. Nothing saved.','Falta una vista previa coincidente. No se guardó nada.');return false;
    }
    this.seen=true;
    const yes=await this.review({
      ...structuredClone(data),target:origin,args:{...args,operation:data.op},
      headline:t('Save this change?','¿Guardar el cambio?'),
      details:data.comparison.fact,yes:t('Save this change','Guardar el cambio')
    });
    if(!this.current()||!this.drafts.has(data.reference)){
      this.reason=errorLabel({code:'stale'});return false;
    }
    if(!yes){this.reason=t('You declined. Nothing changed.','Rechazaste el cambio. La mesa sigue igual.');return false;}
    this.permit=data;
    return true;
  }
  async apply({reference},{signal}={}){
    const data=this.permit;
    this.permit=null;
    if(!data||data.reference!==reference||!this.current()||signal?.aborted)return stale();
    try{
      this.writing=true;
      const {report,version}=await this.b.commit(data.op,data.version);
      this.commitVersion=version;
      this.receipt={ok:true,saved:true,fact:t('Saved. ','Guardado. ')+data.comparison.fact,
        batch:report.batch??this.b.plan.code,complete:report.kits,target:data.comparison.target,
        storage:this.b.saved?'browser':'tab'};
      return {...this.receipt};
    }catch(e){
      if(e.code){this.reason=errorLabel(e);return refuse(this.reason);}
      throw e;
    }finally{this.writing=false;}
  }
}
