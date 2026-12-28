// Domain boundary shared by the editor and grounded tools. All text returned to a
// model comes from enumerated roles, constrained IDs, lengths and measured counts.
import { ROLES, ids, INKS, metrics, nextId, designId } from '../loom/patterns.js';
import { origin,target } from '../loom/remnant-text.js';
import { change, plan, options, destination } from '../loom/planner.js';
import { measure, readLength, exact, SEAM, fail, integer, cutValue } from '../loom/units.js';
import { cutKey, loadPattern } from '../loom/files.js';
import { guideSteps, piecesByBag, sew } from '../loom/station.js';
import { tr as t, names, inkTitle, errorLabel, pieces, kits, bag } from '../loom/ui.js';
const join=xs=>xs.filter(Boolean).join(' ');
const roles=data=>ROLES.filter(r=>data[r]>0).map(r=>r+' × '+data[r]).join(' · ');
const needs=p=>roles(p.shortage);
const fits=p=>t(`${p.count} of ${p.goal} kits fit`,`Salen ${p.count} de ${p.goal} kits`);
const amount=(p,u)=>fits(p)+t(' at ',' de ')+exact(p.finished,u)+t(' finished.',' finales.');
const sheet=(p,id)=>p.sheets.find(x=>x.id===id)||fail('missing');
const result=(fact,more={})=>({ok:true,fact,...more});
const refuse=reason=>({ok:false,reason});
const label=(f,u)=>f.id+' · '+f.role+' · '+inkTitle(f.ink)+' · '+exact(f.w,u)+' × '+exact(f.h,u);
const fitTable=(p,u)=>({pattern:p.id,block:p.N,finished:exact(p.finished,u),cut:exact(p.size,u),
  target:p.goal,complete:p.count,capacity:p.capacity,available:p.available,perKit:p.per,missing:p.shortage});
