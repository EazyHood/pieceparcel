import { tr as t, names, pieces, kits, bag, ico, mini, inksFor, action as btn } from './ui.js';
import { exact,dim } from './units.js';
import { guideSteps, legend, originAt, cutMap, piecesByBag, bagGrid, sew } from './station.js';
import { options, destination } from './planner.js';
import { cutKey } from './files.js';
import { ROLES } from './patterns.js';

const chunks=(xs,n)=>Array.from({length:Math.ceil(xs.length/n)},(_,i)=>xs.slice(i*n,(i+1)*n));
const lot=()=>`<span class="paperLot">${t('Physical lot','Lote físico')}<i aria-hidden="true"></i></span>`;
function page(s,p,body,cls='',permit=false) {
  return `<article class="paperPage ${cls}">
    <header><b>PieceParcel</b>${lot()}<span>${names(p.id)} · ${t('Plan','Plano')} ${p.code}</span></header>
    ${!permit&&(!s.locked||s.sample)?'<div class="proofWarn">'+(s.sample?t('Example · Verify the actual material','Ejemplo · Verifica las telas reales'):t('Preview · Lock and check before cutting','Vista previa · Fija y verifica antes de cortar'))+'</div>':''}
    <div class="paperBody">${body}</div>
    <footer><b>${p.code}</b><span>${t('Use measurements, not diagram scale.','Usa las medidas escritas. Dibujo sin escala.')}</span><span class="pageNo"></span></footer>
  </article>`;
}
const ol=rows=>'<ol>'+rows.map(step=>'<li>'+step+'</li>').join('')+'</ol>';
function makeSheet(s,p,f,u) {
  const title=`<h2>${t('Cut','Corte')} ${f.id} · ${f.role} <small>${exact(f.w,u)} × ${exact(f.h,u)}</small></h2>`;
  const directions=guideSteps(f,p.size,u);
  const detail=`<p>${pieces(f.take)} · ${exact(p.size,u)} · ${t('Top edge ↑ · Start at top left','Borde superior ↑ · Empieza arriba a la izquierda')}</p>`;
  const kept=f.path.scraps.map((r,i)=>'R'+(i+1)+' · '+exact(r.w,u)+' × '+exact(r.h,u)+' ('+originAt(r,u)+')').join('<br>');
  const cells=piecesByBag(f);
  let out=page(s,p,`${title}${detail}
    <figure>${cutMap(f,p,u,true)}<figcaption>${legend(f,p)}</figcaption></figure>
    ${ol(directions)}
    <p class="pAlloc">${cells.map(([k,n])=>bag(k)+' × '+n).join(' · ')}</p>
    ${kept?'<p class="pKeep"><b>'+t('Keep','Guardar')+'</b>&emsp;'+kept+'</p>':''}`,'mapPage');
  if(Math.min(590/f.w,452/f.h)*p.size<55){
    const coord=n=>dim(n,u).includes('≈')?dim(n,'cm'):dim(n,u);
    for (const group of chunks(f.cells,48)){
      out+=page(s,p,`${title}<p>${t('Coordinates from the top left · bag / slot / left / top','Desde la esquina superior izquierda · bolsa / posición / izquierda / arriba')}</p>
        <div class="witness">${group.map(c=>`<div>${c.bag} / ${cutKey(p.N,c.place)} / ${coord(c.x)} / ${coord(c.y)}</div>`).join('')}</div>`,'detailPage');
    }
  }
  return out;
}
function makeBag(s,p,item,u) {
  return page(s,p,`<h2>${bag(item.no)} <small>${names(p.id)} · ${p.N} × ${p.N}</small></h2>
    <p>${pieces(p.N*p.N)} · ${t('Cut','Corte')} ${exact(p.size,u)} · ${t('Top edge up ↑','Borde superior arriba ↑')}</p>
    ${bagGrid(p,item,false)}
    <p class="pAlloc">${Object.entries(item.sources).slice(0,18).map(([id,n])=>id+' × '+n).join(' · ')}${Object.keys(item.sources).length>18?' · '+t('See full grid','Ver la cuadrícula'):''}</p>
    <h3>${t('Sew one block','Cose un bloque')}</h3>
    ${ol(sew(p,u))}
    <p class="pKeep">${t('Count all squares. Match the plan and handwritten lot on the bag and sheet.','Cuenta las piezas. Comprueba el plano y el lote anotado en la bolsa y en la hoja.')}</p>`,'bagPage');
}
function makeLabels(s,p,u) {
  return chunks(p.bags,6).map(group=>page(s,p,`<h2>${t('Bag labels','Etiquetas para bolsas')}</h2>
    <div class="labels">${group.map(b=>`<div class="paperLabel"><b>${bag(b.no)} / ${p.count}${s.sample||!s.locked?`<small>${s.sample?t('Sample','Ejemplo'):t('Preview','Borrador')}</small>`:''}</b>
    <span>${t('Plan','Plano')} ${p.code} · ${names(p.id)}</span>${lot()}
    <span>${pieces(p.N*p.N)} · ${exact(p.size,u)}</span>
    <span>${ROLES.map(r=>r+' × '+p.per[r]).join(' · ')}</span>
    <span class="checkBlank">□ ${t('Counted','Revisado')} &nbsp; □ ${t('Packed','Listo')}</span></div>`).join('')}</div>`,'labelsPage')).join('');
}
export function paper(s,p,v,which='all'){
  const u=v.u;
  let output='';
  if(which==='request'){
    const {strips}=options(s,u);
    for(const group of chunks(strips,18)){
      output+=page(s,p,`<h2>${t('Fabric request','Solicitud de tela')}</h2><p>${t(`For ${kits(p.goal)} at ${exact(p.finished,u)} finished. Bring usable rectangles. No names needed.`,`Para ${kits(p.goal)} de ${exact(p.finished,u)} terminados. Trae rectángulos útiles. No hacen falta nombres.`)}</p>
      <table><thead><tr><th>${t('Role','Tipo')}</th><th>${t('Minimum dimensions','Medidas mínimas')}</th><th>${t('Squares','Piezas')}</th></tr></thead><tbody>
      ${group.map(x=>`<tr><td>□ ${x.role}</td><td>${exact(x.w,u)} × ${exact(x.h,u)}</td><td>${x.pieces}</td></tr>`).join('')}</tbody></table>
      <p>${t('Square up edges before measuring. Match fabric roles to the workshop’s legend. Existing fabric stays in the plan.','Endereza los bordes antes de medir. Usa los tipos de tela indicados por el taller. La tela existente se mantiene en el plan.')}</p>`,'requestPage',true);
    }
  }
  if(which==='all'||which==='sheet')for(const f of p.active)if(which==='all'||f.id===v.focusSheet)output+=makeSheet(s,p,f,u);
  if(which==='all'||which==='bag')for(const item of p.bags)if(which==='all'||item.no===v.bag)output+=makeBag(s,p,item,u);
  if(which==='all'||which==='labels')output+=makeLabels(s,p,u);
  if(which==='all')for(const group of chunks(p.offcuts,18)){
    output+=page(s,p,`<h2>${t('Carry forward','Para el siguiente lote')}</h2>
    <p>${t('Label after cutting. Write the physical lot on each label. G marks the group for the next batch.','Etiqueta al cortar. Anota el lote físico en cada etiqueta. G indica el grupo del siguiente lote.')}</p>
    <table><thead><tr><th>${t('From','Origen')}</th><th>${t('New ID','Nuevo')}</th><th>${t('Role','Tipo')}</th><th>${t('Keep','Guardar')}</th></tr></thead>
    <tbody>${group.map(r=>`<tr><th>${r.from} · ${r.uncut?t('whole','entero'):'R'+r.part}</th><td>${'G'+destination(p.offcuts.indexOf(r)).group+' · '+destination(p.offcuts.indexOf(r)).id}</td><td>${r.role}</td><td>${exact(r.w,u)} × ${exact(r.h,u)}</td></tr>`).join('')}</tbody></table>`,'requestPage');
  }
  return output;
}
export function printBatch(s,p,v,which='all'){
  const host=document.querySelector('#printout'), focus=document.activeElement;
  const oldY=scrollY;
  host.innerHTML=`<div id="printNav"><button type="button" id="closePaper" class="soft">${ico('back')}${t('Back','Volver')}</button>
    <span class="pageCount"></span>
    <button type="button" id="printNow" class="primary">${ico('print')}${t('Print / PDF','Imprimir / PDF')}</button></div>
    <div class="shelf">${paper(s,p,v,which)}</div>`;
  const pages=host.querySelectorAll('.paperPage');
  pages.forEach((e,i)=>e.querySelector('.pageNo').textContent=(i+1)+' / '+pages.length);
  host.querySelector('.pageCount').textContent=pages.length+t(pages.length===1?' sheet':' sheets',pages.length===1?' hoja':' hojas');
  document.body.classList.add('printing');window.scrollTo(0,0);
  const back=host.querySelector('#closePaper');back.focus();
  const resize=()=>{
    const scale=Math.min(1,(host.clientWidth-24)/700);
    for(const el of pages)el.style.zoom=scale;
  };
  resize();window.addEventListener('resize',resize);
  function escape(e){if(e.key==='Escape')close();}
  function close(){
    document.removeEventListener('keydown',escape);window.removeEventListener('resize',resize);
    document.body.classList.remove('printing');host.replaceChildren();
    focus?.focus({preventScroll:true});window.scrollTo(0,oldY);
  }
  document.addEventListener('keydown',escape);
  back.onclick=close;
  host.querySelector('#printNow').onclick=()=>window.print();
}
