import { INCH, CM, SEAM, dim, dims, exact, editable, MAX_STOCK } from './units.js';
import { ROLES, DESIGNS, INKS, ids, use, designId, metrics } from './patterns.js';
import { options, plan } from './planner.js';
import { cutKey } from './files.js';
import { tr as t, names, kits, pieces, ico, action as btn, disabled, iconBtn as icon, inkTitle, unit, swatch, mini, inksFor, bag, esc } from './ui.js';

export function idFor(id) {return `<b class="id">${id}</b>`;}
export const measurement=(n,u)=>`<span class="measure">${dim(n,u)}</span>`;
export const roleTag=(r,s)=>`<span class="role" style="--chip:${INKS[inksFor(s)['ABC'.indexOf(r)]][0]};--fg:${[2,7,8].includes(inksFor(s)['ABC'.indexOf(r)])?'#2c301e':'white'}">${r}</span>`;
const missing=(p,s)=>ROLES.filter(r=>p.shortage[r]>0).map(r=>roleTag(r,s)+' '+p.shortage[r]).join(' · ');
export function announce(p,u){
  return t(`${p.count} of ${p.goal} kits fit. Finished block ${dim(p.finished,u)}.`,`Salen ${p.count} de ${p.goal} kits. Bloque final de ${dim(p.finished,u)}.`);
}
export function previewCells(s,p,bagNo=1) {
  // If the goal doesn't fit, a composition is still useful. Never assign
  // nonexistent cloth to a swatch. The missing cells use dotted outlines.
  const members=p.bags[bagNo-1]?.pieces;
  if(members)return members;
  const pool=Object.fromEntries(ROLES.map(r=>[r,p.sheets.filter(f=>f.role===r).map(f=>({...f}))]));
  return Array.from(s.mask.join(''),(r,i)=>{
    const sheet=pool[r].find(f=>f.capacity>0);
    if(sheet)sheet.capacity--;
    return {role:r,ink:sheet?.ink??'ABC'.indexOf(r),id:sheet?.id,place:i};
  });
}
export function blocks(s,p,u,no,picked=-1,old=[],intro=false) {
  const cells=previewCells(s,p,no), n=p.N;
  const width=(10*INCH/(p.size-2*SEAM)*100);
  return `<div role="group" aria-label="${t('Block, use arrows to move and Enter to trace','Bloque, usa flechas para moverte e Intro para rastrear')}" class="block" style="--n:${n}">
  ${cells.map((f,i)=>{
    const key=cutKey(n,i), loc=f.id?`${f.role} · ${f.id} · ${inkTitle(f.ink)}`:f.role+' · '+t('missing','falta');
    const gx=i%n,gy=Math.floor(i/n);
    const posX=(((f.x||0)+SEAM)/(10*INCH)*100+Number((f.id||'F0').slice(1))*19)%100;
    const posY=(((f.y||0)+SEAM)/(10*INCH)*100+i%3*.017)%100;
    const changed=old.length>0&&(old.length!==cells.length||old[i]?.ink!==f.ink||old[i]?.role!==f.role||old[i]?.id!==f.id);
    const time=(gx+gy)*34;
    return `<button type="button" class="patch ${intro?'arrive':changed?'mend':''} ${!f.id?'vacant':''}" data-op="piece:${i}"
      tabindex="${i===(picked>=0?picked:0)?0:-1}" aria-label="${key} · ${loc}" aria-pressed="${i===picked}" title="${key} · ${loc}"
      style="--ink:${INKS[f.ink][0]};--texture:url(./art/f${f.ink}.webp);--thread:url(./art/seam${(i+gx+gy*2)%4}.webp);--size:${width.toFixed(3)}%;--px:${(-posX*width/100).toFixed(3)}%;--py:${(-posY*width/100).toFixed(3)}%;--offset:${time}ms;background-position:${(-posX*width/(100-width)).toFixed(3)}% ${(-posY*width/(100-width)).toFixed(3)}%">${!f.id?f.role:''}</button>`;
  }).join('')}</div>`;
}
export function sourceTag(s,p,u,no,picked){
  const item=previewCells(s,p,no)[picked];
  if(!item)return '';
  const pos=p.count?` · ${dim(item.x,u)} / ${dim(item.y,u)}`:'';
  return `<div class="sourceTag">
  ${item.id&&!p.count?`<span>${cutKey(p.N,picked)} · ${item.id} · ${t('Preview only','Vista previa')}</span>`:item.id?btn('source:'+item.id,`${swatch(item.ink)} <b>${cutKey(p.N,picked)} · ${item.role}</b> <span>${item.id}${pos}</span> ${ico('arrow',16)}`,'traceBtn','title="'+t('Trace on the cut sheet','Ir a la hoja de corte')+'"'):'<span>'+t('Need a square of ','Falta un cuadrado de ')+item.role+'</span>'}
  ${icon('unpick','x',t('Clear selection','Quitar selección'))}</div>`;
}
export function art(s,p,u,v,old,intro){
  const no=v.bag, key=p.id, count=p.count;
  return `<div class="artArea">
    <div class="workmat">
      <div class="cloth">${blocks(s,p,u,no,v.picked,old,intro)}</div>
      <div class="bagPicker">${count>1?icon('priorBag','prev',t('Previous bag','Bolsa anterior')):''}<span>${count?bag(no)+' / '+count:t('Test block','Bloque de prueba')}</span>${count>1?icon('nextBag','next',t('Next bag','Siguiente bolsa')):''}</div>
      <div class="tape"><b>${names(key)}</b>${dim(p.finished,u)}<span>${t('finished','final')}</span></div>
      <div id="sourceTag">${sourceTag(s,p,u,no,v.picked)}</div>
    </div>
    <div class="strip">
      <div class="hint">
        <b>${t('Block pattern','Patrón')}</b>
        <span>${t('Tap any square to trace it.','Toca una pieza para rastrearla.')}</span>
      </div>
      <div class="choices" aria-label="${t('Choose a block','Elige un bloque')}">
      ${['bloom','halo','spool','steps','window'].map(k=>btn('design:'+k,mini(DESIGNS[k],inksFor(s))+'<span>'+names(k)+'</span>','patternBtn','title="'+names(k)+'" aria-pressed="'+(key===k)+'"'+disabled(s.locked))).join('')}
      ${btn('patterns',ico('edit',19)+'<span>'+t('Edit','Editar')+'</span>','patternBtn morePattern','aria-label="'+t('Draw or browse patterns','Dibujar o ver patrones')+'"'+disabled(s.locked))}
      </div>
    </div>
  </div>`;
}

