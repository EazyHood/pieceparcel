// Produces a self-contained, file:// version. Only the approved local modules below can be linked.
// All transformations happen at build time. No dynamic code execution or network at run time.
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { posix,resolve } from 'node:path';
import { portableView } from './portable-view.mjs';
const root=new URL('../',import.meta.url);
const read=async name=>(await readFile(new URL(name,root),'utf8')).replace(/\r\n/g,'\n');
const asset=async(name,type)=>'data:'+type+';base64,'+(await readFile(new URL('docs/art/'+name,root))).toString('base64');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const order=['loom/units.js','loom/patterns.js','loom/remnant-text.js','loom/ui.js','loom/leaf.js',
  'examples/example.js','parcel-check.mjs','carry.js','check.js'];
async function link(art,files,version){
  // This small source set uses named imports and declaration exports only.
  // Compile isolated scopes, reject any unknown source or new dependency shape.
  const imports=new Map(order.map(name=>[name,new Set()]));
  const sources=new Map();
  for(const name of order){
    if(name==='loom/leaf.js'){
      sources.set(name,`const {start,fileLink,patch,save,fabricURL}=(${portableView.toString().replace(/\r\n/g,'\n')})(mods['loom/ui.js'],${json(art)},${json(files)},${json(version)});`);
      for(const k of ['$','ico','tr','language','lang'])imports.get('loom/ui.js').add(k);
      continue;
    }
    const text=await read('docs/'+name);
    const code=text.replace(/^import\s*\{([^}]+)\}\s*from\s*'(\.[^']+)';/gm,(_,names,spec)=>{
      const key=posix.join(posix.dirname(name),spec);
      if(!sources.has(key))throw Error('Unsupported dependency '+key);
      const list=names.split(',').map(item=>{
        const match=/^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(item);
        if(!match)throw Error('Unsupported binding '+item);
        const [,field,alias]=match;
        imports.get(key).add(field);
        return alias?field+':'+alias:field;
      });
      return 'const {'+list.join(',')+'}=mods['+json(key)+'];';
    }).replace(/^export (?=(?:const|function|async function) )/gm,'');
    if(/^\s*(?:export|import)\b|\bimport\s*[.(]/m.test(code))throw Error('Module form outside the offline subset '+name);
    sources.set(name,code);
  }
  const code=["'use strict';","const mods=Object.create(null);"];
  for(const [key,source] of sources)code.push('mods['+json(key)+']=(()=>{\n'+source+'\nreturn {'+[...imports.get(key)].join(',')+'};\n})();');
  return code.join('\n');
}
export async function build(){
  const {version}=JSON.parse(await read('package.json'));
  const art={'mark.svg':await asset('mark.svg','image/svg+xml')};
  for(const [kind,count]of [['f',9],['seam',4]])for(let i=0;i<count;i++){
    const name=kind+i+'.webp';
    art[name]=await asset(name,'image/webp');
  }
  const files={};
  for(const name of ['five-kits.json','packed-example.json','offcuts.csv']){
    files['examples/'+name]=await readFile(new URL('docs/examples/'+name,root),'utf8');
  }
  const script=await link(art,files,version);
  if(/<\/script/i.test(script))throw Error('Unexpected end tag');
  const scriptHash=createHash('sha256').update(script).digest('base64');
  const csp="default-src 'none'; script-src 'sha256-"+scriptHash+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'";
  let css=(await Promise.all(['table','studio','carry'].map(n=>read('docs/'+n+'.css')))).join('\n');
  const urls={'table.webp':await asset('table.webp','image/webp')};
  for(const name of ['dm-sans','fraunces','ibm-plex-mono'])urls[name+'.woff2']=await asset(name+'.woff2','font/woff2');
  css=css.replace(/url\(["']\.\/art\/([a-z0-9.-]+)["']\)/g,(_,name)=>{
    if(name==='f0.webp')return 'var(--f0)';
    if(name==='table.webp')return 'var(--mat)';
    if(!Object.hasOwn(urls,name))throw Error('Unknown asset '+name);
    return 'url("'+urls[name]+'")';
  });
  css+=':root{--mat:url("'+urls['table.webp']+'")}#notices{width:min(var(--page),calc(100% - 2 * var(--margin)));margin:16px auto 34px;font-size:14px;color:var(--muted)}#notices summary{cursor:pointer}#notices p,#notices h3{margin:14px 0}#notices pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}';
  if(/<\/style|url\(["']?\./i.test(css))throw Error('Unexpected stylesheet content');
  const notices=[];
  for(const [name,path] of [['PieceParcel','LICENSE'],['DM Sans','docs/art/dm-sans-license.txt'],
    ['Fraunces','docs/art/fraunces-license.txt'],['IBM Plex Mono','docs/art/ibm-plex-mono-license.txt']]){
    notices.push('<h3>'+name+'</h3><pre>'+esc(await read(path))+'</pre>');
  }
  const page=(await read('docs/check.html'))
    .replace(/<meta http-equiv="Content-Security-Policy".*?>/,()=>'<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
    .replace(/  <link .*?>\n/g,'')
    .replace('</head>',()=>'<link rel="icon" type="image/svg+xml" href="'+art['mark.svg']+'">\n<style>'+css+'</style>\n</head>')
    .replace('<footer></footer>',()=>'<footer></footer>\n<details id="notices"><summary>Credits</summary><p></p>'+notices.join('\n')+'</details>')
    .replace('<script type="module" src="./check.js"></script>',()=>'<script type="module">'+script+'</script>');
  if(!page.includes(scriptHash)||!page.includes(script)||!page.includes(css)||/<(?:link|script) [^>]*(?:src|href)="\./.test(page))throw Error('Check the template');
  return page;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [name='pieceparcel-check.html',...rest]=process.argv.slice(2);
  if(rest.length||!name.toLowerCase().endsWith('.html'))throw Error('Usage: node tools/portable-check.mjs [name.html]');
  const page=await build();
  await writeFile(name,page,{flag:'wx'});
  console.log('Wrote',name,Buffer.byteLength(page),'bytes');
}
