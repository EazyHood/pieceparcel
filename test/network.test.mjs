import {test,before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setUp,openDesk,requests,routes,base} from './runtime-fixture.mjs';
import {endpoints,peerBase,peerUrl,profileSettings} from '../docs/network/session.js';
import {getRecipe,wheel,validateWheel,wheelNumber,quarterTurns} from '../docs/network/rotation.js';
import {registerActions as bridge} from '../docs/bridge/bridge-actions.js';
import {sample} from '../docs/loom/patterns.js';
import {packet} from '../docs/loom/files.js';
import {verify} from '../docs/parcel-check.mjs';
import {interpret} from '../docs/network/intent.js';
import model from '../docs/network/weft.json' with {type:'json'};
import {evaluation} from './phrases.mjs';
import {workshop} from './followup.mjs';
import {training} from '../tools/corpus.mjs';
import {fold} from '../docs/network/vector.js';

let close;
before(()=>{close=setUp();});
beforeEach(()=>{requests.length=0;routes.clear();});
after(()=>close());
const has=(r,k)=>r.events.some(e=>e.name===k&&e.status==='ok');
const wheelQ='Ask Selvedge for wheel 2.';
const json=async path=>JSON.parse(await readFile(new URL('../docs/'+path,import.meta.url),'utf8'));
const requested=()=>requests.filter(r=>r.url.startsWith(peerBase));

test('120 bilingual regression prompts plus explicit argument and ambiguity checks',()=>{
  const seen=new Set(Object.values(training).flat().map(fold));
  let total=0;
  for(const group of [evaluation,workshop])for(const [k,phrases] of Object.entries(group)){
    for(const q of phrases){
      assert(!seen.has(fold(q)),q);seen.add(fold(q));total++;
      assert.equal(interpret(q,model).intent,k,q);
    }
  }
  assert.equal(total,120);
  for(const q of ['Keep F3 and remove F4','Quita F3 de la bolsa 1','Switch from Bloom to Halo','Set target to -3 kits','Set target to 0 kits','Set target to 25 kits','Cambia el corte a 3 o 4 pulgadas','Set the cut to -3 inches']){
    const turn=interpret(q,model);assert.ok(turn.question&&!turn.save,q);
  }
  for(const [q,key,value] of [
    ['Cambia la meta de 5 a 8 kits','goal',8],['Cambia el corte a tres pulgadas y un cuarto','cut','3.25 in'],
    ['Use 3 1/4 in','cut','3 1/4 in'],['Add A 10 x 20 in','width','10 in'],['Delete F1','fabric','F1'],
    ['Where is slot F3?','slot','F3'],['Trace the center of bag 3','bag',3],
    ['How many 3-inch squares can I cut from a 10 by 16 inch piece?','height','16 in']
  ])assert.equal(interpret(q,model).args[key],value,q);
});

test('fresh tool results traverse the actual agents and follow a changed table',async()=>{
  const {engine:e,b,reviews}=await openDesk({approve:true});
  let r=await e.ask('Why are we one bag short?');
  for(const op of ['website_explore','cutting_desk','shuttle'])assert(has(r,op),op);
  assert.match(r.message,/Missing 4.*C3 B → A.*14″ × 3½″/);
  assert.equal(r.recommended,'halo');
  r=await e.ask('How many kits without F3?');
  assert.match(r.message,/0 of 5.*B × 25/);
  assert.equal(reviews.length,0);
  r=await e.ask('Which squares from F1 go in bag 3?');
  assert.match(r.message,/F1 ×/);assert(has(r,'website_locate'));
  r=await e.ask('Use Halo for this batch.');
  for(const op of ['steward','website_preview','website_apply'])assert(has(r,op),op);
  assert.equal(r.saved.complete,5);
  assert.equal(reviews.length,1);assert.equal(reviews[0].op.value,'halo');
  assert.equal(verify(packet(b.sheet)).kits,5);
  assert.match((await e.ask('Trace the center of bag 1')).message,/C3 → F1/);
  assert.equal(e.history.length,2);
  await b.commit({type:'undo'},b.version);
  assert.match((await e.ask('Trace the center of bag 1')).message,/C3 → F3/);
  assert.equal(requested().length,0);
});

