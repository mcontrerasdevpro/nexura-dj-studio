# Novedades de Nexura DJ Studio

## 1.0.0-rc.17 · diciembre de 2026

### Mejoras
- **Punto de mezcla del Autoplay y del Automix**: la mezcla con sync empieza en tu cue de **Salida**, si no en el outro y, si no, antes de que el tema **deje de sonar de verdad** (ya no se pierde en fundidos largos ni en silencios finales). Nuevo ajuste **⚙ Ajustes → ✨ IA → Adelantar la mezcla** (0-16 compases) y la vista general de la onda marca dónde empezará la mezcla.

## 1.0.0-rc.16 · diciembre de 2026

### Arreglos
- **Importar mapeo de otro programa** (aviso de controladora nueva y **⚙ Ajustes → MIDI**): el diálogo indica los formatos compatibles (Mixxx, `.midi.xml`) y aclara que Nexura DJ Studio no está afiliado a ese programa; solo se lee el archivo que tú eliges.

## 1.0.0-rc.15 · diciembre de 2026

### Guarda el tracklist de tu sesión
- Nuevo botón **💾 Guardar tracklist** al abrir una sesión del **Historial**. También en **≡ → Guardar tracklist de la sesión actual…** y con clic derecho en la sesión.
- **Texto simple** (de serie): la fecha de la sesión y una línea por tema con la hora y «Artista – Título», **listo para pegar en redes**. O en **CSV** para una hoja de cálculo.
- El archivo lleva la fecha y la hora de la sesión (`Nexura-tracklist 2026-12-05 22-15.txt`) y nunca dice dónde guardas tu música.

### Arreglos
- **Barra de la biblioteca a cualquier ancho de ventana**: con la ventana a medio camino (por ejemplo unos 1.700 píxeles) el candado 🔒 se montaba encima de «Esta carpeta» y «Pedir set» quedaba medio tapado. Ahora, cuando no cabe todo, los botones que menos usas (Explorar, Archivos, Añadir, Analizar, Autoplay…) pasan al menú **≡**, y el buscador, «Todo · Esta carpeta», el candado y «Pedir set» siempre se ven enteros.
- **Vista Mezcla a 1366 × 768**: el reloj de la barra superior se salía de la pantalla y aparecía una barra de desplazamiento. Ahora, si no cabe, se oculta.

## 1.0.0-rc.14 · diciembre de 2026

### Manual de usuario
- Ya tienes el **manual de usuario en PDF**: ábrelo en **? → Manual de usuario (PDF)** o en **⚙ Ajustes → Acerca de**. Se actualiza con cada versión.

### Arreglos
- **Nombres de los efectos**: en pantallas de menos de 1920 píxeles de ancho (1280, 1366…) los selectores de FX 1 y FX 2 se quedaban sin sitio y no se veía el efecto. Ahora los tres efectos van en una segunda fila y se lee el nombre completo, en la vista Mezcla y en la Biblioteca. Al pasar el ratón también lo ves.
- **Zoom de la onda con + y −** de la fila principal en el teclado español (y en cualquier distribución). Siguen valiendo los del teclado numérico.
- **Grabaciones con la hora de tu ordenador**: el nombre del archivo lleva la fecha y la hora locales, y se ordenan solas por fecha (por ejemplo `Nexura-set 2026-12-02 18-30.mp3`). Antes salía en hora universal.
- **Licencias de terceros**: ya aparece el codificador MP3 (lamejs 1.2.1, LGPL).

## 1.0.0-rc.13 · diciembre de 2026

### «Desfase de la onda» ahora sí se nota, y se calibra de oído
- **Ajustes → Audio → «Desfase de la onda (ms)»** se aplica **al momento**, sonando o en pausa, en todas las ondas y en el cabezal. Antes el retraso solo se aplicaba con la pista en marcha y al pausar la onda daba un salto; y un valor fuera del rango se guardaba sin avisar.
- Ahora va de **−500 a +500 ms**, con botones **−10 / +10**. Si escribes un valor fuera del rango, se recorta y **te lo dice**.
- Regla rápida: si el golpe pasa por la línea **antes** de sonar, **súbelo (+)**; si pasa **después**, **bájalo (−)**.
- **«Calibrar de oído…»**: con un tema sonando, la onda **destella en cada beat** (más fuerte en el «1»). Pulsa −10 o +10 hasta que el destello y el bombo coincidan y dale a «Listo».
- Al poner un **cue** o un **loop** sonando, ahora va a **lo que estás oyendo** al pulsar, no a lo que la tarjeta aún no ha sacado por el altavoz.

### Buscar en toda tu música
- El buscador busca en **«Todo»**: **toda la biblioteca y tus carpetas favoritas (★)** del panel Archivos, con sus subcarpetas, estés en la carpeta que estés. Con **«Esta carpeta»** busca solo en la abierta, como antes.
- En los resultados, la columna **Origen** te dice de qué crate o carpeta viene cada tema.
- Con «Todo», al cambiar de carpeta la búsqueda se mantiene; con «Esta carpeta», el buscador se limpia.
- El buscador es **más grande y se lee mejor**.

### La onda, de lejos y de cerca
- **Zoom de lejos hasta 4 minutos** a la vista para preparar mezclas largas y ver los bajones enteros. Entre − y + ves cuánto tema cabe. La **rueda del ratón sobre la onda** hace zoom (el nudge sigue en la rueda del plato). Con el zoom enlazado, los dos decks se mueven a la vez.
- **Arrastrar la onda es como llevar el vinilo con la mano**: la pista se mueve **exactamente** lo que mueves el ratón (un píxel es lo que ese píxel representa con el zoom), **se oye** mientras arrastras, sonando y parado, y un clic sin arrastrar **no mueve nada**. Sonando, al soltar sigue desde ahí; parado, puedes **colocar el primer golpe a mano**.

