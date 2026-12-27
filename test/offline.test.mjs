import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {serve} from '../tools/serve.mjs';

async function freePair(){
  const s=createServer();
  s.listen(0,'127.0.0.1');await once(s,'listening');
  const port=s.address().port;
  await new Promise(done=>s.close(done));
  return port===65535?port-1:port;
}
test('offline origins serve only the product and its partner and close together',async()=>{
  let service,port;
  for(let n=0;n<6&&!service;n++){
    port=await freePair();
    try{service=await serve({port})}catch(e){if(e.code!=='EADDRINUSE')throw e}
  }
  assert(service);
  const {url,guest}=service;
  try{
    const main=await fetch(url),peer=await fetch(guest+'/agent-manifest.json');
    assert.equal(main.status,200);assert.equal(peer.status,200);
    assert.match(await main.text(),/PieceParcel/);
    assert.equal((await peer.json()).networks[0].name,'selvedge');
    assert.equal(new URL(guest).port,String(port+1));
    assert((await (await fetch(url+'network/session.js')).text()).includes(guest));
    assert.equal((await fetch(url+'check.html',{method:'HEAD'})).status,200);
    assert.equal((await fetch(url+'check.html',{method:'POST'})).status,405);
    for(const path of [url+'package.json',url+'LEEME.md',url+'../test',guest+'/../pieceparcel/'])assert.equal((await fetch(path)).status,404);
    await assert.rejects(serve({port}),{code:'EADDRINUSE'});
  }finally{await service.close();await service.close()}
  const repeat=await serve({port});
  await repeat.close();
  await assert.rejects(serve({port:65535}),/port/);
});
test('a busy workshop port releases the temporary partner without touching its neighbor',async()=>{
  const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');
  const port=s.address().port;
  try{
    if(port===65535)return;
    await assert.rejects(serve({port}),{code:'EADDRINUSE'});
    assert(s.listening);
    const probe=createServer();
    try{
      probe.listen(port+1,'127.0.0.1');await once(probe,'listening');
    }finally{probe.close()}
  }finally{await new Promise(done=>s.close(done))}
});