const present=p=>p.sheets.map(x=>x.id).join(', ');
const dfltInk=role=>'ABC'.indexOf(role);
const squareAt=(slot,n)=>{
  const row=slot?.charCodeAt(0)-65,col=Number(slot?.slice(1))-1;
  return /^[A-G][1-7]$/.test(slot)&&row<n&&col<n?row*n+col:-1;
};
export function inspect(s,u,topic='status'){
  const p=plan(s);
  const base={...fitTable(p,u),batch:p.code,locked:s.locked,cutPieces:p.cutCount,
    packed:s.packed.length,fabricIds:present(p),partner:'https://eazyhood.github.io/pieceparcel/selvedge/'};
  const seam=t(`The ${exact(s.size,u)} cut includes ${exact(SEAM,u)} on each edge. Each visible square is ${exact(s.size-2*SEAM,u)}. A ${p.N} × ${p.N} block measures ${exact(p.untrimmed,u)} before joining and ${exact(p.finished,u)} finished. Sew a test seam first.`,
    `El corte de ${exact(s.size,u)} incluye ${exact(SEAM,u)} en cada borde. Cada cuadrado visible mide ${exact(s.size-2*SEAM,u)}. El bloque de ${p.N} × ${p.N} mide ${exact(p.untrimmed,u)} antes de unir y ${exact(p.finished,u)} al final. Haz una costura de prueba.`);
  if(topic==='seam')return result(seam,base);
  if(topic==='sew')return result(sew(p,u).join(' '),base);
  if(topic==='guide')return result(t('Enter flat, usable rectangles and assign each to A, B or C by print family. Pick one block. Compare fixes, lock your cuts, then mark each cut and count each bag. Save the packet before handing over the work.',
    'Mide rectángulos útiles y asigna A, B o C por familia de estampado. Elige un bloque. Compara opciones, fija los cortes, registra cada hoja cortada y cuenta cada bolsa. Guarda el paquete antes de entregarlo.'),base);
  if(topic==='limits')return result(t('I can plan complete square-block kits, compare one change at a time and trace a piece. You record physical work. I cannot shop, contact people, print, verify cloth quality or mark anything as cut or packed.',
    'Puedo calcular kits de cuadrados, comparar un cambio a la vez y rastrear piezas. Tú registras el trabajo físico. No puedo comprar, contactar personas, imprimir, valorar la tela ni marcar cortes o bolsas.'),base);
  if(topic==='progress'){
    const left=p.active.filter(f=>!s.cut.includes(f.id)).map(f=>f.id);
    const ready=p.bags.filter(b=>b.ready&&!b.packed).map(b=>b.no);
    const next=!p.count?t('No complete kit yet. Check shortages.','Aún no hay un kit completo. Revisa los faltantes.'):
      !s.locked?t('Check dimensions and lock the batch in Cut sheets.','Comprueba las medidas y fija el lote en Cortes.'):
      p.done?t('Save a packet, then use the offcuts for the next batch.','Descarga el paquete y usa los sobrantes para el siguiente lote.'):
      join([left.length?t('Still to cut · ','Falta cortar · ')+left.join(', ')+'.':'',
        ready.length?t('Ready to count · ','Listas para contar · ')+ready.join(', ')+'.':'']);
    return result(`${p.cutCount}/${p.pieces} ${t('squares cut','piezas cortadas')}. ${s.packed.length}/${p.count} ${t('bags packed','bolsas listas')}. ${next}`,base);
  }
  return result(join([
    names(p.id)+' · '+amount(p,u),
    t('Each kit uses ','Cada kit usa ')+roles(p.per)+'.',
    needs(p)?t('Missing for the target · ','Faltan para la meta · ')+needs(p)+'.':t('No missing squares.','Hay tela suficiente.'),
    t(`Up to ${kits(p.capacity)} with these rectangles.`,`El máximo con estos retales es de ${kits(p.capacity)}.`)
  ]),base);
}
function asChange(s,u,a,wheel){
  switch(a.change){
    case 'pattern':return {type:'design',value:a.pattern};
    case 'size':return {type:'size',value:readLength(a.cut||'',u)};
    case 'goal':return {type:'goal',value:a.goal};
    case 'remove':return {type:'remove',id:a.fabric};
    case 'wheel':{
      if(!wheel||wheel.number!==a.wheel)fail('mask');
      return {type:'mask',value:loadPattern(wheel.payload)};
    }
    case 'add': {
      if(!ROLES.includes(a.role))fail('role');
      const ink=s.stock.find(f=>f.role===a.role)?.ink??dfltInk(a.role);
      const value={role:a.role,ink,w:readLength(a.width||'',u),h:readLength(a.height||'',u)};
      return {type:'saveFabric',value};
    }
    default:fail('operation');
  }
}
function summary(s,p,next,u,op){
  const after=plan(next);
  const changeName=({
    goal:t('New target','Nueva meta')+' · '+kits(next.goal),
    size:t('New cut','Nuevo corte')+' · '+exact(next.size,u),
    remove:t('Remove ','Quitar ')+op.id,
    design:names(after.id),
    mask:'Selvedge · '+next.mask.join(' / '),
    saveFabric:t('Add ','Añadir ')+(op.type==='saveFabric'?label(next.stock.at(-1),u):'')
  })[op.type];
  const slots=s.mask.length===next.mask.length?Array.from(s.mask.join('')).flatMap((c,i)=>{
    const to=next.mask.join('')[i];
    return c===to?[]:[cutKey(p.N,i)+' '+c+' → '+to];
  }):null;
  const fact=join([changeName+'.',amount(after,u),t(`Previously ${p.count}.`,`Antes salían ${p.count}.`),
    slots?.length?slots.length<4?slots.join(', ')+'.':t(`${slots.length} positions change.`,`Cambian ${slots.length} posiciones.`):'',
    needs(after)?t('Still needed · ','Aún faltan · ')+needs(after)+'.':t('All roles covered.','Hay suficientes piezas de cada tipo.')]);
  return result(fact,{...fitTable(after,u),before:p.count,description:changeName});
}
export function explore(s,u,a){
  if(a.finished!==undefined){
    if(a.change)return refuse(t('Give a finished size or a cut comparison separately.','Indica por separado la medida final o la de corte.'));
    const finished=readLength(a.finished,u);
    const tmp=finished/s.mask.length+2*SEAM;
    if(!Number.isSafeInteger(tmp))return refuse(t('The finished side does not divide exactly at this precision. Pick an exact cut size.','Ese lado final no se divide exactamente a esta precisión. Elige una medida de corte exacta.'));
    const size=cutValue(tmp),goal=integer(a.goal??s.goal,1,24,'goal');
    const fresh=size!==s.size||goal!==s.goal;
    const next=fresh?{...s,size,goal,locked:false,cut:[],packed:[]}:s;
    const r=explore(next,u,{topic:'fixes'});
    const detail=t(`A ${exact(finished,u)} finished block needs a ${exact(size,u)} cut.`,
      `Un bloque final de ${exact(finished,u)} requiere cortar a ${exact(size,u)}.`);
    return {...r,fact:join([detail,r.fact,fresh?t('Simulation only. No changes saved.','Solo simulación. Sin cambios guardados.'):''])};
  }
  const p=plan(s);
  if(a.change){
    const op=asChange(s,u,a);
    const draft={...s,locked:false,cut:[],packed:[]};
    if(a.goal!==undefined&&op.type!=='goal')draft.goal=integer(a.goal,1,24,'goal');
    const preview=summary(s,p,change(draft,op),u,op);
    const demand=Object.fromEntries(ROLES.map(r=>[r,preview.target*preview.perKit[r]]));
    const quantities=a.goal===undefined?'':t(' Required · ',' Se necesitan · ')+roles(demand)+'.'+
      t(' Available · ',' Disponibles · ')+(roles(preview.available)||'0')+'.';
    return {...preview,demand,fact:t('What if · ','Simulación · ')+preview.fact+quantities+t(' No changes saved.',' Sin cambios guardados.')};
  }
  const opts=options(s,u),r=ROLES.filter(k=>p.shortage[k]>0),patch=opts.patterns[0];
  if(!needs(p))return result(t('Nothing is missing. ','No falta tela. ')+amount(p,u)+t(' Maximum ',' Máximo ')+kits(p.capacity)+'.',fitTable(p,u));
  const facts=r.map(k=>{
    const used=s.stock.filter(f=>f.role===k&&Math.min(f.w,f.h)<s.size);
    return join([t(`${k} needs ${p.per[k]} × ${p.goal} = ${p.per[k]*p.goal} squares. Only ${p.available[k]} fit. Missing ${p.shortage[k]}.`,
      `${k} necesita ${p.per[k]} × ${p.goal} = ${p.per[k]*p.goal} piezas. Caben ${p.available[k]}. Faltan ${p.shortage[k]}.`),
      used.length?t('Too narrow · ','Demasiado estrechos · ')+used.slice(0,6).map(f=>f.id+' ('+exact(Math.min(f.w,f.h),u)+')').join(', ')+'.':'']);
  });
  const grouped=[];
  for(const strip of opts.strips){
    const prev=grouped.at(-1);
    if(prev&&prev.role===strip.role&&prev.w===strip.w)prev.n++;
    else grouped.push({...strip,n:1});
  }
  const strips=grouped.map(z=>(z.n>1?z.n+' × ':'')+z.role+' ('+exact(z.w,u)+' × '+exact(z.h,u)+')').join(', ');
  const bring=join([t('Keep this size and pattern by bringing ','Mantén la medida y el patrón con ')+strips+'.',
    opts.extraSlots?t('This exceeds the 96-remnant limit. Combine requests into larger rectangles or split the work.','Supera el máximo de 96 retales. Pide rectángulos más grandes o divide el trabajo.'):'']);
  const advice=[];
  if(patch){
    const slots=Array.from(s.mask.join('')).flatMap((r,i)=>r===patch.mask.join('')[i]?[]:[cutKey(p.N,i)+' '+r+' → '+patch.mask.join('')[i]]);
    advice.push(t(`${names(patch.key)} fits ${kits(patch.count)} at the same ${exact(p.finished,u)}.`,`Con ${names(patch.key)} salen ${kits(patch.count)} con los mismos ${exact(p.finished,u)}.`));
    if(slots.length===1)advice.push(t('Only one square changes · ','Solo cambia una pieza · ')+slots[0]+'.');
  }
  if(opts.size)advice.push(t(`Or keep ${names(p.id)} and cut ${exact(opts.size,u)} for ${exact(opts.finished,u)} finished.`,`También puedes conservar ${names(p.id)} y cortar a ${exact(opts.size,u)} para obtener ${exact(opts.finished,u)} al final.`));
  return result(join([amount(p,u),...facts,...(a.topic==='bring'?[bring]:[...advice,...(!advice.length||a.topic==='fixes'?[bring]:[])]),
    s.locked?t('The batch is locked.','El lote está fijado.'):'']),
    {...fitTable(p,u),bestPattern:patch?.key||null,smallerCut:opts.size?exact(opts.size,u):null,requested:strips,locked:s.locked});
}

