// Page adapter over the original Agentic Web runtime. Delegation, calls,
// receipts, consent scheduling, remote resolution and budgets run there.
import { Engine } from '../runtime/engine.js';
import { TraceBus } from '../runtime/trace.js';
import { readOnlyWords } from './intent.js';
import { LocalRouter } from './local.js';
import { getRecipe, validateWheel, wheelNumber } from './rotation.js';
import { inspect, explore, preview } from './facts.js';
import { selvedgeIntent, guidance } from './selvedge.js';
import { Desk, attachDesk } from '../site-actions.js';
import { tr as t, esc, errorLabel } from '../loom/ui.js';

export const peerBase='https://raw.githubusercontent.com/EazyHood/pieceparcel/main/docs/selvedge';
export const peerUrl=peerBase+'/selvedge';
export const endpoints={
  openai:{name:'OpenAI',url:'https://api.openai.com/v1',model:'gpt-4.1-mini'},
  openrouter:{name:'OpenRouter',url:'https://openrouter.ai/api/v1',model:'openai/gpt-4.1-mini'},
  ollama:{name:'Ollama',url:'http://127.0.0.1:11434/v1',model:'qwen3:4b-instruct-2507-q4_K_M'}
};
const localHost=u=>['127.0.0.1','localhost','[::1]'].includes(new URL(u).hostname);
export function profileSettings(id,model,key,origin){
  if(id==='weft')return {id};
  const endpoint=Object.hasOwn(endpoints,id)&&endpoints[id];
  if(!endpoint||id==='ollama'&&!localHost(origin))throw Error('Invalid provider.');
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,120}$/.test(model)||/mock|:online$|^sk-/i.test(model))throw Error('Invalid model.');
  if(id!=='ollama'&&(!key||key==='demo'||!/^[A-Za-z0-9_=+.:/-]+$/.test(key)||key.length>512||key.length<8))throw Error('Invalid key.');
  // Accept only our supported API key forms. Never infer or change the destination from a key.
  if(id==='openai'&&(!key.startsWith('sk-')||/^sk-(?:or|ant)-/i.test(key)))throw Error('Key does not match provider.');
  if(id==='openrouter'&&!key.startsWith('sk-or-'))throw Error('Key does not match provider.');
  return {id,modelOverride:model,routerOverride:endpoint.url,byokKey:id==='ollama'?'ollama':key};
}
const validPeer=(base,m,entry)=>base===peerBase&&entry.name==='selvedge'&&entry.front_man==='wheel'&&
  entry.hocon==='./selvedge.network.json'&&!m.actions&&!m.coded_tools&&!m.mcp&&m.networks?.length===1;
const pass=({tools=[]})=>tools.length===2&&tools.every(a=>!a.toolbox&&!a.class&&!a.allow&&
  ((a.name==='wheel'&&a.tools?.length===1&&a.tools[0]==='orbit_writer')||
   (a.name==='orbit_writer'&&!a.tools?.length)));