function sizeControl(s,u) {
  return `<div class="field"><label for="cutSize">${t('Cut square','Lado de corte')}</label>
    <div class="fieldBox sizeBox"><input id="cutSize" type="text" value="${editable(s.size,u)}" maxlength="24" autocomplete="off"${disabled(s.locked)}><span>${unit(u)}</span>${icon('applySize','check',t('Apply changes','Aplicar cambios'),'okSize','hidden')}</div></div>`;
}
export function stockTable(s,p,u) {
  const blocked=disabled(s.locked);
  return `<section aria-labelledby="stockHead" class="stock">
    <div class="stockHead"><h2 id="stockHead">${t('Remnants','Retales')} <span>${s.stock.length}</span></h2>
      <div class="actions">
      ${btn('add',ico('plus',16)+t('Add fabric','Añadir tela'),'soft',disabled(s.locked||s.stock.length>=MAX_STOCK))}
      </div>
    </div>
    ${p.sheets.length?`<table class="inventory"><thead><tr><th>${t('Fabric','Tela')}</th><th>${t('Role','Tipo')}</th><th>${t('Usable size','Tamaño útil')} <small>(${unit(u)})</small></th><th>${t('Fits','Caben')}</th><th><span class="sr">${t('Edit','Editar')}</span></th></tr></thead>
      <tbody>${p.sheets.map(f=>`<tr data-fabric="${f.id}" class="${f.capacity?'':'thin'}">
      <th scope="row">${btn('fabric:'+f.id,swatch(f.ink)+idFor(f.id)+'<span class="printName">'+inkTitle(f.ink)+'</span>','openRow','aria-label="'+t('Edit ','Editar ')+f.id+' · '+inkTitle(f.ink)+'"'+blocked)}</th>
      <td>${roleTag(f.role,s)}</td>
      <td title="${exact(f.w,u)+' × '+exact(f.h,u)}">${dims(f.w,f.h,u)}</td><td>${f.capacity||btn('why:'+f.id,'0 '+ico('info',14),'why','aria-label="'+t('Why no squares from ','Por qué no cabe ninguna pieza en ')+f.id+'?"')}</td>
      <td>${icon('fabric:'+f.id,s.locked?'lock':'edit',t('Change ','Cambiar ')+f.id,'rowEdit',blocked)}</td>
      </tr>`).join('')}</tbody>
    </table>`:`<div class="empty"><p>${t('Start with a flat rectangle, excluding holes and unfinished edges. Assign a role to its print.','Empieza con un rectángulo sin agujeros ni bordes dañados. Asigna un tipo al estampado.')}</p>${btn('loadStock',ico('load')+t('Import a CSV','Importar un CSV'),'soft')}</div>`}
    </section>`;
}
export function tablePanel(bench,u) {
  const s=bench.sheet,p=bench.plan;
  const alt=options(s,u), gaps=p.count<p.goal, nFix=Number(alt.patterns.length>0)+Number(!!alt.size)+Number(alt.strips.length>0);
  const ok=!!p.count, lock=s.locked;
  const goal=t('Target kits','Kits deseados');
  return `<section id="controls" aria-label="${t('Batch settings','Ajustes del lote')}">
    <div class="fileBar">
      <div class="inline">${s.sample?`<span class="example">${t('Example batch','Lote de ejemplo')}</span>`:`<span class="batchcode">${ico(lock?'lock':'bag',16)} ${p.code}</span>`}
      ${s.sample&&!lock?btn('blank',t('Start fresh','Empezar de cero'),'under'):''}</div>
      <div class="actions">${icon('undo','undo',t('Undo change','Deshacer cambio'),'',disabled(!bench.undoStack.length))}${icon('redo','redo',t('Redo change','Rehacer cambio'),'',disabled(!bench.redoStack.length))}</div>
    </div>
    <h1><span class="amount">${p.count}</span> ${t('of','de')} ${p.goal} ${t(p.goal===1?'kit fits':'kits fit',p.goal===1?'kit':'kits')}<span class="dot">.</span></h1>
    <div class="summary">${t(`One ${measurement(p.finished,u)} block per kit. ${p.N*p.N} squares each.`,`Un bloque de ${measurement(p.finished,u)} y ${p.N*p.N} cuadrados por kit.`)}</div>
    <div class="statusLine ${gaps?'short':'enough'}">
    <div>${gaps?`${t('Short by','Faltan')} ${missing(p,s)} ${t(Object.values(p.shortage).reduce((a,b)=>a+b)===1?'square':'squares','en total')}`:ico('check',17)+' '+t('Enough fabric for every kit','Hay tela para todos los kits')}</div>
    ${gaps&&!lock?btn('fix',t(nFix>1?`See ${nFix} fixes`:'See what to bring',nFix>1?`Ver ${nFix} opciones`:'Qué traer')+ico('arrow',16),'fixLink'):btn('limits',t('Show the math','Ver cálculo')+ico('arrow',16),'fixLink')}
    </div>
    <div class="sizes">
      <div class="field"><label for="goal">${goal}</label>
      <div class="fieldBox stepper">${icon('less','minus',t('One fewer kit','Un kit menos'),'',disabled(lock||s.goal<=1))}<input id="goal" value="${p.goal}" type="text" inputmode="numeric" maxlength="2" autocomplete="off" ${disabled(lock)}>${icon('more','plus',t('One more kit','Un kit más'),'',disabled(lock||s.goal>=24))}</div></div>
      ${sizeControl(s,u)}
      <div class="field seam"><div>${t('Seam','Margen')}</div>${btn('seam',dim(SEAM,u)+' '+ico('info',15),'seamBtn')}</div>
    </div>
    <p id="fieldProblem" role="alert" hidden></p>
    ${stockTable(s,p,u)}
    <div class="proceed">${btn('limits',t('Show the math','Ver cálculo'),'under',!gaps||lock?'hidden':'')}
    ${btn(ok?'cut':'add',ok?ico('cut',20)+t(`Cut sheets for ${kits(p.count)}`,`Cortes para ${kits(p.count)}`)+ico('arrow'):ico('plus')+t('Add a remnant','Añadir retal'),'primary','style="margin-left:auto"'+disabled(!ok&&s.stock.length>=MAX_STOCK))}</div>
    <p class="subtle">${lock?t('Locked for cutting. Use Cut sheets to view progress.','Lote fijado. Revisa el progreso en Cortes.'):t('Use the flat, usable rectangle of each fabric. Seam included.','Mide el rectángulo útil de cada tela. El margen ya está incluido.')}</p>
  </section>`;
}
