// Executable guard checks. No model, server, workplace session or key needed.
// Uses the same code as the agents. All counterexamples stay in memory.
import { AgentNetwork,validateNetwork,filterSlyData,allowedDownstreamSly } from '../runtime/kernel.js';
import { manifestAllowsPeer,selectPeerRouter } from '../runtime/engine.js';
import { RemoteRegistry } from '../runtime/remote.js';
import { consumeRemoteBudget,consumeAgentBudget } from '../runtime/runner.js';

export function probe(manifest,network,base){
  const records=[];
  const log=(test,pass,evidence)=>records.push({test,pass:!!pass,evidence:String(evidence)});
  const name=manifest.networks[0].name;
  const make=config=>new AgentNetwork(structuredClone(config),name);
  const live=make(network),initial=validateNetwork(live);
  const front=live.getAgentSpec(live.findFrontMan());
  const link=initial.externals[0];
  const other=RemoteRegistry.peerOf(link,base);
  log('published',initial.errors.length===0&&front.name===manifest.networks[0].front_man,
    initial.errors.join(', ')||front.name+' → '+front.tools.map(k=>k===link?other.name:k).join(', '));

  const invalid=structuredClone(network);
  invalid.tools.find(a=>a.name===front.name).tools.push('missing_action');
  const rejected=validateNetwork(make(invalid)).errors;
  log('invalid',rejected.some(s=>s.includes('missing_action')),rejected.join(' '));

  const home=RemoteRegistry.keyOf(base,name);
  const registry=new RemoteRegistry();
  let cycle;
  try{registry.checkCycle([home,other.key],base,name);}catch(e){cycle=e;}
  log('cycle',cycle?.code==='COMPOSITION_CYCLE',cycle?.message||'no error');

  const now=1000;
  const batch={remoteCalls:0,peerCalls:new Map(),maxRemoteCalls:4,maxCallsPerPeer:1,
    agentCalls:0,maxAgentCalls:24,deadline:now+90000};
  const agent=Array.from({length:25},()=>consumeAgentBudget(batch,now));
  const remotes=Array.from({length:5},(_,i)=>consumeRemoteBudget(batch,'test-'+i,now));
  const clock=consumeAgentBudget({...batch,agentCalls:0},now+90001);
  log('limits',!agent.slice(0,24).some(Boolean)&&agent[24]&&!remotes.slice(0,4).some(Boolean)&&remotes[4]&&clock,
    [agent[24],remotes[4],clock].join(' · '));

  const denied='https://outside.invalid/';
  const list=manifestAllowsPeer(link,manifest),foreign=manifestAllowsPeer(denied,manifest);
  log('origin',list&&!foreign,`${new URL(link).origin} → ${list} · ${denied} → ${foreign}`);

  const fake={inventory:'sample',owner:'sample',priorMessages:'sample'};
  const forwarded=filterSlyData(fake,allowedDownstreamSly(front));
  log('private',Object.keys(forwarded||{}).length===0,`${Object.keys(fake).length} → ${Object.keys(forwarded||{}).length} · ${JSON.stringify(forwarded||{})}`);
  const router={baseUrl:manifest.llm_router.browser_default.base_url,mock:false,publisherFunded:false};
  const peer=selectPeerRouter(router);
  log('router',peer.baseUrl===router.baseUrl&&peer.mock===false,router.baseUrl+' → '+peer.baseUrl);
  return records;
}
