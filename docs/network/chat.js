import { createSession, endpoints, profileSettings } from './session.js';
import { $, tr as t, lang, esc, ico, names, mini, inksFor, errorLabel } from '../loom/ui.js';

const opt=(id,name,value)=>`<option value="${id}" ${id===value?'selected':''}>${esc(name)}</option>`;
const localProvider=()=>['127.0.0.1','localhost','[::1]'].includes(location.hostname);
function closeSettings(restore=true){
  const entry=$('#provider');
  if(!entry||entry.hidden)return;
  const key=$('#providerKey');if(key)key.value='';
  entry.hidden=true;entry.onkeydown=null;entry.replaceChildren();
  $('#chatContent').hidden=false;
  $('#modelToggle').setAttribute('aria-expanded','false');
  if(restore)$('#modelToggle').focus();
}
function settings(profile,set){
  const d=$('#provider');
  if($('dialog[open]'))return;
  if(!d.hidden){closeSettings();return}
  const id=profile.id==='weft'?'openai':profile.id;
  const providers=Object.entries(endpoints).filter(([k])=>k!=='ollama'||localProvider());
  d.innerHTML=`<div class="modelPane"><form autocomplete="off" id="modelChoice"><div class="dialogHead"><h2 id="providerTitle">${t('AI model settings','Modelo de IA')}</h2>
    <button type="button" id="hideProvider" class="iconBtn" aria-label="${t('Close settings','Cerrar ajustes')}">${ico('x')}</button></div>
    <div class="dialogBody">
    <section class="localInfo"><strong>Weft · ${t('On this device','En este equipo')}</strong>
    <p>${t('An included English and Spanish classifier handles short workshop questions with local tools. No key, account or external model needed.','El clasificador incluido responde preguntas breves del taller en español e inglés con herramientas locales. No requiere clave, cuenta ni modelo externo.')}</p>
    ${profile.id!=='weft'?`<button type="button" id="forget" class="soft">${t('Clear key and use Weft','Olvidar clave y usar Weft')}</button>`:''}</section>
    <div class="modelFields">
    <h3>${t('Other providers','Otros proveedores')}</h3>
    <p>${t('Optional. This provider receives your prompt, earlier context from this conversation, instructions and tool results, including measurements. Charges may apply. Avoid personal data. Switching clears the local chat only.','Opcional. Este proveedor recibe tu pregunta, contexto anterior de esta conversación, instrucciones y resultados, incluidas las medidas. Puede generar cargos. Evita datos personales. El cambio borra el chat solo en este equipo.')}</p>
    <label>${t('Provider','Proveedor')}<select id="engineId">${providers.map(([k,v])=>opt(k,v.name,id)).join('')}</select></label>
    <div class="providerUrl"></div>
    <label>${t('Model ID','Nombre del modelo')}<input autocomplete="off" autocorrect="off" spellcheck="false" id="engineModel" required maxlength="121"></label>
    <label id="keySlot">${t('API key','Clave de API')}<input id="providerKey" aria-describedby="providerNote modelError" data-agent-check="key" type="password" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="${t('For this tab only','Solo para esta pestaña')}" maxlength="512"></label>
    <p class="subtle" id="providerNote"></p>
    <p role="alert" id="modelError" hidden></p>
    </div></div>
    <div class="dialogFoot"><button type="button" class="quiet" id="keepProvider">${t('Cancel','Cancelar')}</button>
    <button class="primary" type="submit" id="saveProvider" data-agent-check="key-save" disabled></button></div></form></div>`;
  const provider=$('#engineId'),model=$('#engineModel'),key=$('#providerKey'),error=$('#modelError');
  const save=$('#saveProvider'),form=$('#modelChoice');
  const refresh=()=>{
    save.disabled=!model.value.trim()||(!key.disabled&&!key.value.trim());
    error.hidden=true;key.removeAttribute('aria-invalid');
  };
  let selected=null;
  const select=()=>{
    const k=provider.value,info=endpoints[k];
    // Re-selecting the same option must preserve a custom model and the pending key.
    // A different destination always starts empty, including when switching back.
    if(k===selected)return;
    selected=k;key.value='';error.hidden=true;
    $('.providerUrl',d).textContent=k==='ollama'?new URL('/api/chat',info.url).href:info.url;
    model.value=profile.id===k?profile.modelOverride:info.model;
    $('#keySlot').hidden=key.disabled=k==='ollama';key.required=!key.disabled;
    const start=k==='openrouter'?'sk-or-':'sk-';
    save.textContent=t('Use ','Usar ')+info.name;
    key.placeholder=start+'…';refresh();
    $('#providerNote').textContent=k==='ollama'?
      t('This option sends only your current question to Ollama on this computer to classify. Weft extracts numbers and calls the tools. Requires local access and a model with structured output.','Esta opción solo envía tu pregunta actual a Ollama en este equipo para clasificarla. Weft extrae números y llama a las herramientas. Requiere acceso local y un modelo con salida estructurada.'):
      t('Enter an API key for ','Usa una clave de API de ')+info.name+' ('+start+'…). '+
      t('Cleared on reload, removal or tab close.','Se olvida al recargar, quitarla o cerrar la pestaña.');
  };
  select();provider.onchange=select;
  model.oninput=key.oninput=refresh;
  $('#hideProvider').onclick=$('#keepProvider').onclick=()=>closeSettings();
  d.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeSettings()}};
  form.onsubmit=e=>{
    e.preventDefault();
    if(d.hidden)return;
    if(selected!==provider.value){select();return}
    if(save.disabled)return;
    try{
      const next=profileSettings(provider.value,model.value.trim(),key.value.trim(),location.href);
      closeSettings(false);set(next);
    }catch{
      error.textContent=key.disabled?t('Check the model name.','Revisa el nombre del modelo.'):
        t('Check the model ID and the key for ','Revisa el modelo y la clave de ')+endpoints[provider.value].name+'. '+t('Nothing was sent.','No se envió nada.');
      if(!key.disabled)key.setAttribute('aria-invalid','true');
      error.hidden=false;error.scrollIntoView({block:'nearest'});
    }
  };
  if($('#forget'))$('#forget').onclick=()=>{closeSettings(false);set({id:'weft'});};
  $('#chatContent').hidden=true;d.hidden=false;
  $('#modelToggle').setAttribute('aria-expanded','true');
  d.scrollIntoView({block:'start'});provider.focus({preventScroll:true});
}
const traceList=events=>{
  const lines=events.filter(e=>e.kind!=='model_call'&&!(e.kind==='tool'&&['orbit_writer','steward','cutting_desk'].includes(e.name)));
  if(!lines.length)return '';
  const ms=events.filter(e=>e.kind==='model_call').reduce((n,e)=>n+e.ms,0);
  const render=e=>`<li><span>${esc(e.name.endsWith('_selvedge')?'Selvedge':e.name.replace(/^website_/,'').replaceAll('_',' '))}</span><small>${esc(({agent:t('agent','agente'),tool:t('tool','herramienta'),remote_fetch:t('network','red'),consent:t('permission','permiso')})[e.kind]||e.kind)} · ${e.status==='ok'?e.ms+' ms':t('stopped','se detuvo')}</small></li>`;
  return `<details class="route"><summary>${t('How I checked','Cómo lo comprobé')}</summary><ul>${lines.map(render).join('')}</ul>
    <small>${t('Model time','Tiempo de inferencia')} · ${ms} ms</small></details>`;
};
function reply(entry,b){
  const {message,events=[],wheel,version,recommended,saved}=entry;
  const stale=version&&version!==b.version;
  return `<article class="turn">
    <div class="question">${esc(entry.ask)}</div>
    <div class="answer">${wheel?mini(wheel.rows,inksFor(b.sheet)):''}${entry.source?`<strong>${entry.source.read?t('Tool results','Resultados de las herramientas'):t('From this table · the model did not check','Datos de esta mesa · el modelo no consultó la hoja')}</strong><p>${entry.source.facts.map(esc).join('<br>')}</p>
     <details class="modelText" ${entry.source.read?'open':''}><summary>${t('Model reply · verify against the table','Respuesta del modelo · comprueba con la mesa')}</summary>${esc(message)}</details>`:esc(message)}</div>
    ${stale?`<small class="changed">${t('Earlier worksheet','Hoja anterior')}</small>`:''}
    ${saved?`<small class="changeCode">${ico('check',13)} ${esc(saved.batch)} · ${saved.storage==='tab'?t('Tab only','Solo pestaña'):t('Saved in this browser','Guardado en este navegador')}</small>`:''}
    ${!stale&&recommended&&!b.sheet.locked?`<button type="button" class="soft altPreview" data-draft="${esc(recommended)}">${t('Review ','Revisar ')}${names(recommended)} ${ico('arrow',15)}</button>`:''}
    ${wheel?' <a href="./selvedge/" class="peerLink">Selvedge →</a>':''}
    ${traceList(events)}</article>`;
}
export function starters(b,v,latest){
  const p=b.plan;
  const selected=latest?.version===b.version?latest?.viewedWheel:null;
  const fresh=Number.isInteger(selected)&&selected>=1&&selected<=6;
  const review=fresh?selected:2;
  const next=fresh?1+selected%6:2;
  if(v.tab==='cut'&&p.count)return [
    [t('Cut order','Orden de corte'),t('How do I cut ','¿Cómo corto ')+v.focusSheet+'?'],
    [t('Keep what’s left','Qué guardar'),t('What is left over from ','¿Qué sobra de ')+v.focusSheet+'?'],
    [t('What’s next?','¿Qué sigue?'),t('What is the cutting progress?','¿Cuál es el avance de los cortes?')]];
  if(v.tab==='pack'&&p.count)return [
    [t('Bag contents','Contenido'),t('What goes in bag ','¿Qué lleva la bolsa ')+v.bag+'?'],
    [t('How to sew','Cómo coser'),t('How do I sew the rows?','¿Cómo coso las filas?')],
    [t('Seam allowance','Margen'),t('Seam allowance','Margen de costura')]];
  const fabric=p.active.find(f=>f.role==='B')?.id||p.sheets[0]?.id;
  return [
    !p.sheets.length?[t('First steps','Primeros pasos'),t('How do I start?','¿Cómo empiezo?')]:
      p.count<p.goal?[t('Fix the shortage','Completar el lote'),t('How do we fix this shortage?','¿Qué opciones tengo para que alcance?')]:
      [t('Trace the center','Rastrear centro'),t('Where is the center of bag '+v.bag+' from?','¿De dónde sale el centro de la bolsa '+v.bag+'?')],
    fabric?[t('Without ','¿Sin ')+fabric+'?',t('What if we lose ','¿Y si falta ')+fabric+'?']:
      [t('Add fabric','Añadir tela'),t('Add a new remnant','Añadir un retal')],
    [t('Preview wheel ','Ver molino ')+next,t('Show wheel '+next+' from Selvedge.','Muéstrame el molino '+next+' de Selvedge.')],
    [t('Review wheel ','Revisar molino ')+review,t('Ask Selvedge for wheel '+review+'.','Pide el molino '+review+' a Selvedge.')]];
}