### Onda clara: se ven los golpes
- Nuevo **estilo de onda «Clara (golpes marcados)»**, de serie: la mezcla en gris y **los golpes del bombo en blanco**, para ver el beat aunque el bajo y los instrumentos lo tapen (trance). De lejos, el blanco desaparece en los bajones sin bombo.
- En **Ajustes → Reproducción → «Estilo de la onda»** puedes volver a la **«Por bandas»** (bombo, bajo, medios y agudos) o a la **«Clásica»**.

### Colores de los cues
- **Ocho colores distintos**, ninguno repetido y **ninguno de los de la onda**: el cue 3 ya no es rojo (ahora amarillo). El mismo color en el pad y en la marca de la onda. Tus cues con el color de serie se pasan solos a la paleta nueva; los que pintaste tú, no se tocan.
- Fuera el **«Drop 1» / «Break 1»** que aparecía en la onda: eran etiquetas del análisis, no cues, y confundían. Los cues automáticos antiguos se rehacen con los nombres de ahora (1 Beat, 2 Subidón, 3 Principal, 4 Salida); los tuyos no se tocan.

### Loops y efectos
- La **sombra del loop** es ahora **blanca y semitransparente**, con el inicio y el final marcados: se ve en qué golpe empieza.
- Con **Q**, el loop empieza en el **golpe que estás oyendo** al pulsar (aunque pulses un pelín antes), no en el anterior.
- **Freno (Braker)**: el mando regula cuánto tarda en pararse, de **seco (0,2 s)** a **largo (10 s)**. Bajo el mando ves el tiempo.

### Temas ya puestos
- En todas las listas (también en las carpetas y en la búsqueda) ves si un tema **ya ha sonado en esta sesión** (✓ en verde) o **alguna vez** (✓ tenue, del historial).

### Grabar en MP3
- La grabación puede ir en **MP3 320 kbps** (de serie), **MP3 192 kbps** o **WAV**. El MP3 se codifica **en segundo plano**, sin cargar el audio mientras pinchas. Si algo fallara al guardarlo en MP3, se guarda en WAV: la grabación nunca se pierde.

### Más fluida
- Buscar con dos decks sonando ya no frena la interfaz: ordenar y filtrar listas grandes es más rápido.

## 1.0.0-rc.12 · noviembre de 2026

### Mezclar a compás con SYNC: el «1» con el «1»
- Con **SYNC**, al darle a **play**, al **pulsar SYNC** o al **saltar a un cue** sonando, el **primer tiempo del compás** del tema cae en el **primer tiempo del compás** del maestro. Antes solo se juntaba el beat más cercano y el «1» de un tema podía caer en el «2» o el «3» del otro: los cuatro golpes no cuadraban y había que corregir a mano.
- La app ahora **detecta el «1» de cada compás** al analizar: dónde vuelve el bombo tras un break, dónde cambia la parte y dónde cambia la nota del bajo. Los temas que ya tenías analizados se recalculan solos al cargarlos (tus grids hechos a mano no se tocan).
- Si prefieres lo de antes: **Ajustes → Reproducción → «Sync: alinear»** → «Solo el beat más cercano».
- Arreglado: si tocabas el plato o la rueda con el deck parado, o el bend del otro deck, justo antes de darle a play con SYNC, a veces se quedaba un **pequeño desfase** que nadie había pedido. Ya no.

### Cues automáticos como los pones tú
- El **1** va al **primer bombo de verdad**. Si el tema empieza sin beat (intro vocal o de melodía), el 1 va **donde entra el beat**, no al segundo 0. Y si hay una intro aparte, un parón y luego entra el tema, el 1 va donde entra el tema.
- Se numeran **en el orden en que suenan: 1, 2, 3, 4**, sin huecos. El nombre dice qué es (**Beat, Subidón, Principal, Salida**) y el número es **el de su pad**. Si no hay subidón antes del principal, el principal es el **2**, no el 3.
- En temas sin breaks claros (muchas melodías) pone **como mucho 3** y ninguno dudoso.
- Los cues automáticos de antes se rehacen solos al cargar el tema; **los tuyos, y los que hayas movido o renombrado, no se tocan**.

### Mover cues: agárralos por la marca o por su número
- Ahora es **mucho más fácil agarrar un cue** en la onda (en cualquier vista: la de arriba, la del deck y la general): por la **línea** o por la **etiqueta con su número**, también con el tema sonando. El cursor cambia y un aviso te dice «Arrastra para mover el cue».
- El número que ves en la onda es **el del pad** que lo dispara.

### En la onda se ve el bombo
- Los graves se pintan en dos colores: el **bombo** (el golpe) en **rojo anaranjado** y el **bajo** que suena entre bombos en **morado oscuro**. Con bajos gordos ya se ve dónde está el golpe.

### Lo que ves es lo que suena
- La onda y el cabezal se dibujan con el **retraso real de tu tarjeta de sonido** (y del key lock): lo que ves pasar por el cabezal es lo que está sonando. Si con tu tarjeta aún no cuadra, ajústalo en **Ajustes → Audio → «Desfase de la onda (ms)»**.

### Sin chasquidos al saltar
- Al saltar a un **cue** o un **hot cue**, con el **beat jump**, en la vuelta de un **loop** o de un **roll** y al soltar el **slip**, el salto se hace con un **fundido de 5 ms**: se acabó el «clic» como de arrastrar el vinilo.

### Con Q, el cue va al bombo aunque el grid esté movido
- Con **Q**, el cue busca el **golpe de bombo** a un cuarto de beat de la línea del grid y se pone **en el golpe**, no en la línea. Antes, con el grid desplazado más de 30 ms, se quedaba en la línea mala.
- Si el grid de un tema está **desplazado** respecto a los bombos en todo el tema, la app te avisa: **«El grid de este tema parece desplazado X ms · Corregir»**. Corregir mueve el grid entero al bombo, se puede **deshacer** y queda como grid tuyo.

## 1.0.0-rc.11 · noviembre de 2026

