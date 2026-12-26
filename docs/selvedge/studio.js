import { $,tr as t,mini,ico,lang } from '../loom/ui.js';
import { getRecipe,wheel,quarterTurns } from '../network/rotation.js';
import { start,patch,save } from '../loom/leaf.js';
import { INKS } from '../loom/patterns.js';

let recipe=null,choices=[],choice=2,phase=-1,ink=0;
const palettes=[[0,1,2],[3,7,8],[4,5,2],[6,3,7]];
const tones=()=>palettes[ink];
const current=()=>choices[choice-1];
const paletteName=i=>[t('Tide','Marea'),t('Iris','Lirio'),t('Orchard','Huerto'),t('Blue hour','Hora azul')][i];
function orbit(i){
  if(i===12)return 0;
  return recipe.orbitStarts.findIndex(p=>quarterTurns(p).includes(i))+1;
}
const paintLabel=k=>'ABC'.indexOf(k);
const options=()=>choices.map(({rows},i)=>`<button class="pick" data-pick="${i+1}" aria-label="${t('Wheel','Molino')} ${i+1}" aria-pressed="${choice===i+1}">${mini(rows,tones())}<span>0${i+1}</span></button>`).join('');
function layout(){
  if(!recipe){
    $('#bench').innerHTML=`<section><h1>Selvedge</h1><p>${t('The public recipe could not be loaded. Check your connection and reload.','No se pudo abrir la receta pública. Verifica la conexión y recarga.')}</p></section>`;
    return;
  }
  const rows=current().rows;
  const text=rows.join(''),inks=tones();
  const show=phase>=0;
  const describe=i=>String.fromCharCode(65+Math.floor(i/5))+(1+i%5);
  const info=phase<0?[]:phase===0?['C3']:quarterTurns(recipe.orbitStarts[phase-1]).map(describe);
  const role=phase===0?'A':phase>0?recipe.roles[(phase+choice-2)%6]:'';
  const heading=t('Wheel ','Molino ')+String(choice).padStart(2,'0');
  $('#bench').innerHTML=`<section class="selShow">
    <div class="wheelTable">
      <div class="paperWrap">
        <div class="block" style="--n:5" role="img" aria-label="${heading} · ${rows.join(' / ')}">
          ${Array.from(text,(k,i)=>patch(inks[paintLabel(k)],i,5,
             show&&orbit(i)!==phase?'mist':show?'lit':'',`data-turn="${orbit(i)}"`)).join('')}
        </div>
        <div class="sampleKey"><span>${heading}</span>${Array.from('ABC',(v,i)=>`<span><i style="background:${INKS[inks[i]][0]}"></i>${v} × ${text.split(v).length-1}</span>`).join('')}</div>
      </div>
    </div>
    <div class="choiceRail" aria-label="${t('Choose a layout','Elige una distribución')}">${options()}</div>
  </section>
  <section class="selInfo">
    <div class="kicker">${ico('compass',19)} Selvedge</div>
    <h1>${t('Six ways to use the same squares.','Seis diseños con las mismas piezas.')}</h1>
    <p class="lede">${t('Keep your fabric list. Each wheel uses nine A squares, four B and twelve C. Rotate the color groups around a fixed center and see what changes.','Conserva tu lista de telas. Cada molino usa nueve cuadrados A, cuatro B y doce C. Gira los grupos de color alrededor de un centro fijo y observa qué cambia.')}</p>
    <div class="swatches"><span>${t('Preview colors','Vista de color')}</span>${palettes.map((tones,j)=>`<button aria-label="${paletteName(j)}" data-palette="${j}" aria-pressed="${ink===j}">${tones.map(k=>`<i style="background:${INKS[k][0]}"></i>`).join('')}</button>`).join('')}</div>
    <div class="selActions"><button id="saveWheel" class="primary">${ico('save')} ${t('Save pattern','Guardar patrón')} · 0${choice}</button>
    <button class="soft" id="orbit">${ico(show?'x':'compass')} ${show?t('Show all','Ver todo'):t('See the turns','Ver los giros')}</button></div>
    <p class="saveHint">${t('In PieceParcel, select Files → Open a pattern. The JSON carries the A, B and C layout. It inherits the actual prints on your table.','En PieceParcel, selecciona Archivos → Abrir patrón. El JSON lleva la distribución de A, B y C. Usará los estampados reales de tu mesa.')}</p>
    <div class="mechanism">
    ${show?`<div class="orbitBar"><button class="soft" id="prevTurn" aria-label="${t('Previous turn','Giro anterior')}">${ico('prev')}</button>
        <strong>${phase===0?t('Center · C3','Centro · C3'):t('Group ','Grupo ')+phase+' / 6'} · ${role}</strong>
        <button class="soft" id="nextTurn" aria-label="${t('Next turn','Siguiente giro')}">${ico('next')}</button></div>
        <p>${phase===0?t('The center stays A. Advance to see each group of four.','El centro se mantiene en A. Avanza para ver cada grupo de cuatro.'):t('Quarter turns','Cuartos de vuelta')+' · '+info.join(' → ')}</p>`:''}
      <details id="rows"><summary>${t('Read the rows','Leer las filas')} · ${heading}</summary>
        <div class="selRows"><pre>${rows.map(line=>line.split('').join(' ')).join('\n')}</pre><p>${t('The public wheel agent and orbit writer read this same recipe. A quarter turn maps row r, column c to c, 4 − r. Both start at zero.','El agente de molinos y el de giros usan esta receta pública. Cada giro lleva la fila r y columna c a c, 4 − r. Ambas empiezan en cero.')}</p></div>
      </details>
    </div>
    <div class="sr" aria-live="polite" id="now">${heading} · ${paletteName(ink)} · ${info.join(' ')}</div>
  </section>`;
}
function redraw(selector,showcase=false){
  const keep=$('#rows').open;
  layout();$('#rows').open=keep;
  $(selector).focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const patches=document.querySelectorAll(showcase?'.paperWrap .patch':'.paperWrap .lit');
    for(const el of patches){
      const i=+el.dataset.turn;
      el.animate([{opacity:.5,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],
        {duration:245,delay:showcase?i*31:0,easing:'cubic-bezier(.18,.72,.18,1)',fill:'backwards'});
    }
  }
  if(phase!==-1&&matchMedia('(max-width: 920px)').matches){
    $('#bench').classList.add('showGroup');
    $('.selShow').scrollIntoView({block:'nearest'});
  }else $('#bench').classList.remove('showGroup');
}
$('#bench').addEventListener('click',e=>{
  const k=e.target.closest('button');
  if(!k||!recipe)return;
  if(k.dataset.pick){choice=+k.dataset.pick;redraw(`[data-pick="${choice}"]`,true);}
  if(k.dataset.palette){ink=+k.dataset.palette;redraw(`[data-palette="${ink}"]`,true);}
  if(k.id==='orbit'){phase=phase<0?1:-1;redraw('#orbit');}
  if(k.id==='prevTurn'||k.id==='nextTurn'){
    phase=(phase+(k.id==='prevTurn'?6:1))%7;
    redraw('#'+k.id);
  }
  if(k.id==='saveWheel'){
    save(JSON.stringify(current(),null,2)+'\n','selvedge-0'+choice+'.json');
    $('#now').textContent=t('Pattern file prepared.','Archivo de patrón listo.');
  }
});
try{
  const data=await fetch('./selvedge.network.json',{credentials:'omit'}).then(r=>r.json());
  const rule=getRecipe(data.tools.find(a=>a.name==='orbit_writer').instructions);
  choices=Array.from({length:6},(_,i)=>wheel(rule,i+1));
  recipe=rule;
}catch{/* Show a recoverable error without substituting another layout. */}
start(layout);
