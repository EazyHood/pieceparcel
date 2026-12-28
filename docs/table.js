import { browserBench } from './loom/bench.js';
import { $, all, tr as t, lang, language, action as btn, iconBtn as icon, ico, errorLabel } from './loom/ui.js';
import { MAX_GOAL, cutValue, readLength, editable } from './loom/units.js';
import { tablePanel, art, previewCells, sourceTag, announce } from './loom/design.js';
import { station, processStep } from './loom/station.js';
import { panels } from './loom/panels.js';
import { printBatch } from './loom/paper.js';

const b=browserBench(), q=new URL(location.href).searchParams;
const v={u:'in',tab:'design',bag:1,picked:-1,focusSheet:'',portrait:null};
const readPref=(k,d)=>{try{return localStorage.getItem('pieceparcel.'+k)||d;}catch{return d;}};
const remember=(k,d)=>{try{localStorage.setItem('pieceparcel.'+k,d);}catch{/* transient */}};
const chosen=q.get('lang')||readPref('lang',navigator.language);
language(chosen.startsWith('es')?'es':'en');
v.u=readPref('unit','in')==='cm'?'cm':'in';
if(['design','cut','pack'].includes(location.hash.slice(1)))v.tab=location.hash.slice(1);
let displayTimer, bot, intro=true, before=[];
function notify(text){
  $('#toast').textContent=text;
  clearTimeout(displayTimer);displayTimer=setTimeout(()=>$('#toast').textContent='',3900);
}
function issue(err){
  const label=errorLabel(err);
  if(err.code==='storage'){$('#warning').innerHTML=`<div class="notify">${label} ${btn('memory',t('Use this tab','Usar esta pestaña'),'soft')}</div>`;}
  if($('#dialog').open){
    const target=$('#dialogProblem');target.hidden=false;target.textContent=label;target.scrollIntoView({block:'nearest'});
  }else notify(label);
}
function head(){
  const tabs=[['design',t('Design','Diseño')],['cut',t('Cut sheets','Cortes')],['pack',t('Pack kits','Bolsas')]];
  const changeLabel=t('En español','In English');
  $('#top').innerHTML=`<div class="header">
    <a class="brand" href="#design" data-op="design"><img src="art/mark.svg" alt="" width="38" height="38"><span class="wordmark">PieceParcel</span></a>
    <nav aria-label="${t('Work stages','Etapas')}" class="tabs">${tabs.map(([tab,label])=>btn(tab,label,'',tab===v.tab?'aria-current="page"':'')).join('')}</nav>
    <div class="headTools">
      <div class="segment" role="group" aria-label="${t('Units','Unidades')}">
      ${btn('unit:in',t('in','pulg'),'','aria-pressed="'+(v.u==='in')+'" aria-label="'+t('Inches','Pulgadas')+'"')}
      ${btn('unit:cm','cm','','aria-pressed="'+(v.u==='cm')+'" aria-label="'+t('Centimeters','Centímetros')+'"')}</div>
      ${btn('language',t('ES','EN'),'language iconBtn','aria-label="'+changeLabel+'" title="'+changeLabel+'"')}
      ${btn('ask',ico('chat',19)+'<span>'+t('Ask','Pregunta')+'</span>','files jumpAssistant','aria-controls="assistant" aria-label="'+t('Ask Shuttle','Preguntar a Shuttle')+'"')}
      ${btn('files',ico('folder',19)+'<span>'+t('Files','Archivos')+'</span>','files','aria-label="'+t('Files','Archivos')+'"')}
      ${icon('guide','info',t('How to use this table','Cómo usar la mesa'))}
    </div>
  </div>`;
  $('#skip').textContent=t('Skip to the table','Saltar a la mesa');
  const status=b.problem?errorLabel({code:'damaged'}):!b.storage?t('Tab only. Save a packet before leaving.','Solo en esta pestaña. Descarga el paquete antes de salir.'):b.saved?t('Saved on this browser','Guardado en este navegador'):t('Changes save on this browser','Los cambios se guardan en este navegador');
  $('#warning').innerHTML=b.problem?`<div class="notify">${status} ${btn('memory',t('Use this tab','Usar esta pestaña'),'soft')}</div>`:'';
  $('#footer').innerHTML=`<div class="inline"><span>${status}</span>${btn('save',ico('save',15)+t('Download packet','Descargar paquete'),'under')}</div>
    <div class="inline">${btn('guide',t('Guide','Guía'),'under')}${btn('about',t('How it works','Cómo funciona'),'under')}<a href="./check.html?lang=${lang()}">${t('Parcel Check','Verificar paquete')}</a><a href="./selvedge/?lang=${lang()}">Selvedge</a><a href="./network.html?lang=${lang()}">${t('Network checks','Pruebas de red')}</a><a href="./agent-manifest.json">${t('Manifest','Manifiesto')}</a><a href="./notices.txt" download="pieceparcel-licenses.txt">${t('Licenses (TXT)','Licencias (TXT)')}</a></div>`;
}
function preserveFocus(name) {
  if(!name||$('#dialog').open)return;
  const target=all('button[data-op]:not(:disabled)').find(el=>el.dataset.op===name&&el.getClientRects().length);
  target?.focus({preventScroll:true});
}
function render(){
  const focus=document.activeElement?.dataset?.op;
  head();const {sheet:s,plan:p}=b;
  v.bag=Math.min(Math.max(v.bag,1),p.count||1);
  if(!p.active.some(f=>f.id===v.focusSheet))v.focusSheet=p.active[0]?.id||'';
  $('#work').dataset.tab=v.tab;
  if(v.tab==='design'){
    $('#station').innerHTML=art(s,p,v.u,v,before,intro)+tablePanel(b,v.u);
    before=previewCells(s,p,v.bag);
  }else{
    $('#station').innerHTML=station(b,v);
    before=[];
  }
  intro=false;v.portrait=null;
  bot?.sync();preserveFocus(focus);
}
function go(tab,focus=true) {
  if(!['design','cut','pack'].includes(tab))return;
  v.tab=tab;v.picked=-1;
  if(location.hash!=='#'+tab)history.pushState(null,'','#'+tab);
  render();
  if(focus){$('#work').focus({preventScroll:true});scrollTo({top:0,behavior:'instant'});}
}
function clearNotice(){
  clearTimeout(displayTimer);$('#toast').textContent='';
}
function setLanguage(){
  clearNotice();
  language(t('es','en'));remember('lang',lang());
  const u=new URL(location.href);u.searchParams.set('lang',lang());history.replaceState(null,'',u);render();
}
window.addEventListener('popstate',()=>{go(location.hash.slice(1)||'design',false);});
b.on(reason=>{
  if(document.body.classList.contains('printing'))$('#closePaper')?.click();
  v.picked=-1;
  if(['sample','load','blank','reuse','replaceStock','other','damaged'].includes(reason))bot?.reset();
  if(['sample','load','blank','reuse'].includes(reason)){v.bag=1;v.tab='design';history.replaceState(null,'','#design');}
  render();
  if(reason==='other')notify(t('Batch updated in another tab.','Lote actualizado en otra pestaña.'));
  else if(v.tab==='design'&&reason!=='memory')notify(announce(b.plan,v.u));
});
async function commit(op,version=b.version){return b.commit(op,version);}
const panel=panels({b,v,go,issue,notify,commit,render,printBatch});
async function flush(focusId) {
  if(!$('#station input[data-dirty]'))return true;
  const goal=$('#goal'), size=$('#cutSize'), prob=$('#fieldProblem');
  let input=goal;
  try {
    const raw=goal.value.trim();
    if(!/^\d{1,2}$/.test(raw)||+raw>MAX_GOAL||+raw<1)throw {code:'goal'};
    input=size;
    const measured=cutValue(readLength(size.value,v.u));
    if(+raw!==b.sheet.goal||measured!==b.sheet.size) {
      const version=b.version;
      try{await commit({type:'dimensions',goal:+raw,size:measured},version);}
      catch(e){issue(e);return false;}
    }else{
      delete goal.dataset.dirty;delete size.dataset.dirty;
      $('.okSize').hidden=true;prob.hidden=true;
    }
    if(focusId)$('#'+focusId)?.focus({preventScroll:true});
    return true;
  }catch(e){
    prob.hidden=false;prob.textContent=errorLabel(e);
    input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','fieldProblem');input.focus();
    return false;
  }
}
function selectPiece(k){
  v.picked=(v.picked===k)?-1:k;
  const {sheet:s,plan:p}=b;
  all('.patch').forEach((el,i)=>{el.setAttribute('aria-pressed',String(v.picked===i));el.tabIndex=k===i?0:-1;});
  $('#sourceTag').innerHTML=sourceTag(s,p,v.u,v.bag,v.picked);
  const source=previewCells(s,p,v.bag)[v.picked]?.id;
  all('tr[data-fabric]').forEach(e=>e.classList.toggle('linked',e.dataset.fabric===source));
}
function selectBag(delta){
  const n=b.plan.count;
  if(!n)return;
  v.bag=(v.bag+delta+n-1)%n+1;v.picked=-1;render();
}
const ops={
  design:k=>k?commit({type:'design',value:k}):go('design'),cut:()=>go('cut'),pack:()=>go('pack'),
  source:id=>{v.focusSheet=id;go('cut');},
  language:setLanguage,unit:u=>{clearNotice();v.u=u;remember('unit',u);render();},
  less:()=>commit({type:'goal',value:b.sheet.goal-1}),more:()=>commit({type:'goal',value:b.sheet.goal+1}),
  undo:()=>commit({type:'undo'}),redo:()=>commit({type:'redo'}),memory:()=>b.useMemory(),
  piece:k=>selectPiece(+k),unpick:()=>{const k=v.picked;selectPiece(k);$('.patch[tabindex="0"]')?.focus({preventScroll:true});},
  nextBag:()=>selectBag(1),priorBag:()=>selectBag(-1),
  applySize:()=>flush('cutSize'),priorSheet:()=>processStep('sheet',-1,b,v,render),nextSheet:()=>processStep('sheet',1,b,v,render),
  sheet:id=>{v.focusSheet=id;render();},bag:no=>{v.bag=+no;render();},
  ask:()=>bot?.focus(),
  ...panel.ops
};
document.addEventListener('click',async ev=>{
  const tr=ev.target.closest('tr[data-fabric]');
  let target=ev.target.closest('[data-op]');
  if(!target&&tr&&!b.sheet.locked)target=$('.openRow',tr);
  if(!target||target.disabled)return;
  const [op,arg,extra]=target.dataset.op.split(':');
  if(!Object.hasOwn(ops,op))return;
  ev.preventDefault();
  try{
    if(!target.closest('dialog')&&!['applySize'].includes(op)&&!await flush())return;
    await ops[op](arg,extra,target);
  }catch(e){issue(e);}
});
document.addEventListener('input',ev=>{
  const input=ev.target;if(!input.matches('#goal,#cutSize'))return;
  input.dataset.dirty='1';input.removeAttribute('aria-invalid');$('#fieldProblem').hidden=true;
  $('.okSize').hidden=false;
});
document.addEventListener('keydown',async ev=>{
  const el=ev.target;
  if(el.matches('#goal,#cutSize')){
    if(ev.key==='Enter'){ev.preventDefault();await flush(el.id);}
    else if(ev.key==='Tab'&&el.dataset.dirty){
      ev.preventDefault();
      if(await flush(el.id)) $(el.id==='goal'?(ev.shiftKey?'[data-op="less"]':'[data-op="more"]'):(ev.shiftKey?'[data-op="more"]':'.seamBtn'))?.focus();
    }else if(ev.key==='Escape'){
      el.value=el.id==='goal'?String(b.sheet.goal):editable(b.sheet.size,v.u);delete el.dataset.dirty;
      el.removeAttribute('aria-invalid');$('.okSize').hidden=!$('#station input[data-dirty]');$('#fieldProblem').hidden=true;
    }
  }
  if(el.matches('.patch')){
    const k=+el.dataset.op.split(':')[1],n=b.plan.N;
    const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-n,ArrowDown:n,Home:-k,End:n*n-1-k}[ev.key];
    if(delta!==undefined){
      ev.preventDefault();
      const index=Math.max(0,Math.min(n*n-1,k+delta)),cells=all('.patch');
      el.tabIndex=-1;cells[index].tabIndex=0;cells[index].focus();
    }
    if(ev.key==='Escape'&&v.picked>=0)selectPiece(v.picked);
  }
});
$('#station').addEventListener('pointerover',ev=>{
  const el=ev.target.closest('[data-fabric]');if(!el||v.tab!=='design')return;
  const cells=previewCells(b.sheet,b.plan,v.bag);
  all('.patch').forEach((item,i)=>item.classList.toggle('linked',cells[i].id===el.dataset.fabric));
});
$('#station').addEventListener('pointerout',ev=>{
  if(ev.target.closest('[data-fabric]'))all('.patch.linked').forEach(e=>e.classList.remove('linked'));
});
render();
import('./network/chat.js').then(async ({mount})=>{bot=await mount({b,v,go,notify,flush,review:panel.review,permit:panel.permit});bot.sync();})
  .catch(()=>{$('#assistant').textContent=t('The assistant could not load. The cutting table still works.','El asistente no pudo cargar. La mesa de corte sigue funcionando.');});