### Con SYNC, tu ajuste a oído se respeta
- Con **SYNC** el tempo sigue al maestro como siempre, pero si **cuadras a oído** con el **BEND**, el **jog**, la **rueda del ratón** sobre el plato o tocando el plato, **la fase que dejas se queda**: el sync ya no la devuelve a donde estaba. Así puedes cuadrar un tema con el grid desplazado sin pelearte con la app.
- Mientras tengas un ajuste tuyo, el botón **SYNC** se ve con un **borde discontinuo** y el medidor de fase muestra una **marca ámbar** en el sitio que has elegido (el punto sigue indicando la fase real; en verde si se mantiene tu ajuste).
- Tu ajuste se borra al **pulsar SYNC otra vez**, al **cargar otro tema** o con **Mayús + clic en SYNC** («Realinear fase»: vuelve a cuadrar con el maestro sin quitar el SYNC). También hay una acción para la controladora: **«Realinear fase»**.
- El **pitch fino ±0,01** con SYNC mueve el tempo de los dos decks a la vez (como el fader) y **ya no vuelve solo**.

### Cada carpeta recuerda por dónde ibas
- Al cambiar de carpeta, crate, smart crate, «Todas las pistas», historial o Prepare y volver, la lista vuelve **al mismo sitio**, con **el mismo orden** y **el mismo tema seleccionado**.
- Cada fuente tiene **su propio orden** de columnas (se guarda entre sesiones). Ordenar VOCALES por BPM ya no cambia el orden de MELODIAS.
- Si la lista se actualiza mientras la miras (subcarpetas que siguen llegando, el análisis que completa datos), **no salta**: el tema que tenías arriba sigue arriba.

### Cues editables: muévelos sin perder el nombre
- **Arrastra la marca de un cue** en la onda grande o en la general para moverlo. Con **Q** se pega al beat (o al golpe, como al ponerlo); con **Mayús**, se queda justo donde lo sueltas.
- **Clic derecho en el pad** de un cue: **Mover aquí** (a lo que suena), **◂ / ▸ 1 beat**, **Renombrar**, **Color**, **Borrar** y **Deshacer**.
- Un cue automático que muevas, renombres o cambies de color **pasa a ser tuyo**: conserva nombre y color y la app ya no lo recalcula.
- **Ctrl + Z** deshace el último cambio de un cue (también borrarlo). Nueva acción para la controladora: **«Cue N: mover a la posición actual»**.

### Cues automáticos como los pone un DJ: 4 cues numerados
- Ahora son **4**, siempre en los mismos pads: **1 Beat** (entra el bombo con el bajo; o el principio si el tema empieza con beat), **2 Subidón** (el primer subidón), **3 Principal** (el subidón fuerte, por donde se suele entrar) y **4 Salida** (el último subidón o donde el tema empieza a vaciarse).
- **Siempre en el primer beat del compás** y cuadrados a frase con el grid. **Nunca en los últimos 25 segundos.** Ya no hay «Inicio» ni «Outro» aparte.
- Si una parte no está clara, ese cue **no se pone**: mejor 3 bien puestos que 4 dudosos. En temas con un solo break, el Principal puede quedar más tarde de la mitad (es donde está el subidón).
- Los cues automáticos de la versión anterior se rehacen solos al cargar el tema. **Los tuyos, y los automáticos que hayas movido o renombrado, no se tocan nunca.**

## 1.0.0-rc.10 · noviembre de 2026

### Modo «sesión en directo»: la app no te interrumpe mientras pinchas
- En cuanto un deck suena al aire (o activas Automix, Autoplay o REC), se enciende **«● EN DIRECTO»** en la barra superior. Mientras dura, **no salen avisos de actualización, ni ventanas, ni análisis pesados** que no hayas pedido tú. Lo que no es urgente espera y te lo enseñamos al terminar (2 minutos sin nada al aire, o al apagar el botón).
- Los avisos importantes se ven **siempre**, en pequeño y sin tapar CUE ni PLAY: salida de audio perdida, cortes de audio, disco lleno al grabar o carga sobre el deck que suena.
- Puedes encenderlo o apagarlo a mano con el botón, y en **Ajustes → Reproducción → «Modo sesión en directo»** eliges **Automático** (de serie), **Siempre activado** o **Desactivado**.
- Durante la sesión **la app no descarga ni instala actualizaciones** (solo mira si hay una nueva).
- **Al cerrar la ventana con música sonando, te pregunta antes**: «Hay música sonando. ¿Cerrar Nexura DJ Studio?».

### Si la app se cierra de golpe, recuperas la sesión
- La app guarda cada 2 segundos qué tienes en cada deck: el tema, por dónde va, pitch, key lock, sync, loop y la mezcla (faders, crossfader, EQ y filtro).
- Si se cierra de forma inesperada (o la ventana se cuelga y se recarga sola), al volver te pregunta **«La última sesión se cerró de forma inesperada. ¿Recuperarla?»**. Con **Recuperar**, los temas vuelven a sus decks, **en su sitio y en pausa**: nada empieza a sonar solo. Si algún tema ya no está, te lo dice y recupera el resto.

### Latencia y medidor de carga
- Nuevo ajuste **Ajustes → Audio → «Latencia»**: **Baja** (scratch y controladora), **Equilibrada** (de serie) y **Segura** (equipos lentos o portátiles). Ves la latencia real en milisegundos. Sin música, el cambio se aplica al momento (el audio se monta de nuevo en un segundo y los temas siguen donde estaban, en pausa); con música sonando **no se corta**: se aplica al pararla.
- Nuevo medidor **«CPU %»** en la barra superior (verde, ámbar o rojo). Al pasar el ratón: carga del audio, cortes detectados, fluidez de la interfaz y latencia.
- Si el equipo va justo (carga del audio por encima del 70 % o cortes), te avisa con **«Subir latencia a Segura»**, **pausa el análisis en segundo plano** y **aligera las ondas** hasta que pase el pico.
- El informe de sugerencias incluye la latencia, la carga máxima y los cortes, para que podamos ayudarte mejor.