export function locate(s,u,a){
  const p=plan(s);
  if(a.topic==='offcuts'){
    const validId=id=>typeof id==='string'&&/^F[1-9]\d?$/.test(id)&&Number(id.slice(1))<=96;
    const number=x=>Number.isInteger(x)&&x>=1&&x<=3;
    if(a.group!==undefined&&!number(a.group)||a.part!==undefined&&!number(a.part)||
       a.fabric!==undefined&&!validId(a.fabric)||a.group!==undefined&&a.part!==undefined||
       a.part!==undefined&&!a.fabric||a.bag!==undefined||a.slot!==undefined||a.cut!==undefined)
      return refuse(t('Use one source such as F3 R2 or a destination such as G1 F2.','Indica un origen como F3 R2 o un destino como G1 F2.'));
    if(a.fabric&&a.group===undefined)sheet(p,a.fabric);
    const rows=p.offcuts.map((r,i)=>({...r,...destination(i)})).filter(r=>
      a.group!==undefined?r.group===a.group&&(!a.fabric||r.id===a.fabric):
      (!a.fabric||r.from===a.fabric)&&(a.part===undefined||r.part===a.part));
    if(!rows.length&&(a.group!==undefined||a.part!==undefined))
      return refuse(t('No such offcut on this plan. Check the group or source code.','Ese sobrante no figura en este plano. Revisa el grupo o el código de origen.'));
    const details=rows.slice(0,8).map(r=>{
      const size=exact(r.w,u)+' × '+exact(r.h,u);
      const root=origin(r)+(r.uncut?t(' (whole)',' (entero)'):'');
      return root+' → '+target(r)+' · '+r.role+' · '+inkTitle(r.ink)+' · '+size+
        (rows.length<=3?t(' from top left ',' desde arriba a la izquierda ')+exact(r.x,u)+' → '+exact(r.y,u)+' ↓':'');
    });
    const state=p.done?t('All bags marked packed. Measure before reuse.','Bolsas marcadas como listas. Mide antes de reutilizar.'):
      t('Planned only. Compare the packet and CSV in Parcel Check.','Sobrantes previstos. Compara el paquete y el CSV en Parcel Check.');
    // A non-empty answer already includes the common source and destination.
    const scope=!rows.length&&a.fabric?a.fabric:'';
    return result(join([p.code+' · '+(scope?scope+' · ':'')+rows.length+' '+(rows.length===1?t('rectangle.','rectángulo.'):t('rectangles.','rectángulos.')),
      details.join('. '),rows.length>8?t('… Download all planned offcuts in Files.','… Descarga todos los sobrantes previstos en Archivos.'):'',state]),
      {rectangles:rows.length,batch:p.code,allPacked:p.done,labels:rows.slice(0,8).map(r=>({source:r.from,part:r.part,group:r.group,id:r.id}))});
  }
  if(a.topic==='fabric'||a.topic==='cut'){
    const f=sheet(p,a.fabric);
    if(a.cut){
      const side=cutValue(readLength(a.cut,u)),cols=Math.floor(f.w/side),rows=Math.floor(f.h/side);
      return result(join([label(f,u)+'.',t('At a cut of ','Con corte de ')+exact(side,u)+' · '+
        `${cols} × ${rows} = ${pieces(cols*rows)}.`,t('Capacity only. No changes saved.','Solo capacidad. Sin cambios guardados.')]),
        {id:f.id,fit:cols*rows,cutSide:exact(side,u)});
    }
    const cut=f.capacity?`${f.cols} × ${f.rows} = ${f.capacity}`:t('Too narrow for ','Demasiado estrecho para ')+exact(p.size,u);
    return result(join([label(f,u)+'.',cut+'.',t('Use ','Usa ')+pieces(f.take)+'.',
      f.take?piecesByBag(f).map(([n,k])=>bag(n)+' × '+k).join(' · ')+'.':t('Leave whole.','Guárdalo entero.'),
      a.topic==='cut'&&f.take?join([!s.locked?t('Preview only. Verify and lock before cutting.','Vista previa. Verifica y fija antes de cortar.'):'',
        t('Start at the top left.','Empieza arriba a la izquierda.'),...guideSteps(f,p.size,u)]):'']),
      {id:f.id,fit:f.capacity,take:f.take,cut:s.cut.includes(f.id)});
  }
  const no=a.bag??1,b=p.bags[no-1];
  if(!b)return refuse(t(`Bag ${no} is not allocated. ${fits(p)}.`,`La bolsa ${no} no está asignada. ${fits(p)}.`));
  if(a.topic==='square'){
    if(a.slot==='@'){
      if(p.N%2===0)return refuse(t('This block has four central squares. Name one grid position.','Este bloque tiene cuatro piezas centrales. Indica una posición.'));
      a={...a,slot:cutKey(p.N,(p.N*p.N-1)/2)};
    }
    const k=squareAt(a.slot,p.N);
    if(k<0)return refuse(t(`Choose a slot from A1 to ${cutKey(p.N,p.N*p.N-1)}.`,`Elige una posición de A1 a ${cutKey(p.N,p.N*p.N-1)}.`));
    const c=b.pieces[k];
    return result(bag(no)+' · '+a.slot+' → '+c.id+' · '+c.role+' · '+inkTitle(c.ink)+'. '+
      t(`From the top left of ${c.id}, measure ${exact(c.x,u)} right and ${exact(c.y,u)} down. Cut ${exact(p.size,u)} square.`,
      `Desde la esquina superior izquierda de ${c.id}, mide ${exact(c.x,u)} a la derecha y ${exact(c.y,u)} hacia abajo. El lado de corte es de ${exact(p.size,u)}.`),
      {bag:no,slot:a.slot,fabric:c.id,cut:s.cut.includes(c.id)});
  }
  const ids=a.fabric?[sheet(p,a.fabric).id]:Object.keys(b.sources);
  const pending=Object.keys(b.sources).filter(id=>!s.cut.includes(id));
  const content=ids.map(id=>id+' × '+(b.sources[id]||0)+(a.fabric&&b.sources[id]?' · '+
    b.pieces.flatMap(c=>c.id===id?[cutKey(p.N,c.place)]:[]).join(', '):''));
  return result(join([bag(no)+' · '+content.join(' / ')+'.',pieces(p.N*p.N)+t(' in total.',' en total.'),
    pending.length?t('Waiting for ','Falta cortar ')+pending.join(', ')+'.':b.packed?t('Already packed.','Ya está lista.'):t('Ready to count.','Lista para contar.')]),
    {bag:no,from:b.sources,ready:b.ready,packed:b.packed});
}
const field=(type,description,extra={})=>({type,description,...extra});
export const text=(description,maxLength=18)=>field('string',description,{minLength:1,maxLength});
export const choose=(description,values)=>field('string',description,{enum:values});
export const int=(description,maximum)=>field('integer',description,{minimum:1,maximum});
export const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const dims={
  width:text('Usable fabric width, include in or cm.'),
  height:text('Usable fabric height, include in or cm.'),
  cut:text('Cut side including seam, include in or cm.')
};
export const measurement={
  name:'measure',effect:'read',description:'Calculate a single rectangle from three supplied lengths. Does not look at any visitor or worksheet. Always include units. Returns rows, columns and whole squares.',
  inputSchema:schema(dims,['width','height','cut']),
  execute(a){
    return guard(()=>{
      const w=readLength(a.width,'in'),h=readLength(a.height,'in'),size=cutValue(readLength(a.cut,'in'));
      const cols=Math.floor(w/size),rows=Math.floor(h/size);
      return result(`${cols} × ${rows} = ${pieces(cols*rows)}.`,{cols,rows,capacity:cols*rows});
    });
  }
};
export const fields={
  pattern:choose('Use a published pattern ID.',ids),
  fabric:text('One current fabric ID like F2.',3),
  goal:int('Requested number of whole kits.',24),
  role:choose('Fabric role chosen by the user.',ROLES),...dims
};
export const wrapRefusal=refuse;
export function guard(fn){
  try{return fn();}catch(e){
    return refuse(e.code?errorLabel(e):t('Please check the dimensions and codes.','Revisa las medidas y los códigos.'));
  }
}
export function preview(b,u,a,wheel){
  if(b.problem)fail('damaged');
  const op=asChange(b.sheet,u,a,wheel);
  const next=b.preview(op);
  const comparison=summary(b.sheet,b.plan,next,u,op);
  const before=b.sheet;
  if(JSON.stringify({...before,sample:false})===JSON.stringify(next))return refuse(t('Already on the table.','Ya está en la mesa.'));
  return {op,comparison};
}
