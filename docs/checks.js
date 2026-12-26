import { start,save } from './loom/leaf.js';
import { $,tr as t,ico,esc } from './loom/ui.js';
import { probe } from './network/probe.js';

let results,failed,loading;
const copy=()=>({
  published:[t('Read the published graph','Leer la red publicada'),t('Load this site’s network from its manifest and find the front agent.','Leer el manifiesto y localizar el agente principal de este sitio.')],
  invalid:[t('Refer to a missing tool','Llamar a una herramienta ausente'),t('Add a reference in a copy. The validator must refuse the graph.','Añadir una referencia a una copia. El validador debe rechazarla.')],
  cycle:[t('Loop back to a caller','Volver al punto de partida'),t('Reject a proposed return from Selvedge to the active PieceParcel network.','Rechazar la vuelta desde Selvedge a la red activa de PieceParcel.')],
  limits:[t('Exceed a turn budget','Exceder los límites por mensaje'),t('Reject agent call 25, remote call 5 and a late turn using a test clock.','Rechazar la llamada 25 a agentes, la 5 a terceros y el exceso de tiempo con un reloj de prueba.')],
  origin:[t('Check an unlisted site','Probar un sitio ajeno'),t('Only the approved origin should pass this filter. At the table, an exact URL and one-time permission are also required.','Solo el origen permitido debe pasar. En la mesa se exige además la URL exacta y permiso para cada uso.')],
  private:[t('Keep private fields local','Retener los campos privados'),t('Pass three illustrative fields to the outbound filter. None should leave.','Pasar tres campos de ejemplo por el filtro de salida. Ninguno debe salir.')],
  router:[t('Keep the caller’s router','Conservar el proveedor principal'),t('Resolve the peer with the active browser model setting.','Resolver la red externa con el modelo del navegador activo.')]
});
function paint(){
  const labels=copy();
  const passed=results?.filter(x=>x.pass).length;
  $('#bench').innerHTML=`<section class="labIntro">
    <div class="kicker">${ico('compass')} Open Agentic Web</div>
    <h1>${t('Where does a request stop?','¿Hasta dónde llega una petición?')}</h1>
    <p class="lede">${t('Run the same checks the agents use. These exercises work on a copy in this tab. They never contact the partner or a model.','Prueba las mismas funciones que usan los agentes. Las pruebas trabajan con una copia en esta pestaña. No contactan al otro sitio ni a un modelo.')}</p>
    <div class="inline"><button class="primary" id="run" ${loading?'disabled':''}>${ico('next')} ${t('Run checks','Ejecutar pruebas')}</button>
    ${results?`<button class="under" id="download">${t('Download report','Descargar informe')} ${ico('save',15)}</button>`:''}</div>
    <p class="saveHint">${t('This exercise covers local guards. It cannot certify a live provider, a real private session or a contest score.','Este ejercicio cubre los controles locales. No evalúa un proveedor real, una sesión privada ni la puntuación del concurso.')}</p>
    <p class="refs"><a href="./agent-manifest.json">Manifest</a> · <a href="./pieceparcel.hocon">HOCON</a> · <a href="./network/probe.js">${t('Source','Código')}</a></p>
  </section>
  <section class="runs">
    <div role="status"><h2>${failed?t('Couldn’t load the network','No se pudo abrir la red'):loading?t('Running…','En curso…'):results?passed+' / '+results.length+' '+t('as expected','según lo previsto'):t('Seven checks','Siete pruebas')}</h2></div>
    ${Object.entries(labels).map(([key,[name,description]],i)=>{
      const row=results?.find(x=>x.test===key);
      return `<div class="runItem"><div class="runNo ${row?(row.pass?'right':'wrong'):''}">${row?ico(row.pass?'check':'x',16):'0'+(i+1)}</div>
        <div><strong>${name}</strong><p>${description}</p>${row?`<details><summary>${row.pass?t('Expected result','Resultado esperado'):t('Unexpected result','Resultado inesperado')}</summary>
          <code>${esc(row.evidence)}</code></details>`:''}</div></div>`;
    }).join('')}
  </section>`;
  $('#run').onclick=run;
  if($('#download'))$('#download').onclick=()=>save(JSON.stringify({kind:'pieceparcel-local-checks/1',results},null,2),'pieceparcel-network.json');
}
async function run(){
  if(loading)return;
  loading=true;results=null;failed=false;paint();
  try{
    const base=new URL('.',import.meta.url).href.replace(/\/$/,'');
    const read=async path=>{
      const r=await fetch(path,{credentials:'omit',mode:'same-origin',cache:'no-store',redirect:'error'});
      if(!r.ok)throw Error('Network unavailable.');
      return r.json();
    };
    const manifest=await read('./agent-manifest.json');
    const net=await read(manifest.networks[0].hocon);
    results=probe(manifest,net,base);
  }catch{failed=true;}
  loading=false;paint();$('.runs').scrollIntoView({block:'nearest'});
}
start(paint);
