// Character and lexical TF-IDF. This does not contain queries, responses,
// instructions, credentials or a list of regexes keyed by expected messages.
export const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
const stop=new Set(('the a an of do a me for in can at how to is it i on was into this am my be would you we that have these could with from are them and '+
  'la los las el de una un con mi si esto esta este que del al en es se para por y como hay puedes puede son ser los las quiero tengo lo por').split(' '));
const common=new Set('kits kit fabric tela square squares piezas pieza retal mesa bag bolsa please gracias'.split(' '));
export function features(s){
  const tokens=fold(s).replace(/\bf\d+\b/g,' fabricid ').replace(/\b[a-g]\d+\b/g,' gridslot ')
    .replace(/\d+(?:[.,]\d+)?/g,' num ').replace(/[^a-z]+/g,' ').trim().split(' ')
    .filter(v=>v&&!stop.has(v));
  const out=new Map();
  const put=(x,w)=>out.set(x,Math.max(w,out.get(x)||0));
  for(const [i,w] of tokens.entries()){
    const weight=common.has(w)?.57:w==='num'?.38:1;
    put('='+w,1.75*weight);
    const z='^'+w+'$';
    for(const n of [3,4])for(let j=0;j+n<=z.length;j++)put(z.slice(j,j+n),weight*(n===3?.7:.61));
    if(i)put(tokens[i-1]+':'+w,1.05);
  }
  return out;
}

export function vector(f,index){
  const z=[];
  let sq=0;
  for(const [k,w] of f){
    if(!Object.hasOwn(index,k))continue;
    const [id,idf]=index[k],value=w*idf;
    z.push([id,value]);sq+=value*value;
  }
  return z.sort((a,b)=>a[0]-b[0]).flatMap(([id,v])=>[id,Math.round(v/Math.sqrt(sq)*4096)]);
}
export function classify(s,model){
  const x=vector(features(s),model.index);
  const groups=model.labels.map(()=>[]);
  for(const [label,...y] of model.samples){
    let a=0,b=0,dot=0;
    while(a<x.length&&b<y.length){
      if(x[a]===y[b]){dot+=x[a+1]*y[b+1];a+=2;b+=2;}
      else if(x[a]<y[b])a+=2;
      else b+=2;
    }
    if(dot>0)groups[label].push(dot/(4096**2));
  }
  const ranking=groups.map((d,i)=>{
    d.sort((a,b)=>b-a);
    const [first=0,b=0,c=0,f=0]=d;
    return {name:model.labels[i],first,score:first+.35*b+.19*c+.11*f};
  }).sort((a,b)=>b.score-a.score);
  const [a,b]=ranking;
  return {name:a.name,nearest:a.first,margin:a.score-b.score,
    uncertain:a.first<.25||(a.first<.45&&a.score-b.score<.018)};
}
