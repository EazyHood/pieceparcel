// Keep all feedback independent of untrusted CSV tokens. Only show validated IDs and coordinates.
export function squareCm(area,lang='en'){
  // A half-micrometre tick squared is 0.0000000025 cm².
  if(!Number.isSafeInteger(area)||area<0)throw new RangeError('Area');
  const s=(BigInt(area)*25n).toString().padStart(11,'0');
  const v=s.slice(0,-10),d=s.slice(-10).replace(/0+$/,'');
  return v+(d?(lang==='es'?',':'.')+d:'')+' cm²';
}
export const origin=r=>r.from+' · R'+r.part;
export const target=r=>'G'+r.group+' · '+r.id;
export function fieldName(field,t){
  return ({
    w:t('width','ancho'),h:t('height','alto'),x:t('left edge','izquierda'),y:t('top edge','arriba'),
    id:t('new fabric ID','nuevo código del retal'),role:t('role','tipo'),group:t('group','grupo'),ink:t('print','estampado')
  })[field]||t('field','campo');
}
export function mismatchText(e,t){
  const line=e.line?t('Row ','Fila ')+e.line+' · ':'';
  const both=e.prior?t('Rows ','Filas ')+e.prior.line+t(' and ',' y ')+e.line+' · ':'';
  switch(e.reason){
    case 'size':return t('Choose one offcut CSV of up to 32,000 characters.','Elige un CSV de sobrantes de hasta 32 000 caracteres.');
    case 'many':return t('At most 288 offcuts fit in one file.','El límite es de 288 sobrantes por archivo.');
    case 'header':return t('Use the offcut CSV with its ten columns, including group and original.','Usa el CSV de sobrantes de diez columnas que incluye group y original.');
    case 'measure':return line+fieldName(e.field,t)+t(' needs an exact decimal in cm. Use the exported file with a decimal point.',' requiere una medida decimal exacta en cm. Usa la exportación con punto decimal.');
    case 'groups':return t('Number groups from G1 without gaps.','Numera los grupos desde G1 sin saltos.');
    case 'edge':return line+t('Coordinates and size exceed a 160-inch sheet.','Las coordenadas y el tamaño exceden un retal de 406,4 cm.');
    case 'format':return line+t('Check all ten fields including the F codes, group, part, role and print.','Revisa los diez campos, incluidos los códigos F, grupo, parte, tipo y estampado.');
    case 'overlap':return both+e.row.from+t(' is counted twice over ',' se cuenta dos veces en ')+squareCm(e.intersection.w*e.intersection.h,t('en','es'))+'.';
    case 'print':return both+t('The same source has two roles or prints.','Un retal original tiene dos tipos o estampados distintos.');
    case 'destination':return both+target(e.row)+t(' is assigned twice.',' está asignado dos veces.');
    case 'source':return both+origin(e.row)+t(' is listed twice.',' aparece dos veces.');
    case 'missing':return t('Missing from this list · ','Falta en la lista · ')+origin(e.wanted)+' → '+target(e.wanted)+'.';
    case 'extra':return line+origin(e.row)+t(' is not present on the packet.',' no está en el paquete.');
    case 'mismatch':return line+origin(e.row)+t(' differs from the packet. Check the ',' difiere del paquete. Revisa el campo de ')+fieldName(e.field,t)+'.';
    default:return t('Check the original file and measurements.','Revisa el archivo original y las medidas.');
  }
}
