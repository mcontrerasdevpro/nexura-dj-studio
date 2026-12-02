# Cues y loops

## Hot cues

Cada deck tiene **8 pads**. En el modo **Hot Cue**, cada pad guarda un punto del tema:

- **Pad vacío**: pone un hot cue donde está el tema (con **Q**, en el golpe más cercano).
- **Pad con cue**: salta a ese punto.
- <kbd>Mayús</kbd> o <kbd>Alt</kbd> + **pad vacío**: pone el cue justo donde está, sin cuantizar.
- <kbd>Mayús</kbd> o <kbd>Alt</kbd> + **pad con cue**: lo borra.

Teclado: pads del deck 1 con <kbd>1</kbd>…<kbd>8</kbd> y del deck 2 con <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> <kbd>T</kbd> <kbd>Y</kbd> <kbd>U</kbd> <kbd>I</kbd> (con <kbd>Mayús</kbd>, borrar).

Cada cue tiene su **color**: el mismo en el pad y en su marca de la forma de onda. La paleta tiene ocho colores distintos, ninguno igual a los de la onda. En la onda, cada marca lleva **el número de su pad**.

## Los 4 cues automáticos

La app puede poner cues sola, como los pondría un DJ, siempre en los mismos pads:

| Pad | Nombre | Dónde va |
|---|---|---|
| 1 | **1 Beat** | Donde entra el beat de verdad (el primer bombo con el bajo). Si el tema empieza sin beat, donde entra. |
| 2 | **2 Subidón** | El primer subidón. |
| 3 | **3 Principal** | El subidón fuerte, por donde se suele entrar. |
| 4 | **4 Salida** | El último subidón o donde el tema empieza a vaciarse. |

- Van numerados **en el orden en que suenan**, sin huecos: si no hay subidón antes del principal, el principal es el 2.
- Siempre en el **primer golpe del compás**, cuadrados a frase y **nunca en los últimos 25 segundos**.
- Si una parte no está clara, ese cue **no se pone**: mejor 3 bien puestos que 4 dudosos.
- **Tus cues no se tocan nunca.** Un cue automático que muevas, renombres o cambies de color **pasa a ser tuyo** y la app ya no lo recalcula.

Se ponen al analizar si está activado **⚙ Ajustes → ✨ IA → Cues automáticos al analizar**, o cuando quieras con clic derecho en el tema → **✨ Cues automáticos (IA)**.

## Mover, renombrar y colores

### Arrastrar en la onda

**Arrastra la marca de un cue** en la forma de onda (la de arriba, la del deck o la vista general) para moverlo. Puedes agarrarlo por la **línea** o por la **etiqueta con su número**, también con el tema sonando. El cursor cambia y un aviso dice «Arrastra para mover el cue».

- Con **Q**, se pega al golpe.
- Con <kbd>Mayús</kbd>, se queda justo donde lo sueltas.

### Clic derecho en el pad

![Menú de un cue (clic derecho en el pad)](img/menu-cue.jpg)

- **Mover aquí (a lo que suena)**.
- **◂ 1 beat antes** / **▸ 1 beat después**.
- **Renombrar…**
- **Color**: elige uno de los ocho colores.
- **Convertir en Cue Loop**.
- **Borrar hot cue**.
- **Deshacer el último cambio de cue (Ctrl+Z)**.

<kbd>Ctrl + Z</kbd> deshace el último cambio de un cue, también si lo has borrado. Para la controladora hay una acción **«Cue N: mover a la posición actual»**.

## Loops

En la fila de loops (vista Mezcla):

| Botón | Qué hace |
|---|---|
| **◀** / **▶** | Divide o dobla el tamaño (de 1/32 a 32 beats). |
| **LOOP** | Loop automático del tamaño elegido (teclado: <kbd>V</kbd> deck 1, <kbd>.</kbd> deck 2). |
| **IN** / **OUT** | Marca el inicio y el final de un loop a mano. |
| **RELOOP** | Vuelve a activar el último loop o sale de él. |
| **◁** / **▷** | Mueve el loop 1 beat atrás o adelante. |

En la vista Biblioteca tienes **loops rápidos** de 1/8, 1/4, 1/2, 1, 2, 4, 8 y 16 beats: pulsa uno para entrar y otra vez para salir.

En la onda, el loop se ve como una **sombra blanca semitransparente** con el inicio y el final marcados.

## Beat jump

La fila **JUMP** salta hacia atrás (**«**) o hacia delante (**»**) el número de beats que elijas con **−** y **+**. Como salta beats enteros, el tema sigue a compás.

Los saltos (cue, hot cue, beat jump, la vuelta de un loop o de un roll y el final del slip) se hacen con un **fundido muy corto**, sin chasquidos.

## SLIP

Con **SLIP** encendido, la música sigue avanzando por debajo mientras haces un loop, un roll, un scratch o el censor. Al soltar, el tema vuelve **donde estaría** si no lo hubieras tocado: no pierdes la frase. El tiempo de retorno se ajusta en **⚙ Ajustes → Reproducción → Retorno del slip (ms)**.

**CENSOR** reproduce el tema al revés mientras lo mantienes.

## Modos de pads

Las pestañas encima de los pads cambian lo que hacen:

| Modo | Qué hacen los 8 pads |
|---|---|
| **Hot Cue** | Tus hot cues. |
| **Cue Loop** | Hot cues que lanzan un loop desde ese punto. |
| **Saved Loop** | Loops guardados en el tema. |
| **Roll** | Mientras mantienes el pad, loop de 1/32 a 4 beats (con slip). |
| **Slicer** | Toma el tramo de 8 beats donde estás: cada pad repite uno de esos 8 beats mientras lo mantienes; al soltar, el tema sigue donde iba. |
| **Beat Jump** | Saltos de −1, +1, −4, +4, −8, +8, −16 y +16 beats. |
| **Sampler** | Lanza las muestras del banco actual del sampler. |
| **Pitch Play** | Toca el tema desde su primer cue en otro tono (0, +1, +2, +3, −1, −2, −3, −4 semitonos). |
| **Stems** | Pads 1-4: activar o silenciar voz, batería, bajo y melodía (con <kbd>Mayús</kbd>, efecto solo en ese stem); pads 5-8: «ACAPELLA», «INSTRUMENTAL», «SOLO BATERÍA» y «TODOS». |

Si no caben, los nombres se abrevian y el completo sale al pasar el ratón. <kbd>Mayús</kbd> o <kbd>Alt</kbd> + pad borra el Cue Loop o el loop guardado de ese pad.
