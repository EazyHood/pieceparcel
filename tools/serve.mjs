// Local, static, read-only. A second loopback origin can serve just the public
// pattern network when working on site-to-site composition without internet.
import http from 'node:http';
import {readFile,stat,realpath} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=await realpath(fileURLToPath(new URL('../docs/',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.hocon':'text/plain; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.md':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8'};
const host='127.0.0.1';
function localAddress(port){return 'http://'+host+':'+port}
function site(port,peer,mirror,test){
  const runPort=peer?port+1:port;
  return http.createServer(async(req,res)=>{
    try{
      if(![host+':'+runPort,'localhost:'+runPort].includes(req.headers.host))throw Error();
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
      const url=new URL(req.url,localAddress(runPort));
      const path=decodeURIComponent(url.pathname);
      if(path==='/'||path==='/pieceparcel'){res.writeHead(302,{Location:peer?'/selvedge/':'/pieceparcel/'}).end();return}
      if(test&&path==='/health'){res.writeHead(200).end('PieceParcel '+runPort);return}
      if(!path.startsWith(peer?'/selvedge/':'/pieceparcel/'))throw Error();
      const part=peer?path.slice(1):path.slice('/pieceparcel/'.length);
      if(/[:\\\0]/.test(part)||part.includes('..')||/LEEME\.md/i.test(part))throw Error();
      let file=resolve(root,part);
      if(!file.startsWith(root+sep)&&file!==root)throw Error();
      if((await stat(file)).isDirectory())file=resolve(file,'index.html');
      const type=types[extname(file)];
      if(!type||await realpath(file)!==file)throw Error();
      let data=await readFile(file);
      if(mirror&&!peer&&/\.(json|js|hocon|html)$/.test(file)&&!file.includes(sep+'runtime'+sep)) {
        data=Buffer.from(data.toString()
          .replaceAll('https://raw.githubusercontent.com/EazyHood/pieceparcel/main/docs/selvedge',localAddress(port+1)+'/selvedge')
          .replaceAll('https://raw.githubusercontent.com',localAddress(port+1)));
      }
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff','Content-Length':data.length});
      res.end(req.method==='HEAD'?undefined:data);
    }catch{if(!res.headersSent)res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found')}
  });
}
export async function serve({port=Number(process.env.PIECEPARCEL_PORT||5485),pair=true,peer=false,mirror=pair,test=false}={}){
  if(!Number.isInteger(port)||port<1024||port>65534)throw Error('Choose a port from 1024 to 65534.');
  const running=[];
  let closing;
  const close=()=>closing??=Promise.all(running.map(server=>new Promise(done=>{
    server.close(done);server.closeAllConnections();
  })));
  try{
    for(const second of pair?[true,false]:[peer]){
      const server=site(port,second,mirror,test);
      await new Promise((ok,bad)=>{
        server.once('error',bad);
        server.listen(second?port+1:port,host,()=>{server.off('error',bad);ok()});
      });
      running.push(server);
    }
  }catch(error){await close();throw error}
  return {url:localAddress(port)+'/pieceparcel/',guest:localAddress(port+1)+'/selvedge',close};
}
export async function run(options){
  const service=await serve(options);
  const stop=()=>void service.close();
  for(const event of ['SIGINT','SIGTERM','SIGHUP'])process.once(event,stop);
  if(process.platform==='win32')process.once('SIGBREAK',stop);
  console.log(options.peer?service.guest+'/':service.url);
  if(options.pair)console.log(service.guest+'/');
  return service;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  await run({pair:false,peer:process.argv.includes('--peer'),mirror:process.argv.includes('--local'),test:process.argv.includes('--test')});
}
