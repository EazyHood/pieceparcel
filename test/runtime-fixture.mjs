// Network integration tests in Node. Map published assets to the checked-out
// bytes. Real runtime and classifier, in-memory origin, no provider or DOM.
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { Bench } from '../docs/loom/bench.js';
import { Desk } from '../docs/site-actions.js';
import { TableNetwork, peerBase } from '../docs/network/session.js';
import model from '../docs/network/weft.json' with { type:'json' };

export const base='https://example.test/pieceparcel';
export const requests=[];
export const routes=new Map();
export const originalFetch=globalThis.fetch;
export function setUp(){
  globalThis.location=new URL(base+'/');
  const hooks=registerHooks({resolve(specifier,ctx,next){
    if(specifier===base+'/site-actions.js')return next(new URL('../docs/site-actions.js',import.meta.url).href,ctx);
    return next(specifier,ctx);
  }});
  globalThis.fetch=async(input,opts={})=>{
    const url=new URL(input).href;
    requests.push({url,opts});
    if(routes.has(url))return routes.get(url)(opts);
    const top=url.startsWith(base+'/');
    const root=top?base:peerBase;
    const file=url.slice(root.length+1);
    if(!url.startsWith(root+'/')||!['agent-manifest.json','pieceparcel.network.json','selvedge.network.json','links.json'].includes(file))
      throw Error('Unexpected request in test: '+url);
    return new Response(await readFile(new URL('../docs/'+(top?'':'selvedge/')+file,import.meta.url)),{headers:{'Content-Type':'application/json'}});
  };
  return ()=>{globalThis.fetch=originalFetch;delete globalThis.location;hooks.deregister();};
}
export async function openDesk({approve=false,allow=false,b=new Bench(),v={u:'in'},profile={id:'weft'},hasDraft=()=>false}={}){
  const reviews=[],contacts=[];
  const desk=new Desk({b,v,review:async view=>{reviews.push(view);return typeof approve==='function'?approve(view):approve;},
    origin:new URL(base).origin,hasDraft});
  const engine=new TableNetwork({originUrl:base,desk,profile,permit:async(...args)=>{contacts.push(args);return typeof allow==='function'?allow(...args):allow;},model});
  await engine.loadTop();
  return {engine,desk,reviews,contacts,b,v};
}
