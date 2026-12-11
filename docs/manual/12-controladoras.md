# Controladoras

Nexura DJ Studio funciona con **cualquier controladora MIDI** por USB. Las controladoras que solo funcionan por HID no son compatibles.

## Detección

Conecta la controladora por USB y espera unos segundos. La app la detecta sola:

- Si tiene **perfil incluido**, te dice «Controladora … detectada: perfil cargado» y ya puedes pinchar.
- Si no tiene perfil, te ofrece **Configurar con el asistente**, **Importar mapeo de otro programa** o **Ahora no** (y no vuelve a insistir con esa controladora).

En la barra superior, la pastilla **🎛** muestra la controladora conectada. Un clic abre **⚙ Ajustes → MIDI / Controladores**.

![Ajustes → MIDI / Controladores](img/ajustes-midi.jpg){ancho=85%}

## Perfiles incluidos

Estas controladoras se reconocen y se configuran solas:

- **Denon DJ MC4000** (perfil nativo, con LEDs, vúmetros y jog calibrado).
- **Pioneer DJ DDJ-400**, **DDJ-FLX4** y **DDJ-SB3**.
- **Hercules DJControl Inpulse 200**, **300** y **500**.
- **Reloop Mixtour** y **Mixon 4**.
- **THE NEXT BEAT** (perfil aportado por la comunidad).

Los perfiles están hechos con la documentación MIDI oficial de cada fabricante e incluyen LEDs y vúmetros donde el fabricante los documenta.

En **Ajustes → MIDI / Controladores** ves cada controladora conectada con el perfil que usa (incluido, asistente, importado o ninguno) y puedes cambiarlo en **Perfil incluido** o **Reconfigurar con el asistente**.

## Asistente MIDI

Para cualquier otra controladora, pulsa **➕ Añadir controladora (asistente)**. El asistente te pide **mover cada control** y detecta solo qué mensaje envía, cómo funcionan los platos y encoders y los pasos del jog.

1. Elige la controladora. Si ya tenía asignaciones, puedes conservarlas.
2. Si maneja 4 decks, marca **Mi controladora maneja 4 decks (capas 1/3 y 2/4)**.
3. Pulsa **Empezar** y mueve el control que te pide (General, Deck izquierda y derecha, Mezclador, Pads, Loops…). Verás «Detectado: …».
4. Si tu controladora no tiene ese control, pulsa **Saltar** (o **Saltar grupo**). **← Atrás** vuelve al anterior.
5. Al final, **Terminar y guardar**.

## Asignar a mano (MIDI Learn)

En **Asignaciones de …** (en Ajustes → MIDI / Controladores) tienes todas las acciones de la app. Busca una con **Filtrar acciones…**, pulsa **Aprender** y mueve el control de tu controladora. **⇅** invierte la dirección y **✕** quita la asignación.

Algunas acciones útiles: **Realinear fase**, **Pitch bend − / +**, **Pitch fino −0,01 / +0,01 BPM**, **Cues sin cuantizar**, **Cue N: mover a la posición actual**, **Beatgrid: …** (mover el grid, BPM, compás aquí), **Añadir a Prepare**, **Autoplay del crate abierto** y **Grabar**.

El **Monitor MIDI** te enseña los mensajes que llegan de la controladora: útil para comprobar que funciona.

## Mapeos importados y perfiles

- **Importar mapeo de otro programa** carga un mapeo que tú mismo descargas. Formatos compatibles: **Mixxx (`.midi.xml`)**. El diálogo te explica dónde conseguir el archivo de tu modelo (en la página oficial de controladoras de ese programa) y luego eliges el archivo con **Elegir archivo…**. Se traducen los controles directos; lo que el formato original resuelve con scripts (a menudo el jog) lo completas con el asistente. Al terminar verás «Mapeo importado (formato Mixxx)» y, en la lista de controladoras, «mapeo importado (Mixxx)».
- La app no incluye mapeos de otros programas: solo lee el archivo que eliges. Nexura DJ Studio no está afiliado a los programas mencionados; sus nombres solo indican el formato del archivo.
- **Exportar perfil JSON** / **Importar perfil JSON**: guarda tu configuración o pásala a otro ordenador.
- **Borrar configuración de esta controladora**: empieza de cero.

## Cuatro decks

Con una controladora de 4 decks conocida, aparecen los decks 3 y 4 solos (**⚙ Ajustes → Reproducción → Decks en pantalla → Automático (según la controladora)**). Los decks 1 y 3 comparten el lado izquierdo y 2 y 4 el derecho: al tocar un control del deck 3 o 4, ese deck pasa a verse en su lado.

## Si la controladora no responde

Si Windows tarda en contestar, la app **arranca igualmente** sin esperar a la controladora. Si no responde en 5 segundos verás «La controladora no responde; reconéctala o pulsa Reintentar», con el botón **Reintentar**. La app lo sigue intentando sola cada 20 segundos y, en cuanto responde, funciona. Más en el capítulo «Problemas frecuentes».