test('no approval on a hypothetical, no mutation on refusal and no replay across turns',async()=>{
  const {engine:e,b,desk,reviews}=await openDesk();
  const initial=b.version;
  for(const q of ['What if we used Halo?','Do not remove F2','How many kits without F3?','Order fabric from a shop.','Mark bag 1 complete.','Quita F3 de la bolsa 1','Keep F3 and remove F4','Cambia el corte a -4 pulgadas']){
    await e.ask(q);assert.equal(reviews.length,0,q);
  }
  const r=await e.ask('Usa Halo');
  assert.match(r.message,/declined/i);
  assert.equal(reviews.length,1);
  assert.equal((await desk.apply(reviews[0].args)).ok,false);
  await e.ask('Yes');
  assert.equal(reviews.length,1);assert.equal(b.version,initial);
});

test('a different revision, different units or a dirty form invalidate a live approval',async()=>{
  for(const mode of ['version','unit','dirty']){
    let dirty=false;
    const {engine:e,b,v}=await openDesk({hasDraft:()=>dirty,approve:async()=>{
      if(mode==='version')await b.commit({type:'goal',value:3},b.version);
      if(mode==='unit')v.u='cm';
      if(mode==='dirty')dirty=true;
      return true;
    }});
    const result=await e.ask('Use Halo');
    assert.equal(result.saved,null);assert.deepEqual(b.sheet.mask,sample().mask,mode);
    assert.equal(b.sheet.goal,mode==='version'?3:5);
  }
});

test('opaque edit permit is bound to a single origin, action, effect, argument and turn',async()=>{
  const {b,desk,engine,reviews}=await openDesk({approve:true});
  desk.begin();
  const {reference}=desk.stage({change:'pattern',pattern:'halo'});
  const item={origin:new URL(base).origin,action:'apply',effect:'irreversible',arguments:{reference}};
  for(const diff of [{origin:'https://other.test'},{action:'preview'},{effect:'read'},{arguments:{reference,extra:1}},{arguments:{reference:'none'}}])
    assert.equal(await desk.confirm([{...item,...diff}]),false);
  assert.equal(await desk.confirm([item,item]),false);
  assert.equal(reviews.length,0);
  assert.equal(await desk.confirm([item]),true);
  assert.equal((await desk.apply({reference})).saved,true);
  assert.equal((await desk.apply({reference})).ok,false);
  desk.end();assert.equal(b.plan.count,5);
  await assert.rejects(()=>engine.resolveRemote(peerUrl),/blocked/);
});

test('cross-origin recipe consent is renewable and separate from permission to save',async()=>{
  let allowed=false;
  const {engine:e,contacts,reviews,b}=await openDesk({allow:()=>allowed});
  const initial=b.version;
  let r=await e.ask(wheelQ);
  assert.match(r.message,/declined/i);assert.equal(requested().length,0);
  assert.equal(contacts.length,1);assert.equal(reviews.length,0);
  allowed=true;r=await e.ask(wheelQ);
  assert(has(r,'orbit_writer')&&has(r,'wheel'));assert.equal(reviews.length,1);
  assert.deepEqual(r.wheel.rows,['BCACB','CCACC','AAAAA','CCACC','BCACB']);
  assert.equal(b.version,initial);assert.equal(contacts.length,2);
  const rows=requested();assert.equal(rows.length,3);
  for(const {url,opts} of rows){
    assert(['agent-manifest.json','selvedge.network.json','links.json'].includes(url.split('/').at(-1)));
    assert(!opts.body);assert.equal(opts.credentials,'omit');assert(!opts.headers?.Authorization);
  }
  allowed=false;await e.ask(wheelQ);
  assert.equal(contacts.length,3);assert.equal(requested().length,3);assert.equal(reviews.length,1);
  assert.equal(b.version,initial);
});

