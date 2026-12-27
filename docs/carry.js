import { compareRemnants } from './parcel-check.mjs';
import { sampleOffcuts } from './examples/example.js';
import { $,tr as t,ico,esc,lang,inkTitle } from './loom/ui.js';
import { fabricURL } from './loom/leaf.js';
import { dim } from './loom/units.js';
import { origin,target,fieldName,squareCm,mismatchText } from './loom/remnant-text.js';

let parent=null, example=false, result=null, issue=null, title='', selected=0, waiting=false, version=0;
const host=()=>$('#carry');
const format=x=>dim(x,'cm').replace('.',t('.',','));
const dimensions=r=>format(r.w)+' × '+format(r.h);
const measure=r=>format(r.x)+' → · '+format(r.y)+' ↓';
const area=a=>squareCm(a,lang());
const line=r=>t('Row ','Fila ')+r.line;
function speakLabel(r){
  const group=r.group,from=r.from,id=r.id,part=r.part,x=format(r.x),y=format(r.y);
  return line(r)+'. '+t(
    `Source ${from}, part ${part}. Destination group ${group}, ${id}. Width ${format(r.w)}, height ${format(r.h)}. From top left, ${x} right and ${y} down.`,
    `Origen ${from}, parte ${part}. Destino grupo ${group}, ${id}. Ancho ${format(r.w)}, alto ${format(r.h)}. Desde arriba a la izquierda, ${x} a la derecha y ${y} hacia abajo.`);
}
const safeID=s=>esc(String(s).slice(0,120));
const action=(id,text,style='soft',symbol='',extra='')=>`<button type="button" class="${style}" id="${id}" ${extra}>${symbol?ico(symbol,17):''}${text}</button>`;
function fact(label,value){
  return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
}
function flags(){
  return example||parent.worksheet.sample?t('Sample','Ejemplo'):t('File','Archivo');
}
function progress(){
  const w=parent.worksheet;
  if(!w.locked)return t('Draft · the cutting plan can still change','Borrador · el plano aún puede cambiar');
  if(!result?.finished)return t('Plan only · ','Solo plano · ')+w.packed.length+'/'+parent.count+t(' bags marked packed',' bolsas marcadas como listas');
  return t('All bags marked packed · check the fabric','Bolsas marcadas como listas · revisa la tela');
}
function receiptHead(){
  return `<div class="traceSummary">
    <span class="receiptID">${flags()} · ${t('Plan','Plano')} ${parent.batch}</span>
    <h2 id="traceHeading" tabindex="-1">${t('What goes to the next table?','¿Qué pasa a la siguiente mesa?')}</h2>
    <p>${t('Compare the offcut CSV with the packet above. Check each old and new label, print, role, size and position before sorting the fabric.','Compara el CSV de sobrantes con el paquete de arriba. Revisa las etiquetas de origen y destino, estampado, tipo, medidas y posición antes de repartir la tela.')}</p>
    <div class="traceButtons">
      <input id="receiptFile" type="file" accept=".csv,text/csv" hidden>
      ${action('chooseReceipt',t('Choose offcut CSV','Elegir CSV de sobrantes'),'primary','folder')}
      ${example?action('goodReceipt',t('Try matching list','Probar lista correcta'),'soft')+action('crossedReceipt',t('Try a shifted row','Probar fila desplazada'),'under'):''}
      ${(result||issue||waiting)?action('forgetReceipt',t('Clear list','Quitar lista'),'under','x'):''}
    </div>
    <p class="minor">${t('The files stay on this device. The cutting table is unchanged.','Los archivos se quedan en este equipo. La mesa de corte sigue intacta.')}</p>
  </div>`;
}
function instructions(){
  return `<div class="receiptNote">
    <h3>${t('Two files from one batch','Dos archivos de un solo lote')}</h3>
    <ol><li>${t('In Files, download the packet and export planned offcuts.','En Archivos, descarga el paquete y exporta los sobrantes previstos.')}</li>
    <li>${t('Load the JSON above. Here, select the CSV that starts with group,original,part.','Carga el JSON arriba. Aquí elige el CSV que empieza por group,original,part.')}</li>
    <li>${t('After a match, inspect a label or print a sheet of labels for the next team.','Si coinciden, revisa una etiqueta o imprime etiquetas para el equipo que sigue.')}</li></ol>
    <p class="minor">${t('Two batches with identical plans cannot be told apart by geometry. Match the real pieces before reusing them.','La geometría no distingue dos lotes con planos idénticos. Comprueba las piezas reales antes de reutilizarlas.')}</p></div>`;
}
function box(r,fill,stroke='none',width=1){
  return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" vector-effect="non-scaling-stroke"/>`;
}
function picture(r,fault=null){
  const f=parent.worksheet.stock.find(a=>a.id===r.from);
  const sheet=parent.sheets.find(a=>a.id===r.from);
  if(!f||!sheet)return '';
  const W=Math.max(f.w,r.x+r.w,fault?.prior?.x+fault?.prior?.w||0);
  const H=Math.max(f.h,r.y+r.h,fault?.prior?.y+fault?.prior?.h||0);
  const cut=parent.worksheet.size;
  const allCuts=sheet.cuts.map(c=>`M${c.x} ${c.y}h${cut}v${cut}h-${cut}Z`).join(' ');
  const scale=Math.max(W,H)/31;
  const num=fault?.reason==='overlap';
  const caption=num?t('Hatching marks the area assigned to two rows.','El rayado señala el área asignada a dos filas.'):
    fault?t('The dashed outline is the packet position. The solid box is the CSV position.','El contorno discontinuo es la posición del paquete. El continuo es la del CSV.'):
    t('The dark outline marks this label. Pale squares were allocated to bags.','El contorno oscuro identifica la etiqueta. Los cuadrados claros están asignados a bolsas.');
  const href=fabricURL(f.ink);
  const highlight=fault?'#a83b12':'#123d31';
  return `<figure class="fabricProof">
    <div class="marginal"><b>${f.id} · ${inkTitle(f.ink)}</b><span>${dimensions(f)}</span></div>
    <div class="traceMat"><svg role="img" aria-label="${caption}" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="traceSwatch" width="${scale*16}" height="${scale*16}" patternUnits="userSpaceOnUse"><image href="${href}" width="${scale*16}" height="${scale*16}" preserveAspectRatio="xMidYMid slice"/></pattern>
        <pattern id="traceCross" width="${scale}" height="${scale}" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="${scale}" height="${scale}" fill="#97300d"/><rect width="${scale*.48}" height="${scale}" fill="#fee0a0"/></pattern>
      </defs>
      ${box({x:0,y:0,w:f.w,h:f.h},'url(#traceSwatch)','#482b1a')}
      <path d="${allCuts}" fill="#f7f2e6" fill-opacity=".86" stroke="#8d8878" stroke-width=".8" vector-effect="non-scaling-stroke"/>
      ${sheet.offcuts.map(a=>box(a,'none','#fffbed',1.3)).join('')}
      ${num?box(fault.prior,'#f7d67b70','#183931',3):''}
      ${box(r,fault?'#ff8f4c66':'#ffffff08','#fffdf4',5)}
      ${box(r,'none',highlight,2.4)}
      ${num?box(fault.intersection,'url(#traceCross)','#641b12',1.7):''}
      ${fault?.wanted?`<g stroke-dasharray="6 4">${box(fault.wanted,'none','#19473a',3)}</g>`:''}
    </svg></div>
    <figcaption>${caption} ${t('Use the written dimensions.','Usa las medidas escritas.')}</figcaption></figure>`;
}
function value(r,field){
  if(['x','y','w','h'].includes(field))return format(r[field]);
  if(field==='ink')return inkTitle(r.ink)+' ('+(r.ink+1)+')';
  return field==='group'?'G'+r.group:String(r[field]);
}
function faultDetail(e){
  if(e.reason==='overlap')return `<dl class="receiptFacts">
    ${fact(line(e.prior)+' · '+origin(e.prior),measure(e.prior))}
    ${fact(line(e.row)+' · '+origin(e.row),measure(e.row))}
    ${fact(t('Shared area','Zona común'),dimensions(e.intersection))}</dl>`;
  if(e.reason==='mismatch')return `<dl class="receiptFacts">
    ${fact(t('Packet · ','Paquete · ')+fieldName(e.field,t),value(e.wanted,e.field))}
    ${fact('CSV · '+fieldName(e.field,t),value(e.row,e.field))}</dl>`;
  return '';
}
function failed(){
  const e=issue;
  const draw=e.reason==='overlap'||(e.reason==='mismatch'&&['x','y','w','h'].includes(e.field));
  return `<div class="failure">
    <div class="traceAlert" role="alert"><b>${t('Keep these offcuts separate','Separa estos sobrantes')}</b><p>${mismatchText(e,t)}</p></div>
    ${draw?picture(e.row,e):''}
    ${faultDetail(e)}
    <p>${t('Check the source packet and export the list again. Keep the current stock until the discrepancy is resolved.','Comprueba el paquete de origen y vuelve a exportar la lista. Conserva las telas actuales hasta aclarar la diferencia.')}</p>
    ${example&&title===':shift'?action('compareAgain',t('See the original coordinates','Ver las coordenadas originales'),'soft','undo'):''}</div>`;
}

