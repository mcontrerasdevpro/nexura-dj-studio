# Cargar y reproducir

## Cargar un tema en un deck

Hay varias formas:

- **Arrastra** el tema de la lista al deck o a su forma de onda.
- **Doble clic** en el tema: se carga en un deck libre.
- <kbd>Mayús + ←</kbd> carga el tema seleccionado en el deck de la izquierda y <kbd>Mayús + →</kbd> en el de la derecha.
- Clic derecho en el tema → **Cargar en Deck 1** / **Cargar en Deck 2** (y 3 y 4 si tienes cuatro decks).
- Desde la controladora, con sus botones de carga.

Un deck vacío dice «Sin pista · Arrastra una pista desde la biblioteca».

![Un deck en la vista Mezcla](img/deck-mezcla.jpg){ancho=60%}

## El deck

- Arriba: número del deck, **título y artista**, **tonalidad** (en Camelot, por ejemplo 8A), **BPM** con dos decimales y el % de pitch.
- **ELAPSED** y **REMAIN**: tiempo transcurrido y restante.
- La **vista general** de todo el tema, con sus cues. Haz clic en ella para ir a ese punto.
- **CUE** y **▶︎❚❚** (play/pausa), **SYNC**, y la fila **MASTER · KEY LOCK · SLIP · VINYL · CENSOR · Q**.
- Los **8 pads** con sus modos, los **loops**, **JUMP**, **KEY**, **GRID** y el **pitch** con **BEND**.

### CUE y PLAY

- **▶︎❚❚** arranca y para. Con <kbd>Mayús</kbd> hace *stutter* (vuelve a arrancar desde el cue).
- **CUE**, como en un reproductor de CD:
  - Con la música sonando: vuelve al cue y para.
  - En pausa, fuera del cue: pone el cue aquí (con **Q**, en el golpe más cercano; con <kbd>Mayús</kbd> o <kbd>Alt</kbd>, justo donde está).
  - En pausa, sobre el cue: **mantenlo pulsado** para escuchar desde el cue; al soltarlo vuelve al cue y para.

Teclado: deck 1 <kbd>Z</kbd> (CUE) y <kbd>X</kbd> (play); deck 2 <kbd>N</kbd> y <kbd>M</kbd>.

## Aviso: el deck está sonando al aire

Si intentas cargar un tema en un deck que **está sonando al aire** (fader arriba y crossfader abierto hacia su lado), la app **no lo carga** y te avisa:

![Aviso al cargar sobre el deck que suena](img/aviso-al-aire.jpg){ancho=60%}

- Para cargar, **pausa el deck o baja su fader**.
- Si de verdad quieres cargar, pulsa **Cargar igualmente** o **repite la carga antes de 2 segundos** (también desde la controladora).

Con el fader bajado o el crossfader cerrado se carga sin preguntar. El Automix y el Autoplay cargan sin avisos.

En **⚙ Ajustes → Reproducción → Proteger el deck que suena al cargar** eliges **Bloquear y avisar (recomendado)**, **Solo avisar** o **Desactivado**.

## Al cargar: en pausa, en el primer cue

Los temas **no arrancan solos** al cargarlos: se quedan **en pausa en su primer cue** (el hot cue más temprano o el principio del tema). Si prefieres que empiecen a sonar, cambia **⚙ Ajustes → Reproducción → Al cargar un tema** a **Empieza a sonar**.

## Sincronizar al cargar

Con **Sincronizar al cargar** activado (de serie), si hay otro deck sonando, el tema que cargas se pone en **SYNC** (el botón se enciende) con el tempo del que suena. Al darle a play, **entra en fase**.

- Respeta el BPM que hayas fijado tú.
- Si el tempo no cabe en el rango del pitch, lo amplía (±16 % o ±50 %).

## Otros ajustes al cargar

En **⚙ Ajustes → Reproducción**:

- **Auto-gain al cargar**: iguala el volumen de los temas según el análisis (ajusta la GAIN del canal).
- **Key lock activado al cargar**.
- **Rango de pitch por defecto**: ±8 %, ±16 % o ±50 %.
- **Decks en pantalla**: **Automático (según la controladora)**, **2 decks** o **4 decks**. Con cuatro decks, los decks 1 y 3 comparten el lado izquierdo y 2 y 4 el derecho; con las pestañas del deck eliges cuál ves.

![Ajustes → Reproducción](img/ajustes-reproduccion.jpg){ancho=80%}