### Tonalidad (Key) más precisa
- Detector de tonalidad nuevo: corrige la **afinación** del tema (por ejemplo, temas a 432 Hz), ignora la percusión y el fondo, mira el tema entero por tramos y usa **perfiles aprendidos de música actual**. Con nuestra colección de prueba el acierto exacto sube de **~43 % a ~57 %**, y la mayoría de los fallos que quedan son tonalidades compatibles (quinta, relativa o paralela).
- Las tonalidades analizadas con la versión anterior se recalculan solas al cargar el tema o con «Analizar». **Las que hayas puesto tú a mano no se tocan nunca.**

## 1.0.0-rc.9 · noviembre de 2026

### Directo seguro: no se corta el tema que suena
- Si intentas cargar un tema en un deck que **está sonando al aire** (fader arriba y crossfader abierto en su lado), la app **no lo carga** y te avisa: «El deck 1 está sonando al aire. Para cargar, pausa el deck o baja su fader». Si de verdad quieres, pulsa **«Cargar igualmente»** o **repite la carga antes de 2 segundos** (también desde la controladora).
- Vale para todas las formas de cargar: arrastrar, doble clic, Enter, menús, controladora y sugerencias. El **Automix** y el **Autoplay** cargan como siempre, sin avisos.
- Con el fader bajado o el crossfader cerrado se carga sin preguntar. En **Ajustes → Reproducción → «Proteger el deck que suena al cargar»** eliges: **Bloquear y avisar** (de serie), **Solo avisar** o **Desactivado**.

### Al cargar: en pausa y en SYNC
- Los temas **ya no arrancan solos** al cargarlos: se quedan **en pausa en su primer cue** (el hot cue más temprano o el principio). Antes, si el deck seguía sonando con el fader bajado, el tema nuevo entraba sonando. Si lo prefieres así, **Ajustes → Reproducción → «Al cargar un tema» → Empieza a sonar**.
- **Sincronizar al cargar** (activado de serie): si hay otro deck sonando, el tema cargado se pone en **SYNC** (el botón se enciende) con su tempo y, al darle a play, **entra en fase**. Respeta el BPM que hayas fijado tú y, si el tempo no cabe en el rango del pitch, lo amplía (±16 % o ±50 %).

### Editar el grid a mano, al milisegundo
- Nuevo botón **«✎ EDITAR»** en la fila GRID (en la vista Biblioteca, **«✎ GRID»** junto al BPM; también con **clic derecho en la onda**). En modo edición la onda muestra la rejilla destacada, con los compases numerados, y **puedes arrastrar la rejilla con el ratón** hasta que las líneas caigan en el bombo (con Mayús, más fino).
- **◂ ▸** mueven el grid **1 ms** (con Mayús, **10 ms**; con Ctrl, **medio beat**). **1 AQUÍ** pone el beat 1 del compás donde está el cabezal. **BPM ±0,01 y ±0,1**, **TAP**, **↶ deshacer** y **ANÁLISIS** (volver al grid que calculó la app).
- Lo que edites queda como tuyo: la app **no lo vuelve a calcular nunca sola**.

### Cues justo en el golpe, con Q
- Con **Q (cuantización)** activa, el cue ya no se pega a ciegas a la línea del grid: si hay **un golpe a menos de 30 ms de la línea, va al ataque real del golpe**; si no, a la línea. Así, aunque el grid esté unos milisegundos desplazado, el cue cae en el bombo del subidón.
- **Mayús o Alt** al poner el cue (en un pad vacío o en CUE): justo donde está, **sin cuantizar**. En la controladora, la acción **«Cues sin cuantizar»** (mantener) hace lo mismo.

### Botones BEND como en los reproductores de CD
- Botones **BEND − / +** grandes junto al pitch (en la vista Biblioteca, al lado de CUE · PLAY · SYNC). **Mientras los mantienes**, el tema frena o acelera, suave al principio (±1 %) y más si sigues (hasta ±4 % en 1,5 s); **al soltar vuelve a su tempo**. Funcionan con el ratón y con el dedo en pantallas táctiles, con las teclas A/S y K/L y desde la controladora (**Pitch bend − / +**). La rueda del ratón sobre el plato y el jog hacen un empujón suave con la música sonando.

### Salida de audio sin silencios ni ecos
- **Cambiar la salida de audio con la música sonando** ya no deja todo en silencio hasta reiniciar: cambia al momento y los decks siguen donde estaban. Si el dispositivo **se desconecta**, sigue sonando por el predeterminado y **vuelve a él** cuando lo conectas.
- Arreglado: con la salida en **«Automático»**, en algunos equipos **todo sonaba como con reverb**. La misma señal salía dos veces: por los canales 3/4 de una tarjeta o unos auriculares con **sonido envolvente** (que la procesan como una sala) o por una segunda salida de auriculares abierta en el mismo dispositivo. Ahora «Automático» solo usa 4 canales con la interfaz de una controladora, y **nunca abre dos salidas al mismo dispositivo**.

### Cues automáticos donde cambia el tema
- Los cues automáticos (Inicio, Entrada, Drop, Break y Outro) ahora salen de lo que suena en cada compás: **Entrada** = el primer bombo de verdad; **Break** = cuando caen la energía y los bajos; **Drop** = cuando vuelven el bombo y los bajos tras el break; **Outro** = cuando la mezcla empieza a vaciarse. Cuadrados a frase. Si una parte no está clara, **no se pone**: mejor 3 buenos que 5 malos.
- Medido con 10 temas de house, trance y makina: de **21 cues bien y 11 mal** a **29 bien y 6 mal**. Se recalculan solos al cargar cada tema; **tus cues no se tocan nunca**.

### Más cosas
- La app **arranca en la vista Biblioteca** (la que más pistas enseña). Si eliges la vista Mezcla, la recuerda.
- Las pestañas de los modos de pad se leen enteras («Cue Loop», «Saved Loop», «Beat Jump», «Pitch Play»); si no caben, se abrevian y el nombre completo sale al pasar el ratón.

## 1.0.0-rc.8 · noviembre de 2026

