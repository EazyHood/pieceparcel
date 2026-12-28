# PieceParcel en el taller

[Usar la mesa en español](https://eazyhood.github.io/pieceparcel/?lang=es) · [Verificar un archivo](https://eazyhood.github.io/pieceparcel/check.html?lang=es) · [Explorar molinos](https://eazyhood.github.io/pieceparcel/selvedge/?lang=es)

Cada kit contiene las piezas de un bloque. Si el grupo tiene que armar una colcha, definan primero cuántos bloques iguales necesitan, su medida terminada y qué telas se pueden intercambiar.

1. **Mide el material útil.** Plancha los retales y excluye orillos, agujeros y zonas dañadas. Anota ancho y alto de cada rectángulo. Elige un identificador de lote físico que no contenga nombres. Anótalo en los retales junto a F1, F2 y así sucesivamente. Copia el mismo identificador en todas las hojas y etiquetas antes de repartirlas. Si preparas otra tanda con el mismo plano, usa otro identificador. Reúne como A, B o C las telas que se puedan usar en las mismas posiciones. Los dibujos de la pantalla ilustran esos grupos.
2. **Elige el corte.** El margen incluido es de ¼ de pulgada a cada lado. En un bloque de cinco por cinco, un corte de 3½ pulgadas deja 3 visibles por pieza y 15 en el bloque terminado. Antes de unirlo a otros mide 15½. Haz una costura de prueba. Para medidas métricas, elige cm.
3. **Resuelve los faltantes.** En la muestra de Flor necesitas 25 piezas B y solo caben 21. La tira F4 mide 15 × 3¼ pulgadas. Es demasiado estrecha. Pregunta a Shuttle «¿Qué opciones tengo para que alcance?». Cambiar C3 de B a A da el patrón Halo y cinco kits del mismo tamaño. También puedes conservar Flor si consigues una tira útil B de 14 × 3½ pulgadas. El corte alternativo de 3¼ reduce el bloque a 13¾.
4. **Fija el lote al comprobarlo.** En Cortes, imprime los planos e instrucciones. Las cotas se toman desde arriba a la izquierda. Usa una regla de corte. El número superior del plano identifica la bolsa. La letra y el número debajo indican fila y columna. Registra cada hoja solo una vez hecho el trabajo físico.
5. **Cuenta y cierra.** Para la bolsa 3 de Halo necesitas seis piezas F1, tres F2, cuatro F3 y doce F5. En Bolsas compara las posiciones y marca los conteos reales. Imprime una hoja de montaje para cada persona. La aplicación permite corregir un registro erróneo, pero la tela que ya se cortó no se recupera.
6. **Guarda el relevo.** Descarga un paquete JSON y conserva una copia. En el equipo receptor, Verificar paquete comprueba la geometría sin reemplazar la hoja abierta. En Archivos → Abrir paquete se ven las diferencias antes de decidir. Solo une listas si corresponden al mismo lote físico y ninguna corrige un error de la otra.
7. **Aprovecha los sobrantes.** Al terminar las bolsas, guarda el CSV de sobrantes y rotula cada parte. Si hay más de 96, abre los grupos por separado. El CSV vincula el código nuevo con el retal anterior.

En un CSV de inventario, usa `id,role,width_cm,height_cm,print` para centímetros o `id,role,width_in,height_in,print` para pulgadas. Escribe las dos longitudes en la unidad del encabezado. Usa punto decimal y separa los campos con comas. Si cambias de unidad, convierte las dos columnas.

## Ver un molino y decidir después

En **Diseño**, con el asistente local, pregunta «¿Qué es Selvedge?». La explicación no consulta al otro sitio.

1. Pulsa **Ver molino 2**. Comprueba la dirección y decide si quieres permitir la consulta. En la primera consulta autorizada se leen tres archivos. Si usas el paquete local, las dos direcciones apuntan a tu equipo.
2. Mira la miniatura y la cantidad de kits. La muestra Flor pasa de cuatro a cinco en la vista previa. La hoja conserva los cuatro originales. Al pulsar **Ver molino 3**, verás la opción siguiente. Después del 6 vuelve el 1.
3. Para probar el que tienes a la vista, pulsa **Revisar molino** con su número. El taller pide permiso de nuevo y utiliza la receta ya cargada. Guardar el cambio requiere otra decisión. Si rechazas, tu hoja sigue igual.

**Revisar molino** corresponde al último que acabas de ver. Para volver a otro directamente, escribe «Muéstrame el molino 6 de Selvedge sin guardarlo» o «Pide el molino 6 a Selvedge». Puedes sustituir el 6 por cualquier número del 1 al 6. Comprueba el número y el reparto antes de guardar. Un lote fijado para cortar se conserva.

## Pasar los sobrantes a otra mesa

1. **Guarda dos archivos del mismo plano.** En Archivos elige **Descargar paquete** para el JSON y **Exportar sobrantes previstos** para el CSV. El CSV empieza por `group,original,part`. Conserva ambos para identificar las piezas cuando cambien los códigos.
2. **Comprueba la pareja.** Abre **Verificar paquete** al pie de la mesa o abre `pieceparcel-check.html`. Elige el JSON. El primer resultado se refiere a cortes y bolsas. Pulsa **Comparar sobrantes** y elige el CSV. Se comprueban origen, número de parte, destino, tipo, estampado, posición y medidas. Las filas pueden ir en otro orden.
3. **Separa las piezas dudosas.** Pulsa **Probar una fila desplazada del CSV**. El inicio de R2 en F3 ha pasado de 53,34 a 59,69 cm. Tiene el mismo tamaño, pero comparte una zona de 6,35 × 8,89 cm con R1. El rayado muestra los 56,4515 cm² repetidos. **Ver las coordenadas originales** recupera la muestra correcta. Si ocurre con tus archivos, revisa la tanda de origen y vuelve a exportar. El verificador nunca reescribe tus archivos.
4. **Rotula la tela.** En la muestra correcta, **F3 · R2 → G1 · F2** significa que el segundo sobrante de F3 pasa al grupo 1 como F2. El F4 original se conserva entero y pasa a G1 · F3. En total hay cinco piezas con 1059,6753 cm². Elige la etiqueta del grupo e imprime en A4 o carta, vertical al 100 %, sin encabezados del navegador. Recorta las etiquetas. Las dimensiones son ancho × alto. Las flechas miden hacia la derecha y hacia abajo desde arriba a la izquierda de la tela original. Usa una regla y marca «Medido» solo después de comprobar la pieza.
5. **Entrega un grupo por vez.** La etiqueta indica si el plano sigue en preparación. El verificador habilita **Guardar telas** tras cotejar la lista y comprobar que se registraron todas las bolsas del plano, aunque sean menos que la meta inicial. Cada grupo de hasta 96 retales genera un inventario de cinco columnas y vuelve a empezar en F1. Marca en tu registro qué grupo ya entregaste para evitar repetirlo.

**Para practicar**, pulsa **Probar cinco kits → Comparar sobrantes → Probar lista correcta**. El ejemplo lleva 2 de 5 bolsas marcadas. Al final puedes abrir otro con las cinco listas. Son ejemplos simulados. Ambos tienen el plano IWL-FDV. Dos tandas con el mismo plano pueden tener el mismo código, así que apunta el lote físico de la tanda en cada etiqueta. El código tampoco demuestra la autoría del archivo.

**Para rastrear una etiqueta**, activa Halo en la mesa de ejemplo. Pregunta a Shuttle «¿Dónde queda F3 R2?» y «¿De dónde sale G1 F2?». La pieza aparece a 21 pulgadas de la izquierda y 7 desde arriba. Indica los dos códigos. G1 por sí solo puede ser una casilla. Shuttle lee la mesa activa, que puede ser distinta del archivo que hayas comprobado en otra parte.

**Al importar directamente en la mesa**, Cargar telas reconoce el CSV original y rechaza cruces entre sobrantes, incluso de distintos grupos. Sin el JSON puede faltar una fila o estar desplazada sin solaparse. Para cotejar con el plano y sus marcas, comprueba primero los dos archivos. Se admiten hasta 288 sobrantes en tres grupos, un JSON de hasta 1 MB y un CSV de hasta 32 000 caracteres. Los campos del CSV van sin comillas, con punto decimal y medidas en múltiplos de 0,00005 cm.

## Sin conexión

Para entregar solo el verificador, usa `pieceparcel-check.html` del ZIP. Para generarlo desde el código usa `node tools/portable-check.mjs otra-copia.html` con un nombre disponible. Ese archivo trae los dos idiomas y las muestras de práctica. Las comprobaciones no se conservan al recargar. Descarga el informe si lo necesitas.

En Windows, extrae el ZIP y abre `INICIAR.cmd` con Node 22.16 o superior (probado con 24.16). Se comprueba el inventario y se trabaja sobre una copia temporal. Abre la dirección de la ventana en una sola pestaña. Para salir, cierra la pestaña y pulsa `q` e Intro. Si trabajas desde el código fuente, ejecuta `node tools/offline.mjs`, abre [la mesa local](http://127.0.0.1:5485/pieceparcel/?lang=es) y usa Ctrl+C para cerrar los dos servidores. Guarda un paquete antes de cambiar de navegador, de dispositivo o de dirección. La versión pública y la local tienen espacios de trabajo separados.

Puedes usar la mesa sin el asistente. Weft, el modelo incluido, clasifica preguntas cortas en el navegador. Al consultar a Selvedge se pide permiso para obtener los archivos públicos de patrones. Cualquier edición se revisa aparte. No hace falta proporcionar una clave ni pagar por un modelo. Un proveedor externo puede recibir preguntas, contexto anterior de la conversación, instrucciones y resultados, incluidas las medidas. Revisa sus tarifas.

**Antes de ceder el equipo**, descarga el paquete y cierra la pestaña. La hoja queda en el navegador si se guardó allí. Para dejarla vacía, guarda primero una copia y confirma **Archivos → Nuevo lote**. Al reemplazar la hoja o el inventario se descartan el borrador, el historial local de Shuttle y la clave de esta pestaña. También puedes quitar la clave sin cambiar la hoja desde los ajustes o el botón de borrar chat. La aplicación vuelve a Weft. Borrar el chat local no borra lo que ya haya recibido un proveedor. Para compartir una máquina sin compartir datos, usa perfiles de navegador independientes.

## Límites

Cada lote admite hasta 24 kits de una sola medida, 96 retales rectangulares y bloques de 3 × 3 hasta 7 × 7. El cálculo cubre cuadrados alineados de corte común entre 1½ y 10 pulgadas. No descuenta el encogimiento, dibujos que deban casar, desperdicio adicional ni formas irregulares. Mide y descuenta antes esas zonas. Comprueba los requisitos del grupo que recibirá los bloques.