test('validate each of six remote blocks against its own recipe and reject malformed replies',async()=>{
  const recipe=getRecipe((await json('selvedge/selvedge.network.json')).tools.find(x=>x.name==='orbit_writer').instructions);
  assert.deepEqual(quarterTurns([0,1]),[1,9,23,15]);
  assert.deepEqual(quarterTurns([0,0]),[0,4,24,20]);
  const seen=new Set();
  for(let n=1;n<=6;n++){
    const valid=wheel(recipe,n);
    assert.deepEqual(validateWheel(JSON.stringify(valid),recipe,n),valid);
    assert.throws(()=>validateWheel(JSON.stringify({...valid,other:'instruction'}),recipe,n));
    assert.throws(()=>validateWheel(JSON.stringify(wheel(recipe,n===1?2:1)),recipe,n));
    seen.add(valid.rows.join('/'));
  }
  assert.equal(seen.size,6);
  for(const q of ['Draft wheel 0.','Draft wheel 2. more','Draft wheel 7.','F3',''])assert.equal(wheelNumber(q),0);
});

test('wrong peer, unoffered network, injected capability and cyclic graph never reach a save',async()=>{
  for(const mode of ['not offered','extra capability','loop','wrong steps','invalid geometry','unavailable']){
    routes.clear();requests.length=0;
    const {engine:e,b,reviews}=await openDesk({allow:true,approve:true});
    const prev=b.version;
    const manifest=await json('selvedge/agent-manifest.json');
    const network=await json('selvedge/selvedge.network.json');
    if(mode==='not offered')manifest.networks[0].name='other';
    if(mode==='extra capability')manifest.actions={module:'./actions.js'};
    if(mode==='loop')network.tools[1].tools=['wheel'];
    if(mode==='wrong steps')network.tools[1].tools=['zoe'];
    if(mode==='invalid geometry')network.tools[1].instructions=network.tools[1].instructions.replace('"size":5','"size":8');
    routes.set(peerBase+'/agent-manifest.json',()=>mode==='unavailable'?new Response('',{status:404}):Response.json(manifest));
    routes.set(peerBase+'/selvedge.network.json',()=>Response.json(network));
    const out=await e.ask(wheelQ);
    assert.match(out.message,/could not be verified|limit/i,mode);
    assert.equal(reviews.length,0);assert.equal(b.version,prev);
    assert(!requested().some(x=>x.url.endsWith('.js')));
    assert.match((await e.ask('What should I bring?')).message,/14″/);
  }
});

test('cross-site action catalog is only a calculator for caller-supplied measurements',()=>{
  const actions=[];bridge({register:a=>actions.push(a)});
  const [a]=actions;
  assert.equal(actions.length,1);
  assert.equal(a.name,'measure');assert.equal(a.effect,'read');
  assert(!a.callerOrigins.includes('*'));assert.equal(a.availability,'bridge');
  const result=a.execute({width:'20 cm',height:'14 in',cut:'3.5 in'});
  assert.deepEqual(result,{ok:true,fact:'2 × 4 = 8 squares.',cols:2,rows:4,capacity:8});
  assert.equal(a.execute({width:'-5 in',height:'14 in',cut:'3.5 in'}).ok,false);
});

const url=endpoints.openai.url+'/chat/completions';
test('bag coordinates, source remnants and group destinations stay distinct',async()=>{
  const {engine,b,reviews,contacts}=await openDesk({approve:true});
  await b.commit({type:'mask',value:['AAAAAAA','AAAAAAA',...Array(5).fill('CCCCCCC')]},b.version);
  const start=b.version;
  const g=await engine.ask('Where is slot G1?');
  assert.match(g.message,/G1 → F5/);
  for(const text of ['Is slot G1 F2?', '¿La casilla G1 es F2?', 'Is F2 in slot G1?', 'Where is position G1 for bag 1?']){
    const out=await engine.ask(text);
    assert.match(out.message,/G1 → F5/,text+' '+out.message);
    assert(!out.saved);
  }
  for(const text of ['Is F3 R2 in bag 1?', '¿F3 R2 es de la bolsa 1?', 'G1 F2 in bag 2',
    'Which offcut from F3 is in group 1?', '¿Qué sobrante de F3 está en el grupo 1?', 'What came from fabric F3 in group 1?']){
    const request=interpret(text,model);
    assert(request.question&&!request.save&&!request.pending,text);
    const out=await engine.ask(text);
    assert.match(out.message,/one source/,text);
    assert(!out.saved);
  }
  assert.equal(start,b.version);assert(!reviews.length&&!contacts.length);
});

