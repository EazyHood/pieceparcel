import {showReceipt,readReceipt,focusReceipt,receiptStatus} from './carry.js';
import { verify } from './parcel-check.mjs';
import { example } from './examples/example.js';
import { start,patch,save,fileLink,fabricURL } from './loom/leaf.js';
import { $,tr as t,ico,esc,lang } from './loom/ui.js';
import { squareCm } from './loom/remnant-text.js';
import { exact } from './loom/units.js';

let active=null,report=null,display='intro',unit='in',name='',error='',bag=1,slot=1,generation=0,source='example';
const demo=()=>source==='example'||source==='ready';
const title=(en,es)=>`<h1>${t(en,es)}</h1>`;
const checks=()=>[
  t('Cuts stay inside each fabric, with no overlap.','Cada corte queda dentro de su retal y sin solapes.'),
  t('Cut area plus offcuts equals the original area.','La suma de cortes y sobrantes coincide con el área original.'),
  t('Each bag slot has exactly one square of the right role.','Cada posición de cada bolsa tiene una sola pieza del tipo correcto.'),
  t('A packed bag only uses fabric marked as cut.','Cada bolsa lista usa únicamente retales registrados como cortados.')
];
function drawing(){
  const fabric=example.worksheet.stock.find(f=>f.id==='F1');
  const sheet=example.sheets.find(f=>f.id==='F1');
  const k=example.worksheet.size,scale=315/fabric.w,H=fabric.h*scale;
  return `<div class="manifestSheet" aria-hidden="true">
    <div class="ticketHead"><span>${ico('cut',17)} F1</span><span>${example.batch}</span></div>
    <svg viewBox="0 0 315 ${H}" width="100%" role="presentation">
      <defs><pattern id="scrap" patternUnits="userSpaceOnUse" width="9" height="9"><path d="M-1 1 1-1M0 9 9 0M8 10 10 8" stroke="#c6c4b8" stroke-width="1"/></pattern>
      <pattern id="print" patternUnits="userSpaceOnUse" width="186" height="186"><image href="${fabricURL(0)}" width="186" height="186" preserveAspectRatio="xMidYMid slice"/></pattern></defs>
      <rect width="315" height="${H}" fill="url(#scrap)"/>
      ${sheet.cuts.map(c=>`<g transform="translate(${c.x*scale} ${c.y*scale})"><rect width="${k*scale}" height="${k*scale}" fill="url(#print)" stroke="#fff9ed" stroke-width="1.5"/><circle cx="${k*scale/2}" cy="${k*scale/2}" r="10" fill="#fdf8eb"/><text x="${k*scale/2}" y="${k*scale/2+4}" text-anchor="middle" font-size="12" fill="#154b45">${c.bag}</text></g>`).join('')}
    </svg>
    <div class="ticketBottom"><strong>${t('Sample · bag numbers','Ejemplo · números de bolsa')}</strong>
      <span>${sheet.cuts.length} × ${exact(k,'in')}</span></div>
    <div class="seal">${ico('check',43)}</div></div>`;
}
function panel(){
  const open=display==='intro';
  return `<section class="checkAside">
    <div class="kicker">${ico('bag',19)} Parcel Check</div>
    ${title('Do the cuts add up?','¿Cuadran los cortes?')}
    <p class="lede">${t('Check a volunteer’s packet before cutting, then compare the offcut list. The files stay in this tab. The cutting table stays as it was.','Revisa el paquete antes de cortar y compara la lista de sobrantes. Los archivos se quedan aquí. Tu mesa de corte se conserva.')}</p>
    <div id="dropZone">
      <input type="file" accept="application/json,.json" id="parcel" hidden>
      <button class="primary" id="choose">${ico('folder')} ${t('Choose a packet','Elegir paquete')}</button>
      <span>${t('or drop a .json file here','o suelta un archivo .json aquí')} · 1 MB</span>
    </div>
    <div class="examples">
      <button class="under" id="tryGood">${t('Try five kits','Probar cinco kits')}</button>
      <button class="under" id="tryBad">${t('Try an overlap','Probar un solape')}</button>
      <button class="under" id="tryShift">${t('Try a shifted CSV row','Probar una fila desplazada del CSV')}</button>
    </div>
    <details class="specNote" ${open?'open':''}><summary>${t('What this proves','Qué comprueba')}</summary>
      <ul>${checks().map(c=>`<li>${c}</li>`).join('')}</ul>
      <p>${t('Checks the geometry and the recorded counts. It cannot certify real measurements, physical work or who made the file. The editor also checks its own layout before reopening a packet.','Comprueba la geometría y el registro. No certifica medidas reales, trabajo físico ni autoría. Al reabrir un paquete, el editor también comprueba que el plano coincida con el suyo.')}</p>
    </details>
  </section>`;
}
const slotName=(n,i)=>String.fromCharCode(65+Math.floor((i-1)/n))+((i-1)%n+1);
function locator(){
  const s=active.worksheet,n=s.mask.length;
  const id=active.bags[bag-1].from[slot-1];
  const f=s.stock.find(f=>f.id===id),cut=active.sheets.find(r=>r.id===id).cuts.find(c=>c.bag===bag&&c.slot===slot);
  const point=slotName(n,slot);
  const u=v=>exact(v,unit);
  return `<div class="finderHead">
    <h3>${t('Trace a square','Rastrear una pieza')}</h3>
    <label>${t('Bag','Bolsa')} <select id="bagNum">${active.bags.map(b=>`<option value="${b.no}" ${b.no===bag?'selected':''}>${b.no}</option>`).join('')}</select></label>
    <div class="segment">${['in','cm'].map(v=>`<button data-unit="${v}" aria-pressed="${v===unit}">${v==='cm'?'cm':t('in','pulg')}</button>`).join('')}</div>
  </div>
  <div class="lookup">
    <div class="proofBlock" role="group" aria-label="${t('Bag grid','Piezas de la bolsa')}" style="--n:${n}">${active.bags[bag-1].from.map((id,i)=>{
      const ink=s.stock.find(f=>f.id===id).ink;
      return `<button aria-label="${slotName(n,i+1)} · ${id}" data-cell="${i+1}" tabindex="${i+1===slot?0:-1}" aria-describedby="arrowHelp" aria-pressed="${i+1===slot}">${patch(ink,i,n)}<span>${id}</span></button>`;
    }).join('')}</div>
    <div class="proofText">
      <small id="arrowHelp">${t('Use arrow keys to move between squares.','Usa las flechas para cambiar de pieza.')}</small>
      <strong>${point} → ${id}</strong><span>${t('Role','Tipo')} ${f.role} · ${u(s.size)} × ${u(s.size)}</span>
      <div class="where" aria-hidden="true" style="aspect-ratio:${f.w}/${f.h};max-width:min(100%,${100*f.w/f.h}px)">
        <i style="left:${cut.x/f.w*100}%;top:${cut.y/f.h*100}%;width:${s.size/f.w*100}%;height:${s.size/f.h*100}%"></i></div>
      <p>${t('From the top left of ','Desde arriba a la izquierda en ')}${id} <b>${u(cut.x)}</b> → · <b>${u(cut.y)}</b> ↓</p>
      <p>${s.packed.includes(bag)?t('Bag marked packed','Bolsa marcada como lista'):s.cut.includes(id)?t('Sheet marked cut','Retal marcado como cortado'):t('Sheet still to cut','Retal pendiente de corte')}</p>
    </div>
  </div>`;
}

