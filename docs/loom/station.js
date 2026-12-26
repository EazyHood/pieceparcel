import { INKS, ROLES } from './patterns.js';
import { SEAM, exact, dim, dims, MAX_STOCK } from './units.js';
import { cutKey } from './files.js';
import { roleTag } from './design.js';
import { tr as t, names, ico, action as btn, disabled, iconBtn as icon, inkTitle, swatch, mini, inksFor, bag, pieces, kits, esc } from './ui.js';

export function processStep(kind,delta,b,v,render){
  const sheets=b.plan.active;
  if(kind==='sheet'&&sheets.length){
    const i=sheets.findIndex(f=>f.id===v.focusSheet);
    v.focusSheet=sheets[(i+delta+sheets.length)%sheets.length].id;
    render();
  }
}
export function guideSteps(f,u,unit){
  const {span,full,tail,transposed:turned,sideFirst}=f.path;
  const [W,H]=turned?[f.h,f.w]:[f.w,f.h];
  const across=span*u,depth=(full+Number(tail>0))*u;
  const a=turned?t('height','alto'):t('width','ancho'),b=turned?t('width','ancho'):t('height','alto');
  const endA=turned?t('bottom','inferior'):t('right','derecha');
  const type=turned?t('vertical','vertical'):t('horizontal','horizontal');
  const longType=turned?t('vertical','verticales'):t('horizontal','horizontales');
  const steps=[];
  const trim=(axis,ticks)=>t(`Trim the ${axis} to ${exact(ticks,unit)}. Keep the offcut intact.`,`Recorta el ${axis} a ${exact(ticks,unit)}. Guarda el sobrante entero.`);
  if(sideFirst&&W>across)steps.push(trim(a,across));
  if(H>depth)steps.push(trim(b,depth));
  if(tail){
    const remaining=sideFirst?across:W;
    steps.push(t(`Separate the last ${type} strip along the ${turned?'right':'bottom'} edge at ${exact(full*u,unit)} from the ${turned?'left':'top'}.`,
      `Separa la última tira ${type} de la parte ${turned?'derecha':'inferior'} a ${exact(full*u,unit)} desde ${turned?'la izquierda':'arriba'}.`));
    if(remaining>tail*u)steps.push(t(`From that strip cut ${pieces(tail)} of ${exact(u,unit)}. Save the ${endA} end.`,
      `De esa tira corta ${pieces(tail)} de ${exact(u,unit)}. Guarda lo que queda ${turned?'abajo':'a la derecha'}.`));
  }
  if(!sideFirst&&W>across)steps.push(t(`Trim the ${a} of the main panel to ${exact(across,unit)} before dividing it.`,`Antes de dividir el panel principal, recorta el ${a} a ${exact(across,unit)}.`));
  steps.push(full===1?t(`Use one ${type} strip of ${exact(u,unit)}. Cut ${pieces(span)} from it.`,`Usa una tira ${type} de ${exact(u,unit)}. Corta ${pieces(span)}.`):
    t(`Cut ${full} ${longType} strips of ${exact(u,unit)} from the main panel. Cut ${pieces(span)} per strip.`,
      `Del panel principal corta ${full} tiras ${longType} de ${exact(u,unit)}. Corta ${pieces(span)} por tira.`));
  return steps;
}
export function cutMap(f,p,u,print=false){
  const w=f.w,h=f.h,sc=Math.min(590/w,452/h),wide=w*sc,tall=h*sc;
  const nx=40+(590-wide)/2,ny=48;
  const colors=['#ecbd7e','#acd5c7','#e3aaa6','#aebeec','#d0d8a9','#c3b4db'];
  const step=p.size*sc;
  const label=t('Cut map','Mapa de corte')+' '+f.id+' · '+pieces(f.take)+' · '+exact(p.size,u);
  const rect=(x,y,ww,hh,fill,stroke='#254638',strokeW=.85)=>`<rect x="${nx+x*sc}" y="${ny+y*sc}" width="${ww*sc}" height="${hh*sc}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`;
  const txt=(x,y,v,sz,fill='#143c34',cl='')=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${fill}" font-size="${sz}" class="${cl}">${v}</text>`;
  const id=(print?'paper':'screen')+f.id;
  const font=Math.min(23,step*.3);
  return `<svg class="map" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" viewBox="0 0 670 ${Math.max(145,tall+70)}">
    <defs><pattern id="lines${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#f0eee5"/><path d="M-1 1 1-1M0 9 9 0M8 10l2-2" stroke="#a0a9a0" stroke-width="1.3"/></pattern></defs>
    <g stroke="#596862" fill="none" stroke-width="1.25"><path d="M${nx} 29v10m0-5h${wide}m0-5v10M${nx-16} ${ny}h10m-5 0v${tall}m-5 0h10"/></g>
    ${txt(nx+wide/2,13,exact(w,u),18)}
    <g transform="translate(${nx-25} ${ny+tall/2}) rotate(-90)">${tall>105?txt(0,0,exact(h,u),18):''}</g>
    ${tall<=105?txt(335,ny+tall+12,t('Height ','Alto ')+exact(h,u),17):''}
    ${rect(0,0,w,h,'#f8f0dc','#1c584b',2)}
    ${f.path.scraps.map((box,i)=>rect(box.x,box.y,box.w,box.h,'url(#lines'+id+')')+
      (Math.min(box.w,box.h)*sc>21?txt(nx+(box.x+box.w/2)*sc,ny+(box.y+box.h/2)*sc,'R'+(i+1),14):'')).join('')}
    ${f.cells.map(c=>{
      const x=nx+(c.x+p.size/2)*sc,y=ny+(c.y+p.size/2)*sc;
      return `<g><title>${bag(c.bag)} · ${cutKey(p.N,c.place)} · ${exact(c.x,u)} / ${exact(c.y,u)}</title>
        ${rect(c.x,c.y,p.size,p.size,colors[(c.bag-1)%colors.length])}
        ${step>34?txt(x,y-font*.36,String(c.bag),font,'#173b35','heavy')+txt(x,y+font*.64,cutKey(p.N,c.place),font*.67):step>11?txt(x,y,String(c.bag),Math.min(step*.41,15)):''}</g>`;
    }).join('')}
    <circle cx="${nx}" cy="${ny}" r="4.8" fill="#a92c09" stroke="#fff8e8" stroke-width="1.5"/>
  </svg>`;
}
export const legend=(f,p)=>Math.min(590/f.w,452/f.h)*p.size>34?
  t('Top number = bag. Letter and number = grid position. Stripes = keep.','Número superior = bolsa. Letra y número = posición. Rayas = guardar.'):
  t('Use the coordinates for each bag and slot. Keep striped sections.','Consulta las coordenadas de cada bolsa y posición. Conserva las partes rayadas.');