function matched(){
  const count=result.records.length;
  const lead=`<div class="tracePass"><div>${ico('check',20)}<b>${t('List matches the packet','La lista coincide con el paquete')}</b></div>
    <p>${count} ${count===1?t('rectangle','rectángulo'):t('rectangles','rectángulos')} · ${result.groups} ${result.groups===1?t('group','grupo'):t('groups','grupos')} · ${area(result.areaTicks2)}</p>
    <p class="traceProgress">${progress()}</p></div>`;
  if(!count)return lead+`<p>${t('No offcuts to label on this plan.','El plano no tiene sobrantes que etiquetar.')}</p>`;
  const r=result.records[selected];
  const controls=`<div class="traceControls">
    ${action('tracePrev',t('Previous','Anterior'),'soft','prev',selected===0?'disabled':'')}
    <label><span>${t('Label','Etiqueta')}</span> <select id="pickRemnant">
      ${result.records.map((a,i)=>`<option aria-label="${t('Source ','Origen ')}${a.from}, ${t('part ','parte ')}${a.part}. ${t('Destination group ','Destino grupo ')}${a.group}, ${a.id}" value="${i}" ${selected===i?'selected':''}>${target(a)} · ${a.from} R${a.part}</option>`).join('')}
    </select></label>
    ${action('traceNext',t('Next','Siguiente'),'soft','next',selected===count-1?'disabled':'')}
  </div>`;
  return lead+controls+`<div id="traceDetails">
    ${picture(r)}
    <div class="labelFacts">
      <h3>${origin(r)} → ${target(r)}</h3>
      <dl class="receiptFacts">
        ${fact(line(r)+' · '+t('role','tipo'),r.role+' · '+t('print ','estampado ')+(r.ink+1))}
        ${fact(t('Width × height','Ancho × alto'),dimensions(r))}
        ${fact(t('From top left','Desde arriba a la izquierda'),measure(r))}
        ${fact(t('Area','Área'),area(r.w*r.h))}
      </dl>
      <p>${r.whole?t('Keep this rectangle whole. No cuts are planned here.','Conserva el retal entero. Aquí no se han previsto cortes.'):
        t('Use the original top left corner as the reference. Check the dimensions with a ruler.','Usa la esquina superior izquierda original como referencia. Comprueba la medida con la regla.')}</p>
    </div></div>
    <div class="traceButtons">
      ${action('printGroup',t('Print labels for ','Imprimir etiquetas de ')+'G'+r.group,'primary','print')}
      ${action('saveGroup',t('Save stock for ','Guardar telas de ')+'G'+r.group,'soft','save',result.finished?'':'disabled')}
    </div>
    ${result.finished?'':'<p class="traceCaution">'+t('Stock export is available with a matching list and a packet showing all bags packed. Keep the original CSV until then.','Puedes exportar las telas al cotejar una lista con un paquete que registre todas las bolsas listas. Mientras tanto conserva el CSV original.')+'</p>'}
    ${example&&title===':original'&&!result.finished?action('tryPackedExample',t('Open a separate sample with 5 of 5 packed','Abrir un ejemplo aparte con las 5 bolsas listas'),'under','bag'):''}
    <p class="minor">${t('Plans can share the same code. Write a unique physical lot on each label and measure each piece. The stock CSV uses new IDs. Keep the original files to trace them.','Dos planos pueden compartir el código. Escribe un lote físico distinto para cada tanda y mide cada pieza. El CSV de telas usa los códigos nuevos. Guarda los originales para rastrearlos.')}</p>`;
}
export function receiptStatus(){
  const label=t('Offcut CSV','CSV de sobrantes')+' · ';
  if(waiting)return label+t('still reading','lectura pendiente');
  if(issue)return label+t('not matched','sin verificar')+'. '+mismatchText(issue,t);
  if(!result)return label+t('not checked','sin comprobar');
  return label+t('matches','coincide')+' · '+result.records.length+' · '+area(result.areaTicks2)+'. '+progress()+'.';
}
function redraw(focus,show){
  const el=host();
  if(!parent){el.hidden=true;el.replaceChildren();return}
  el.hidden=false;
  const body=waiting?`<p role="status">${t('Reading the list…','Leyendo la lista…')}</p>`:issue?failed():result?matched():instructions();
  const label=title?(title===':original'||title===':shift')?
    (title===':original'?t('Matching example','Ejemplo correcto'):t('Shifted example','Ejemplo desplazado')):safeID(title.slice(5)):'';
  el.innerHTML=receiptHead()+`<section class="traceResult" tabindex="-1" id="traceResult" aria-label="${t('List comparison','Comparación de la lista')}">
    ${label?`<div class="traceSource">${label}</div>`:''}${body}</section>`;
  const focusNode=focus&&($('#'+focus)||$('#traceHeading'));
  if(focusNode){
    focusNode.focus({preventScroll:true});
    if(show)focusNode.scrollIntoView({block:'start'});
    else if(focusNode.getBoundingClientRect().top<0||focusNode.getBoundingClientRect().bottom>innerHeight)focusNode.scrollIntoView({block:'center'});
  }
}
function forget(){
  version++;result=issue=null;selected=0;title='';waiting=false;
  $('#receiptLive').replaceChildren();
  $('#receiptLabels').replaceChildren();
}
export function showReceipt(packet,isExample=false){
  if(parent!==packet||example!==isExample)forget();
  parent=packet;example=isExample;
  redraw();
}
export function focusReceipt(){
  if(!parent)return;
  $('#traceHeading').focus({preventScroll:true});host().scrollIntoView({block:'start'});
}
export async function readReceipt(kind,files=null){
  if(!parent||(!example&&kind!=='file'))return;
  forget();
  const turn=version;
  let text;
  try{
    if(kind==='file'){
      if(!files||files.length!==1||files[0].size>96000)throw Object.assign(Error('size'),{reason:'size'});
      const file=files[0];
      title='file-'+file.name;waiting=true;redraw();
      text=await file.text();
      if(turn!==version)return;
    }else{
      title=kind==='original'?':original':':shift';
      text=kind==='original'?sampleOffcuts:sampleOffcuts.replace('53.34,17.78','59.69,17.78');
    }
    result=compareRemnants(parent,text);
    if(kind==='original'&&result.records.length>=2)selected=1;
  }catch(e){
    if(turn!==version)return;
    issue=e;result=null;
  }
  waiting=false;
  redraw('traceResult',true);
}
function setLabel(n,source){
  if(!result||!Number.isInteger(n)||!result.records[n])return;
  selected=n;
  const r=result.records[n];
  const to=(source==='tracePrev'&&!n)||(source==='traceNext'&&n===result.records.length-1)?'pickRemnant':source;
  redraw(to,false);
  $('#receiptLive').textContent=speakLabel(r);
}
function pageLabels(rows){
  const out=[], pages=Math.ceil(rows.length/8);
  for(let idx=0;idx<rows.length;idx+=8){
    const body=rows.slice(idx,idx+8).map(r=>`<article class="cutTag">
      <div class="tagTop"><strong>${t('Plan','Plano')} ${parent.batch}</strong><b>${flags()}</b></div>
      <h2>${target(r)} <small>${r.role} · ${inkTitle(r.ink)} · ${r.ink+1}</small></h2>
      <b class="tagDim">${dimensions(r)}</b>
      <p>${t('From','De')} ${origin(r)} · ${line(r)}</p>
      <p>${t('Top left','Origen')} · ${measure(r)}</p>
      <p>${r.whole?t('Whole rectangle','Retal entero'):t('Offcut','Sobrante')} · ${t('Check with a ruler','Revisa con regla')}</p>
      <p class="tagEnd">${progress()}</p>
      <p class="tagMark">${t('Physical lot','Lote físico')} <span></span> <i></i> ${t('Measured','Medido')}</p></article>`).join('');
    out.push(`<section class="tagSheet">
      <header><b>PieceParcel · ${parent.batch} · G${rows[0].group}</b><span>${t('Labels','Etiquetas')} · ${1+idx/8} / ${pages}</span></header>
      <div class="tagGrid">${body}</div>
      <footer>${t('Cut around each label. Keep with the fabric. Coordinates are measured from the top left of the original sheet.','Recorta cada etiqueta y guárdala con la tela. Mide las coordenadas desde arriba a la izquierda del retal original.')}</footer>
    </section>`);
  }
  return out.join('');
}
function transfer(print){
  if(!result?.records[selected])return;
  const group=result.records[selected].group, rows=result.records.filter(r=>r.group===group);
  if(print){
    const host=$('#receiptLabels');host.innerHTML=pageLabels(rows);
    try{window.print()}finally{host.replaceChildren()}
    return;
  }
  // Only enable actual stock export after all bags are recorded. The comparison never edits the workshop.
  if(!result.finished)return;
  const contents=['id,role,width_cm,height_cm,print',...rows.map(r=>[r.id,r.role,r.w/20000,r.h/20000,r.ink+1].join(','))].join('\r\n')+'\r\n';
  const url=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=(example||parent.worksheet.sample?'SAMPLE-':'')+parent.batch+'-G'+group+'-stock.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  $('#receiptLive').textContent=t('Download requested for ','Descarga solicitada para ')+'G'+group;
}
host().addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||!parent)return;
  switch(b.id){
    case 'chooseReceipt':$('#receiptFile').click();break;
    case 'goodReceipt':case 'compareAgain':readReceipt('original');break;
    case 'crossedReceipt':readReceipt('shift');break;
    case 'traceNext':setLabel(selected+1,b.id);break;
    case 'tracePrev':setLabel(selected-1,b.id);break;
    case 'forgetReceipt':forget();redraw('chooseReceipt',false);break;
    case 'printGroup':transfer(true);break;
    case 'saveGroup':transfer(false);break;
  }
});
host().addEventListener('change',e=>{
  if(!parent)return;
  if(e.target.id==='receiptFile'&&e.target.files.length)readReceipt('file',e.target.files);
  if(e.target.id==='pickRemnant')setLabel(Number(e.target.value),'pickRemnant');
});
