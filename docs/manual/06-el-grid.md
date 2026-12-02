# El grid

## Qué es el grid

El **grid** (o *beatgrid*) es la rejilla de líneas que ves sobre la forma de onda: **una línea en cada golpe** y una más marcada en el **«1» de cada compás**. La app la calcula al analizar el tema, escuchando los golpes de bombo de todo el tema.

El grid es lo que usan el **SYNC**, los **loops**, el **beat jump**, la **cuantización (Q)** y los triángulos de fase. Si el grid está bien puesto, todo eso cuadra. Si está movido, el SYNC cuadra las líneas pero los bombos no coinciden.

En temas de tempo constante (casi toda la música electrónica) la rejilla es constante, con el BPM ajustado al milésimo. En directos o temas tocados sin claqueta, la app admite **BPM variable**, con marcas donde cambia el tempo.

## La fila GRID

En cada deck (vista Mezcla):

| Botón | Qué hace |
|---|---|
| **TAP** | Tap tempo: pulsa al ritmo, 4 veces o más. |
| **×2** / **½** | Dobla o divide el BPM. |
| **◂** / **▸** | Mueve el grid 1 ms (con <kbd>Mayús</kbd>, 10 ms; con <kbd>Ctrl</kbd>, medio beat). |
| **1 AQUÍ** | El «1» del compás cae donde está el cabezal (lo que suena). |
| **✎ EDITAR** | Abre el modo «Editar grid». |

Doble clic en el **BPM** del deck para escribirlo a mano.

## Editar el grid

Pulsa **✎ EDITAR** en la fila GRID. En la vista Biblioteca es **✎ GRID**, junto al BPM. También puedes hacer **clic derecho en la onda → ✎ Editar grid**.

![Modo «Editar grid»: la rejilla destacada sobre la onda y las dos filas de botones](img/editar-grid.jpg)

En modo edición la onda muestra la rejilla destacada y te recuerda: «arrastra la rejilla para ponerla en el bombo (Mayús: fino)».

1. **Arrastra la rejilla con el ratón** sobre la onda hasta que las líneas caigan en el bombo. Con <kbd>Mayús</kbd>, el movimiento es más fino.
2. Afina con **◂** y **▸**: **1 ms** por pulsación (con <kbd>Mayús</kbd>, 10 ms; con <kbd>Ctrl</kbd>, medio beat).
3. Coloca el «1»: pon el cabezal sobre el primer golpe del compás y pulsa **1 AQUÍ**.
4. Ajusta el tempo con **−.1**, **−.01**, **+.01** y **+.1** (BPM), o haz clic en el BPM para escribirlo. También tienes **TAP**.
5. Si te equivocas, **↶** deshace el último cambio. **ANÁLISIS** vuelve al grid que calculó la app (deshace todos tus cambios en ese tema).
6. Pulsa **✓** (o otra vez **✎ EDITAR**) para terminar.

Para temas con tempo variable (en la vista Mezcla) tienes además **BEAT** (el golpe más cercano cae aquí y se reajusta el BPM del tramo), **BPM…** (cambio de tempo desde aquí), **+M** y **−M** (añadir o quitar una marca de grid).

> **Lo que edites queda como tuyo**: la app no lo vuelve a calcular nunca sola.

## Aviso: grid desplazado

Si el grid de un tema está **desplazado** respecto a los bombos en todo el tema, la app te avisa al cargarlo:

![Aviso de grid desplazado](img/aviso-grid.jpg){ancho=60%}

**Corregir** mueve el grid entero para que las líneas caigan en el bombo. Se puede **deshacer** (con **↶** del grid o con «Deshacer» en el aviso) y queda como grid tuyo. Con **✕** cierras el aviso y no vuelve a salir para ese tema en esta sesión.

## Q: cuantización

El botón **Q** activa la cuantización **para todos los decks**. Con Q:

- Los **loops** y los **saltos** van al golpe.
- Al poner un **cue**, si hay **un golpe a menos de 30 ms** de una línea del grid, el cue va **al ataque real del golpe**; si no, a la línea. Así el cue cae en el bombo aunque el grid esté unos milisegundos movido.
- Si el grid está desplazado, el cue busca el golpe de bombo a un cuarto de beat de la línea.
- Con Q, el loop empieza en el **golpe que estás oyendo** al pulsar, aunque pulses un pelín antes.

Para poner un cue **justo donde está, sin cuantizar**, mantén <kbd>Mayús</kbd> o <kbd>Alt</kbd> al ponerlo (en un pad vacío o en CUE). En la controladora, la acción **«Cues sin cuantizar»** hace lo mismo mientras la mantienes.

La Q de serie se elige en **⚙ Ajustes → Reproducción → Cuantización (Q)**.
