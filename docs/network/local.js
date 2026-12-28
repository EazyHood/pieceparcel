// Pluggable no-key inference. Weft is a small, trained intent classifier plus
// a constrained decoder. It selects only tools offered by the active agent.
// Arithmetic, worksheet state and answers come from the site's real tools.
import { labelRequest } from './ollama.js';
import { fold } from './vector.js';
import { interpret } from './intent.js';
import { getRecipe, wheel, wheelNumber, validateWheel } from './rotation.js';
import { tr as t } from '../loom/ui.js';
const read=s=>{try{return JSON.parse(s);}catch{return null;}};
function answer(content){return {content:String(content),toolCalls:[]};}
function call(names,name,args){
  if(!names.includes(name))throw Error('Unavailable tool: '+name);
  return {content:'',toolCalls:[{type:'function',id:'weft_'+crypto.randomUUID().replaceAll('-',''),
    function:{name,arguments:JSON.stringify(args)}}]};
}
function received(msg){
  const obj=read(msg.content);
  if(obj?.text)return obj.text;
  if(obj?.status==='succeeded')return obj.result?.ok?obj.result.fact:obj.result?.reason;
  if(obj?.status==='cancelled')return t('No change. The request was declined.','La solicitud fue rechazada. Sin cambios.');
  if(obj?.status==='unknown')return t('I could not confirm the outcome. Check the worksheet before retrying.','No pude confirmar el resultado. Comprueba la hoja antes de volver a intentarlo.');
  if(msg.content.startsWith('The user declined'))return t('Selvedge was declined. The local patterns still work.','Rechazaste Selvedge. Los patrones locales siguen disponibles.');
  return t('I could not use that tool. Check the dimensions and codes.','No pude usar esa herramienta. Revisa medidas y códigos.');
}
const down=new Set(['status','seam','sew','guide','limits','progress','fixes','bring']);
const locate=new Set(['fabric','cut','square','bag','offcuts']);

export class LocalRouter{
  constructor({model,trace,peer=false,context}){
    this.model=model;this.trace=trace;this.peer=peer;this.context=context;
    this.baseUrl='browser://pieceparcel';this.mock=false;this.publisherFunded=false;
  }
  async chat({messages,tools,origin,parentSpan,onContentDelta,signal}){
    signal?.throwIfAborted();
    const names=(tools||[]).map(x=>x.function.name);
    const ix=messages.findLastIndex(m=>m.role==='user');
    const text=messages[ix].content,history=messages.slice(ix+1).filter(m=>m.role==='tool');
    if(!this.peer&&this.context.ollama&&names.includes('cutting_desk')&&!history.length){
      this.context.label=await labelRequest(text,{...this.context.ollama,trace:this.trace,origin,parentSpan,signal});
    }
    const id=this.trace.start('model_call',{parent:parentSpan,origin,model:this.peer?'quarter-turn/v1':this.model.version,
      routerHost:'on-device',toolNames:names,mode:'browser',mock:false});
    try{
      const out=this.peer?this.pattern(names,text,history,messages[0].content):this.next(names,text,history);
      if(out.content)onContentDelta?.(out.content);
      this.trace.end(id,{toolCalls:out.toolCalls.map(c=>c.function.name),contentChars:out.content.length});
      return out;
    }catch(e){this.trace.fail(id,e);throw e;}
  }
  pattern(names,request,results,instruction){
    const number=wheelNumber(request);
    if(!number)return answer('Please choose wheel 1 through 6.');
    if(names.includes('orbit_writer')){
      if(!results.length)return call(names,'orbit_writer',{request});
      const child=read(results.at(-1).content);
      if(!child?.text)throw Error('Pattern writer did not return a block.');
      return answer(child.text);
    }
    const recipe=getRecipe(instruction);
    return answer(JSON.stringify(wheel(recipe,number)));
  }
  next(names,text,history){
    const last=history.at(-1), ctx=this.context;
    const front=names.includes('cutting_desk'),edit=names.includes('website_preview');
    const invoke=(name,args)=>call(names,name,args);
    if(front&&last){
      if(last.name.endsWith('_selvedge')&&ctx.desk.wheel){
        const n=ctx.desk.wheel.number;
        return invoke('steward',{request:'Use wheel '+n+' from Selvedge.'});
      }
      const reply=received(last);
      const turn=ctx.turn;
      if(last.name==='cutting_desk'&&turn?.args?.change==='pattern'&&!turn.save&&!ctx.desk.b.sheet.locked&&
         /^(?:[¿]?(?:how (?:do|can) i (?:use|try|apply)|como (?:puedo |se )?(?:usar|probar|aplicar|uso|pruebo|aplico)))\b/.test(fold(text))&&
         !/\b(no|not|never|nunca|instead|cancel\w*)\b/.test(fold(text))){
        ctx.recommended=turn.args.pattern;
        return answer(reply+t(' To try it, select Review below. Check the proposed cuts before choosing Save this change.',
          ' Pulsa Revisar para probarlo. Comprueba los cortes propuestos antes de pulsar Guardar el cambio.'));
      }
      return answer(ctx.desk.wheel&&last.name==='steward'?t('Selvedge wheel ','Molino Selvedge ')+ctx.desk.wheel.number+' · '+reply:reply);
    }
    if(last){
      const obj=read(last.content);
      if(edit&&last.name==='website_preview'&&obj?.status==='succeeded'&&obj.result?.ok&&obj.result?.reference){
        return invoke('website_apply',{reference:obj.result.reference});
      }
      if(obj?.result?.bestPattern)ctx.recommended=obj.result.bestPattern;
      return answer(received(last));
    }
    const q=interpret(text,this.model,front?{pending:ctx.pending,label:ctx.label}:{});
    if(front&&ctx.selvedge?.number){
      // The visitor specifies the exact wheel. Never guess a number from the model.
      Object.assign(q,{intent:'wheel',args:{wheel:ctx.selvedge.number},pending:'',question:null,save:false});
    }
    if(front){
      ctx.pending=q.pending||'';
      this.trace.note('inference',{intent:q.intent,nearest:q.guess.nearest,clarification:!!q.question});
      ctx.turn=q;
    }
    if(q.question)return answer(q.question);
    const turn=front?q:ctx.turn??q;
    if(edit){
      if(ctx.desk.wheel)return invoke('website_preview',{change:'wheel',wheel:ctx.desk.wheel.number});
      if(!turn.save||!turn.args.change)return answer(t('Choose one edit first.','Elige un cambio concreto.'));
      return invoke('website_preview',turn.args);
    }
    if(!front){
      if(turn.intent==='bring'||turn.intent==='fixes'||turn.args.change)return invoke('website_explore',turn.args);
      return invoke('website_inspect',turn.args);
    }
    if(q.intent==='wheel'){
      const tool=names.find(k=>k.endsWith('_selvedge'));
      return invoke(tool,{request:`Draft wheel ${q.args.wheel}.`});
    }
    if(locate.has(q.intent))return invoke('website_locate',q.args);
    if(q.intent==='measure')return invoke('website_measure',q.args);
    if(q.save&&q.args.change)return invoke('steward',{request:text});
    if(down.has(q.intent)||q.args.change)return invoke('cutting_desk',{request:text});
    return answer(t('Ask about fabric, kits or a particular square.','Pregunta por la tela, los kits o una pieza.'));
  }
}