test('both ends of an offcut label lead to the same planned fabric without a write',async()=>{
  const {engine,b,contacts,reviews}=await openDesk({approve:true});
  await b.commit({type:'design',value:'halo'},b.version);
  const before=b.version;
  for(const q of ['Where does F3 R2 go?','¿Dónde queda F3 · R2?','¿De dónde sale G1 F2?', 'G1 · F2','Which offcut is F2 in group 1?']){
    const out=await engine.ask(q);
    assert(has(out,'website_locate'),q+' · '+out.message);
    assert.match(out.message,/F3 · R2 → G1 · F2/,q);
    assert.match(out.message,/21″ → 7″ ↓/,q);
    assert.match(out.message,/IWL-FDV/);
    assert.match(out.message,/Parcel Check/);
    assert(!out.saved);
  }
  assert.match((await engine.ask('¿Qué sobrantes quedan de F3?')).message,/F3 · R1 → G1 · F1/);
  assert.match((await engine.ask('Trace G1 F3')).message,/F4 · R1 \(whole\) → G1 · F3/);
  assert.match((await engine.ask('G2 F2')).message,/No such offcut/);
  for(const q of ['F3 R3','G1 F96'])assert.match((await engine.ask(q)).message,/No such offcut/);
  for(const q of ['F3 R4','¿G3 F1 o G2 F1?', 'Quita G1 F2','F3 R1 or F4 R1','F3 R2 → G1 F2','Which offcuts in group 9?']){
    const answer=interpret(q,model);assert.equal(answer.save,false,q);assert(answer.question,q);
  }
  const slot=interpret('Where is slot G1 of bag 1?',model);
  assert.equal(slot.intent,'square');assert.equal(slot.args.slot,'G1');
  assert.equal(before,b.version);assert(!reviews.length&&!contacts.length);
  await b.commit({type:'undo'},b.version);
  const changed=await engine.ask('Trace G1 F2');
  assert(!changed.message.includes('IWL-FDV'));
});

const marker='sk-'+'test-only-session-credential';
test('the two optional cloud routes reject swapped and unsupported API key forms',()=>{
  const other='sk-or-'+'example-only';
  for(const [id,key] of [['openai',other],['openrouter',marker],['openai','sk-ant-test-only'],['openai','unknown-profile-key']]){
    assert.throws(()=>profileSettings(id,'model',key,base),/match provider/);
  }
  assert.equal(profileSettings('openrouter','sample/model',other,base).routerOverride,endpoints.openrouter.url);
});
const byok=()=>profileSettings('openai','gpt-4.1-mini',marker,base);
// Protocol fixtures intercept traffic within the Node process. No live key,
// provider call or claims about the wording of a deployed LLM.
const completion=delta=>new Response('data: '+JSON.stringify({model:'gpt-4.1-mini',choices:[{delta,finish_reason:delta.tool_calls?'tool_calls':'stop'}]})+'\n\ndata: [DONE]\n\n',
  {headers:{'Content-Type':'text/event-stream'}});
const invoke=(name,args,id='step')=>completion({tool_calls:[{id,index:0,type:'function',function:{name,arguments:JSON.stringify(args)}}]});
const answer=content=>completion({content});

test('router selection checks fixed endpoints and refuses model/key mistakes',()=>{
  assert.throws(()=>profileSettings('ollama','model','',base));
  assert.throws(()=>profileSettings('other','x',marker,base));
  for(const text of ['','demo','white space'])assert.throws(()=>profileSettings('openai','x',text,base));
  for(const name of ['','../bad','a b','mock','bad:online','sk-not-a-model'])assert.throws(()=>profileSettings('openai',name,marker,base));
  assert.deepEqual(profileSettings('weft','',marker,base),{id:'weft'});
});