### Cuadrar dos temas: el grid y el SYNC, al milisegundo
- Arreglado: con muchos temas **el beat se iba** aunque el SYNC estuviera puesto. La culpa era de la **rejilla (beatgrid)**: el BPM se redondeaba (a 0,01 o al entero más cercano), el primer beat caía unos milisegundos tarde o en el contratiempo y, en temas de tempo constante, se colaban marcas de BPM variable con saltos. En un tema de 6 minutos eso son decenas o cientos de milisegundos: los dos bombos acaban sonando como un galope.
- Ahora el análisis escucha **los golpes de bombo de todo el tema**: ajusta el **BPM con 4 decimales** (por ejemplo 131,9971 o 142,4891) y pone el **primer beat justo en el ataque del bombo**. Si el tema es de tempo constante (casi toda la música electrónica), **la rejilla es constante**, sin saltos.
- Medido con **14 temas reales** de house, trance, makina, remember y bases: la rejilla se separaba del bombo **hasta 229 ms**; ahora, **como mucho 8 ms** del principio al final del tema (casi siempre 1-4 ms). Con dos temas a distinto BPM y **SYNC durante 3 minutos**, los bombos se separaban **hasta 189 ms**; ahora **menos de 7 ms**, también con **KEY LOCK**.
- Tus pistas ya analizadas **se vuelven a analizar solas** al cargarlas en un deck (o con **Analizar**) para tener la rejilla nueva. Si corregiste tú el BPM o el grid, se respeta.

### Cuadrar a mano, como en cabina
- **BPM con dos decimales** en el deck, en la forma de onda y en la biblioteca (127.97 no es 128.00).
- **Pitch fino**: botones **−.01** y **+.01** debajo del pitch, ±0,01 BPM por pulsación. También se pueden asignar a la controladora (**Pitch fino −0,01 BPM / +0,01 BPM**).
- **Pitch bend progresivo** (botones − y + del pitch, teclado y controladora): empieza suave (±1 %) para retoques de unos milisegundos y, si lo mantienes, sube hasta ±4 % en 1,5 s (con Mayús, hasta ±12 %).
- **Comparación de fase en la forma de onda**: los beats del otro deck salen como **triángulos de su color** arriba y abajo de la onda. Si caen sobre las líneas del grid, los bombos coinciden; si van por delante o por detrás, ves hacia dónde empujar. El zoom va en segundos reales: con dos temas a distinto pitch, los beats quedan a la misma distancia en pantalla.

### Las carpetas, en árbol
- El panel **Archivos** es ahora un **árbol de carpetas en la barra lateral**, como en otros programas DJ: en **CARPETAS** despliega **«Carpetas del equipo»** y verás **Música, Documentos, Escritorio, Descargas y tus unidades**. Cada carpeta se despliega con **▸** (o con las flechas ← →) y sus subcarpetas salen debajo.
- **Al pulsar una carpeta, su música sale en la lista de la derecha, también la de sus subcarpetas**: si tienes una carpeta con tus estilos (House, Trance, Makina…), al pulsarla lo ves todo. La columna **«Carpeta»** te dice en qué subcarpeta está cada tema. Con **«Incluir subcarpetas»** (activado) eliges si quieres verlas; se buscan hasta 5.000 archivos y 6 niveles, y ves cómo avanza la búsqueda.
- **Carpetas favoritas**: clic derecho en una carpeta → **«Añadir a favoritos»**. Salen arriba del árbol con **★** (por ejemplo, tu carpeta «Para sesión»).
- La app **recuerda la última carpeta** y las que tenías desplegadas. Lo de siempre sigue igual: arrastrar a un deck o a una crate, **«Añadir esta carpeta a la biblioteca»** y los temas que aún no están en tu biblioteca, más apagados y con ◌.
- Adiós a las columnas de carpetas encima de la lista y al aviso que se montaba sobre ellas: si una carpeta no tiene música, te lo dice dentro de la lista.

### Botón de pantalla completa
- Nuevo botón **⛶** arriba a la derecha, junto a los ajustes: pone la app en **pantalla completa** (lo mismo que **F11**). En pantalla completa el icono cambia y te dice cómo salir: con el botón, **F11** o **Esc**.

## 1.0.0-rc.7 · noviembre de 2026

### Las sugerencias vuelven a llegar
- Arreglado: **«Enviar informe o sugerencia»** fallaba siempre con «No se ha podido enviar directamente». La versión publicada se había quedado sin la dirección del servicio de sugerencias. Ahora tus mensajes vuelven a llegar al momento y verás **«Enviado»**.
- Si alguna vez no se puede enviar, la app te dice el motivo de verdad (sin conexión, el servicio no responde…) y te abre el correo con el informe listo para adjuntar.

### Actualizaciones automáticas en las versiones de prueba
- Arreglado: si tenías instalada una versión de prueba (rc), la app no veía las versiones nuevas y decía que no había ninguna publicada: había que bajarlas a mano de GitHub. Ahora **te avisa de la siguiente versión de prueba** como de cualquier actualización.
- En **Ajustes → General**, **«Recibir versiones de prueba»** sale activado y fijo mientras tengas una versión de prueba, con una nota que lo explica. Si no hay nada nuevo, **«Buscar ahora»** te dice **«Tienes la última versión»**.

### Arranque más rápido
- La app ya no se queda esperando a que Windows elija la tarjeta de sonido: si tarda, empieza con la salida que ya tiene y cambia a la tuya en cuanto está lista, sin cortar nada. La salida de auriculares (cue) tampoco hace esperar al arranque.

### Sugerencias de IA por género y BPM
- **«Siguiente pista (IA)»** ya no te propone un tema de pop cuando estás pinchando house. Ahora manda el **género** (mismo género o de su familia: house, deep house y tech house; techno y tech house; pop y dance pop…) y el **BPM**: solo salen pistas que puedes mezclar de verdad, a **±6 %** de tu tempo (o al doble o la mitad).
- La **tonalidad** y la **energía** siguen contando, pero detrás del género y del BPM. Las pistas sin analizar no se sugieren o van al final.
- Junto a cada sugerencia ves **por qué** se sugiere, por ejemplo **«mismo género · 126 BPM · 8A→9A»**.
- Va rápido con bibliotecas grandes (probado con 28.000 pistas): sugerir no frena la app.

