import { classify,fold } from './vector.js';
import { tr as t } from '../loom/ui.js';

const numbers=['zero cero','one uno first primer primera','two dos second segunda segundo','three tres third tercer tercera','four cuatro fourth cuarta cuarto','five cinco fifth quinto quinta','six seis sixth sexta sexto','seven siete seventh','eight ocho eighth','nine nueve ninth','ten diez tenth','eleven once','twelve doce','thirteen trece','fourteen catorce','fifteen quince','sixteen dieciseis','seventeen diecisiete','eighteen dieciocho','nineteen diecinueve','twenty veinte','twenty-one veintiuno','twenty-two veintidos','twenty-three veintitres','twenty-four veinticuatro'];
const patterns=[['bloom','flor'],['halo'],['spool','carrete'],['river','rio'],['window','ventana'],['steps','escalera']];
const len=String.raw`\d+(?:[.,]\d+|\s+\d+\/\d+|[⅛¼⅜½⅝¾⅞])?`;
const unit=String.raw`(?:cm|in(?:ch(?:es)?)?\b|pulg(?:ada)?s?\b|centimet(?:er|ro)s?\b|[″"])`;
const pair=new RegExp(`(${len})\\s*(${unit})?\\s*(?:[x×]|\\bby\\b|\\bpor\\b)\\s*(${len})\\s*(${unit})?`);
const one=new RegExp(`(${len})\\s*(${unit})?`,'g');
function digits(s){
  return s.replace(/\b[a-z]+(?:-[a-z]+)?\b/g,w=>{
    const n=numbers.findIndex(a=>a.split(' ').includes(w));
    return n<0?w:String(n);
  });
}
const toUnit=u=>!u?'':/^c/.test(u)?' cm':' in';
const editVerb=/\b(use|set|apply|switch|change|take out|drop|remove|delete|add|save|assign|pick|choose|make it|go with|increase|reduce|update|enter|include|register|usa|usar|pon(?:lo)?|aplica|cambia|cambiar|agrega|agregalo|agregar|anade|anadir|incluye|incorpora|mete|registra|suma|quita|quitalo|retira|elimina|guarda|selecciona|elige|sube|baja|actualiza|ajusta|fija)\b/;
const hypothetical=/\b(what if|what about|without|try|compare|preview|before|if|would|could we|can i|can we|how many|why|do not|never|suppose|no|sin|si|y con|prueba|simula|comparar|compara|antes de|podemos|seria|cuant\w+|que pasa|por que|falta|pierdo)\b|don['’]t/;
// A question may be dictated without question marks. Never treat one of
// these explanations, alternatives or withdrawals as approval to propose a save.
const advisory=/\b(how|should|could i|may i|will i|would|wouldn['’]?t|shouldn['’]?t|do i|does|which|what happens|wonder|explain|example|tell me|help me|not|nope|dont|cancel\w*|stop|avoid|instead|unless|without|as an example|ignore|forget|wait|como|debo|deberi\w*|pued[oa]|podri\w*|conviene|cuando|que ocurre|explic\w*|ejemplo|ayudame|aclar\w*|duda|nunca|jamas|tampoco|olvida\w*|espera|evita\w*|ni|mejor no)\b/;
export function readOnlyWords(raw){
  const s=fold(raw);
  return /[?¿“”«»]/.test(s)||hypothetical.test(s)||advisory.test(s);
}
const has=(s,w)=>s.split(/[^a-z]+/).includes(w);
const middle=/\b(center|centre|middle|centro|central|medio)\b/;
const writing=/\b(compra|comprame|comprar|buy|order|deliver|pagar|paga|llama|email|mail|purchase|contact|escrib\w*|mensaje|contacta|manda|enviar|envia|send|ship|imprime|print|pay|sell|marca|marcar|mark|lock|unlock|desbloquea|bloquea)\b/;
const query=/\b(how much|how many|cuanta|cuanto|what size|sin|without|no|que|what|why|cuantas|cuantos)\b/;
export function interpret(raw,model,hist={}){
  const s=fold(raw).replace(/\b(f)[\s-]+(\d+)\b/g,'$1$2')
    .replace(/\b(slot|cell|casilla|posicion|trace|rastrea)\s+([a-g])[\s-]+(\d+)\b/g,'$1 $2$3');
  const d=digits(s.replace(/\b(?:un cuarto|a quarter|one quarter)\b/g,'onequarter').replace(/\b(?:three quarters|tres cuartos)\b/g,'threequarters')).replace(/(\d)-(?=inch|in\b|cm|pulg)/g,'$1 ')
    .replace(/(\d+)(\s*(?:pulgadas?|inches|centimetros?|cm))?\s+(?:y (?:media|medio)|and a half)\b/g,'$1.5$2')
    .replace(/(\d+)(\s*(?:pulgadas?|inches))?\s+(?:y onequarter|and onequarter)\b/g,'$1.25$2')
    .replace(/(\d+)(\s*(?:pulgadas?|inches))?\s+(?:y|and) threequarters\b/g,'$1.75$2')
    .replace(/(\d+)-(\d+\/\d+)/g,'$1 $2');
  const baseline=classify(s,model);
  // Strong grammar evidence always wins. A loopback label may resolve a
  // paraphrase, but cannot on its own authorize a write or a partner request.
  const supported=model.labels.includes(hist.label)&&hist.label!=='wheel';
  const guess=supported?{...baseline,name:hist.label,uncertain:false}:baseline;
  const fabric=s.match(/\bf\d{1,3}\b/)?.[0]?.toUpperCase();
  const explicitSlot=s.match(/\b(?:slot|cell|position|casilla|posicion)\s+([a-g]\d)\b/)?.[1]?.toUpperCase();
  const slotId=explicitSlot||s.match(/\b[a-g]\d\b/)?.[0]?.toUpperCase();
  // F is a legal grid row as well as the prefix for remnant IDs.
  const slot=slotId&&(!slotId.startsWith('F')||/\b(slot|cell|position|casilla|posicion|fila|row)\b/.test(s))?slotId:'';
  const candidates=patterns.filter(words=>words.some(w=>has(s,w)));
  const only=candidates[0]?.[0];
  let pattern=only;
  const named='('+patterns.flat().join('|')+')';
  const changeTo=s.match(new RegExp('\\b'+named+'\\s+(?:to|a|por|with|into|en)\\s+(?:the |el |la )?(?:pattern |patron )?'+named+'\\b'));
  const insteadOf=s.match(new RegExp('\\b'+named+'\\s+(?:instead of|in place of|en vez de|en lugar de|rather than)\\s+'+named+'\\b'));
  const target=changeTo?.[2]||insteadOf?.[1];
  if(target)pattern=patterns.find(words=>words.includes(target))?.[0];
  const bagId=d.match(/\b(?:bag|kit|bolsa|paquete|saco)\s*(?:(?:number|numero|no)\.?\s*)?#?(\d+)\b/)?.[1]
    ??d.match(/\b(\d+)\s*(?:bag|kit|bolsa|paquete)\b/)?.[1];
  const stripped=d.replace(/\b[a-g]\d+\b/g,' ');
  const rectangle=stripped.match(pair);
  const units=Array.from(stripped.replace(rectangle?.[0]||'',' ').matchAll(one));
  const transition=units.length===2&&new RegExp('(?:\\bfrom|\\bde)\\s+'+len+'\\s*(?:'+unit+')?\\s+(?:to|a)\\s+'+len).test(stripped);
  const ordinals=/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|primer[oa]?|segund[ao]|tercer[ao]?|cuart[ao]|quint[ao]|sext[ao])\s+(?:kit|bag|bolsa|paquete)\b/.test(s);
  const totals=ordinals?[]:Array.from(d.matchAll(/\b(\d+)\s+(?:full |complete |entire |finished |new |nuev[ao]s? )?(?:kits?|bags?|bolsas?|paquetes?)\b/g));
  const quantity=totals[0]?Number(totals[0][1]):undefined;
  const lengths=units.filter(x=>x[2]);
  const fixed=/\b(finished|al final|medida final|tamano final|bloque final|acabado|acabada|terminado|terminada)\b/.test(s)||
    /\b(final(?:es)?|mantener|conservar|keep|same size|mismo tamano)\b/.test(s)&&!/\b(cut|cortes?|cortamos|cortar|corto)\b/.test(s);
  const sizeQuestion=lengths.length===1&&!fixed&&/\b(cut|swap|size|lado|cuadrados?|squares?|piezas?|cort\w*|fit|caben)\b/.test(s);
  const first=transition?units[1]:sizeQuestion?lengths[0]:units[0], number=first?Number(first[1]):undefined;
  const role=s.match(/\b(?:role|type|tipo|tela|fabric|new|de|print|strip|pieza|retal|retazo|color)\s+([abc])\b/)?.[1]?.toUpperCase()
    ||s.match(/\b([bc])\b/)?.[1]?.toUpperCase()||(/\b(?:add|agrega|anade|suma|new)\s+a\s+(?:de\s+)?\d/.test(s)&&/\bA\b/.test(raw)||/\bA$/.test(raw)?'A':undefined);
  const answer=(args,extra={})=>({intent,guess,args,save,...extra});
  const ask=(en,es,carry=true)=>answer({}, {save:false,question:t(en,es),pending:carry?raw:''});
  const save=editVerb.test(s)&&!readOnlyWords(s);
  let intent=guess.name, anchor=true;
  // G1 can name a grid square. A destination pairs the group with F or names the group explicitly.
  const groups=Array.from(s.matchAll(/\b(?:g|grupo\s*|group\s*)[ -]?(\d+)\b/g));
  const parts=Array.from(s.matchAll(/\b(?:r|parte\s+|part\s+)[ -]?(\d+)\b/g));
  const leftovers=/\b(?:sobrantes?|retazos?|offcuts?|scraps?|leftovers?|destino|destination|label|etiqueta|reutilizar|reuse)\b/.test(s);
  const labelPair=/\b(?:g[ -]?\d+\s*[·.:/-]?\s*f\d+|f\d+\s*[·.:/-]?\s*r[ -]?\d+)\b/.test(s);
  const namedGroup=/\b(?:grupo|group)\s*\d+\b/.test(s);
  const mixedSource=groups.length&&fabric&&/\b(?:from|source|original|old|de|del|desde|origen)\s+(?:(?:the |la |el )?(?:fabric |tela |retal |remnant |pieza ))?f\d+\b/.test(s);
  const tagged=labelPair||namedGroup||parts.length&&fabric||leftovers&&(parts.length||groups.length);
  if(tagged&&!writing.test(s)){
    const group=groups[0]?.[1],part=parts[0]?.[1];
    const clarify=()=>ask('Give one source like F3 R2 or one destination like G1 F2. Ask about a bag separately.','Indica un origen como F3 R2 o un destino como G1 F2. Pregunta por la bolsa aparte.',false);
    if(explicitSlot&&!part&&!namedGroup&&!leftovers&&!editVerb.test(s)){
      intent='square';
      return answer({topic:'square',slot:explicitSlot,bag:Number(bagId||1)},{save:false});
    }
    intent='offcuts';
    if(groups.length+parts.length!==1||new Set(s.match(/\bf\d+\b/g)||[]).size>1||part&&!fabric||
       editVerb.test(s)||bagId||ordinals||explicitSlot||mixedSource||!/^[1-3]$/.test(group??part)||
       (fabric&&!/^F(?:[1-9]|[1-8]\d|9[0-6])$/.test(fabric)))return clarify();
    return answer({topic:'offcuts',...(fabric?{fabric}:{}),...(group?{group:Number(group)}:{part:Number(part)})},{save:false});
  }
  const traceSlot=!!slot||(middle.test(s)&&!/\d/.test(d.replace(/(?:bag|bolsa|kit)\s*\d+/g,'')))||/\b(center|centre|centro|central)\b/.test(s);
  if(writing.test(s)&&(!query.test(s)||/\b(marca|mark|order fabric|envia|escribe|compra por|lock|desbloquea)\b/.test(s))&&!/\b(order of|trim order|cut order|print is|which print|print family|strip order)\b/.test(s)) intent='limits';
  else if(/\b(selvedge|wheel|pinwheel|molino|molinillo|remolino|rueda|otra red|partner network|other network)\b/.test(s))intent='wheel';
  else if(rectangle)intent=/\b(add|new|anade|agrega\w*|incorpora|otr[oa]|include|incluir|suma|registr\w*)\b/.test(s)?'add':units.length?'measure':role?'add':'measure';
  else if(traceSlot)intent='square';
  else if(fixed&&lengths.length&&!fabric&&!pattern)intent='fixes';
  else if(fabric&&sizeQuestion)intent='fabric';
  else if(quantity!=null&&!fabric&&!fixed&&!/\b(more|mas|another|extra|short|faltan?)\b/.test(s)&&!transition)
    intent=pattern?'pattern':sizeQuestion?'size':'goal';
  else if(/\b(how do i start|como empiezo|por donde comienzo)\b/.test(s)&&!fabric)intent='guide';
  else if(/\b(sobrar|sobra|sobran|sobrantes?|offcuts?|scraps?|leftovers?|retazos? que quedan|queda(?:ra|n)? .*(?:lote|turno)|carry forward|left over|left after|reutiliz\w+|reuse)\b/.test(s))intent='offcuts';
  else if(fabric&&/\b(lose|without|leave out|exclude|drop|remove|delete|unavailable|missing|lost|damaged|gone|disappear\w*|never|torn|sin|perd\w+|pier\w+|quit\w+|falt\w*|no |dano|danado|elimin\w+|retir\w+|descart\w+)\b/.test(s))intent='drop';
  else if(/\b(stockroom|almacen|traigo|shopping list)\b/.test(s)&&!fabric)intent='bring';
  else if(/\b(primera vez|used this before|por donde arranco)\b/.test(s))intent='guide';
  else if(/\b(how far along|progress|how much.*done|avance|como vamos|empacadas)\b/.test(s))intent='progress';
  else if(/\b(short|shortage|one more (?:kit|bag)|make .* fit|fixes|fix|faltan?|como (?:consigo|saco|logro)|opciones|soluciones|mejorar)\b/.test(s)&&!pattern&&!fabric&&!/how much|what should|que (?:traer|llevar|pedir)|hace falta|falta traer|falta pedir/.test(s))intent='fixes';
  else if(bagId&&(!/\b(target|goal|meta|objetivo|want|necesit\w*)\b/.test(s)||/\b(contents|lleva|va en|bolsa \d)\b/.test(d)))intent='bag';
  else if(fabric)intent=/\b(trim|recort\w*|cut|cuts|cutting|slice|cortar|corto|corte|corta|tiras?|strip order|dividir)\b/.test(s)?'cut':'fabric';
  else if(/\b(seam|seams|margen|acabado|acabada|taman[o] final|finished block)\b/.test(s)&&!/\b(sew|press|plancha\w*|join\w*|coser|coso|unir)\b/.test(s))intent='seam';
  else if(/\b(sin comprar|without buy\w*|without spending|another kit|mas sin|sin encoger|mismo tamano|sin reducir|sin cambiar el tamano)\b/.test(s))intent='fixes';
  else if(pattern&&!(pattern==='steps'&&!/steps pattern|steps design|switch to steps|use steps|^steps$/.test(s)&&/steps (?:to|for|of)|first steps|getting started/.test(s)))intent='pattern';
  else if(/\b(capacity|maximo|maxima|maximum|limite de kits)\b/.test(s))intent='status';
  else if(/\b(target|meta|objetivo|goal|cantidad)\b/.test(s)&&first)intent='goal';
  else if(first&&/\b(cut|size|inches|inch|cm|pulgadas|corte|lado|cuadrados|corto|squares)\b/.test(s))intent='size';
  else if(/\b(help me begin|show me around|get started|primeros pasos|nunca|empezar|first time)\b/.test(s))intent='guide';
  else anchor=false;
  if(candidates.length>1&&(!target||candidates.length>2||save))
    return ask('Name the one pattern to try.','Indica un solo patrón para probar.',false);
  if(!save&&['goal','size','pattern','fabric'].includes(intent)&&(
    totals.length>1||lengths.length>1&&!transition||quantity!=null&&(!Number.isInteger(quantity)||quantity<1||quantity>24)
    ||fabric&&sizeQuestion&&(quantity!=null||/\b(without|sin|omit|remove|quita|retira|elimina)\b/.test(s))
    ||sizeQuestion&&pattern))
    return ask('Try one change at a time. State the cut with a unit and the kit count separately.','Prueba un cambio a la vez. Indica por separado la medida con su unidad y la cantidad de kits.',false);
  if(intent==='fixes'&&fixed&&lengths.length){
    if(/\b(?:with|using|for|from|con|usando)\s+\d+(?:\.\d+)?\s*(?:inches|inch|in|cm|pulgadas)?\s*(?:cut|squares|cuadrados)\b/.test(d))
      return answer({change:'size',cut:lengths[0][1]+toUnit(lengths[0][2])},{save:false});
    if(lengths.length!==1||totals.length>1||/[-−]\s*\d/.test(d))return ask('Give one finished block size and one target.','Indica una sola medida final y una sola meta.',false);
    return answer({topic:'fixes',finished:lengths[0][1]+toUnit(lengths[0][2]),...(quantity!=null?{goal:quantity}:{})},{save:false});
  }
  if(!anchor&&hist.label==='unclear')return ask('Ask about a quilt kit, remnant or cut.','Pregunta por un kit, retal o corte.',false);
  if(!anchor&&intent==='wheel')return ask('Name Selvedge and a wheel number from 1 to 6.','Nombra a Selvedge y un número de molino del 1 al 6.',false);
  if(intent==='drop'&&bagId)return ask('A fabric edit affects the entire batch. Which single remnant should leave the whole batch?','Quitar un retal afecta a todo el lote. ¿Qué retal quieres quitar del lote entero?',false);
  if(intent==='drop'&&(new Set(s.match(/\bf\d+\b/g)||[])).size!==1&&fabric)
    return ask('I see more than one remnant. Name just the one to remove from the whole batch.','Hay varios retales. Indica solo el que quieres quitar del lote completo.',false);
  if(save&&['goal','size','add','drop','pattern'].includes(intent)&&(
    (new Set(s.match(/\bf\d+\b/g)||[])).size>1||candidates.length>1||
    (['size','goal'].includes(intent)&&((units.length>1&&!transition)||rectangle||fabric||pattern))||
    (intent==='add'&&(fabric||units.length||pattern))||
    (intent==='drop'&&(units.length||pattern))||
    (intent==='pattern'&&(units.length||fabric)))){
      return ask('Give just one change and the desired value. I have not made any edits.','Dime un solo cambio con el valor deseado. La hoja sigue igual.',false);
  }
  if(hist.pending&&(s.length<38)&&!save&&(first||fabric||pattern||rectangle)&&!/^(\w+\s+){5}/.test(s)){
    // A short response fills a missing slot, never an earlier accepted change.
    const prev=interpret(hist.pending,model);
    const wanted=prev.intent;
    if((fabric&&['cut','fabric','drop'].includes(wanted))||(pattern&&wanted==='pattern')||
      (first&&['goal','size','bag','wheel'].includes(wanted))||((rectangle||role)&&['add','measure'].includes(wanted))){
      return interpret(hist.pending+' '+raw,model);
    }
  }
  if(intent==='add'&&/\b(a|b|c)\b$/i.test(raw)&&!role&&hist.pending) return interpret(hist.pending+' tipo '+raw,model);
  if(!anchor&&guess.uncertain)return ask(
    'I need a little more detail. Ask about a shortage, one fabric (F3), a bag number or a cut size.',
    'Necesito un dato más. Pregunta por faltantes, un retal (F3), un número de bolsa o la medida del corte.',false);
  if(intent==='fabric'&&sizeQuestion){
    if(lengths.length!==1||units.length!==1||/[-−]\s*\d/.test(d)||save)
      return ask('Give one fabric and one positive cut size to compare, for example F4 at 3 inches.','Indica un solo retal y una medida de corte positiva, por ejemplo F4 a 3 pulgadas.',false);
    return answer({topic:'fabric',fabric,cut:first[1]+toUnit(first[2])},{save:false});
  }
  if(['status','seam','sew','guide','limits','progress','fixes','bring'].includes(intent))return answer({topic:intent});
  if(intent==='wheel'){
    if(!Number.isInteger(number??1)||(number??1)<1||(number??1)>6)return ask('Choose a wheel from 1 to 6.','Elige un molino del 1 al 6.',false);
    return answer({wheel:number??1});
  }
  if(intent==='bag')return answer({topic:'bag',...(fabric?{fabric}:{}),bag:Number(bagId||first?.[1]||1)});
  if(intent==='square'){
    if(!slot&&!middle.test(s))return ask('Which slot? For example, C3.','¿Qué posición? Por ejemplo, C3.');
    return answer({topic:'square',slot:slot||'@',bag:Number(bagId||1)});
  }
  if(intent==='offcuts')return answer({topic:intent,...(fabric?{fabric}:{})});
  if(['fabric','cut','drop'].includes(intent)){
    if(!fabric)return ask('Which remnant? Use its code, such as F1.','¿Qué retal? Usa su código, por ejemplo F1.');
    return answer(intent==='drop'?{change:'remove',fabric}:{topic:intent,fabric});
  }
  if(intent==='pattern'){
    if(!pattern)return ask('Which pattern? Try Bloom, Halo, Spool, River, Steps or Window.','¿Cuál patrón? Flor, Halo, Carrete, Río, Escalera o Ventana.');
    return answer({change:'pattern',pattern,...(!save&&quantity!=null?{goal:quantity}:{})});
  }
  if(intent==='goal'){
    if(/[-−]\s*\d/.test(d)||!Number.isInteger(number)||number<1||number>24)return ask('Choose a target of 1 to 24 kits.','Elige una meta de 1 a 24 kits.',!first);
    return answer({change:'goal',goal:transition?number:quantity??number});
  }
  if(['size','add','measure','goal'].includes(intent)&&/(\b(mm|meters?|metros?|feet|yards?|yardas?|half|tercio|media|medio|onequarter|threequarters)\b|\d\s*\/\s*\d+\s*\/|(?:^|[^\d])[-−]\s*\d)/.test(d))
    return ask('Enter positive measurements in inches or cm, for example 3 1/2 in.','Usa medidas positivas en pulgadas o cm, por ejemplo 3 1/2 in.',false);
  if(intent==='size'){
    if(/(?:^|\s)\d+\/\d+(?:\s|$)/.test(d)&&!/\d+\s+\d+\/\d+/.test(d))
      return ask('Give a cut from 1½ to 10 inches.','Indica un corte de 1½ a 10 pulgadas.',false);
    if(!first)return ask('What cut size, including the seam?','¿Qué medida de corte, incluido el margen?');
    return answer({change:'size',cut:first[1]+toUnit(first[2]),...(!save&&quantity!=null?{goal:quantity}:{})});
  }
  if(intent==='measure'||intent==='add'){
    if(!rectangle)return ask('Give the usable width × height with units, for example 14 × 7 in.','Indica ancho × alto útil y unidad, por ejemplo 14 × 7 in.');
    const [,w,uw,h,uh]=rectangle,unit=toUnit(uh||uw||first?.[2]);
    const dim={width:w+(toUnit(uw)||unit),height:h+(toUnit(uh)||unit)};
    if(intent==='measure'){
      if(!first||!unit)return ask('Include the cut side and unit, e.g. 3 in squares from 12 × 9 in.','Incluye lado de corte y unidad, por ejemplo 3 cm de un rectángulo de 12 × 9 cm.');
      return answer({...dim,cut:first[1]+(toUnit(first[2])||unit)});
    }
    if(!role)return ask('Which role for this remnant, A, B or C?','¿Qué tipo corresponde al retal, A, B o C?');
    return answer({change:'add',...dim,role});
  }
  return ask('What would you like to check?','¿Qué quieres revisar?',false);
}