function output(){
  if(display==='intro')return `<div class="examplePhoto">${drawing()}</div>`;
  if(display==='busy')return `<div role="status">${t('Checking your packet…','Verificando el paquete…')}</div>`;
  const label=source==='file'?esc(name):source==='ready'?t('Separate sample · 5 of 5 marked packed','Ejemplo aparte · 5 de 5 marcadas como listas'):source==='bad'?t('Overlapping sample','Ejemplo con solape'):t('Five-kit sample','Ejemplo de cinco kits');
  if(display==='bad'){
    const id=/^Overlap F\d{1,2}$/.test(error)?error.split(' ')[1]:'';
    const problem=id?t(`Two rectangles on ${id} cover the same patch of fabric. Check their coordinates before making any cuts.`,
      `Dos rectángulos de ${id} ocupan la misma tela. Revisa sus coordenadas antes de cortar.`):
      error==='size'?t('Choose one JSON packet up to 1 MB.','Elige un paquete JSON de hasta 1 MB.'):
      t('Ask the sender for a fresh packet and check its batch mark. A pattern file or stock CSV goes to the cutting table.','Pide otro paquete y revisa su código de lote. Un archivo de patrón o inventario CSV se abre en la mesa de corte.');
    return `<div class="proofResult failed" role="alert">
      <div class="sampleLabel">${label}</div>
      <h2>${ico('x',25)} ${id?t(`Overlap on ${id}`,`Solape en ${id}`):t('Check failed','Error de verificación')}</h2>
      <p>${problem}</p>
      ${source==='bad'?`<div class="collision" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <p>${t('In this example two adjacent cuts were placed at the same coordinates. The piece count still looks right.','En este ejemplo, dos cortes contiguos quedaron en las mismas coordenadas. El número de piezas parece correcto.')}</p>`:''}
      <code>${esc(error)}</code>
      <button class="soft" id="clear">${t('Clear','Limpiar')}</button></div>`;
  }
  const fields=[
    [t('Kits','Kits'),report.kits+' / '+active.worksheet.goal],
    [t('Squares','Piezas'),report.pieces],
    [t('Packed','Listas'),report.packed],
    [t('Sheets','Retales'),report.sheets]
  ];
  return `<div class="proofResult">
    <div class="sampleLabel">${label}</div>
    <div class="passLine"><h2>${ico('check',24)} ${t('Packet geometry checks out','Geometría del paquete verificada')}</h2><code>${report.batch}</code></div>
    <dl>${fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div class="proofFoot">
      <button class="primary" id="toReceipt">${ico('ruler',17)} ${t('Compare offcuts','Comparar sobrantes')}</button>
      <button class="soft" id="report">${ico('save',16)} ${t('Check report','Informe')}</button>
      ${demo()?fileLink(source==='example'?'examples/five-kits.json':'examples/packed-example.json',t('Sample packet','Paquete de ejemplo')):''}
      <button class="under" id="clear">${t('Clear','Limpiar')}</button>
    </div>
    ${report.kits?`<div id="locator">${locator()}</div>`:`<p>${t('A valid plan with no complete kits. Look for shortages before cutting.','El plano es válido, pero no hay kits completos. Revisa los faltantes antes de cortar.')}</p>`}
  </div>`;
}
function paint(focus=false){
  $('#bench').innerHTML=panel()+`<section id="verdict" aria-label="${t('Check result','Resultado')}" tabindex="-1">${output()}</section>`;
  $('#choose').onclick=()=>$('#parcel').click();
  $('#parcel').onchange=e=>{if(e.target.files?.length)run('file',e.target.files);};
  $('#tryGood').onclick=()=>run('example');
  $('#tryBad').onclick=()=>run('bad');
  $('#tryShift').onclick=()=>{run('example');readReceipt('shift')};
  showReceipt(display==='ok'?active:null,demo());
  if($('#toReceipt'))$('#toReceipt').onclick=focusReceipt;
  const drop=$('#dropZone');
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();run('file',e.dataTransfer.files);};
  if($('#clear'))$('#clear').onclick=()=>{
    generation++;
    active=null;report=null;error='';name='';display='intro';paint();
    $('#choose').focus();
  };
  if($('#report'))$('#report').onclick=()=>{
    const record=[t('Parcel Check · packet geometry verified','Parcel Check · geometría del paquete verificada'),report.batch,receiptStatus(),
      t('Kits planned','Kits previstos')+' '+report.kits,t('Squares planned','Piezas previstas')+' '+report.pieces,
      t('Bags recorded complete','Bolsas marcadas como listas')+' '+report.packed,
      t('Offcuts and untouched material','Sobrantes y tela intacta')+' '+squareCm(report.unusedTicks2,lang()),
      ...checks(),t('This verifies file consistency only. Check the physical pieces separately.','Solo se comprueba la coherencia del archivo. Revisa las piezas físicas por separado.')];
    if(demo()||active.worksheet.sample)record.unshift(t('SAMPLE','EJEMPLO'));
    save(record.join('\n')+'\n',(demo()||active.worksheet.sample?'SAMPLE-':'')+report.batch+'-'+lang()+'.txt','text/plain');
  };
  if(focus){$('#verdict').focus({preventScroll:true});$('#verdict').scrollIntoView({block:'nearest'});}
}
async function run(mode,files){
  const token=++generation;
  source=mode;name='';report=null;active=null;error='';bag=1;slot=1;
  let data;
  try{
    showReceipt(null);
    if(mode==='file'){
      if(!files||files.length!==1||files[0].size>1000000)throw Error('size');
      const file=files[0];name=file.name.slice(0,118);
      display='busy';paint();
      const raw=await file.text();
      if(token!==generation)return;
      try{data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('JSON');}
    }else{
      data=structuredClone(example);
      if(mode==='ready'){
        data.worksheet.sample=true;data.worksheet.packed=data.bags.map(b=>b.no);
      }
      if(mode==='bad'){
        const [first,second]=data.sheets.find(a=>a.cuts.length>=2).cuts;
        second.x=first.x;second.y=first.y;
      }
    }
    report=verify(data);active=data;display='ok';
  }catch(e){
    if(token!==generation)return;
    display='bad';error=String(e.message).slice(0,84);
  }
  paint(true);
}
function changeFocus(selector){
  $('#locator').innerHTML=locator();
  $(selector).focus({preventScroll:true});
  const selected=$('#locator [aria-pressed="true"][data-cell]');
  if(selector.includes('data-cell'))selected.scrollIntoView({block:'nearest',inline:'nearest'});
  const n=active.worksheet.mask.length;
  const id=active.bags[bag-1].from[slot-1];
  const cut=active.sheets.find(a=>a.id===id).cuts.find(c=>c.bag===bag&&c.slot===slot);
  const place=slotName(n,slot);
  $('#receiptLive').textContent=t('Bag ','Bolsa ')+bag+', '+place+'. '+t('Fabric ','Tela ')+id+'. '+
    t('From top left, ','Desde arriba a la izquierda, ')+exact(cut.x,unit)+t(' right and ',' a la derecha y ')+exact(cut.y,unit)+t(' down.',' hacia abajo.');
}
$('#bench').addEventListener('keydown',e=>{
  if(!active||!e.target.matches('[data-cell]')||e.shiftKey||e.metaKey||e.altKey)return;
  const n=active.worksheet.mask.length;
  const row=Math.floor((slot-1)/n),col=(slot-1)%n;
  const next={ArrowUp:row?slot-n:slot,ArrowDown:row<n-1?slot+n:slot,
    ArrowLeft:col?slot-1:slot,ArrowRight:col<n-1?slot+1:slot,
    Home:e.ctrlKey?1:slot-col,End:e.ctrlKey?n*n:slot-col+n-1};
  if(!Object.hasOwn(next,e.key)||e.ctrlKey&&!['Home','End'].includes(e.key))return;
  e.preventDefault();
  if(next[e.key]!==slot){slot=next[e.key];changeFocus(`[data-cell="${slot}"]`)}
});
$('#bench').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.cell){
    slot=+button.dataset.cell;changeFocus(`[data-cell="${slot}"]`);
  }else if(button.dataset.unit){
    unit=button.dataset.unit;changeFocus(`[data-unit="${unit}"]`);
  }
});
$('#bench').addEventListener('change',e=>{
  if(e.target.id==='bagNum'){bag=+e.target.value;changeFocus('#bagNum');}
});
$('#carry').addEventListener('click',e=>{
  if(source==='example'&&e.target.closest('#tryPackedExample')){run('ready');readReceipt('original')}
});
start(paint);
