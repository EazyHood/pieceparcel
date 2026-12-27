import { mismatchText } from './remnant-text.js';
import { INKS } from './patterns.js';
export const $=(q,root=document)=>root.querySelector(q);
export const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
export const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let spanish=false;
export const lang=()=>spanish?'es':'en';
export const tr=(en,es)=>spanish?es:en;
export function language(code){
  spanish=code==='es';document.documentElement.lang=lang();
  document.title=tr('PieceParcel · A cutting table for quilt kits','PieceParcel · Una mesa para armar kits de costura');
}
export const inkTitle=i=>INKS[i][spanish?3:2];
export const names=key=>({
  bloom:tr('Bloom','Flor'),halo:'Halo',spool:tr('Spool','Carrete'),
  river:tr('River','Río'),steps:tr('Steps','Escalera'),window:tr('Window','Ventana'),
  custom:tr('My pattern','Mi patrón')
})[key]||tr('Pattern','Patrón');
export const kits=n=>n+' '+(n===1?'kit':'kits');
export const pieces=n=>n+' '+(n===1?tr('square','cuadrado'):tr('squares','cuadrados'));
export const bag=no=>tr('Bag ','Bolsa ')+String(no).padStart(2,'0');
export const unit=u=>u==='in'?tr('in','pulg'):'cm';
const paths={
  down:'m6 9 6 6 6-6',prev:'m14.5 6-6 6 6 6',next:'m9.5 6 6 6-6 6',back:'M21 12H4m7-7-7 7 7 7',arrow:'M3 12h17m-7-7 7 7-7 7',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M5 5l14 14M5 19 19 5',check:'m4 13 5 5L20 6',
  cut:'M7.8 7.8 20 20M8 16 20 4M3.2 3.2a3.4 3.4 0 1 1 4.8 4.8 3.4 3.4 0 1 1-4.8-4.8m0 13a3.4 3.4 0 1 1 4.8 4.8 3.4 3.4 0 1 1-4.8-4.8',
  spool:'M6 3h12c3 0 3 3 0 3H6C3 6 3 3 6 3ZM6 18h12c3 0 3 3 0 3H6c-3 0-3-3 0-3ZM7 6v12M17 6v12M7 11l10-4M7 15l10-4M10 18l7-3M16 10q6-1 6 5',
  chat:'M11 3c-5 0-9 3.5-9 8a8 8 0 0 0 3 6l-1 4 5-2q1 .2 3 .2c5.5 0 10-3.5 10-8.2S17.5 3 11 3ZM7 11h.4m4.2 0h.4m4.2 0h.4',
  edit:'m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  lock:'M5 11h14v10H5zM8 11V8a4 4 0 1 1 8 0v3m-4 4v2',
  open:'M5 11h14v10H5zM8 11V8a4 4 0 1 1 8 0m-4 7v2',
  info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 7v.4',
  folder:'M2 6q0-2 2-2h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
  print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  swap:'M3 8h16l-4-4M21 16H5l4 4',
  save:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  load:'M12 16V3M7 8l5-5 5 5M3 15v5h18v-5',
  undo:'M4 11h10a6 6 0 0 1 0 12h-3M4 11l6-6M4 11l6 6',
  redo:'M20 11H10a6 6 0 0 0 0 12h3m7-12-6-6m6 6-6 6',
  bag:'M4 7h16l1 14H3ZM8 9V6a4 4 0 1 1 8 0v3',
  grid:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
  send:'M12 20V4M5 11l7-7 7 7',stop:'M6 6h12v12H6z',
  tune:'M3 7h4m4 0h10M7 5h4v4H7zM3 17h10m4 0h4m-8-2h4v4h-4z',
  more:'M5 12h.1M12 12h.1M19 12h.1',
  tick:'M3 3h18v18H3zM7 12l3 3 7-7',
  copy:'M9 9h12v12H9zM15 8V3H3v12h5',
  compass:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 16l2-6 6-2-2 6z',
  ruler:'m3 14 11-11 7 7-11 11Zm4-4 2 2m1-5 3 3',
  expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  shrink:'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4'
};
export const ico=(k,w=18)=>'<svg class="icon" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?4:1.85)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
export const action=(op,label,cl='',attrs='')=>'<button type="button" data-op="'+op+'"'+(cl?' class="'+cl+'"':'')+(attrs?' '+attrs:'')+'>'+label+'</button>';
export const iconBtn=(op,k,label,cl='',attrs='')=>action(op,ico(k),'iconBtn '+cl,'title="'+esc(label)+'" aria-label="'+esc(label)+'" '+attrs);
export const disabled=on=>on?' disabled':'';
export function swatch(ink,cl='') {
  return '<i class="swatch '+cl+'" style="--dye:'+INKS[ink][0]+';--fabric:url(./art/f'+ink+'.webp)" aria-hidden="true"></i>';
}
export const mini = (mask,inks=[0,1,2])=>'<svg aria-hidden="true" viewBox="0 0 '+mask.length+' '+mask.length+'" class="mini" shape-rendering="crispEdges">'+mask.map((r,y)=>Array.from(r,(c,x)=>'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+INKS[inks['ABC'.indexOf(c)]][0]+'"/>').join('')).join('')+'</svg>';
export const inksFor=s=>Array.from('ABC',(r,i)=>s.stock.find(f=>f.role===r)?.ink??i);
export function errorLabel(e){
  if(e?.code==='csvUnit')return tr('Row ','Fila ')+e.detail+tr(' · Width and height must use the units in the header. Convert both to cm or use both inch columns.',' · El ancho y el alto deben usar la unidad del encabezado. Convierte ambos a cm o usa las dos columnas de pulgadas.');
  if(e?.reason&&['csv','csvLine'].includes(e.code))return mismatchText(e,tr);
  const messages={
    format:['This worksheet is not in PieceParcel v1 format.','La hoja no tiene el formato PieceParcel v1.'],
    edge:['Use a positive edge up to 160 in or 406.4 cm.','Usa una medida mayor que cero, hasta 160 pulgadas o 406,4 cm.'],
    size:['Use a cut size from 1½ to 10 inches (3.81 to 25.4 cm).','El corte debe medir de 1½ a 10 pulgadas (3,81 a 25,4 cm).'],
    measure:['Enter a length like 3 1/2, 3.5 in or 8.89 cm.','Escribe una medida como 3 1/2, 3,5 in u 8,89 cm.'],
    precision:['Use exact dimensions in sixteenths of an inch or hundredths of a cm.','Usa fracciones de 1/16 de pulgada o centésimas de cm.'],
    goal:['Choose 1 to 24 whole kits.','Elige de 1 a 24 kits enteros.'],
    stock:['Use up to 96 rectangles per batch.','Usa hasta 96 rectángulos por lote.'],
    id:['Use unique fabric IDs from F1 to F96.','Usa códigos de tela únicos de F1 a F96.'],
    role:['Choose A, B or C for each fabric.','Elige A, B o C para cada tela.'],
    ink:['Choose one of the nine prints.','Elige uno de los nueve estampados.'],
    csv:['Use the CSV template with its header.','Usa la plantilla CSV con su encabezado.'],
    csvLine:['Check row ','Revisa la fila '],
    mask:['Use a square of 3 to 7 rows with only A, B and C.','Usa de 3 a 7 filas en un cuadrado solo con A, B y C.'],
    different:['The geometry is valid but its cutting order differs. Keep the original packet together.','La geometría es válida pero cambia el orden de corte. Conserva el paquete original.'],
    locked:['The batch is locked. Return to the cut sheets before editing.','Lote fijado. Ve a los cortes antes de editar.'],
    lock:['You need at least one complete kit.','Necesitas al menos un kit completo.'],
    unlock:['Uncheck packed bags and cut pieces first. Do this only for errors in the log.','Primero corrige el registro de bolsas y cortes. Solo para errores en el registro.'],
    progress:['This step is not available in the current batch.','Este paso no está disponible en el lote actual.'],
    unpack:['A packed bag depends on this sheet. Correct the bag log first.','Una bolsa terminada usa esta tela. Corrige la bolsa primero.'],
    checkCounts:['Check all counts before marking this bag packed.','Comprueba todas las cantidades antes de cerrar la bolsa.'],
    ready:['Finish the cuts on this bag’s list.','Termina los cortes de esta bolsa.'],
    finish:['Finish the batch before transferring remnants.','Termina el lote antes de pasar los sobrantes.'],
    divide:['Choose one group of up to 96 remnants.','Elige un grupo de hasta 96 sobrantes.'],
    regress:['Compare the two logs before replacing the marks.','Compara los dos registros antes de reemplazar las marcas.'],
    storage:['Could not save locally. Download your packet before continuing in memory.','No se pudo guardar. Descarga tu paquete antes de seguir en memoria.'],
    stale:['This batch changed. Review the latest numbers before trying again.','El lote cambió. Revisa las cifras actualizadas antes de intentarlo de nuevo.'],
    history:['No further changes in this edit history.','No quedan cambios en este historial.'],
    missing:['That fabric is no longer in the batch.','Ese retal ya no está en el lote.'],
    damaged:['Saved data could not be read. It was left untouched.','No se pudieron leer los datos guardados. Siguen intactos.'],
    tooLarge:['Choose a file under 1 MB.','Elige un archivo menor a 1 MB.'],
    file:['Check the file and its type. No changes were made.','Revisa el archivo y su tipo. No hubo cambios.']
  };
  return tr(...(messages[e?.code]||messages.file))+(e?.code==='csvLine'?e.detail:'');
}
