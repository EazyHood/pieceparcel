# PieceParcel en el taller

[Usar la mesa en español](https://eazyhood.github.io/pieceparcel/?lang=es) · [Verificar un archivo](https://eazyhood.github.io/pieceparcel/check.html?lang=es) · [Explorar molinos](https://eazyhood.github.io/pieceparcel/selvedge/?lang=es)

Cada kit contiene las piezas de un bloque. Si el grupo tiene que armar una colcha, definan primero cuántos bloques iguales necesitan, su medida terminada y qué telas se pueden intercambiar.

1. **Mide el material útil.** Plancha los retales y excluye orillos, agujeros y zonas dañadas. Anota ancho y alto de cada rectángulo. Márcalos F1, F2 y así sucesivamente. Reúne como A, B o C las telas que se puedan usar en las mismas posiciones. Los dibujos de la pantalla ilustran esos grupos.
2. **Elige el corte.** El margen incluido es de ¼ de pulgada a cada lado. En un bloque de cinco por cinco, un corte de 3½ pulgadas deja 3 visibles por pieza y 15 en el bloque terminado. Antes de unirlo a otros mide 15½. Haz una costura de prueba. Para medidas métricas, elige cm.
3. **Resuelve los faltantes.** En la muestra de Flor necesitas 25 piezas B y solo caben 21. La tira F4 mide 15 × 3¼ pulgadas. Es demasiado estrecha. Pregunta a Shuttle «¿Qué opciones tengo para que alcance?». Cambiar C3 de B a A da el patrón Halo y cinco kits del mismo tamaño. También puedes conservar Flor si consigues una tira útil B de 14 × 3½ pulgadas. El corte alternativo de 3¼ reduce el bloque a 13¾.
4. **Fija el lote al comprobarlo.** En Cortes, imprime los planos e instrucciones. Las cotas se toman desde arriba a la izquierda. Usa una regla de corte. El número superior del plano identifica la bolsa. La letra y el número debajo indican fila y columna. Registra cada hoja solo una vez hecho el trabajo físico.
5. **Cuenta y cierra.** Para la bolsa 3 de Halo necesitas seis piezas F1, tres F2, cuatro F3 y doce F5. En Bolsas compara las posiciones y marca los conteos reales. Imprime una hoja de montaje para cada persona. La aplicación permite corregir un registro erróneo, pero la tela que ya se cortó no se recupera.
6. **Guarda el relevo.** Descarga un paquete JSON y conserva una copia. En el equipo receptor, Verificar paquete comprueba la geometría sin reemplazar la hoja abierta. En Archivos → Abrir paquete se ven las diferencias antes de decidir. Solo une listas si corresponden al mismo lote físico y ninguna corrige un error de la otra.
7. **Aprovecha los sobrantes.** Al terminar las bolsas, guarda el CSV de sobrantes y rotula cada parte. Si hay más de 96, abre los grupos por separado. El CSV vincula el código nuevo con el retal anterior.

## Sin conexión

Con Node 24.16 o superior, abre una terminal en la carpeta extraída y ejecuta `node tools/offline.mjs`. Abre [la mesa local](http://127.0.0.1:5485/pieceparcel/?lang=es). El comando inicia dos servidores solo en el equipo. Se cierran con Ctrl+C. Guarda un paquete antes de cambiar de navegador, de dispositivo o de dirección. La versión pública y la local tienen espacios de trabajo separados.

Puedes usar la mesa sin el asistente. Weft, el modelo incluido, clasifica preguntas cortas en el navegador. Al consultar a Selvedge se pide permiso para obtener los archivos públicos de patrones. Cualquier edición se revisa aparte. No hace falta proporcionar una clave ni pagar por un modelo. Si eliges otro proveedor, revisa lo que se enviará y sus tarifas.

## Límites

Cada lote admite hasta 24 kits de una sola medida, 96 retales rectangulares y bloques de 3 × 3 hasta 7 × 7. El cálculo cubre cuadrados alineados de corte común entre 1½ y 10 pulgadas. No descuenta el encogimiento, dibujos que deban casar, desperdicio adicional ni formas irregulares. Mide y descuenta antes esas zonas. Comprueba los requisitos del grupo que recibirá los bloques.
