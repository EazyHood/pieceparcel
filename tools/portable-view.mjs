// File-only navigation for Parcel Check. No runtime, persistent storage or import of the planner.
// The builder inlines this function with the actual UI module and immutable local resources.
export function portableView({$,ico,tr:t,language,lang},art,files,version){
  const fabricURL=ink=>art['f'+ink+'.webp'];
  for(const [key,url]of Object.entries(art)){
    if(/^(?:f|seam)[0-9]\.webp$/.test(key)){
      document.documentElement.style.setProperty('--'+key.slice(0,-5),'url("'+url+'")');
    }
  }
  function patch(ink,i,n){
    const x=100*((i*71)%13)/13,y=100*((i*31)%17)/17,seam=(i+Math.floor(i/n))%4;
    return `<div aria-hidden="true" class="patch" style="--texture:var(--f${ink});--thread:var(--seam${seam});--size:${n*65}%;background-position:${x.toFixed(2)}% ${y.toFixed(2)}%"></div>`;
  }
  function save(value,name,type){
    const href=URL.createObjectURL(new Blob([value],{type}));
    const a=document.createElement('a');
    a.href=href;a.download=name;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
  }
  const links=new Map();
  function fileLink(file,label){
    if(!Object.hasOwn(files,file))throw Error('Unknown example');
    const name=file.split('/').pop();
    if(!links.has(file))links.set(file,URL.createObjectURL(new Blob([files[file]],{type:name.endsWith('.json')?'application/json':'text/csv;charset=utf-8'})));
    return `<a download="${name}" href="${links.get(file)}">${label} ${ico('save',14)}</a>`;
  }
  function start(render){
    function apply(code){
      language(code);
      document.title='Parcel Check · PieceParcel';
      $('#top').innerHTML=`<div class="header">
        <div class="brand"><img src="${art['mark.svg']}" alt="" width="38" height="38"><span class="wordmark">PieceParcel</span></div>
        <span class="returnLink">${t('Offline','Sin conexión')} · ${version}</span>
        <button type="button" id="swap" class="soft">${t('Español','English')}</button></div>`;
      $('body>footer').innerHTML=`<b>${t('Practice files','Archivos de práctica')} · ${version}</b>
        <div class="inline">
          ${fileLink('examples/five-kits.json',t('Packet 2/5','Paquete 2/5'))}
          ${fileLink('examples/packed-example.json',t('Packed example 5/5','Ejemplo listo 5/5'))}
          ${fileLink('examples/offcuts.csv',t('Offcut CSV for both','CSV de sobrantes para ambos'))}
        </div>`;
      $('#notices summary').textContent=t('Credits and licenses','Créditos y licencias');
      $('#notices p').textContent=t(
        'PieceParcel by EazyHood. All examples are synthetic. Original patterns and seam textures. Cutting mat generated with OpenAI. Codex assisted in development, writing and checks. Fonts from Fontsource 6.0.0.',
        'PieceParcel de EazyHood. Ejemplos simulados. Estampados y texturas de costura originales. Base de corte generada con OpenAI. Codex ayudó con el desarrollo, los textos y las pruebas. Fuentes de Fontsource 6.0.0.');
      $('#swap').onclick=()=>{apply(lang()==='es'?'en':'es');$('#swap').focus({preventScroll:true})};
      render();
    }
    const languageHint=new URL(location.href).searchParams.get('lang')||navigator.language;
    apply(languageHint.startsWith('es')?'es':'en');
  }
  return {start,fileLink,save,patch,fabricURL};
}
