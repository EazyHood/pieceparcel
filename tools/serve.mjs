// Local, static, read-only. A second loopback origin can serve just the public
// pattern network when working on site-to-site composition without internet.
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../docs/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.hocon':'text/plain; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.md':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8'};
const port=Number(process.env.PIECEPARCEL_PORT||5485);
const host='127.0.0.1';
const peer=process.argv.includes('--peer');
const local=process.argv.includes('--local');
const test=process.argv.includes('--test');
const runPort=peer?port+1:port;
http.createServer(async(req,res)=>{
  try{
    if(![host+':'+runPort,'localhost:'+runPort].includes(req.headers.host))throw Error();
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
    const url=new URL(req.url,'http://'+host+':'+runPort);
    const path=decodeURIComponent(url.pathname);
    if(path==='/'||path==='/pieceparcel'){res.writeHead(302,{Location:peer?'/selvedge/':'/pieceparcel/'}).end();return;}
    if(test&&path==='/health'){res.writeHead(200).end('PieceParcel '+runPort);return;}
    if(!path.startsWith(peer?'/selvedge/':'/pieceparcel/'))throw Error();
    const part=peer?path.slice(1):path.slice('/pieceparcel/'.length);
    if(/[:\\\0]/.test(part)||part.includes('..')||/LEEME\.md/i.test(part))throw Error();
    let file=resolve(root,part);
    if(!file.startsWith(resolve(root)+sep)&&file!==resolve(root))throw Error();
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const type=types[extname(file)];
    if(!type)throw Error();
    let data=await readFile(file);
    if(local&&!peer&&/\.(json|js|hocon|html)$/.test(file)&&!file.includes(sep+'runtime'+sep)) {
      data=Buffer.from(data.toString().replaceAll('https://raw.githubusercontent.com/EazyHood/pieceparcel/main/docs/selvedge','http://127.0.0.1:'+(port+1)+'/selvedge').replaceAll('https://raw.githubusercontent.com','http://127.0.0.1:'+(port+1)));
    }
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff','Content-Length':data.length});
    res.end(req.method==='HEAD'?undefined:data);
  } catch {res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found');}
}).listen(runPort,host,()=>console.log('http://'+host+':'+runPort+(peer?'/selvedge/':'/pieceparcel/')));