export const originAt=(r,u)=>t('left ','izq. ')+exact(r.x,u)+t(' · top ',' · arriba ')+exact(r.y,u);
export function piecesByBag(f){
  const a=new Map();
  for(const c of f.cells)a.set(c.bag,(a.get(c.bag)||0)+1);
  return Array.from(a,([k,n])=>[k,n]);
}
function instruction(f,p,u){
  return `<ol class="instructions">${guideSteps(f,p.size,u).map(x=>'<li>'+x+'</li>').join('')}</ol>`;
}
export function salvage(f,u){
  return f.path.scraps.length?`<dl class="numbers">${f.path.scraps.map((r,i)=>`<div><dt>R${i+1} · ${originAt(r,u)}</dt><dd>${exact(r.w,u)} × ${exact(r.h,u)}</dd></div>`).join('')}</dl>`:
  `<p>${t('Used edge to edge.','Se utiliza todo el retal.')}</p>`;
}
function tableHead(b,v,count,title){
  return `<div class="fileBar"><span class="batchcode">${ico(b.sheet.locked?'lock':'open',16)} ${b.plan.code}</span>
    <div class="inline">${!b.sheet.locked?btn('design',ico('edit',15)+t('Edit batch','Editar lote'),'under'):b.sheet.cut.length===0?btn('unlock',t('Unlock','Desbloquear'),'under'):''}
    ${icon('print:all','print',t('Print batch','Imprimir lote'))}</div>
  </div><h1>${title}</h1><p class="summary">${count}</p>`;
}
function roster(b) {
  const {plan:p,sheet:s}=b;
  return `<div class="roster">${p.active.map(f=>btn('sheet:'+f.id,`${swatch(f.ink)}<b>${f.id}</b>${roleTag(f.role,s)} <span>${pieces(f.take)}</span><span class="state">${s.cut.includes(f.id)?ico('check')+' '+t('Cut','Cortado'):t('To cut','Por cortar')}</span>`,'rosterBtn')).join('')}</div>`;
}
function coordinates(f,p,u){
  return `<details class="detail"><summary>${t('All coordinates','Todas las coordenadas')} · ${f.take}</summary>
    <p class="subtle">${t('Top left of each square, measured from the original left and top.','Esquina superior izquierda de cada pieza, desde el borde izquierdo y el superior originales.')}</p>
    <div class="dataWrap"><table class="calcs"><thead><tr><th>${t('Bag','Bolsa')}</th><th>${t('Slot','Lugar')}</th><th>${t('Left','Izquierda')}</th><th>${t('Top','Arriba')}</th></tr></thead>
    <tbody>${f.cells.map(c=>`<tr><td>${c.bag}</td><td>${cutKey(p.N,c.place)}</td><td>${exact(c.x,u)}</td><td>${exact(c.y,u)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function cutting(b,v){
  const {plan:p,sheet:s}=b, u=v.u, f=p.active.find(f=>f.id===v.focusSheet),i=p.active.indexOf(f);
  const done=s.cut.includes(f.id), allDone=s.cut.length===p.active.length;
  return `<div class="artArea">
    <section class="sheetCanvas">
      <div class="row">
        <div class="inline">${swatch(f.ink)}<h2>${f.id} · ${inkTitle(f.ink)}</h2>${roleTag(f.role,s)}</div>
        <div class="actions">${icon('priorSheet','prev',t('Previous sheet','Anterior'),'',disabled(p.active.length<2))} <span class="mono">${i+1} / ${p.active.length}</span> ${icon('nextSheet','next',t('Next sheet','Siguiente'),'',disabled(p.active.length<2))}</div>
      </div>
      <p class="cutTitle">${pieces(f.take)} · ${exact(p.size,u)} &nbsp;·&nbsp; ${t('Keep top edge up','Borde superior arriba')} ↑</p>
      <figure>${cutMap(f,p,u)}<figcaption>${legend(f,p)}</figcaption></figure>
      <div class="parts">${piecesByBag(f).map(([k,n])=>`<span>${bag(k)} <b>× ${n}</b></span>`).join('')}</div>
    </section>${coordinates(f,p,u)}
  </div>
  <section class="ledger">
    ${tableHead(b,v,t(`${p.cutCount} of ${pieces(p.pieces)} cut · ${kits(p.count)}`,`${p.cutCount} de ${pieces(p.pieces)} cortados · ${kits(p.count)}`),t('Cut sheets','Hojas de corte'))}
    <div class="meter"><span style="width:${p.cutCount/p.pieces*100}%"></span></div>
    ${!s.locked?`<div class="reviewBox"><p>${t('Preview only. Before cutting fabric, check your sizes and lock the batch.','Vista previa. Antes de cortar, comprueba las medidas y fija el lote.')}</p>${btn('lock',ico('lock')+t('Lock batch','Fijar lote'),'primary')}</div>`:''}
    <h2>${t('Cut ','Cortar ')+f.id}</h2>
    ${instruction(f,p,u)}
    <div class="row actionLine">${btn('print:sheet',ico('print',17)+t('Print ','Imprimir ')+f.id,'soft')}
      ${s.locked&&!allDone?btn('tickCut:'+f.id,done?t('Correct log','Corregir'):ico('check')+t('Mark cut','Terminé el corte'),done?'under':'primary'):''}
      ${allDone?btn('pack',t('Pack kits','Empacar')+ico('arrow'),'primary'):''}
    </div>
    ${s.locked&&allDone?btn('tickCut:'+f.id,t('Correct log for ','Corregir corte de ')+f.id,'under'):''}
    <details class="detail"><summary>${t('Keep from ','Guardar de ')+f.id} · ${f.path.scraps.length}</summary>${salvage(f,u)}</details>
    <h3>${t('All cutting sheets','Todos los cortes')}</h3>
    ${roster(b)}
    ${p.sheets.length>p.active.length?`<p class="subtle">${t('Leave whole','Conservar enteros')} · ${p.sheets.filter(r=>!r.take).map(r=>r.id).join(', ')}</p>`:''}
    ${btn('pack',t('Check bag lists','Ver listas de bolsas')+ico('arrow'),'under')}
  </section>`;
}
export function bagGrid(p,item,colors=true){
  const n=p.N;
  return `<table class="bagGrid" aria-label="${bag(item.no)}"><thead><tr><th></th>${Array.from({length:n},(_,j)=>'<th scope="col">'+(j+1)+'</th>').join('')}</tr></thead><tbody>${Array.from({length:n},(_,y)=>
    `<tr><th scope="row">${String.fromCharCode(65+y)}</th>${item.pieces.slice(y*n,(y+1)*n).map(c=>
      `<td style="--dye:${INKS[c.ink][0]};--pattern:${colors?'url(./art/f'+c.ink+'.webp)':'none'}"><span>${c.id}</span></td>`).join('')}</tr>`
  ).join('')}</tbody></table>`;
}
export function sew(p,u){
  return [t('Keep prints upright. Join squares from left to right in each row, right sides facing.','Mantén los estampados hacia arriba. Une los cuadrados de izquierda a derecha por filas, con los derechos enfrentados.'),
    t(`Use ${exact(SEAM,u)} seams. Press row A seams to the right, row B to the left. Alternate for all rows.`,`Cose con un margen de ${exact(SEAM,u)}. Plancha las costuras de la fila A hacia la derecha y las de la B a la izquierda. Alterna las demás.`),
    t(`Nest seams and join rows top to bottom. Press flat. Check for ${exact(p.untrimmed,u)} before joining blocks, ${exact(p.finished,u)} finished.`,`Encaja las costuras y une filas de arriba abajo. Plancha. Verifica ${exact(p.untrimmed,u)} antes de unir bloques, ${exact(p.finished,u)} al terminar.`)];
}
function pack(b,v){
  const {plan:p,sheet:s}=b,u=v.u,item=p.bags[v.bag-1];
  const remaining=Object.keys(item.sources).filter(id=>!s.cut.includes(id));
  return `<div class="artArea">
    <section class="sheetCanvas">
      <div class="row"><h2>${bag(item.no)} · ${names(p.id)}</h2>
      <div class="actions">${icon('priorBag','prev',t('Previous bag','Bolsa anterior'),'',disabled(p.count===1))}<span class="mono">${item.no} / ${p.count}</span>${icon('nextBag','next',t('Next bag','Siguiente bolsa'),'',disabled(p.count===1))}</div></div>
      <p class="cutTitle">${t('Match each fabric ID to its square. Top edge ↑','Coloca cada tela según su código. Borde superior ↑')}</p>
      ${bagGrid(p,item)}<p class="subtle">${t('The F codes match the cut sheets.','Los códigos F coinciden con las hojas de corte.')}</p>
    </section>
    <details class="detail"><summary>${t('Assembly instructions','Instrucciones de montaje')}</summary><ol class="instructions">${sew(p,u).map(x=>'<li>'+x+'</li>').join('')}</ol></details>
  </div>
  <section class="ledger">
    ${tableHead(b,v,t(`${s.packed.length} of ${p.count} bags packed · ${pieces(p.N*p.N)} each`,`${s.packed.length} de ${p.count} bolsas listas · ${pieces(p.N*p.N)} por bolsa`),p.done?t('Batch packed.','Lote listo.'):t('Pack the kits','Empaca los kits'))}
    <div class="meter"><span style="width:${s.packed.length*100/p.count}%"></span></div>
    <div class="inline bagChips">${p.bags.map(x=>btn('bag:'+x.no,(x.packed?ico('check',16):'')+x.no,'chip','aria-pressed="'+(x.no===item.no)+'" aria-label="'+bag(x.no)+(x.packed?t(' packed',' lista'):'')+'"')).join('')}</div>
    <h2>${bag(item.no)} · ${dim(p.size,u)}</h2>
    <div class="roster">${Object.entries(item.sources).map(([id,n])=>{
      const f=p.sheets.find(f=>f.id===id);
      return btn('source:'+id,`${swatch(f.ink)}<b>${id}</b>${roleTag(f.role,s)} <span>${pieces(n)}</span><span class="state">${s.cut.includes(id)?ico('check'):t('To cut','Por cortar')}${ico('next',15)}</span>`,'rosterBtn');
    }).join('')}</div>
    ${!item.ready?`<p>${t('Cut these first','Corta primero')} · ${remaining.join(', ')}.</p>`:''}
    <div class="row actionLine">
      ${btn('print:bag',ico('print')+t('Print insert','Imprimir hoja'),'soft')}
      ${item.ready?btn('tickPack:'+item.no,item.packed?t('Reopen bag','Reabrir bolsa'):ico('bag')+t('Check & pack','Contar y cerrar'),item.packed?'under':'primary'):btn('source:'+remaining[0],t('Go to ','Ir a ')+remaining[0]+ico('arrow'),'primary')}
    </div>
    ${btn('print:labels',ico('print',16)+t('Print all labels','Imprimir etiquetas'),'under')}
    <section class="pass"><h3>${t('Pass it on','Para el siguiente turno')}</h3>
    <p>${t('Save the packet to resume a shift with the same measurements and check marks.','Guarda el paquete para continuar con las mismas medidas y avances.')}</p>
    <div class="inline">${btn('save',ico('save')+t('Download packet','Descargar paquete'),'soft')} ${btn('scraps',t('Remnant list','Sobrantes'),'under')}</div>
    ${p.done?btn('reuse',t('Start again with the offcuts','Usar los sobrantes')+ico('arrow'),'primary'):''}
    ${p.done&&p.offcuts.length>MAX_STOCK?'<p>'+t('The CSV groups the offcuts into batches of up to 96.','El CSV divide los sobrantes en grupos de hasta 96.')+'</p>':''}
    </section>
  </section>`;
}
export function station(b,v){
  if(!b.plan.count)return `<section class="artArea paperBlank">${mini(b.sheet.mask,inksFor(b.sheet))}<h1>${t('No full kit yet','Aún falta tela')}</h1>
    <p>${t('Check the shortage before you cut. Only complete kits appear here.','Comprueba qué falta antes de cortar. Aquí solo aparecen kits completos.')}</p>
    <div class="inline">${btn('design',t('Back to design','Volver al diseño'),'primary')}${btn('fix',t('Review shortage','Ver faltantes'),'under')}</div></section>`;
  return v.tab==='cut'?cutting(b,v):pack(b,v);
}