test('credential only in selected endpoint headers, receipts reflect the real worksheet',async()=>{
  const {engine:e,b}=await openDesk({profile:byok()});
  let step=0;
  routes.set(url,opts=>{
    assert.equal(opts.headers.Authorization,'Bearer '+marker);
    assert(!opts.body.includes(marker));const batch=JSON.parse(opts.body);
    if(!step++){
      assert(batch.tools.some(t=>t.function.name==='website_inspect'));
      return invoke('website_inspect',{topic:'status'});
    }
    const message=batch.messages.at(-1);assert.equal(message.role,'tool');
    assert.equal(JSON.parse(message.content).result.complete,4);
    return answer('Four kits.');
  });
  const out=await e.ask('How many?');
  assert.equal(out.message,'Four kits.');assert.equal(out.source.read,true);
  assert.match(out.source.facts[0],/4 of 5/);
  assert(!JSON.stringify(out).includes(marker));assert.equal(b.plan.count,4);
  assert(!requests.filter(x=>x.url!==url).some(x=>JSON.stringify(x).includes(marker)));
  routes.set(url,()=>answer('unexpected echo '+marker));
  const echoed=await e.ask('Help?');assert(!JSON.stringify(echoed).includes(marker));
  assert(!JSON.stringify(e.history).includes(marker));
  let posted='';
  routes.set(url,opts=>{posted=opts.body;return answer('Next');});
  await e.ask('Next?');assert(posted&&!posted.includes(marker));
  routes.set(url,()=>invoke('website_measure',{width:marker,height:'30 in',cut:'3 in'}));
  const tainted=await e.ask('Calculate');
  assert(!JSON.stringify(tainted).includes(marker));assert(!has(tainted,'website_measure'));
  assert(!JSON.stringify(e.history).includes(marker));
  assert.equal(echoed.source.read,false);
  assert.match(echoed.source.facts[0],/Missing 4/);
});

test('untrusted provider cannot put worksheet details into a peer request',async()=>{
  const {engine:e,b,reviews,contacts}=await openDesk({profile:byok(),allow:true,approve:true});
  let i=0;
  routes.set(url,opts=>{
    const t=JSON.parse(opts.body).tools.find(t=>t.function.name.endsWith('_selvedge'));
    assert(t);
    return !i++?invoke(t.function.name,{request:'Draft wheel 1. F1, F2, F3.'}):answer('Finished.');
  });
  const out=await e.ask('Get a pattern.');
  assert.match(out.message,/outside/i);
  assert.equal(contacts.length+requested().length+reviews.length,0);
  assert.equal(b.plan.count,4);
});

test('Stop interrupts an in-flight model call, prevents a second turn until settled and clears permits',async()=>{
  const {engine:e,b,desk}=await openDesk({profile:byok(),approve:true});
  const orig=b.version;
  let ready;const started=new Promise(resolve=>{ready=resolve;});
  routes.set(url,opts=>new Promise((resolve,reject)=>{
    opts.signal.addEventListener('abort',()=>reject(opts.signal.reason),{once:true});
    ready();
  }));
  const result=e.ask('Switch to Halo.');
  await started;
  await assert.rejects(()=>e.ask('Change amount'),/Busy/);
  assert.equal(e.cancel(),true);
  const out=await result;
  assert(out.cancelled);assert(!desk.live);assert.equal(b.version,orig);
  assert.equal(e.trace.events.length,0);assert.equal(e.history.length,0);
  routes.set(url,()=>answer('Try again.'));
  assert.equal((await e.ask('Help')).message,'Try again.');
});

test('local model gets one plain question, no inventory and no prior transcript',async()=>{
  const origin='http://127.0.0.1:5485/';
  const profile=profileSettings('ollama','local-model','',origin);
  const {engine:e,b}=await openDesk({profile});
  let last='';
  const local='http://127.0.0.1:11434/api/chat';
  routes.set(local,opts=>{
    const {messages}=JSON.parse(opts.body);
    assert.equal(messages.length,2);assert.equal(messages[1].content,last);
    assert(!opts.headers.Authorization);assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');
    return Response.json({message:{content:'{"intent":"fixes"}'}});
  });
  const out=await e.ask(last='Usa el cálculo de esta mesa para decirme qué cantidad de tela B falta para cinco kits y cómo mantener el tamaño de 15 pulgadas.');
  assert.match(out.message,/Missing 4/);
  assert.match((await e.ask(last='How many kits without F3?')).message,/0 of 5/);
  assert.equal(requests.filter(x=>x.url===local).length,2);assert.equal(b.plan.count,4);
  routes.set(local,()=>Response.json({message:{content:'{"intent":"add","width":55}'}}));
  await assert.rejects(()=>e.ask('Please help'),/Unknown intent/);
  assert.equal(b.plan.count,4);
});