### Perfil para la THE NEXT BEAT
- La controladora **THE NEXT BEAT** se reconoce y se configura sola al conectarla: play, cue, sync, platos, pitch, faders, ecualizador, filtros, pads, loops, navegador y crossfader. Es un **perfil aportado por la comunidad**: lo configuró un usuario con el asistente y nos lo envió. ¡Gracias!

## 1.0.0-rc.6 · noviembre de 2026

### Vista Biblioteca: más pistas a la vista
- Nuevo botón **▤ BIBLIOTECA** en la barra superior (o la tecla **F10**): los decks se vuelven compactos arriba, con la **forma de onda grande en el centro**, y la biblioteca ocupa el resto de la pantalla. En una pantalla de 1920 × 1080 pasas de ver **8 pistas a ver 30**.
- Cada deck compacto lleva lo que usas en cabina: título en una línea, tonalidad y BPM, plato pequeño con el **tiempo transcurrido y el restante**, los **8 pads** con sus modos, **loops rápidos de 1/8 a 16**, CUE, PLAY, SYNC, pitch y un **vúmetro** del canal.
- **Cambiar de vista no corta nada**: los decks siguen sonando y todo queda como estaba. La app recuerda la vista que usabas.
- El **mezclador** se oculta (lo llevas en la controladora) y aparece cuando lo necesitas con el botón **MIXER**. El sonido no cambia: solo se esconde en pantalla.
- **Franjas plegables** entre los decks y la biblioteca: **grabación** (botón REC: grabar o parar, nombre de la mezcla, dónde se guarda, nivel y tiempo grabado), **efectos** (botón FX: las dos unidades con sus tres efectos, canal y beats) y **sampler**. Se cierran con su **▲** y se recuerda cuáles tenías abiertas.
- Accesos rápidos encima de la tabla: **Todas, Prepare, Historial, Explorar y Añadir**. **Explorar** filtra la vista abierta por **género → BPM → artista** con un clic en cada columna.

### Biblioteca compacta
- Nuevo ajuste **«Densidad de la biblioteca»** en **Ajustes → Biblioteca**: **Normal** (la de siempre), **Compacta** (filas finas de 23 px y letra de 13 px) o **Automática**, que usa la Compacta en la vista Biblioteca y la Normal en la vista Mezcla.
- Con la densidad Compacta, el **árbol de crates también se aprieta**: filas finas, iconos pequeños y subcrates sangrados, para ver muchas más crates sin hacer scroll.

### Funciona con más controladoras
- **Se reconocen y se configuran solas** nuevas controladoras, además de la Denon DJ MC4000: **Pioneer DJ DDJ-400, DDJ-FLX4 y DDJ-SB3**, **Hercules DJControl Inpulse 200, 300 y 500** y **Reloop Mixtour y Mixon 4**. Los perfiles están hechos con la documentación MIDI oficial de cada fabricante e incluyen LEDs y vúmetros donde el fabricante los documenta.
- Al conectar una controladora, la app te dice **«Controladora X detectada: perfil cargado»**. Si es un modelo sin perfil, te ofrece **configurarla con el asistente**, **importar un mapeo de Mixxx** (con un enlace a su lista oficial de controladoras) o **«Ahora no»**, y no vuelve a insistir con esa controladora.
- En **Ajustes → MIDI** ves cada controladora conectada con el perfil que usa (incluido, asistente, importado o ninguno), puedes cambiarlo o reconfigurarla, y tienes la lista de modelos con perfil incluido.
- El **informe de errores** indica qué controladora tienes conectada y con qué tipo de perfil, y el formulario de sugerencias tiene un campo opcional **«¿Qué controladora usas?»**.

### Arranque sin esperar a la controladora
- Arreglado: a veces, con cualquier controladora conectada, la app arrancaba pero **la forma de onda, los relojes y los vúmetros se quedaban quietos** aunque la música sonara, y el teclado no respondía. Pasaba cuando Windows tardaba en contestar por la controladora y la app se quedaba esperándolo.
- Ahora la app **arranca siempre sin esperar a la controladora**. Si no responde en 5 segundos, verás un aviso discreto, **«La controladora no responde; reconéctala o pulsa Reintentar»**, con su botón **Reintentar**. La app lo sigue intentando sola y, en cuanto responde, la controladora funciona.

### Panel Archivos
- Nuevo acceso **Archivos** junto a Todas, Prepare, Historial y Explorar (y en el árbol de la biblioteca, también en la vista Mezcla): navega por **Música, Documentos y todas las unidades** del equipo (con su nombre) en columnas. Al pulsar una carpeta se abre la siguiente columna y **su música sale en la lista**.
- Las canciones que ya tienes en la biblioteca salen con sus datos; las demás, **más apagadas** y con el título, el artista, el BPM y la duración de sus etiquetas.
- **Arrástralas a un deck** para pincharlas **sin añadirlas** a la biblioteca, o **a una crate o a Prepare** para añadirlas. Con **«Añadir esta carpeta a la biblioteca»** importas la carpeta entera, como con «Añadir música».
- La app **recuerda la última carpeta** que abriste. No muestra las carpetas del sistema ni las ocultas.

### Buscar solo donde quieres
- Junto al buscador, un **icono con casillas** para elegir en qué buscar: **título, artista, álbum, género, comentario, BPM, tonalidad y año**. Por defecto, en todos. Si desmarcas alguno, el icono se marca para que lo sepas. Se recuerda.

### Elige dónde se guardan tus grabaciones
- Botón **«Cambiar…»** en la franja de grabación y en **Ajustes → Audio → Grabación**. Si esa carpeta deja de existir (por ejemplo, un disco desconectado), la grabación **no se pierde**: se guarda en la de siempre (Música › Nexura DJ Studio › Grabaciones) y te avisa.

## 1.0.0-rc.5 · noviembre de 2026