export class TableNetwork extends Engine {
  constructor({originUrl,desk,profile,permit,model,trace=new TraceBus()}){
    super({originUrl,trace,...profile,sandboxWorkerUrl:new URL('../runtime/sandbox-worker.js',import.meta.url).href});
    this.desk=desk;
    this.local=profile.id==='weft'||profile.id==='ollama';
    this.profile=profile.id;this.target=profile.routerOverride;
    if(this.target&&this.target!==endpoints[this.profile]?.url)throw Error('Unknown endpoint.');
    this.modelData=model;
    this.context={desk};
    if(profile.id==='ollama')this.context.ollama={url:this.target,model:profile.modelOverride};
    this.onActionConfirm=items=>{
      const asked=this.context.selvedge;
      if(!asked&&this.context.readOnly)return false;
      if(asked){
        const op=desk.drafts.get(items[0]?.arguments?.reference)?.op;
        if(asked.mode!=='review'||desk.wheel?.number!==asked.number||op?.type!=='mask')return false;
      }
      return desk.confirm(items);
    };
    this.onConsent=async info=>{
      const n=wheelNumber(info.requestText);
      if(info.kind!=='network'||info.peerOrigin!==new URL(peerBase).host||!n||this.context.selvedge?.number!==n||!desk.current()||this.askedPeer){
        this.gate='denied';return 'decline';
      }
      this.askedPeer=true;
      const cached=this.registry.get(peerBase,'selvedge');
      const note=cached?t('The public recipe is already loaded for this session. It will run again with your current provider. No new files are needed from Selvedge.',
        'La receta pública ya está cargada en esta sesión. Se ejecutará otra vez con tu proveedor actual. Selvedge no tendrá que enviar más archivos.'):
        t('Load three public files from a second site. The host can see those requests. The recipe runs here with your current provider.',
          'Se leerán tres archivos públicos de otro sitio. Su servidor puede ver las solicitudes. La receta se ejecuta aquí con tu proveedor actual.');
      const allowed=await permit(null,cached?t('Use Selvedge again?','¿Volver a usar Selvedge?'):t('Ask Selvedge?','¿Consultar a Selvedge?'),
        `<p>${note}</p>
        <p><strong>${esc(new URL(peerBase).origin)}</strong></p>
        <p>${t('Only this request reaches the other network','La otra red solo recibe esta petición')}</p>
        <pre>${esc(info.requestText)}</pre>
        <p>${this.context.selvedge.mode==='view'?t('Preview only. Your worksheet is not sent to Selvedge. No save will be offered.','Solo una vista previa. Tu hoja no se envía a Selvedge. No se ofrecerá guardar.'):t('No worksheet, history, files or API key go to that site. Saving a pattern is a second decision.','No se comparten la hoja, el historial, los archivos ni la clave de API con ese sitio. Guardar el patrón requiere otra decisión.')}</p>
        <details><summary>${t('Exact network URL','URL exacta de la red')}</summary><pre>${esc(peerUrl)}</pre></details>`,t('Allow once','Permitir una vez'));
      this.gate=allowed&&desk.current()?'approved':'declined';
      if(this.gate!=='approved')return 'decline';
      this.permittedNumber=n;return 'allow';
    };
    this.lastSheet='';
    attachDesk(desk);
  }
  async _compile(base,m,entry,opts={}){
    if(!opts.isTop&&!validPeer(base,m,entry))throw Error('Unrecognized peer manifest.');
    const compiled=await super._compile(base,m,entry,opts);
    if(!opts.isTop){
      if(!pass(compiled.network.config))throw Error('Unexpected peer tools.');
      this.recipe=getRecipe(compiled.network.getAgentSpec('orbit_writer').instructions);
    }
    if(this.local){
      if(opts.isTop){
        const declared=m.llm_router?.browser_default;
        if(declared?.model_name!==this.modelData.version||declared?.base_url!=='browser://pieceparcel')throw Error('Unknown browser model.');
        if(!this.context.ollama)this.userRouter={baseUrl:declared.base_url,mock:false,publisherFunded:false};
      }
      compiled.llm=new LocalRouter({model:this.modelData,trace:this.trace,peer:!opts.isTop,context:this.context});
    }
    if(this.target&&this.userRouter.baseUrl!==this.target)throw Error('Unexpected router.');
    const chat=compiled.llm.chat.bind(compiled.llm);
    compiled.llm.chat=async options=>{
      const own=this.control.signal;
      const signal=options.signal?AbortSignal.any([own,options.signal]):own;
      signal.throwIfAborted();
      // A worksheet revision is also a disclosure boundary. Stop before another
      // model call, including a subagent handoff on the same conversation.
      const expired=()=>!this.desk.current()&&!this.desk.receipt;
      const plain=content=>({content,toolCalls:[]});
      if(this.desk.receipt)return plain(this.desk.receipt.fact);
      if(this.desk.reason)return plain(this.desk.reason);
      if(expired())return plain(errorLabel({code:'stale'}));
      if(this.context.selvedge?.mode==='view'&&this.desk.wheel)return plain(this.describeWheel());
      if(this.hasKey(options.messages))throw Error('Credential in message.');
      const result=await chat({...options,signal,onContentDelta:undefined});
      signal.throwIfAborted();
      if(this.desk.receipt)return plain(this.desk.receipt.fact);
      if(this.desk.reason)return plain(this.desk.reason);
      if(expired())return plain(errorLabel({code:'stale'}));
      // Suppress the whole reply, including tool calls, before the reference
      // runner appends it to history or passes arguments to another agent.
      if(this.hasKey(result))return plain(t('Provider response hidden.','Respuesta del proveedor oculta.'));
      return result;
    };
    return compiled;
  }
  async resolveRemote(ref,...args){
    if(ref!==peerUrl||this.gate!=='approved'||!this.permittedNumber)throw Error('Network blocked by workshop policy.');
    const n=this.permittedNumber;
    this.permittedNumber=null;
    const session=await super.resolveRemote(ref,...args);
    return {invoke:async(request,call)=>{
      if(wheelNumber(request.user_message?.text)!==n||Object.keys(request.sly_data||{}).length)throw Error('Request differs from consent.');
      const {result}=await session.invoke(request,call);
      const payload=validateWheel(result.text,this.recipe,n);
      // Only validated rows reach the parent. No instructions, markup or
      // actions from the second origin are passed into the top agent.
      this.desk.wheel={number:n,payload};
      return {result:{text:JSON.stringify(payload)},slyData:{}};
    }};
  }
  describeWheel(){
    const d=this.desk;
    const n=d.wheel.number;
    const title=t('Preview only. Wheel ','Solo vista previa. Molino ')+n+'. ';
    const end=t(' Worksheet unchanged.',' La hoja sigue igual.');
    try{
      const x=preview(d.b,d.unit,{change:'wheel',wheel:n},d.wheel);
      return title+(x.comparison?.fact||x.reason||'')+end;
    }catch{
      return title+t('Start an editable batch to calculate the kit count.','Abre un lote editable para calcular la cantidad de kits.')+end;
    }
  }
  hasKey(value){
    return !!this.byokKey&&this.byokKey.length>7&&JSON.stringify(value).includes(this.byokKey);
  }
  cancel(){
    if(this.running&&!this.desk.receipt&&!this.desk.writing){
      this.control.abort();
      this.desk.end();
      return true;
    }
    return false;
  }
  async ask(text){
    if(this.running)throw Error('Busy');
    if(this.hasKey(text))throw Error('Credential in message.');
    this.control=new AbortController();
    const scope=this.desk.b.version+'|'+this.desk.v.u;
    if(this.lastSheet!==scope){
      this.context.pending='';
      this.history=[];
    }
    this.lastSheet=scope;
    this.running=true;this.gate='';this.askedPeer=false;this.permittedNumber=null;
    this.context.turn=null;this.context.recommended=null;
    this.context.selvedge=selvedgeIntent(text);
    this.context.readOnly=readOnlyWords(text);
    this.desk.begin();
    const index=this.trace.events.length;
    try{
      const asked=this.context.selvedge;
      if(asked){
        this.context.pending='';
        this.history=[];
        if(!asked.number)return {message:guidance(asked.mode),events:[],saved:null,version:this.desk.version};
      }
      const out=await this.runTurn(text);
      this.control.signal.throwIfAborted();
      const events=this.trace.events.slice(index);
      let message=out.text;
      if(this.desk.receipt)message=this.desk.receipt.fact;
      else if(this.desk.reason)message=this.desk.reason;
      else if(!this.desk.current())message=errorLabel({code:'stale'});
      else if(this.gate==='approved'&&this.desk.wheel&&asked?.mode==='view')message=this.describeWheel();
      else if(this.gate==='declined')message=t('Selvedge declined. No pattern was loaded. You can still edit your own.','Rechazaste Selvedge. No se cargó un patrón. Puedes editar el tuyo.');
      else if(this.gate==='denied')message=t('That request is outside the public recipe format. No contact made.','Esa solicitud excede el formato de receta pública. No se contactó al sitio.');
      else if(this.gate==='approved'&&!this.desk.wheel)message=t('The requested pattern could not be verified. No change made.','No se pudo comprobar el patrón solicitado. Sin cambios.');
      const blocked=events.find(e=>e.kind==='composition_limit'||e.kind==='composition_skip');
      if(blocked&&!this.desk.receipt)message=t('A network limit stopped this request. ','Se detuvo esta solicitud por un límite de la red. ')+String(blocked.reason);
      if(!message?.trim())message=t('No answer was returned. Try one short question.','No se recibió una respuesta. Prueba con una pregunta breve.');
      if(this.byokKey&&this.byokKey.length>7&&message.includes(this.byokKey))message=t('Provider response hidden.','Respuesta del proveedor oculta.');
      let source;
      if(!this.local&&!this.desk.receipt&&!this.desk.reason&&this.desk.current()&&!blocked&&!this.gate){
        // Always pair free-form provider output with an independent reading.
        // If it never called a read tool, still give the user a primary source.
        const {b,unit,reads}=this.desk;
        const authoritative=reads.length?reads:[b.plan.count<b.plan.goal?
          explore(b.sheet,unit,{topic:'fixes'}):inspect(b.sheet,unit)];
        const facts=[...new Set(authoritative.map(r=>r.ok?r.fact:r.reason).filter(Boolean))].slice(-3);
        source={read:!!reads.length,facts};
        this.context.recommended=authoritative.at(-1)?.bestPattern;
      }
      const viewedWheel=asked?.mode==='view'&&this.desk.current()&&!blocked?this.desk.wheel?.number:undefined;
      return {message,source,events:publicTrace(events),wheel:this.desk.wheel?.payload,viewedWheel,
        saved:this.desk.receipt||null,recommended:this.context.recommended,version:this.desk.commitVersion??this.desk.version};
    }catch(err){
      const report=this.desk.receipt?.fact;
      if(report)return {message:report,events:publicTrace(this.trace.events.slice(index)),saved:this.desk.receipt,version:this.desk.commitVersion};
      if(this.control.signal.aborted)return {cancelled:true,message:t('Stopped. Check the worksheet before trying again.','Detenido. Revisa la mesa antes de volver a intentarlo.'),events:publicTrace(this.trace.events.slice(index))};
      throw err;
    }finally{
      if(this.control.signal.aborted||this.hasKey(this.history)||!this.desk.current()){
        this.history=[];this.context.pending='';
      }
      if(this.context.selvedge)this.history=[];
      this.context.selvedge=null;
      this.context.readOnly=false;
      this.desk.end();this.running=false;
      this.trace.events.length=0;this.trace.spans.clear();
    }
  }
}
function publicTrace(events){
  return events.flatMap(e=>{
    if(e.phase==='end'&&['tool','remote_fetch','agent','model_call'].includes(e.kind)){
      return [{kind:e.kind,name:String(e.tool||e.agent||e.network||e.model||'Selvedge').slice(0,80),status:e.status,ms:Math.round(e.durationMs||0)}];
    }
    if(e.kind==='consent'||e.kind==='composition_limit')return [{kind:e.kind,name:String(e.decision||'limit'),status:'stopped',ms:0}];
    return [];
  });
}
export async function createSession(hooks,profile={id:'weft'}){
  const originUrl=new URL('../',import.meta.url).href.replace(/\/$/,'');
  const desk=new Desk({...hooks,origin:new URL(originUrl).origin});
  const model=['weft','ollama'].includes(profile.id)?await fetch(new URL('weft.json',import.meta.url),{credentials:'omit'}).then(r=>{
    if(!r.ok)throw Error('Intent model unavailable.');
    return r.json();
  }):null;
  const engine=new TableNetwork({originUrl,desk,profile,permit:hooks.permit,model});
  await engine.loadTop();
  return engine;
}