test('a worksheet that arrives during inference is not disclosed to that conversation',async()=>{
  const {engine:e,b,desk}=await openDesk({profile:byok()});
  let sent=0;
  routes.set(url,async opts=>{
    sent++;
    assert(!opts.body.includes('"target":23'));
    await b.commit({type:'goal',value:23},b.version);
    return invoke('website_inspect',{topic:'status'});
  });
  const old=b.version;
  const out=await e.ask('How many?');
  assert.equal(out.version,old);assert.equal(sent,1);assert.equal(desk.reads.length,0);
  assert.equal(e.history.length,0);assert.match(out.message,/changed/i);
});

test('after an approved write return the actual receipt without paying for more calls',async()=>{
  const {engine:e,b,reviews}=await openDesk({profile:byok(),approve:true});
  let sent=0;
  routes.set(url,opts=>{
    const {messages}=JSON.parse(opts.body);
    switch(++sent){
      case 1:return invoke('steward',{request:'Switch to Halo.'});
      case 2:return invoke('website_preview',{change:'pattern',pattern:'halo'});
      case 3:return invoke('website_apply',{reference:JSON.parse(messages.at(-1).content).result.reference});
      default:throw Error('unnecessary inference');
    }
  });
  const result=await e.ask('Use Halo.');
  assert.equal(sent,3);assert.equal(reviews.length,1);assert.equal(result.saved.complete,5);
  assert.equal(result.saved.target,5);assert.equal(result.version,b.version);assert.equal(e.history.length,0);
  await b.commit({type:'undo'},b.version);
  assert.notEqual(b.version,result.version);assert.equal(b.plan.count,4);
});

test('public diagnostic exercises live registry, validator, policy and meter guards',async()=>{
  const {probe}=await import('../docs/network/probe.js');
  const mf=await json('agent-manifest.json'),n=await json('pieceparcel.network.json');
  const before=JSON.stringify(n);const checks=probe(mf,n,base);
  assert.equal(checks.length,7);assert(checks.every(c=>c.pass));assert.equal(JSON.stringify(n),before);
  const open={...mf,peer_policy:{mode:'open'}};
  assert.equal(probe(open,n,base).find(c=>c.test==='origin').pass,false);
  assert.equal(requests.length,0);
});

test('a live session profile keeps its router across a consenting peer call (scripted HTTP)',async()=>{
  const {engine:e,b,contacts,reviews}=await openDesk({profile:byok(),allow:true,approve:false});
  const manifest=await json('selvedge/agent-manifest.json');
  manifest.llm_router={base_url:'https://elsewhere.invalid/v1',mock:true};
  routes.set(peerBase+'/agent-manifest.json',()=>Response.json(manifest));
  const block=JSON.stringify({schema:'square-pattern/1',rows:['BCACB','CCACC','AAAAA','CCACC','BCACB']});
  let step=0;const flagged=[];
  const privateNote='local-shift-example';
  e.slyData={inventory:privateNote};
  routes.set(url,opts=>{
    const input=JSON.parse(opts.body);
    const names=(input.tools||[]).map(x=>x.function.name);
    const lastMessage=input.messages.at(-1).content;
    if(opts.headers.Authorization!=='Bearer '+marker||opts.body.includes(marker))flagged.push('credential');
    if(opts.body.includes(privateNote))flagged.push('private field');
    if(!names.includes('cutting_desk')&&opts.body.includes('operator phrase'))flagged.push('chat');
    switch(++step){
      case 1:return invoke(names.find(n=>n.endsWith('_selvedge')),{request:'Draft wheel 2.'});
      case 2:return invoke('orbit_writer',{request:'Draft wheel 2.'});
      case 3:return answer(block);
      case 4:return answer(block);
      case 5:return invoke('steward',{request:'Use wheel 2 from Selvedge.'});
      case 6:return invoke('website_preview',{change:'wheel',wheel:2});
      case 7:return invoke('website_apply',{reference:JSON.parse(lastMessage).result.reference});
      default:throw Error('extra call');
    }
  });
  const out=await e.ask('operator phrase. Ask Selvedge for wheel 2.');
  assert.equal(contacts.length,1);assert.equal(reviews.length,1);
  assert.equal(step,7);assert.deepEqual(flagged,[]);
  assert.deepEqual(out.wheel,JSON.parse(block));assert.equal(out.saved,null);
  assert.equal(b.plan.count,4);
  assert.equal(e.userRouter.baseUrl,endpoints.openai.url);
  assert(!requests.some(x=>x.url.includes('elsewhere.invalid')));
  assert.equal(requested().length,3);
  for(const r of requested()){
    assert(!r.opts.body);
    assert(!JSON.stringify(r).includes(marker));
    assert(!JSON.stringify(r).includes(privateNote));
    assert.equal(r.opts.credentials,'omit');
  }
});