### Ves más de lo que viene
- La línea blanca que marca lo que suena ya no tiene que estar en el centro de la forma de onda: ahora, de serie, está **a la izquierda**, así que ves el triple de lo que viene que de lo que ya ha pasado.
- Elígelo en **Ajustes → Reproducción → «Posición del cabezal»**: **Izquierda (25 %)**, **Un tercio (33 %)** o **Centro (50 %)**, como antes. Se aplica al momento en todos los decks y se recuerda.
- Los cues, loops, el beatgrid y las marcas siguen exactamente en su sitio respecto a lo que oyes.

### Plato y forma de onda más suaves
- **Un clic ya no mueve la pista.** Antes, con VINYL, pulsar el plato o la onda mientras sonaba la frenaba todo el rato que mantenías el botón, y la mezcla se descolocaba. Ahora hay que arrastrar al menos 3 píxeles para que haga algo.
- Se acabaron los saltos de dos beats al tocar el plato cerca del centro: ahora cuenta lo que mueves el ratón, no el ángulo, y el movimiento es proporcional y sin tirones.
- **Rueda del ratón sobre el plato**: parado, cada paso mueve 1/16 de beat (búsqueda fina); sonando, adelanta o atrasa unos 15 ms, suave, sin cambio de tono brusco.
- Nuevo ajuste **«Sensibilidad del plato y de la onda»** (Baja, Normal o Alta) en Ajustes → Reproducción. El scratch con intención en modo VINYL suena igual que siempre, y el jog de la controladora no cambia.

### Cues automáticos con sentido
- Ahora la IA pone **como mucho 5 cues por tema**, siempre en los mismos pads: **1 Inicio** (el primer golpe, aunque haya silencio delante), **2 Entrada** (cuando acaba la intro), **3 Drop** (la subida principal), **4 Break** (la bajada principal) y **5 Outro** (donde empieza la salida).
- Todos caen **cuadrados a la frase** (cada 8 compases, o 4 si el tema va así) y con al menos 16 compases entre uno y otro. Si una parte no está clara, no se pone: mejor 3 cues buenos que 5 sin sentido.
- **Tus cues no se tocan nunca.** Los automáticos que ya tenías se recalculan al cargar la pista o con clic derecho → «✨ Cues automáticos (IA)».

### Fluida también en equipos con procesador antiguo
- **La forma de onda ya no se queda parada mientras analizas.** Analizar tus pistas se hace ahora en segundo plano, en otro núcleo del procesador: la música, la onda y los platos siguen fluidos aunque estés analizando cientos de temas mientras pinchas. En un equipo lento, antes la onda se paraba hasta 2 segundos cada pocas pistas.
- **Con bibliotecas grandes (miles de pistas) ya no hay tirones al guardar.** La biblioteca se guarda agrupando los cambios y en los momentos de calma, sin parar la onda. Al cerrar la app se guarda todo lo pendiente: no se pierde nada.
- **El «Modo rendimiento» va de verdad a 30 fps regulares.** Antes, en un equipo justo, se quedaba en unos 20 fps a tirones y se veía peor que sin él.
- Cargar una pista larga en un deck mientras suena el otro ya no da un tirón a la onda.
- Nuevo ajuste **«Aceleración por GPU»** en **Ajustes → Audio → Rendimiento**: **Automática** (la de siempre) o **Desactivada**. Con algunas tarjetas gráficas y controladores la forma de onda puede quedarse congelada aunque la música siga; si te pasa, desactívala y pulsa **«Reiniciar ahora»**. Si la app detecta que la onda se ha congelado con la música sonando, te lo sugiere ella misma.
- El **informe de errores** puede llevar ahora un **diagnóstico de rendimiento** (procesador, memoria, tarjeta gráfica, número de pistas y lo fluida que ha ido la onda en los últimos minutos), sin tus canciones ni tus carpetas, para que podamos ayudarte si tu equipo va justo.

## 1.0.0-rc.4 · noviembre de 2026

### Limpiar biblioteca
- Nueva herramienta para poner orden en tu música con un botón: **🧹 Limpiar** en «Todas las pistas» (también en el menú **≡** de la biblioteca y en **? → Herramientas**). Revisa toda la biblioteca o solo la crate abierta, en segundo plano y sin cortar la música: si suena algo, va más despacio. La segunda vez es casi instantánea.
- **Duplicados**: encuentra los archivos repetidos (también si tienen otras etiquetas) y la misma canción en otra calidad, y te propone cuál conservar: la de mejor calidad, luego la que tiene más datos en Nexura y luego la que está mejor ordenada. Al resolver, los cues, crates, valoración, reproducciones e historial pasan a la que conservas, y las otras copias van a la **Papelera de Windows** (nunca se borran del todo). Las remezclas, versiones extendidas y directos se enseñan aparte y no se tocan.
- **Etiquetas**: detecta pistas sin artista o título, «Pista 01», basura de vídeos («(Official Video)», «VEVO», «[HD]»), guiones bajos, MAYÚSCULAS, etiquetas que no coinciden con el nombre del archivo y pistas sin año, género o carátula. Te propone el arreglo y te dice de dónde sale y cuánto nos fiamos; si quieres, lo busca en **internet** (bases de datos libres de música, con carátula). Se guarda también en el archivo en MP3 y FLAC, sin tocar el sonido.
- **Calidad**: te avisa de archivos de poca calidad, formatos que conviene convertir, dañados, perdidos (con enlace a «Relocalizar») y duraciones raras, y crea una crate con ellos para revisarlos después.
- **Historial de cambios**: todo se puede deshacer, incluso días después: vuelven las pistas con sus datos, los archivos salen de la Papelera y las etiquetas originales regresan a los archivos. Antes de cada cambio se hace una copia de seguridad de la biblioteca.