export function mount(hooks){
  const {b,v,flush}=hooks;
  const root=$('#assistant');
  let profile={id:'weft'},session=null,busy=false,dialogs=[],shortcuts=[],shown='',lastVersion=null,epoch=0;
  let waiting=null,tick=0,lastStage='';
  const setStage=({detail:e})=>{
    if(e.phase!=='start'||!['agent','tool','model_call'].includes(e.kind))return;
    lastStage=e.agent||e.tool||e.model;
    renderStatus();
  };
  const renderStatus=()=>{
    if(!busy||!waiting||!$('#waitLine'))return;
    const label=lastStage&&(!lastStage.startsWith('weft')&&!lastStage.startsWith('quarter'))?lastStage.replace(/^website_/,'').replaceAll('_',' '):'';
    const stage=label||t('Checking the table…','Revisando la mesa…');
    if($('#waitLine').textContent!==stage)$('#waitLine').textContent=stage;
    $('#timer').textContent=Math.floor((performance.now()-waiting.start)/1000)+' s';
  };
  const stop=()=>{
    if(!waiting||!busy)return;
    if(!waiting.session||waiting.session.cancel()){
      waiting.stopped=true;
      $('#stopCall').disabled=true;
    }
  };
  const focus=()=>{
    const field=$('#provider')?.hidden?$('#question'):$('#engineId');
    if(field){field.scrollIntoView({block:'nearest'});field.focus({preventScroll:true})}
  };
  function options(){
    shortcuts=starters(b,v,dialogs.at(-1));
    $('#suggest').innerHTML=shortcuts.map(([name,q],i)=>`<button type="button" data-choice="${i}" title="${esc(q)}" ${busy?'disabled':''}>${esc(name)}${q.includes('Selvedge')?ico('compass',15):''}</button>`).join('');
  }
  // Keep a short reply in sight on rotation or zoom. Scrolling up to read
  // an earlier answer opts out until the reader returns to the end.
  let follow=true, reflow;
  function track(log){
    reflow?.disconnect();
    follow=true;
    if(typeof ResizeObserver!=='function')return;
    let width=0,height=0;
    log.addEventListener('scroll',()=>{
      if(log.clientWidth===width&&log.clientHeight===height)
        follow=log.scrollHeight-log.scrollTop-height<=3;
    },{passive:true});
    reflow=new ResizeObserver(()=>{
      if(!log.clientHeight||!log.isConnected)return;
      width=log.clientWidth;height=log.clientHeight;
      if(follow)log.scrollTop=log.scrollHeight;
    });
    reflow.observe(log);
  }
  function sync(){
    const htmlLang=lang();
    if(shown!==htmlLang){
      const message=$('#question')?.value||'';
      shown=htmlLang;
      root.setAttribute('aria-label',t('Shuttle assistant','Asistente Shuttle'));
      root.innerHTML=`<div class="chatHead">
        <div>${ico('spool',19)}<h2>${t('Ask Shuttle','Pregúntale a Shuttle')}</h2></div>
        <div><button type="button" id="clearChat" aria-label="${t('Clear chat','Borrar chat')}" title="${t('Clear chat','Borrar chat')}">${ico('undo',15)}</button>
        <button type="button" id="modelToggle" aria-controls="provider" aria-expanded="false" aria-label="${t('AI model settings','Ajustes del modelo de IA')}" title="${t('AI model settings','Ajustes del modelo de IA')}"><span id="mode"></span>${ico('tune',17)}</button></div></div>
        <section id="provider" aria-labelledby="providerTitle" hidden></section>
        <div id="chatContent"><div id="answers" role="log" aria-live="polite" aria-relevant="additions"></div>
        <div class="askLine"><textarea id="question" data-agent-check="input" rows="1" spellcheck="true" maxlength="600"
          aria-label="${t('Ask about your quilt kits','Pregunta por tus kits')}" placeholder="${t('Ask about a cut, a bag or a shortage…','Pregunta por un corte, una bolsa o lo que falta…')}"></textarea>
          <button type="button" id="send" data-agent-check="send" title="${t('Send question','Enviar pregunta')}" aria-label="${t('Send question','Enviar pregunta')}">${ico('send',20)}</button></div>
        <div class="callProgress"><div id="waitLine" role="status"></div>
          <span id="timer" aria-hidden="true"></span><button type="button" id="stopCall" hidden>${t('Stop','Detener')}</button></div><div id="suggest"></div></div>`;
      track($('#answers'));
      const input=$('#question');input.value=message;
      input.oninput=()=>{input.style.height='auto';input.style.height=Math.min(116,Math.max(42,input.scrollHeight))+'px';};
      input.onkeydown=e=>{
        if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value);}
      };
      input.oninput();
      $('#send').onclick=()=>send(input.value);
      $('#stopCall').onclick=stop;
      $('#modelToggle').onclick=()=>settings(profile,set);
      $('#clearChat').onclick=()=>set({id:'weft'});
      lastVersion=null;
    }
    if(b.version!==lastVersion){
      lastVersion=b.version;
      const log=$('#answers');
      log.innerHTML=dialogs.map(d=>reply(d,b)).join('');
      if(follow)log.scrollTop=log.scrollHeight;
    }
    const remote=profile.id!=='weft';
    $('#mode').textContent=remote?endpoints[profile.id].name:t('On device','Local');
    $('#mode').classList.toggle('cloud',remote);
    $('#waitLine').textContent=busy?t('Checking the table…','Revisando la mesa…'):remote?
      t('Next message to ','Próximo mensaje para ')+endpoints[profile.id].name+' · '+profile.modelOverride:'';
    $('#stopCall').hidden=!busy;$('#stopCall').disabled=!!waiting?.stopped;
    if(busy)renderStatus();else $('#timer').textContent='';
    const clear=$('#clearChat');
    clear.hidden=!dialogs.length&&!remote;clear.disabled=busy;
    clear.title=remote?t('Clear local chat and key. Return to Weft.','Borrar chat local y clave. Volver a Weft.'):t('Clear local chat','Borrar chat local');
    clear.setAttribute('aria-label',clear.title);
    $('#send').disabled=busy;$('#modelToggle').disabled=busy;
    root.setAttribute('aria-busy',String(busy));options();
  }
  const invalidate=()=>{session=null;epoch++;};
  function set(next,restore=true){
    closeSettings(false);invalidate();profile=next;dialogs=[];lastVersion=null;
    const field=$('#question');
    if(field){field.value='';field.oninput();}
    sync();if(restore)focus();
  }
  function reset(){
    if(waiting&&$('#stopCall'))stop();
    set({id:'weft'},false);
  }
  function append(entry){
    dialogs.push(entry);if(dialogs.length>12)dialogs.shift();
    const log=$('#answers');
    log.insertAdjacentHTML('beforeend',reply(entry,b));
    if(log.children.length>12)log.firstElementChild.remove();
    follow=true;
    log.scrollTop=log.scrollHeight;
    log.lastElementChild.scrollIntoView({block:'nearest'});
  }
  async function send(query,shortcut=null){
    const input=$('#question'),q=query.trim();
    const id=epoch,unit=v.u,before=b.version;
    const hasDraft=()=>!!$('#station input[data-dirty]');
    const hasEdits=hasDraft();
    if(busy||!q||!$('#provider').hidden||!await flush())return;
    if(id!==epoch||unit!==v.u||(!hasEdits&&before!==b.version)||hasDraft()){
      hooks.notify(errorLabel({code:'stale'}));return;
    }
    const version=b.version;
    if(busy||profile.byokKey&&profile.byokKey.length>7&&q.includes(profile.byokKey)||/\b(?:sk-[a-z0-9_-]{10,}|AIza[a-z0-9_-]{16,})/i.test(q)){
      if(!busy)hooks.notify(t('Keep keys out of chat. Use model settings.','No escribas claves en el chat. Usa los ajustes del modelo.'));
      return;
    }
    waiting={start:performance.now(),session:null,stopped:false};lastStage='';
    busy=true;input.value='';input.oninput();sync();
    tick=setInterval(renderStatus,500);
    try{
      const ready=session||await createSession({...hooks,hasDraft},profile);
      if(id!==epoch)return;
      if(version!==b.version||unit!==v.u||hasDraft()){
        append({ask:q,message:errorLabel({code:'stale'})});return;
      }
      session=ready;
      if(waiting.stopped){append({ask:q,message:t('Stopped before sending.','Se detuvo antes de enviarse.')});return;}
      waiting.session=session;
      session.trace.addEventListener('event',setStage);
      const out=await session.ask(q);
      if(out.cancelled)session=null;
      if(id!==epoch)return;
      append({ask:q,...out});
    }catch(err){
      const external=profile.id!=='weft';
      const message=external?t('I could not complete that provider call. Check the worksheet, model, key and provider access before retrying. Weft is available in settings.',
        'No pude completar la consulta al proveedor. Revisa hoja, modelo, clave y acceso antes de reintentar. Weft está disponible en ajustes.'):
        t('The network could not complete this request. Check the worksheet and reload the site to retry.','La red no pudo completar la petición. Revisa la hoja y recarga el sitio para reintentar.');
      if(epoch===id)append({ask:q,message});
      invalidate();
    }finally{
      clearInterval(tick);
      waiting?.session?.trace.removeEventListener('event',setStage);
      waiting=null;busy=false;
      if($('#waitLine'))sync();
      // A disabled shortcut is replaced during a turn. Restore its position
      // for keyboard users unless they moved focus to another control.
      if(shortcut!=null)requestAnimationFrame(()=>{
        const current=document.activeElement;
        if(id!==epoch||busy||document.querySelector('dialog[open]'))return;
        if(current!==document.body&&current!==$('#stopCall')&&!current?.closest('dialog:not([open])'))return;
        const again=root.querySelector('[data-choice="'+shortcut+'"]');
        if(again&&!again.disabled)again.focus();
      });
    }
  }
  root.addEventListener('click',e=>{
    const choice=e.target.closest('[data-choice]')?.dataset.choice;
    const key=e.target.closest('[data-draft]')?.dataset.draft;
    if(choice!=null)send(shortcuts[+choice][1],e.detail===0?choice:null);
    if(key)send(t('Use ','Usa ')+names(key));
  });
  window.addEventListener('pagehide',()=>{
    stop();invalidate();profile={id:'weft'};dialogs=[];shown='';
    reflow?.disconnect();closeSettings(false);root.replaceChildren();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  return {sync,focus,reset};
}
