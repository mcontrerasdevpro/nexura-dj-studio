# Audio

Todo lo de la salida de sonido está en **⚙ Ajustes → Audio**. También llegas con un clic en la pastilla **🔊** de la barra superior.

## Salida y auriculares

En **Modo de salida** eliges cómo sale el sonido:

| Modo | Cuándo usarlo |
|---|---|
| **Automático** (de serie) | Con la interfaz de audio de una controladora de 4 canales, el master sale por 1/2 y los auriculares por 3/4. Con la tarjeta del ordenador o unos auriculares, solo el master en estéreo. |
| **4 canales (Master 1/2 · Cue 3/4)** | Una tarjeta o controladora con 4 salidas. |
| **Master y cue en dispositivos separados** | El master por un dispositivo y los auriculares por otro (elige el **Dispositivo de auriculares**). |
| **Solo master estéreo** | Una sola salida, sin preescucha. |
| **Mesa de mezclas externa (un deck por canal)** | Cada deck sale por su canal hacia una mesa de mezclas; la mezcla la haces en la mesa. |

Con **Dispositivo master** eliges la tarjeta o la controladora.

### Una sola salida: SPLIT

Si solo tienes una salida estéreo (un portátil sin interfaz DJ, por ejemplo), activa **SPLIT** en el mezclador (o <kbd>F6</kbd>): en los auriculares oyes **la preescucha (CUE) por la izquierda y el master por la derecha**. Es una escucha dividida, no una mezcla estéreo normal.

**Probar salida (tono 1 s)** hace sonar un tono para comprobar que todo funciona.

## Latencia

La latencia es el tiempo entre que tocas un control y lo oyes. En **Latencia** eliges:

- **Baja · para scratch y controladora**: lo más rápido que permite el equipo.
- **Equilibrada (recomendada)**: un poco de margen, sin que se note al pinchar.
- **Segura · equipos lentos o portátiles**: unos 45 ms, para que un equipo lento no corte el audio.

Debajo ves la **latencia real** medida en milisegundos. Sin música, el cambio se aplica al momento: el audio se vuelve a montar en un segundo y los temas siguen donde estaban, en pausa. Con música sonando **no se corta**: se aplica cuando la pares.

## Medidor de CPU

La pastilla **CPU %** de la barra superior muestra la **carga del audio**, en verde, ámbar o rojo. Al pasar el ratón ves:

- **Carga del audio (decks)**, ahora y la máxima.
- **Cortes de audio**: si ha habido alguno y cuándo.
- **Fluidez de la interfaz** (fps).
- **Latencia**: la elegida y la real.

Si el equipo va justo (carga por encima del 70 % o cortes), la app te avisa con el botón **Subir latencia a Segura**, **pausa el análisis en segundo plano** y **aligera las ondas** hasta que pase el pico.

## Rendimiento

En **⚙ Ajustes → Audio → Rendimiento**:

- **Modo rendimiento**: menos animaciones y forma de onda a 30 fps, para portátiles o equipos justos.
- **Aceleración por GPU**: **Automática** o **Desactivada**. Si la forma de onda se congela aunque la música siga, desactívala y pulsa **Reiniciar ahora**. Si la app detecta que la onda se ha congelado, te lo sugiere ella misma.

## Cambiar la salida en caliente

Puedes **cambiar la salida de audio con la música sonando**: cambia al momento y los decks siguen donde estaban. Si el dispositivo **se desconecta**, sigue sonando por el predeterminado de Windows y **vuelve a él** cuando lo conectas.

La app nunca abre dos salidas al mismo dispositivo, así que no oirás el sonido doble ni «con eco».

## Recuperar la sesión tras un cierre

La app guarda cada 2 segundos qué tienes en cada deck: el tema, por dónde va, el pitch, key lock, sync, loop y la mezcla (faders, crossfader, EQ y filtro).

Si se cierra de forma inesperada, al volver a abrirla te pregunta **«La última sesión se cerró de forma inesperada. ¿Recuperarla?»**:

- **Recuperar**: los temas vuelven a sus decks, **en su sitio y en pausa**. Nada empieza a sonar solo.
- **Descartar**: empiezas de cero.

Si algún tema ya no está, te lo dice y recupera el resto.