### Menos azul: nuevo tema «Grafito»
- La interfaz ya no es toda azul marino. El tema nuevo, **Grafito**, es un gris oscuro neutro, como el de los programas DJ profesionales, y el color solo aparece donde dice algo: el **Deck 1 en azul** y el **Deck 2 en rojo** (su número, el borde de arriba, la forma de onda, su canal del mezclador y el play cuando suena), la **selección en ámbar**, el **verde** para lo que suena o está bien, el **rojo** para grabar y los avisos, y el **morado** para los efectos y la IA.
- Los botones, pestañas, knobs, menús, cabeceras de la tabla y diálogos pasan a gris. Un botón encendido (EN DECK, SUPERIOR, LAPTOP, el modo de los pads…) se ve en gris claro.
- Elige tu tema en **Ajustes → General → Apariencia**: **Grafito** (recomendado, el de serie), **Carbón** (aún más oscuro y sobrio) o **Azul noche (clásico)**, la paleta azul de siempre para quien la prefiera. Se aplica al momento y se recuerda.
- Los colores de los hot cues y del sampler ya no incluyen azul, para no confundirlos con el Deck 1 (los cues que ya tenías conservan su color).
- Textos más legibles: todos los textos de Grafito y Carbón tienen buen contraste sobre su fondo.

### SYNC fiable
- **SYNC** iguala el BPM y alinea los beats al pulsarlo, y los mantiene alineados todo el tiempo: en 5 minutos de mezcla la diferencia ya no pasa de un par de milésimas (antes podía irse a 40-80 ms tras tocar el plato o con el otro deck parado).
- Nuevo botón **MASTER** en cada deck para elegir el deck maestro; por defecto lo es el primero que suena. Si cambias el tempo del maestro, los decks con SYNC lo siguen.
- **Medidor de fase** junto al BPM: punto verde en el centro cuando los beats van a la par; a un lado, si van por delante o por detrás.
- Mover el pitch de un deck con SYNC cambia el tempo de los dos a la vez, sin desfasarlos.
- Funciona con beatgrids de tempo variable, con BPM muy distintos (×2 / ½), con un deck parado y al cargar otra pista con SYNC activo.
- Con **KEY LOCK** (también en Automix y Autoplay) los golpes se oyen mucho más juntos: antes se separaban hasta 55 ms; ahora, unos 10 como mucho.
- En los vídeos de YouTube SYNC no se activa y se explica por qué (su reproductor no permite ajustar el tempo con precisión).

### Zoom de la forma de onda en los dos decks a la vez
- Los botones **+ / −**, la rueda del ratón y las teclas **+ / −** cambian el zoom de todos los decks a la vez, arriba y en el deck.
- Si lo prefieres por separado: Ajustes → Reproducción → «Zoom de la forma de onda» → «Independiente por deck». Se recuerda al cerrar.

### Más ligero
- La interfaz usa unas tres veces menos CPU con dos decks sonando y la tarjeta gráfica trabaja cinco veces menos: se dibuja como mucho a 60 fps aunque tu pantalla sea de 144 o 240 Hz, la forma de onda se pinta por trozos ya preparados y solo se redibuja lo que cambia.
- Los efectos apagados ya no gastan CPU, y los decks vacíos tampoco.
- Nuevo **Modo rendimiento** (Ajustes → Audio): menos animaciones, sin brillos y forma de onda a 30 fps, para portátiles o equipos justos. En el mismo sitio verás si la aceleración por GPU está activa. Funciona con los tres temas.

## 1.0.0-rc.3 · noviembre de 2026

### Y además
- El aviso de nueva versión ya no pasa desapercibido: al abrir Nexura aparece una ventana ámbar abajo a la izquierda con la versión nueva y lo más destacado de sus novedades, y los botones **Descargar ahora** y **Más tarde** (late unos segundos al aparecer y luego se queda fija). Si eliges «Más tarde», no vuelve a salir hasta el siguiente arranque, y el botón **⬆ Actualizar** de la barra superior, junto a «?», sigue ahí. La descarga y el «listo para instalar» (en verde) se ven en la misma ventana.

## 1.0.0-rc.2 · noviembre de 2026

### Buscar en YouTube sin configurar nada (muy pronto)
- Nexura ya está preparada para buscar vídeos de YouTube sin crear ninguna clave, a través de un servicio gratuito de NexuraIA con **30 búsquedas al día**. Lo activaremos en una próxima actualización; mientras tanto, la búsqueda funciona con tu propia clave.
- Solo se envía lo que buscas y un identificador anónimo de esta instalación (para contar las búsquedas del día). Nada de tu música ni de tus datos.
- Si llegas al límite, te lo decimos claro: al día siguiente se renueva, o puedes poner tu propia clave.
- Si tienes tu propia clave de YouTube (o tu cuenta de Google conectada), se sigue usando la tuya, como siempre.

### Tus claves, más protegidas
- En Ajustes → YouTube la clave ya no se ve entera: aparece como «AIza••••••••». Con el botón 👁 la ves unos segundos.
- Lo mismo con el «Client secret» de la cuenta de Google.
- Nuevo botón **Comprobar clave**: te dice si la clave funciona o qué le pasa (no es válida, se ha gastado la cuota del día o falta activar la API de YouTube).

### Vídeos de YouTube con tiempo y barra de progreso
- Los vídeos de YouTube muestran el tiempo transcurrido y el que queda, igual que tus pistas.
- En lugar de la forma de onda aparece una barra de progreso con tus hot cues: haz clic en ella para saltar a ese punto.
- Aviso de los últimos 30 segundos y fundidos del Autoplay en el momento justo también con vídeos.

### Y además
- Esta ventana: cuando Nexura se actualice, te lo contará al abrirla. También la tienes en el menú «?» → Novedades.
- Textos legales completos con los datos del responsable, y la política de privacidad explica la búsqueda de YouTube.

## 1.0.0-rc.1 · noviembre de 2026

- Actualizaciones automáticas: aviso discreto en la barra de estado, descarga y «Reiniciar para actualizar» (con música sonando, se instala al cerrar).
- Copias de seguridad diarias de la biblioteca y recuperación si se daña.
- Enviar informes de errores y sugerencias desde la app, con vista previa de lo que se envía.
- Estadísticas anónimas de uso opcionales, bienvenida en 4 pasos, menú de ayuda «?» y textos legales.
