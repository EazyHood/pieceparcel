import { $,tr as t,language,lang,ico } from './ui.js';
const art=new URL('../art/',import.meta.url).href;
export const fabricURL=ink=>art+'f'+ink+'.webp';
const peer=document.body.classList.contains('selvedge');
const base=peer?'../':'./';
export const folder=base;
export const fileLink=(file,label)=>`<a download href="${base}${file}">${label} ${ico('save',14)}</a>`;
export function save(value,name,type='application/json'){
  const url=URL.createObjectURL(new Blob([value],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function start(render){
  const query=new URL(location.href);
  const apply=code=>{
    language(code);
    const current='?lang='+lang();
    document.title=(peer?'Selvedge':'Parcel Check')+' · PieceParcel';
    const brand=`<a class="brand" href="${base}${current}"><img src="${base}art/mark.svg" alt="" width="38" height="38"><span class="wordmark">PieceParcel</span></a>`;
    $('#top').innerHTML=`<div class="header">${brand}
      <a class="returnLink" href="${base}${current}">${ico('back',16)} ${t('Cutting table','Mesa de corte')}</a>
      <button class="soft" type="button" id="swap">${t('Español','English')}</button></div>`;
    $('footer').innerHTML=`<a class="returnLink" href="${base}${current}">${ico('back',16)} PieceParcel</a>
      <div class="inline">${peer?`<a href="./agent-manifest.json">Agent manifest</a><a href="./selvedge.hocon">HOCON</a><a href="../check.html${current}">Parcel Check</a>`:
      `<a href="./selvedge/${current}">Selvedge</a>${fileLink('parcel-check.mjs',t('Standalone verifier','Verificador independiente'))}`}
      <a href="${base}notices.txt" download="pieceparcel-licenses.txt">${t('Licenses (TXT)','Licencias (TXT)')}</a>
      <a href="https://github.com/EazyHood/pieceparcel">GitHub ↗</a></div>`;
    $('#swap').onclick=()=>{
      const code=lang()==='es'?'en':'es';
      query.searchParams.set('lang',code);history.replaceState(null,'',query);
      apply(code);$('#swap').focus({preventScroll:true});
    };
    render();
  };
  apply((query.searchParams.get('lang')||navigator.language).startsWith('es')?'es':'en');
}
export function patch(ink,i,n,cls='',extra=''){
  const v=(i*71)%13,b=(i*31)%17,position=`${(v/13*100).toFixed(2)}% ${(b/17*100).toFixed(2)}%`;
  return `<div aria-hidden="true" class="patch ${cls}" ${extra} style="--texture:url(${art}f${ink}.webp);--thread:url(${art}seam${(i+Math.floor(i/n))%4}.webp);--size:${n*65}%;background-position:${position}"></div>`;
}
