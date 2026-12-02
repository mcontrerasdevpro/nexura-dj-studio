# Cuadrar temas

Cuadrar dos temas es poner el **mismo tempo** y que los **golpes coincidan**. Puedes hacerlo con **SYNC** o a oído, como con vinilos o CD. La app te ayuda a ver si vas bien.

## SYNC a compás

**SYNC** iguala el tempo del deck con el del **deck maestro** y **alinea los golpes**. Después los mantiene alineados aunque cambies el pitch del maestro.

- Con SYNC, al darle a **play**, al **pulsar SYNC** o al **saltar a un cue** sonando, **el «1» del compás del tema cae en el «1» del compás del maestro**. Así los cuatro golpes del compás cuadran y las frases entran juntas.
- La app detecta el «1» de cada compás al analizar el tema.
- Si prefieres juntar solo el golpe más cercano, cambia **⚙ Ajustes → Reproducción → Sync: alinear** a **Solo el beat más cercano**.

Teclado: <kbd>C</kbd> (deck 1) y <kbd>,</kbd> (deck 2).

### El deck maestro (MASTER)

El maestro es el deck al que siguen los demás. Por defecto lo es **el primero que suena**. Pulsa **MASTER** en otro deck para que sea él. Si cambias el tempo del maestro, los decks con SYNC lo siguen. Mover el pitch de un deck con SYNC cambia el tempo de los dos a la vez, sin desfasarlos.

### Tu ajuste a oído se respeta

Con SYNC puesto, si cuadras a oído con **BEND**, el **jog**, la **rueda del ratón** sobre el plato o tocando el plato, **la fase que dejas se queda**: el sync no la devuelve a donde estaba.

- Mientras tienes un ajuste tuyo, **SYNC** se ve con un **borde discontinuo** y el medidor de fase muestra una **marca ámbar** donde lo has dejado.
- Tu ajuste se borra al **pulsar SYNC otra vez**, al **cargar otro tema** o con **«Realinear fase»**: <kbd>Mayús</kbd> + clic en **SYNC**. Realinear vuelve a cuadrar con el maestro **sin quitar el SYNC**. También hay una acción «Realinear fase» para la controladora.

> Los vídeos de YouTube no admiten SYNC: su reproductor no permite ajustar el tempo con precisión.

## Pitch

- El **fader de pitch** cambia el tempo. **Doble clic** lo devuelve a 0.
- El botón **±8%** cambia el rango: ±8 %, ±16 % y ±50 %.
- **Pitch fino**: los botones **−.01** y **+.01**, debajo del pitch, mueven el tempo **0,01 BPM** por pulsación. Con SYNC, mueven el tempo de los dos decks a la vez.
- **RESET** vuelve el pitch a 0.
- El BPM se ve con **dos decimales** (127,97 no es 128,00).

## BEND: frenar y empujar

Los botones **BEND −** y **BEND +** funcionan como en los reproductores de CD. **Mientras los mantienes**, el tema frena o acelera: suave al principio (±1 %) y más si sigues (hasta ±4 % en 1,5 segundos; con <kbd>Mayús</kbd>, más fuerte). **Al soltar vuelve a su tempo.**

- Teclado: <kbd>A</kbd> / <kbd>S</kbd> en el deck 1 y <kbd>K</kbd> / <kbd>L</kbd> en el deck 2.
- Controladora: acciones **Pitch bend −** y **Pitch bend +**.
- La **rueda del ratón sobre el plato** y el **jog** hacen un empujón suave con la música sonando. Parado, cada paso de la rueda mueve 1/16 de beat.

## Mover la onda como un vinilo

**Arrastrar la forma de onda es como llevar el vinilo con la mano**:

- La pista se mueve **exactamente** lo que mueves el ratón y **se oye** mientras arrastras, sonando y parado.
- **Un clic sin arrastrar no mueve nada**: hay que arrastrar al menos 3 píxeles.
- Sonando, al soltar sigue desde ahí. Parado, puedes **colocar el primer golpe a mano**.

El plato del deck hace lo mismo. Con **VINYL** encendido, el plato hace scratch; apagado, funciona como jog (empujón). La sensibilidad se cambia en **⚙ Ajustes → Reproducción → Sensibilidad del plato** (Baja, Normal o Alta).

## Ver la fase: triángulos y medidor

### Triángulos en la forma de onda

Los golpes del **otro deck** salen como **triángulos de su color** arriba y abajo de la forma de onda (más grandes en el «1» del compás).

- Si los triángulos caen **sobre las líneas del grid**, los bombos coinciden.
- Si van **por delante o por detrás** de las líneas, ves hacia dónde tienes que empujar.

![Formas de onda en la vista superior: los triángulos muestran los golpes del otro deck](img/onda-superior.jpg)

### Medidor de fase

Junto al BPM está el **medidor de fase** respecto al maestro:

- **Punto verde en el centro**: los golpes van a la par (menos de 10 ms).
- **Ámbar** (hasta 30 ms) o **rojo** (más): a un lado si vas por delante y al otro si vas por detrás.

Al pasar el ratón ves cuántos milisegundos de diferencia hay, por ejemplo «Por detrás del Deck 1: 12 ms». El medidor se oculta si no suena ningún maestro.

## Key lock y tonalidad

- **KEY LOCK** mantiene la tonalidad al cambiar el tempo: el tema no suena más agudo al acelerarlo ni más grave al frenarlo. Puedes activarlo para todos los temas en **⚙ Ajustes → Reproducción → Key lock activado al cargar**.
- La fila **KEY** cambia la tonalidad: **−** y **+** suben o bajan semitonos, **0** vuelve a la original y **SYNC** la ajusta a la del otro deck.
- La tonalidad se muestra en **notación Camelot** (8A, 9B…). Los temas con el mismo número o con números vecinos suelen mezclar bien.