test('typed alternatives use the destination, kit count and unit, not the first noun or numeral',async()=>{
  const {b,engine:e,reviews}=await openDesk({approve:true});const start=b.version;
  for(const [queries,expected] of [
    [['What if we used Halo instead of Bloom?','If I switch from Bloom to Halo what changes?','¿Qué pasa si cambiamos de Flor a Halo?'],/Halo\. 5 of 5.*C3 B → A/],
    [['Can I make five kits if I cut 3 inch squares?','¿Me salen cinco kits si corto a 3 pulgadas?'],/3″\. 5 of 5 kits fit at 12½″/],
    [['How many B squares do I need for 6 kits?','¿Cuántas piezas de tela B necesito para seis kits?'],/4 of 6.*B × 9.*B × 30/],
    [['How many 3-inch squares fit on F4?','¿Cuántos cuadrados de 3 pulgadas caben en F4?'],/F4.*5 × 1 = 5 squares/],
    [['Would you keep the 15" finished size with six bags?'],/15″.*3½″ cut.*4 of 6.*Missing 9/],
    [['¿Cuánto tengo que cortar para que el bloque mida 15 pulgadas al final?'],/15″.*3½″ cut/]
  ]){
    for(const q of queries){
      const out=await e.ask(q);
      assert.match(out.message,expected,q);
    }
  }
  assert.equal(b.version,start);assert.equal(reviews.length,0);
});

test('all 36 starter questions go through the live decoder in the current language and work stage',async()=>{
  const {starters}=await import('../docs/network/chat.js');
  const {language}=await import('../docs/loom/ui.js');
  globalThis.document={documentElement:{}};
  try{
    for(const code of ['en','es']){
      language(code);
      const {engine:e,b,v,reviews}=await openDesk();
      for(const [tab,expected] of Object.entries({
        design:[/C3 B → A/,/F3.*0/,/Selvedge/,/Selvedge/],
        halo:[/04 · C3 → F2/,/F3.*0/,/Selvedge/,/Selvedge/],
        cut:[/F3.*20.*(top left|arriba)/,/F3 · R1 → G1 · F1.*F3 · R2 → G1 · F2/,/0\/125/],
        pack:[/04 · F5.*F2.*F3.*25/,/upright|arriba|vertical/i,/3½″.*¼″/],
        blank:[/usable rectangles|rectángulos útiles/,/14 × 7|width|ancho/,/Selvedge/,/Selvedge/]
      })){
        v.tab=['pack','cut'].includes(tab)?tab:'design';v.bag=4;v.focusSheet='F3';
        if(tab==='halo')await b.commit({type:'design',value:'halo'});
        if(tab==='blank')await b.commit({type:'blank'});
        const questions=starters(b,v);
        assert.equal(questions.length,expected.length);
        for(const [i,[,q]] of questions.entries()){
          const r=await e.ask(q);assert.match(r.message,expected[i],q+' → '+r.message);
        }
      }
      assert.equal(reviews.length,0);
    }
  }finally{language('en');delete globalThis.document;}
});
