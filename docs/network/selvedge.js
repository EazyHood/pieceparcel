// A question, a one-time lookup and a proposed change have different boundaries.
// Parse the visitor's words once per turn, before any model sees the request.
// Only the two affirmative forms below can lead to a consent dialog.
import {tr as t} from '../loom/ui.js';

function clean(value){
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
}
const subject=/\b(selvedge|pinwheels?|wheels?|molinos?|molinillos?|remolinos?|ruedas?|otra red|partner network|other network)\b/;
const block=/\b(offline|locally|local(?:mente)?|sin (?:conexion|internet|red|salir|preguntar|consultar|conectar|enviar)|desconectad[oa]|this device only|on my device|en este (?:equipo|dispositivo)|no network|no internet|without (?:going|connecting|contacting|asking|sharing)|don't connect|do not connect)\b/;
const noChange=/[, ]+(?:(?:but|pero|and|y) )?(?:do not (?:save|apply)(?: it)?|don't (?:save|apply)(?: it)?|without (?:applying|saving)(?: it)?|no (?:lo |la )?(?:guardes|apliques)|sin (?:guardar|aplicar)(?:lo|la)?|(?:view|preview) only|with no changes|sin cambios|sin modificar nada|solo (?:para )?ver(?:lo|la)?|solo vista previa)$/;
const decline=/\b(no|not|nor|never|don't|dont|shouldn't|won't|wouldn't|nunca|jamas|ni|sin|ningun[oa]?|instead|except|cancel\w*|stop|abort\w*|leave|keep|conserva|manten|espera|evita\w*|forget|olvida\w*|avoid|before|after|antes|despues|suppose|imagine|imagin\w*|example|ejemplo|if|unless|si|como|how|why|whether|what|which|cuando)\b/;
const privacy=/\b(privacy|sharing|share[sd]?|what (?:can|does|will) selvedge (?:get|see|know|read)|personal data|my (?:sheet|worksheet|file|measurements|data|key)|compart\w*|privacidad|mis (?:datos|medidas|archivos)|mi (?:hoja|archivo|clave)|que (?:ve|recibe|sabe|lee) selvedge)\b/;
const help=/\b(what|why|when|who|how|which|is it|is there|does|would|what's|explain|tell me about|que|quien|por que|cuando|como|para que|cuant\w+|es posible|se puede|explic\w*|saber|informacion|puedo)\b/;
const lookup=/^(?:show(?: me)?|let me see|preview|compare|view|see|look up|read|display|check|ver|muestra(?:me)?|mostrar(?:me)?|ensena(?:me)?|ensenar(?:me)?|(?:quiero|quisiera|me gustaria) ver|revisa|revisar|consulta|consultar|compara|comparar|previsualiza|previsualizar|lee)\b/;
const ask=/^(?:ask|review|request|get|load|use|bring|apply|order|draft|fetch|pick|pide(?:le)?|pedir(?:le)?|trae(?:me)?|traer(?:me)?|solicita|solicitar|usa|usar|aplica|aplicar|carga|cargar|elige|busca)\b/;
const prompt=(mode)=>({mode,number:null});
const index=new Map('one uno two dos three tres four cuatro five cinco six seis'.split(' ').map((w,i)=>[w,Math.floor(i/2)+1]));
const recipe=/^(?:(?:a |from )?selvedge (?:(?:for|por) )?)?(?:(?:a|the|el|un|la|una) )?(?:pinwheel|wheel|molino|molinillo|remolino|rueda)(?: (?:number|numero|num))? #?([1-6]|one|uno|two|dos|three|tres|four|cuatro|five|cinco|six|seis)(?: (?:from|of|a|de|via|en) selvedge)?$/;

export function selvedgeIntent(text){
  let line=clean(text);
  if(!subject.test(line))return null;
  if(privacy.test(line))return prompt('privacy');
  if(block.test(line))return prompt('offline');
  if(line.length>220||/["“”«»\x60<>]/u.test(line))return prompt('explain');
  // Bare questions can describe what the tool does. Named requests addressed
  // to the assistant may ask it to show or review a specific wheel.
  if(/[?¿]/.test(line)&&!/(?:^|[., ]+)[¿]?(?:(?:please|por favor|porfa|shuttle)[, ]+)*(?:(?:can|could|will|would) you|(?:me )?(?:puedes|podrias|podes)|me (?:muestras|ensenas|pides))\b/.test(line))return prompt('explain');
  line=line.replace(/[.?!]+$/,'').replace(/[, ]+(please|por favor|porfa)$/,'').trim();
  const requestedView=noChange.test(line);
  line=line.replace(noChange,'').trim();
  if(help.test(line))return prompt('explain');
  if(decline.test(line))return prompt('offline');
  // Only discard a greeting. Discarding arbitrary leading words could drop
  // a constraint like “Solo ver.” or “View only.” before an edit request.
  line=line.replace(/^(?:hello|hi|hey|hola|buenas)(?: shuttle)?[.,]\s+/,'');
  line=line.replace(/^[¿¡]/,'').replace(/^(?:(?:please|por favor|porfa|shuttle|can you|could you|will you|would you|puedes|podes|podrias|me puedes|me podrias)[, ]+)+/,'');
  line=line.replace(/^me (muestras|ensenas)\b/,'muestrame').replace(/^me pides\b/,'pide');
  const just=/^(just|only|solo|solamente)\s+/.test(line);
  if(just)line=line.replace(/^(just|only|solo|solamente)\s+/,'');
  // The review label is also a supported command when typed verbatim.
  if(/^revisar molino [1-6]$/.test(line))line=line.replace(/^revisar /,'review ');
  const only=lookup.test(line);
  const verb=only?lookup:ask;
  if(!verb.test(line))return prompt('explain');
  const body=line.replace(verb,'').trim();
  const match=recipe.exec(body);
  if(!match||(body.match(/selvedge/g)||[]).length>1)return prompt('choose');
  return {mode:just||only||requestedView?'view':'review',number:index.get(match[1])||Number(match[1])};
}

export function guidance(mode){
  if(mode==='privacy')return t(
    'Selvedge does not receive your worksheet, measurements or messages. Its server can see requests for three public files after you allow a lookup. Weft runs here. A separate model provider, if selected, can receive prompts and tool results. I did not request a recipe or change your sheet.',
    'Selvedge no recibe tu hoja, medidas ni mensajes. Su servidor puede ver las solicitudes de tres archivos públicos si autorizas una consulta. Weft funciona aquí. Si eliges un proveedor de modelos externo, ese proveedor sí puede recibir preguntas y resultados de las herramientas. No pedí ninguna receta ni cambié tu hoja.');
  const intro=t('Selvedge offers six pinwheel patterns. After your first approval, the workshop reads three public files for this session. It does not send your worksheet to that site.',
                'Selvedge ofrece seis patrones de molino. Con tu primer permiso, el taller lee tres archivos públicos para esta sesión. No envía tu hoja a ese sitio.');
  const examples=t('To look at a pattern, say “Show wheel 2 from Selvedge”. To review a change, say “Ask Selvedge for wheel 2”. You can choose 1 to 6.',
                   'Para ver un patrón, di «Muestra el molino 2 de Selvedge». Para revisar un cambio, di «Pide el molino 2 a Selvedge». Puedes elegir del 1 al 6.');
  if(mode==='offline')return t('I kept the worksheet as it was. No request went to Selvedge. A new wheel needs a separate lookup. To compare a built-in pattern here, ask “What if I used Halo?”.',
                             'La hoja sigue igual. No consulté a Selvedge. Ver otro molino requiere una consulta aparte. Para comparar un patrón de esta mesa, pregunta «¿Y si usara Halo?».');
  return (mode==='choose'?t('Choose just one wheel number.','Elige un solo número de molino.'):intro)+' '+examples+' '+t('No lookup or edit yet.','Sin consultas ni cambios.');
}
