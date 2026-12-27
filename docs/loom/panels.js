import { $, all, tr as t, lang, names, unit, esc, ico, swatch, mini, inkTitle, inksFor, action as btn, iconBtn as icon, disabled, kits, pieces, bag, errorLabel } from './ui.js';
import { INKS, ROLES, DESIGNS, ids, designId, use, metrics, nextId, checkMask } from './patterns.js';
import { INCH, SEAM, exact, dim, dims, editable, readLength, fail, MAX_STOCK } from './units.js';
import { plan, options, offcutGroups } from './planner.js';
import { packet, stockCSV, csvGroups, isRemnantList, download, offcutsCSV, tickets, makePattern, loadPattern } from './files.js';
import { roleTag, announce } from './design.js';
import { readSheet, compareProgress } from './bench.js';

const cancel=()=>btn('close',t('Cancel','Cancelar'),'quiet');
const aside=(a,b)=>`<p class="subtle">${t(a,b)}</p>`;
const jump=(op,k,title,sub,attrs='')=>btn(op,`${ico(k,22)}<span><strong>${title}</strong><small>${sub}</small></span>${ico('next',16)}`,'jump',attrs);
const list=(pairs)=>`<dl class="numbers">${pairs.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
export const afterSummary=(s,u)=>{
  const p=plan(s);
  return `<div class="afterSummary">${mini(s.mask,inksFor(s))}<div><b>${names(p.id)} · ${p.count}/${s.goal} kits</b><span>${t('Cut','Corte')} ${exact(s.size,u)} · ${t('Finished','Final')} ${exact(p.finished,u)}</span></div></div>`;
};
const recipeLine=(m,s)=>`<div class="recipe">${ROLES.map(r=>roleTag(r,s)+' '+use(m)[r]).join(' &nbsp; ')}</div>`;
export function mathTable(s,p,u) {
  return `<div class="dataWrap"><table class="calcs">
    <thead><tr><th>${t('Role','Tipo')}</th><th>${t('Per kit','Por kit')}</th><th>${t('For ','Para ')}${s.goal}</th><th>${t('Fit','Caben')}</th><th>${t('Missing','Faltan')}</th></tr></thead>
    <tbody>${ROLES.map(r=>`<tr><th>${roleTag(r,s)}</th><td>${p.per[r]}</td><td>${p.per[r]*s.goal}</td><td>${p.available[r]}</td><td class="${p.shortage[r]?'gapNumber':''}">${p.shortage[r]}</td></tr>`).join('')}</tbody>
    </table></div>`;
}
export function panels({b,v,go,issue,notify,commit,render,printBatch}) {
  const d=$('#dialog');
  let version, actionFn=null, upload=0, pattern=[],brush='A';
  let focusBack=null, groupSource=null, combineSource=null;
  const close=()=>{d.close();if(focusBack?.isConnected)focusBack.focus({preventScroll:true});};
  function modal(title,body,foot='',submit=null,css='') {
    version=b.version; actionFn=submit;
    if(!d.open)focusBack=document.activeElement;
    d.className=css;
    d.innerHTML=`<form id="sheetForm" novalidate autocomplete="off"><div class="dialogHead"><h2 id="dialogTitle">${title}</h2>${icon('close','x',t('Close','Cerrar'))}</div>
      <div class="dialogBody">${body}<p role="alert" id="dialogProblem" hidden></p></div>
      ${foot?'<div class="dialogFoot">'+foot+'</div>':''}</form>`;
    if(!d.open)d.showModal();
    d.scrollTop=0;$('.dialogBody',d).scrollTop=0;
    const first=$('[data-first]',d)||$('.dialogHead button',d);first?.focus({preventScroll:true});
    if(first?.matches('input[type=text]'))first.select();
  }
  const confirmBtn=(label,cl='primary')=>`<button type="submit" class="${cl}">${label}</button>`;
  d.addEventListener('submit',async e=>{
    e.preventDefault();const fn=actionFn;
    if(!fn)return;
    const confirm=$('button[type=submit]',d);
    if(confirm)confirm.disabled=true;
    try {await fn();}catch(err){issue(err);}
    finally{if(confirm)confirm.disabled=false;}
  });
  d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  function guard(){if(version!==b.version)fail('stale');}
  async function apply(op,after) {
    guard();
    await commit(op,version);
    close();if(after)after();
  }
  function confirm(title,body,label,op,after,destructive=false) {
    modal(title,body,cancel()+confirmBtn(label,destructive?'alertButton':'primary'),()=>apply(op,after));
  }
  function showMath(){
    const p=b.plan,s=b.sheet;
    modal(t('What limits this batch?','¿Qué limita el lote?'),`
      <p>${t(`Count whole ${exact(s.size,v.u)} squares in each rectangle. Divide the total for each role by its per-kit count and take the lowest whole number.`,`Cuenta los cuadrados enteros de ${exact(s.size,v.u)} en cada retal. Divide el total de cada tipo por el consumo de un kit y toma el menor resultado entero.`)}</p>
      ${mathTable(s,p,v.u)}
      <p>${t(`The fabric can make ${kits(p.capacity)}. This plan stops at ${kits(p.count)} for a target of ${s.goal}.`,`La tela permite armar ${kits(p.capacity)}. El plan se detiene en ${kits(p.count)} para una meta de ${s.goal}.`)}</p>
      ${list(p.sheets.map(f=>[`${f.id} · ${dims(f.w,f.h,v.u)}`,`${f.cols} × ${f.rows} = ${f.capacity}`]))}
      ${aside('Each role uses a different print family. A fabric can stay untouched even when a few more squares would fit. No bias cuts, joins or allowance for a blade gap.','Cada tipo corresponde a una familia de telas. Un retal puede quedar intacto aunque quepan más piezas. No se consideran cortes al sesgo, empalmes ni separación entre cortes.')}`,
      btn('close',t('Got it','Entendido'),'soft')+(p.count<s.goal&&!s.locked?btn('fix',t('Explore fixes','Ver opciones'),'primary'):''));
  }
  function fixes(){
    const s=b.sheet,p=b.plan,r=options(s,v.u),u=v.u;
    const a=r.patterns[0];
    const at=a?s.mask.join('').split('').findIndex((x,i)=>a.mask.join('')[i]!==x):-1;
    const only=at>=0&&a.diff===1;
    const from=only?s.mask.join('')[at]:'',to=only?a.mask.join('')[at]:'';
    const center=at===(p.N*p.N-1)/2;
    const where=center?t('the center square','el centro'):' '+String.fromCharCode(65+Math.floor(at/p.N))+(at%p.N+1);
    modal(t('Make the batch fit','Completa el lote'),`
      <p>${t(`Your goal is ${kits(p.goal)}. These counts come from the usable fabric on your table.`,`Tu meta es armar ${kits(p.goal)}. Estas cifras salen de la tela útil que tienes en la mesa.`)}</p>
      ${mathTable(s,p,u)}
      <div class="fixList">
      ${a?`<section>
        <div class="inline">${mini(s.mask,inksFor(s))}${ico('arrow')}${mini(a.mask,inksFor(s))}
        <h3>${t('Keep the block size','Conserva la medida')}</h3></div>
        <p>${t(`${names(a.key)} makes ${kits(a.count)} at ${exact(p.finished,u)} finished. ${a.diff===1?'Only '+where+' changes from '+from+' to '+to+'.':a.diff+' squares change roles per block.'}`,`Con ${names(a.key)} salen ${kits(a.count)} de ${exact(p.finished,u)}. ${a.diff===1?'Solo '+where+' cambia de '+from+' a '+to+'.':a.diff+' piezas cambian de tipo por bloque.'}`)}</p>
        ${btn('useDesign:'+a.key,t('Use ','Usar ')+names(a.key)+ico('arrow'),'primary')}</section>`:''}
      ${r.size?`<section>
        <h3>${t('Keep the pattern','Conserva el patrón')}</h3>
        <p>${t(`Cut at ${exact(r.size,u)} for ${kits(p.goal)}. The finished side drops from ${exact(p.finished,u)} to ${exact(r.finished,u)}. This is the largest fit in ${u==='in'?'1/16″':'1 mm'} steps below your size.`,`Corta a ${exact(r.size,u)} para ${kits(p.goal)}. El lado final baja de ${exact(p.finished,u)} a ${exact(r.finished,u)}. Es el mayor corte menor al actual que sirve en pasos de ${u==='in'?'1/16″':'1 mm'}.`)}</p>
        ${btn('resize:'+r.size,t('Use ','Usar ')+dim(r.size,u),'soft')}</section>`:''}
      <section><h3>${t('Keep both','Conserva ambos')}</h3>
      <p>${t('Bring these usable strips. Add them to your table only once you have the fabric.','Consigue estas tiras útiles. Regístralas solo cuando tengas la tela.')}</p>
      ${r.extraSlots?`<p class="subtle">${t(`These strips would put the batch ${r.extraSlots} over the 96-remnant limit. Use larger pieces or divide the work first.`,`Estas tiras excederían el máximo de 96 retales en ${r.extraSlots}. Usa piezas más grandes o divide antes el trabajo.`)}</p>`:''}
      ${list(r.strips.map(x=>[roleTag(x.role,s)+' '+pieces(x.pieces),exact(x.w,u)+' × '+exact(x.h,u)]))}
      ${btn('print:request',ico('print')+t('Print request','Imprimir pedido'),'soft')}</section></div>`,
      btn('close',t('Keep current plan','Mantener el plan'),'quiet'));
  }
  function fabric(id) {
    const s=b.sheet, u=v.u, isNew=!id;
    const old=s.stock.find(f=>f.id===id);
    if(!isNew&&!old)fail('missing');
    const suggested=ROLES.find(r=>b.plan.shortage[r]>0)||'A';
    const initials=old||{role:suggested,ink:inksFor(s)['ABC'.indexOf(suggested)]};
    const which=isNew?nextId(s.stock):id;
    const input=(key,label)=>`<div class="field"><label for="dim${key}">${label} (${unit(u)})</label><div class="fieldBox"><input id="dim${key}" type="text" maxlength="24" autocomplete="off" placeholder="${u==='in'?'14 1/2':'36.83'}" value="${old?editable(old[key],u):''}" ${key==='w'?'data-first':''}></div></div>`;
    const opts=()=>({type:'saveFabric',id,value:{w:readLength($('#dimw').value,u),h:readLength($('#dimh').value,u),ink:Number($('input[name="ink"]:checked',d).value),role:$('input[name="role"]:checked',d).value}});
    modal((isNew?t('Add remnant ','Añadir retal '):t('Edit remnant ','Editar retal '))+which,`
      <p>${t('Measure a flat, usable rectangle after squaring the edges. Keep the top edge at the top.','Mide un rectángulo plano y útil, con los bordes rectos. Deja arriba el borde superior.')}</p>
      <div class="pair">${input('w',t('Width','Ancho'))}${input('h',t('Height','Alto'))}</div>
      <fieldset><legend>${t('Pattern role','Tipo en el patrón')}</legend>
      <div class="roleChoice">${ROLES.map(r=>`<label><input type="radio" name="role" value="${r}" ${r===initials.role?'checked':''}>${roleTag(r,s)} <span>${b.plan.per[r]}/kit</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>${t('Print on the table','Estampado en la mesa')} <span id="printLabel">${inkTitle(initials.ink)}</span></legend>
      <div class="printChoice">${INKS.map((_,k)=>`<label title="${inkTitle(k)}"><input type="radio" name="ink" aria-label="${inkTitle(k)}" value="${k}" ${k===initials.ink?'checked':''}>${swatch(k)}</label>`).join('')}</div></fieldset>
      ${aside('The role sets how the square is used. The print is a visual marker. Different prints can share a role.','El tipo determina dónde se usa la pieza. El estampado identifica la tela. Varios estampados pueden compartir un tipo.')}
      <p role="status" id="fabricForecast"></p>`,
      (!isNew?btn('remove:'+id,ico('trash',17)+t('Remove','Quitar'),'quiet danger'):'')+cancel()+confirmBtn(isNew?t('Add remnant','Añadir retal'):t('Apply changes','Aplicar cambios')),()=>apply(opts()));
    function update(ev){
      if(ev?.target.name==='role'){
        const ink=inksFor(s)['ABC'.indexOf(ev.target.value)];
        $('input[name="ink"][value="'+ink+'"]',d).checked=true;
      }
      $('#printLabel').textContent=inkTitle(+$('input[name="ink"]:checked',d).value);
      const report=$('#fabricForecast');
      try{
        const next=plan(b.preview(opts())), f=next.sheets.find(x=>x.id===which);
        report.textContent=`${f.cols} × ${f.rows} = ${pieces(f.capacity)}. `+announce(next,u);
      }catch{report.textContent=t('Enter both lengths to check the yield.','Escribe las dos medidas para ver el resultado.');}
    }
    $('#sheetForm').addEventListener('input',update);update();
  }

  function editPattern(){
    pattern=[...b.sheet.mask];brush='A';
    modal(t('Design a block','Diseña un bloque'),`
    <div class="library">${ids.map(k=>btn('template:'+k,mini(DESIGNS[k],inksFor(b.sheet))+'<span>'+names(k)+'</span>','patternBtn')).join('')}</div>
    <p>${t('Pick a role and paint squares. A kit contains one copy of this block.','Elige un tipo y pinta los cuadrados. Un kit contiene una copia de este bloque.')}</p>
    <div class="row brushTools"><div class="brushes">${ROLES.map(r=>btn('brush:'+r,roleTag(r,b.sheet),'brush','aria-label="'+t('Paint with ','Pintar con ')+r+'" aria-pressed="'+(r===brush)+'"')).join('')}</div>
    <div class="inline">${icon('dimension:down','minus',t('Remove last row and column','Quitar última fila y columna'))}<b id="sideSize"></b>${icon('dimension:up','plus',t('Add row and column','Añadir fila y columna'))}</div></div>
    <div id="palette"></div><div id="prediction" aria-live="polite"></div>`,
    btn('savePattern',ico('save',16)+t('Pattern','Patrón'),'quiet')+cancel()+confirmBtn(t('Use design','Usar diseño')),()=>apply({type:'mask',value:pattern}));
    paint();
  }
  function paint(){
    const n=pattern.length, colors=inksFor(b.sheet);
    $('#palette').style.setProperty('--side',n);
    $('#sideSize').textContent=n+' × '+n;
    for(const el of all('.library button',d))el.setAttribute('aria-pressed',String(el.dataset.op==='template:'+designId(pattern)));
    $('[data-op="dimension:down"]',d).disabled=n===3;
    $('[data-op="dimension:up"]',d).disabled=n===7;
    const focus=document.activeElement?.dataset?.op;
    $('#palette').innerHTML=Array.from(pattern.join(''),(r,k)=>btn('paint:'+k,roleTag(r,b.sheet),'pixel','style="background-image:url(./art/f'+colors['ABC'.indexOf(r)]+'.webp)" aria-label="'+(Math.floor(k/n)+1)+' × '+(k%n+1)+' · '+r+'"')).join('');
    const sim={...b.sheet,mask:pattern};
    $('#prediction').innerHTML=recipeLine(pattern,sim)+'<p>'+announce(plan(sim),v.u)+'</p>';
    if(focus?.startsWith('paint:'))$('[data-op="'+focus+'"]',d)?.focus({preventScroll:true});
  }
  function files(){
    const s=b.sheet,p=b.plan;
    modal(t('Your batch files','Archivos del lote'),`
    ${afterSummary(s,v.u)}
    <p>${t('A packet carries the exact cuts, bag labels and progress. Pass the latest copy to the next person. No automatic syncing between devices.','El paquete conserva medidas, bolsas y avances. Pasa la última copia a la siguiente persona. Cada dispositivo trabaja por separado.')}</p>
    <div class="jumpList">
    ${jump('save','save',t('Download packet','Descargar paquete'),'JSON · '+p.code)}
    ${jump('load','load',t('Open a packet','Abrir paquete'),t('Verify counts and geometry before replacing the table','Verifica las piezas y la geometría antes de reemplazar la mesa'))}
    ${jump('print:all','print',t('Print the entire batch','Imprimir el lote'),t('Cut maps, assembly sheets and bag labels','Mapas de corte, instrucciones y etiquetas'),disabled(!p.count))}
    ${jump('csv','grid',t('Export fabric list','Exportar telas'),t('CSV · exact cm measurements','CSV · medidas exactas en cm'))}
    ${jump('loadStock','load',t('Load a fabric list','Cargar telas'),t('CSV · replace the current stock','CSV · reemplaza los retales'),disabled(s.locked))}
    ${jump('positions','compass',t('Export cutting coordinates','Exportar coordenadas'),t('CSV · a row for every square','CSV · una fila por cuadrado'),disabled(!p.count))}
    ${jump('savePattern','save',t('Share this pattern','Compartir patrón'),'JSON · '+names(p.id))}
    ${jump('loadPattern','load',t('Open a pattern','Abrir patrón'),'JSON · square-pattern/1',disabled(s.locked))}
    ${jump('scraps','grid',t('Export planned offcuts','Exportar sobrantes previstos'),t('CSV · includes original and new IDs','CSV · códigos originales y nuevos'),disabled(!p.count))}
    </div>
    <input hidden type="file" id="opener">
    <div class="row">${btn('blank',t('New batch','Nuevo lote'),'under')}${btn('sample',t('Restore the example','Restaurar el ejemplo'),'under')}</div>`,
    btn('close',t('Close','Cerrar'),'soft'));
  }
  function save(kind='save'){
    const s=b.sheet,c=b.plan.code;
    const csv=(data,name)=>download(data,c+'-'+name+'.csv','text/csv;charset=utf-8');
    if(kind==='save')download(packet(s),'pieceparcel-'+c+'.json');
    if(kind==='csv')csv(stockCSV(s),'fabrics');
    if(kind==='positions')csv(tickets(s),'cuts');
    if(kind==='scraps')csv(offcutsCSV(s),'remnants');
    if(kind==='pattern')download(makePattern(d.open&&$('#palette')?pattern:s.mask),c+'-pattern.json');
  }
  function receiptNotice(){
    return aside(
      'The CSV rows agree with each other. To compare them with the original cuts, use Parcel Check with the parent JSON and this CSV before replacing your stock.',
      'Las filas del CSV son compatibles entre sí. Para contrastarlas con los cortes originales, usa Parcel Check con el JSON de origen y el CSV antes de reemplazar las telas.');
  }
  function chooseGroup(groups,fromFile=false,name=''){
    const title=t('Choose a group','Elige un grupo');
    groupSource={groups,fromFile,name};
    modal(title,`<p>${t('Use just one group per batch. Keep the master CSV for all remaining groups.','Usa un grupo por lote. Guarda el CSV completo para los demás grupos.')}</p>
      ${fromFile?receiptNotice():''}
      ${!fromFile?btn('scraps',ico('save',16)+t('Download all groups','Descargar todos los grupos'),'soft'):''}
      <div class="jumpList">${groups.map((g,i)=>jump('choose:'+i,'grid','G'+(i+1)+' · '+g.length+t(' remnants',' retales'),
        ROLES.map(r=>r+' × '+g.filter(f=>f.role===r).length).join(' · '))).join('')}</div>`,cancel());
  }
  function openGroup(i){
    guard();
    const {groups,fromFile,name}=groupSource;
    const op=fromFile?{type:'replaceStock',value:groups[i]}:{type:'reuse',group:i+1};
    const next=b.preview(op);
    confirm(t('Start with group ','¿Empezar con el grupo ')+'G'+(i+1)+(t('?','?')),
      `<p>${esc(name)} · G${i+1} · ${next.stock.length}${t(' remnants',' retales')}</p>${afterSummary(next,v.u)}${replaceAdvice()}`,
      t('Use group ','Usar grupo ')+'G'+(i+1),op,()=>go('design'));
  }
  function openPacket(file,filename){
    const {sheet:incoming}=readSheet(file);
    const diff=compareProgress(b.sheet,incoming);
    combineSource=diff.canCombine?file:null;
    const fmt=ids=>ids.length?ids.join(', '):'—';
    const edits=diff.same?list([
      [t('Only here · cut','Solo aquí · cortados'),fmt(diff.backCuts)],
      [t('Only here · packed','Solo aquí · bolsas'),fmt(diff.backBags)],
      [t('Only in file · cut','Solo en archivo · cortados'),fmt(diff.newCuts)],
      [t('Only in file · packed','Solo en archivo · bolsas'),fmt(diff.newBags)]
    ]):`<p>${t('Different cutting plan. Current progress','Plan diferente. Avance actual')} · ${b.sheet.cut.length} ${t('sheets','hojas')} · ${b.sheet.packed.length} ${t('bags','bolsas')}</p>`;
    const title=t('Compare the logs','Comparar registros');
    const body=`<p>${esc(filename)}</p>${afterSummary(incoming,v.u)}
      <p>${t('In this file','En este archivo')} · ${incoming.cut.length} ${t('sheets cut','hojas cortadas')} · ${incoming.packed.length} ${t('bags packed','bolsas listas')} · ${incoming.locked?t('Locked','Fijado'):t('Draft','Borrador')}</p>
      ${edits}
      ${diff.loss?`<p class="danger"><strong>${t('Replacing will drop local progress. Check the physical pieces first.','Al reemplazar se perderá avance local. Comprueba primero las piezas físicas.')}</strong></p>`:''}
      ${diff.canCombine?btn('combine',ico('plus')+t('Compare a combined log','Ver registro combinado'),'soft'):''}
      ${replaceAdvice()}`;
    confirm(title,body,t('Replace local log','Reemplazar registro'),{type:'load',packet:file,allowLoss:diff.loss},()=>go('design'),diff.loss);
  }
  function combine(){
    guard();
    if(!combineSource)fail('stale');
    const op={type:'load',packet:combineSource,combine:true};
    const next=b.preview(op);
    confirm(t('Keep marks from both logs?','¿Conservar marcas de ambos?'),
      `<p>${t('Only for the same physical batch. Check that neither log corrects a mistake made in the other.','Solo para el mismo lote físico. Asegúrate de que ningún registro corrija errores del otro.')}</p>${list([[t('Cut','Cortados'),next.cut.join(', ')||'—'],[t('Packed','Bolsas'),next.packed.join(', ')||'—']])}${replaceAdvice()}`,
      t('Keep both sets of marks','Conservar ambas listas'),op,()=>go('pack'));
  }
  function pickFile(kind){
    if(!d.open)files();
    guard();
    let file=$('#opener',d);
    if(!file){file=document.createElement('input');file.type='file';file.hidden=true;file.id='opener';d.append(file);}
    const ticket=++upload;file.value='';file.accept=kind==='csv'?'.csv,text/csv':'.json,application/json';
    file.onchange=async()=>{
      if(!file.files[0])return;
      try{
        const f=file.files[0];if(f.size>1e6)fail('tooLarge');
        const initial=version,mode=kind,text=(await f.text()).replace(/^\uFEFF/,'');
        if(ticket!==upload||!d.open||!file.isConnected)return;
        if(initial!==b.version)fail('stale');
        let op;
        if(mode==='csv'){
          const groups=csvGroups(text);
          if(groups.length>1)return chooseGroup(groups,true,f.name);
          op={type:'replaceStock',value:groups[0]};
        }
        else if(mode==='pattern')op={type:'mask',value:loadPattern(JSON.parse(text))};
        else return openPacket(JSON.parse(text),f.name);
        const incoming=b.preview(op);
        const drawing=mode==='pattern';
        const message=drawing?
          t('Only the block layout changes. Your fabric, target and cut size stay on the table. You can undo this edit before locking.','Solo cambia el diseño del bloque. Se conservan tus telas, la meta y el tamaño de corte. Puedes deshacer el cambio antes de fijar el lote.'):
          t(`This replaces your ${b.sheet.stock.length} remnants with ${incoming.stock.length} from the file. Your pattern, target and cut size stay the same.`,
            `Se reemplazarán tus ${b.sheet.stock.length} retales por los ${incoming.stock.length} del archivo. Conservarás el patrón, la meta y el tamaño de corte.`);
        confirm(drawing?t('Use this pattern?','¿Usar este patrón?'):t('Replace the fabric list?','¿Reemplazar las telas?'),
          `<p>${esc(f.name)}</p>${afterSummary(incoming,v.u)}<p>${message}</p>${!drawing?chatAdvice():''}${!drawing&&isRemnantList(text)?receiptNotice():''}
           ${btn('save',ico('save',16)+t('Download current packet','Descargar paquete actual'),'under')}`,
          drawing?t('Use pattern','Usar patrón'):t('Replace fabrics','Reemplazar telas'),op,()=>go('design'),!drawing);
      }catch(e){
        if(ticket!==upload||!d.open||!file.isConnected)return;
        const problem=$('#dialogProblem',d);
        if(problem){$('.dialogBody',d).prepend(problem);problem.tabIndex=-1;}
        issue(e);problem?.focus({preventScroll:true});
      }finally{if(ticket===upload)file.value=''}
    };
    file.click();
  }
  function chatAdvice(){
    return `<p class="subtle">${t('This also clears the draft, local chat and model key in this tab. Shuttle returns to Weft.','También se quitarán el borrador, el chat local y la clave de esta pestaña. Shuttle volverá a Weft.')}</p>`;
  }
  function replaceAdvice(){
    return `${chatAdvice()}<p>${t('The current worksheet on this browser will be replaced, including its progress. Save it first to keep a copy.','Se reemplazará la hoja de este navegador, incluido el progreso. Descarga una copia para conservarla.')}</p>${btn('save',ico('save',16)+t('Download current packet','Descargar paquete actual'),'under')}`;
  }

  function guide(){
    modal(t('From remnants to kits','De retales a kits'),`
      <div class="guide">
      <h3>${t('Try the example','Prueba el ejemplo')}</h3>
      <p>${t('The thin orange strip F4 has area but no room for a 3½″ square. Tap the center of Bloom to trace the print. Switch to Halo and see what changes.','La tira naranja F4 tiene tela pero no cabe un cuadrado de 3½″. Toca el centro de Flor para rastrear la tela. Cambia a Halo y mira qué sucede.')}</p>
      <h3>${t('Measure and assign','Mide y asigna')}</h3>
      <p>${t('Start fresh. Each kit makes one pieced block. Mark your fabrics with the F codes. Use A, B and C for placement, such as a dark, a bright and a light fabric. Paint your own pattern with Edit.','Empieza de cero. Cada kit rinde un bloque. Marca las telas con los códigos F. Usa A, B y C para las posiciones, por ejemplo, tela oscura, viva y clara. Dibuja tu propio patrón con Editar.')}</p>
      <p>${t('Prewash if required. Press and measure only usable rectangles, outside selvages, holes or damaged areas. Keep directional prints facing up. Enter inches like 3 1/2 or centimeters like 8.89 cm.','Lava antes si hace falta. Plancha y mide solo los rectángulos útiles, sin orillos, agujeros o partes dañadas. Mantén los dibujos hacia arriba. Usa pulgadas como 3 1/2 o centímetros como 8,89 cm.')}</p>
      <h3>${t('Cut with a ruler','Corta con una regla')}</h3>
      <p>${t('Check the sizes against your group’s requirements. Lock the batch, then follow the measurements on each cut sheet. The drawing is not a full-size template. Use the label numbers when sorting squares.','Contrasta las medidas con los requisitos de tu grupo. Fija el lote y sigue las cotas de las hojas de corte. El dibujo no es una plantilla a escala real. Usa la numeración para separar las piezas.')}</p>
      <h3>${t('Pack and pass it on','Empaca y entrega')}</h3>
      <p>${t('Mark a sheet cut only after cutting it. Check each bag against its grid, then print the insert and mark the bag packed. Carry the rectangles left over to a fresh batch, or pass a verified packet to the next shift.','Registra cada corte una vez hecho. Revisa el contenido de cada bolsa contra su dibujo. Imprime las instrucciones y marca la bolsa como lista. Pasa los sobrantes a otro lote o envía el paquete verificado al siguiente turno.')}</p>
      </div>`,btn('close',t('Back to the table','Volver a la mesa'),'primary'));
  }
  function about(){
    modal(t('How PieceParcel works','Cómo funciona PieceParcel'),`
      <p>${t('A free browser worktable for groups that sew quilt blocks. It plans square cuts with straight edges and a shared size. It does not allot batting, borders, backing or binding.','Una mesa gratuita en el navegador para grupos que cosen bloques. Calcula cortes cuadrados rectos de un tamaño común. No incluye relleno, bordes, trasera ni ribetes.')}</p>
      <p>${t('Each rectangle fits whole rows of squares. The scarcest role limits the number of complete blocks. We touch as few remnants as possible, then compare four ways of keeping the largest leftover rectangle on each selected sheet.','En cada retal caben filas enteras. El tipo más escaso limita los bloques completos. Usamos el mínimo número de retales y comparamos cuatro cortes por retal para conservar el sobrante de mayor tamaño.')}</p>
      <p>${t('The photo of the worktable was generated with AI. The nine prints and seam relief are procedural. The board is a finished-block illustration, with decorative stitching and no scale. Follow the written dimensions.','El fondo se generó con IA. El código dibuja los nueve estampados y el relieve de las costuras. El bloque ilustrado incluye puntadas decorativas y no está a escala. Usa las medidas escritas.')}</p>
      <p>${t('The worksheet stays on this browser. Clearing site data removes it. The included intent model classifies workshop questions on this device. Optional provider settings send messages and tool results to your chosen provider only after you opt in.','La hoja se guarda en este navegador. Se elimina al borrar los datos del sitio. El clasificador local interpreta preguntas del taller en este equipo. La opción de proveedor envía mensajes y resultados al proveedor elegido solo al activarla.')}</p>
      <p><a href="./check.html?lang=${t('en','es')}">Parcel Check</a> · <a href="./selvedge/?lang=${t('en','es')}">Selvedge</a> · <a href="./network.html?lang=${t('en','es')}">${t('Network checks','Pruebas de red')}</a> · <a href="./agent-manifest.json">Agent manifest</a> · <a href="https://github.com/EazyHood/pieceparcel">GitHub</a></p>`,
      btn('close',t('Close','Cerrar'),'soft'));
  }

  function checkAction(op,headline,bodyText,yes) {
    // This dialog is separate from the model's text and the file editor.
    const allowed=$('#permission');
    if(allowed.open||d.open||document.body.classList.contains('printing'))return Promise.resolve(false);
    const expected=b.version;
    const label=t('Allow once','Permitir una vez');
    return new Promise(resolve=>{
      const done=ok=>{allowed.close();resolve(ok&&b.version===expected);};
      allowed.innerHTML=`<div class="dialogHead"><h2 id="permissionTitle">${esc(headline)}</h2></div>
        <div class="dialogBody">${bodyText}</div>
        <div class="dialogFoot"><button type="button" id="decline" class="soft">${t('Decline','Rechazar')}</button><button type="button" class="primary" id="accept">${esc(yes||label)}</button></div>`;
      $('#decline').onclick=()=>done(false);$('#accept').onclick=()=>done(true);
      allowed.oncancel=e=>{e.preventDefault();done(false);};allowed.showModal();$('#decline').focus();
    });
  }
  function opsReview(action) {
    const {op,version:stamp,target,args,headline,yes,details}=action;
    if(stamp!==b.version)return Promise.resolve(false);
    const draft=b.preview(op);
    return checkAction(op,headline,`<p>${esc(details)}</p>${afterSummary(draft,v.u)}
      <p class="subtle">${t('Save only on','Guardar solo en')} ${esc(target)}</p>
      <details><summary>${t('Exact arguments','Datos exactos')}</summary><pre>${esc(JSON.stringify(args,null,2))}</pre></details>`,yes);
  }
  const ops={
    close,files,guide,about,choose:i=>openGroup(+i),combine,limits:showMath,fix:fixes,patterns:editPattern,
    blank:()=>confirm(t('Start with an empty table?','¿Empezar sin retales?'),replaceAdvice(),t('Start fresh','Empezar de cero'),{type:'blank'},()=>go('design'),true),
    sample:()=>confirm(t('Restore the example?','¿Restaurar el ejemplo?'),replaceAdvice(),t('Restore example','Restaurar ejemplo'),{type:'sample'},()=>go('design'),true),
    add:()=>fabric(),fabric,
    why:id=>{
      const f=b.plan.sheets.find(f=>f.id===id);
      if(!f)fail('missing');
      modal(id+' · '+inkTitle(f.ink),`<p>${t('This remnant is too narrow on at least one side. Two thin strips cannot make a single unpieced square.','Al menos un lado de este retal es demasiado estrecho. Dos tiras finas no forman un cuadrado de una sola pieza.')}</p>
        ${list([[t('Usable rectangle','Rectángulo útil'),exact(f.w,v.u)+' × '+exact(f.h,v.u)],[t('Cut size','Corte'),exact(b.sheet.size,v.u)],[t('Whole squares','Cuadrados enteros'),f.cols+' × '+f.rows+' = 0']])}`,
        btn('close',t('Close','Cerrar'),'soft')+(!b.sheet.locked?btn('fabric:'+id,t('Edit ','Editar ')+id,'primary'):''));
    },
    seam:()=>modal(t('A quarter-inch seam','Margen de un cuarto de pulgada'),`<p>${t('Each edge adds a ¼″ (6.35 mm) seam allowance. Your cut size already includes both edges.','Cada borde lleva un margen de ¼″ (6,35 mm). El corte ya incluye ambos lados.')}</p>
      ${list([[t('Cut square','Cuadrado cortado'),exact(b.sheet.size,v.u)],[t('Visible square','Cuadrado visible'),exact(b.sheet.size-2*SEAM,v.u)],[t('Block before joining','Bloque antes de unir'),exact(b.plan.untrimmed,v.u)],[t('Finished block','Bloque terminado'),exact(b.plan.finished,v.u)]])}
      ${aside('Sew a test seam and measure before cutting the batch. Actual results depend on pressing and seam accuracy.','Haz una costura de prueba y mide antes de cortar el lote. La medida real depende del planchado y la precisión de la costura.')}`,btn('close',t('Got it','Entendido'),'soft')),
    remove:id=>{
      guard();
      const op={type:'remove',id};
      confirm(t('Remove ','¿Quitar ')+id+'?',afterSummary(b.preview(op),v.u),t('Remove remnant','Quitar retal'),op,null,true);
    },
    useDesign:k=>apply({type:'design',value:k}),
    resize:n=>apply({type:'size',value:+n}),
    template:k=>{pattern=[...DESIGNS[k]];paint();},
    brush:r=>{brush=r;for(const el of all('.brush',d))el.setAttribute('aria-pressed',String(el.dataset.op==='brush:'+brush));},
    paint:k=>{
      const n=pattern.length,i=Math.floor(+k/n),j=+k%n;
      pattern[i]=pattern[i].slice(0,j)+brush+pattern[i].slice(j+1);paint();
    },
    dimension:dir=>{
      const n=pattern.length;
      if(dir==='down'&&n>3)pattern=pattern.slice(0,-1).map(r=>r.slice(0,-1));
      else if(dir==='up'&&n<7)pattern=[...pattern.map(r=>r+'C'),'C'.repeat(n+1)];
      paint();
    },
    save:()=>save(),csv:()=>save('csv'),scraps:()=>save('scraps'),positions:()=>save('positions'),savePattern:()=>save('pattern'),
    load:()=>pickFile('packet'),loadStock:()=>pickFile('csv'),loadPattern:()=>pickFile('pattern'),
    print:which=>{if(d.open)close();printBatch(b.sheet,b.plan,v,which);},
    lock:()=>{
      const p=b.plan;
      confirm(t('Lock these cuts?','¿Fijar estos cortes?'),afterSummary(b.sheet,v.u)+
        `<p>${t(`This plan makes ${p.count} of ${p.goal} requested kits. Confirm the usable sizes before cutting. You can unlock the plan until you log the first cut.`,`Este plan cubre ${p.count} de los ${p.goal} kits solicitados. Comprueba las medidas útiles. Podrás modificarlo hasta registrar el primer corte.`)}</p>`,
        t('Lock ','Fijar ')+kits(p.count),{type:'lock'},()=>go('cut'));
    },
    unlock:()=>commit({type:'unlock'}),
    tickCut:id=>{
      const done=b.sheet.cut.includes(id),f=b.plan.active.find(f=>f.id===id);
      if(!f)fail('missing');
      const op={type:'cut',id,value:!done};b.preview(op);
      if(done)return confirm(t('Correct the cutting log?','¿Corregir el registro?'),`<p>${t('Only do this if the cut was recorded by mistake. This will not restore physical fabric.','Hazlo solo si el registro fue un error. La tela física no se recupera.')}</p>`,t('Mark uncut','Marcar sin cortar'),op);
      confirm(t('Finished cutting ','¿Terminaste de cortar ')+id+'?',`<p>${t(`Confirm ${pieces(f.take)} at ${exact(b.sheet.size,v.u)} from ${id}. Check against the physical pieces first.`,`Confirma ${pieces(f.take)} de ${exact(b.sheet.size,v.u)} cortados en ${id}. Cuenta las piezas físicas primero.`)}</p>`,
        t('Mark cut','Registrar corte'),op,()=>{const next=b.plan.active.find(r=>!b.sheet.cut.includes(r.id));if(next)v.focusSheet=next.id;render();notify(t('Cut recorded','Corte registrado')+' · '+id);});
    },
    tickPack:no=>{
      const bno=+no,done=b.sheet.packed.includes(bno);
      const op={type:'pack',no:bno,value:!done};
      b.preview(op);
      if(done)return confirm(t('Reopen ','¿Reabrir ')+bag(bno)+'?',`<p>${t('The bag will return to the check list.','La bolsa volverá a la lista de revisión.')}</p>`,t('Reopen bag','Reabrir bolsa'),op);
      const bagData=b.plan.bags[bno-1];
      const checks=Object.entries(bagData.sources).map(([id,n])=>`<label class="packCheck"><input type="checkbox" name="source" value="${id}">${swatch(b.sheet.stock.find(f=>f.id===id).ink)} <b>${id}</b> ${pieces(n)}</label>`).join('');
      modal(t('Check ','Revisar ')+bag(bno),`<p>${t('Confirm the physical counts before closing this bag.','Confirma los conteos físicos antes de cerrar la bolsa.')}</p><div class="bagChecklist">${checks}</div>`,cancel()+confirmBtn(t('Mark packed','Marcar lista')),async()=>{
        if($('input[name=source]:not(:checked)',d))fail('checkCounts');
        await apply(op,()=>{v.bag=b.plan.bags.find(a=>a.ready&&!a.packed)?.no||bno;render();notify(b.plan.done?t('All bags packed','Todas las bolsas listas'):bag(bno)+' ✓');});
      });
      const submit=$('button[type=submit]',d);submit.disabled=true;
      $('#sheetForm').onchange=()=>submit.disabled=!!$('input[name=source]:not(:checked)',d);
    },
    reuse:()=>{
      const groups=offcutGroups(b.plan);
      if(groups.length>1)return chooseGroup(groups,false,b.plan.code);
      const op={type:'reuse'},next=b.preview(op);
      confirm(t('Pass on the offcuts?','¿Pasar los sobrantes?'),`<p>${t(`Start with ${next.stock.length} remaining rectangles. Label them with their new codes from the remnant list. Keep the current packet for reference.`,`Empieza con ${next.stock.length} rectángulos sobrantes. Márcalos con los nuevos códigos de la lista de sobrantes. Guarda el paquete actual como referencia.`)}</p>
        ${btn('scraps',ico('save',16)+t('Remnant list','Lista de sobrantes'),'soft')}${replaceAdvice()}`,t('Start the next batch','Empezar otro lote'),op,()=>go('design'));
    }
  };
  return {ops,review:opsReview,permit:checkAction};
}
