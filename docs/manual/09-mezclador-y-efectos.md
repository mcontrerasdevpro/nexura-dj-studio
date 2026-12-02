# Mezclador y efectos

## El mezclador

En la vista Mezcla está entre los dos decks. En la vista Biblioteca se abre con **MIXER**.

![El mezclador](img/mezclador.jpg){ancho=45%}

### Cada canal

| Control | Qué hace |
|---|---|
| **GAIN** | Volumen de entrada del canal. Iguala temas que suenan más fuerte o más flojo. |
| **HI**, **MID**, **LOW** | Ecualizador de 3 bandas: agudos, medios y graves. **Clic derecho** en uno = *kill* (lo quita del todo; otro clic derecho lo devuelve). |
| **FILTER** | Filtro: a un lado quita graves, al otro quita agudos; en el centro no hace nada. |
| **CUE** | Escucha previa en auriculares (PFL). |
| Fader | El volumen del canal en la mezcla, con su vúmetro. |

Con todos los mandos: **doble clic** los centra y <kbd>Mayús</kbd> + arrastrar (o + rueda) los mueve más fino.

### Ganancia y autoganancia

Con **⚙ Ajustes → Reproducción → Auto-gain al cargar** (activado de serie), la app ajusta la **GAIN** de cada tema al cargarlo según su volumen medido en el análisis. Así los temas salen más o menos igual de fuertes y solo tienes que retocar.

### El centro

- **MASTER**: el volumen general, con sus vúmetros y el indicador **CLIP** (si se enciende, baja el volumen). El master lleva un limitador para que no se sature.
- **CUE MIX**: en los auriculares, mezcla entre lo que preescuchas (CUE) y el master.
- **PHONES**: volumen de los auriculares.
- **SAMPLER**: volumen del sampler.
- **SPLIT**: auriculares divididos, **cue a la izquierda y master a la derecha**. Úsalo si solo tienes una salida estéreo (capítulo 13).

### El crossfader

El crossfader (**A … B**) pasa de un deck al otro. En **CURVA** eliges cómo responde:

- **Suave** (de serie): un fundido progresivo, sin bajón de volumen en el centro.
- **Larga**: un fundido lineal a lo largo de todo el recorrido; en el centro los dos temas suenan más bajos.
- **Rápida**: los dos temas suenan a tope en el centro y cada uno solo baja en su mitad final.
- **Corte**: corte seco en los extremos, para scratch.

Encima del crossfader, un aviso te dice cómo está saliendo la preescucha (por ejemplo «SIN SALIDA CUE: PFL no audible · activa SPLIT»).

## Efectos

Hay **2 unidades de efectos** (**FX 1** y **FX 2**), cada una con **3 efectos en cadena**. En la vista Mezcla están debajo de los decks (en pantallas de poca altura se pliegan: ábrelos con **☰**, arriba a la izquierda); en la vista Biblioteca, en la franja **FX**, que es más compacta.

![](img/efectos-1.jpg)
![Las dos unidades de efectos: FX 1 arriba y FX 2 abajo](img/efectos-2.jpg)

En cada unidad:

- **Destino**: **Deck 1**, **Deck 2** (3 y 4 con cuatro decks), **Master** o **Sampler**.
- Cada ranura: el **efecto**, su botón **ON** y el mando de **cantidad**. En pantallas de menos de 1920 píxeles de ancho, los tres efectos van en una segunda fila para que se lea siempre el nombre completo; si pasas el ratón por encima, también lo ves.
- **BEATS** con **−** y **+**: la duración de los efectos rítmicos, de 1/16 a 16 beats. Los efectos van **sincronizados al BPM**.
- **MIX**: cuánto efecto se mezcla con el sonido original.
- **Preset…**: combinaciones listas.

### Los efectos

| Tipo | Efectos |
|---|---|
| Eco y delay | Echo, Ping Pong, Echo Out, Tape Echo, Spiral, Reverse Echo |
| Reverb | Reverb, Epic Reverb, Reverb Drop |
| Modulación | Flanger, Phaser, Chorus, Tremolo, Auto Pan, Ring Mod, Flanger estéreo |
| Filtros | HPF, LPF, Comb, Auto Wah, Filtro combo |
| Distorsión | Bitcrush, Distortion, Overdrive, Lo-Fi |
| Ritmo y corte | Trans, Repeat, Gater, Sidechain, Shredder |
| Tono y velocidad | Braker, Pitch, Tape Stop |
| Ruido y subidas | Noise, Riser HPF, Noise Riser |

### El freno (Braker)

**Braker** frena el tema hasta pararlo, como al apagar el motor de un plato. El mando regula **cuánto tarda en pararse**: de **seco (0,2 s)** a la izquierda a **largo (10 s)** a la derecha. Debajo del mando ves el tiempo.

El arranque y el frenado del motor del plato (al dar play y pausa) se ajustan aparte en **⚙ Ajustes → Reproducción → Arranque del motor (ms)** y **Frenado del motor (ms)**.

### Presets

En **Preset…** tienes los de fábrica: «Subida al drop», «Corte con reverb», «Salida en eco», «Cinta», «Bombeo» y «Voz espacial». Para guardar los tuyos con **＋**, activa antes **⚙ Ajustes → Expansiones → Presets de FX**.

## Sampler

Pulsa **SAMPLER** en la barra superior para verlo. Tiene **32 ranuras** en 4 bancos (**Banco A** a **Banco D**) de 8.

![](img/sampler-1.jpg)
![El sampler (mitad izquierda arriba y mitad derecha abajo)](img/sampler-2.jpg)

- **Cargar una muestra**: arrastra un tema de la biblioteca o un archivo de audio a la ranura, o clic derecho → **Cargar muestra…**.
- Cada ranura tiene su modo: **Trigger** (suena entera), **Hold** (suena mientras mantienes) u **On/Off** (un clic arranca, otro para), **⟲** para repetir en bucle y su volumen.
- **CUE** escucha el sampler en auriculares y **STOP** para todas las muestras.
- El volumen general del sampler es el mando **SAMPLER** del mezclador.
- En el modo de pads **Sampler**, los pads del deck lanzan las muestras del banco actual.

## Stems

Los **stems** separan un tema en **voz, batería, bajo y melodía** con IA, en tu ordenador. Así puedes quitar la voz de un tema, dejar solo la batería o mezclar la acapella de uno con el instrumental de otro.

- Solo en la app de escritorio y con archivos de tu ordenador (no con vídeos de YouTube).
- La primera vez se instala el motor: unos **3 GB** y varios minutos. Con una tarjeta gráfica NVIDIA va mucho más rápido.

**Separar un tema**: pulsa **✨ SEPARAR** en el deck, o clic derecho en el tema → **🎚 Separar stems (IA)**. También puedes separar una crate entera (clic derecho en la crate). Mientras trabaja verás «⏳ SEPARANDO…».

**Usarlos**: en la fila **STEMS** del deck, **VOZ**, **BAT**, **BAJO** y **MEL** activan o silencian cada parte (<kbd>Mayús</kbd> + clic: solo esa). En el modo de pads **Stems** tienes además ACAPELLA, INSTRUMENTAL, SOLO BATERÍA y TODOS.

En **⚙ Ajustes → ✨ IA → Stems (IA)** eliges la carpeta, la **Calidad** (Normal o Alta, 4 veces más lenta), si se cargan solos al cargar el tema y si se separan en segundo plano.
