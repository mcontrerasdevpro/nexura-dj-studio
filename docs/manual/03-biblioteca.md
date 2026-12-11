# Biblioteca

La biblioteca es tu maleta de discos. A la izquierda tienes el **árbol** (crates, carpetas, listas) y a la derecha la **lista de temas** de lo que hayas abierto.

![El árbol de la biblioteca](img/biblioteca-barra-lateral.jpg){ancho=38%}

## El árbol

- **BIBLIOTECA**
  - **Todas las pistas**: toda tu música.
  - **Siguiente pista (IA)**: los temas que mejor mezclan con el que suena (capítulo 10).
  - **Prepare**: tu lista de preparación para la sesión. Arrastra temas aquí. El Automix la usa primero.
  - **Historial**: tus sesiones anteriores, con fecha y hora. Puedes guardar el **tracklist** de cada una (lo ves más abajo).
- **CARPETAS** (en la app de escritorio): las carpetas de tu ordenador (lo ves más abajo).
- **CRATES**: tus cajas de discos, con subcrates.
- **SMART CRATES**: crates que se llenan solas según unas reglas.
- **LISTAS ONLINE**: listas de YouTube y de Spotify.

Arriba del árbol hay un buscador para encontrar crates, listas y carpetas por su nombre.

Encima de la lista tienes accesos rápidos: **Todas**, **Prepare**, **Historial**, **Explorar**, **Archivos** y **Añadir**. **Explorar** filtra lo que tienes abierto por **género → BPM → artista**, con un clic en cada columna.

La barra de encima de la lista se adapta al ancho de la ventana. Cuando no cabe todo, los botones que menos se usan (**Explorar**, **Archivos**, **Añadir**, **Analizar**, **Autoplay**…) pasan al menú **≡** del final de la barra, y los accesos rápidos se quedan solo con su icono. El buscador, **Todo · Esta carpeta**, el candado 🔒 y **✨ Pedir set** siempre están a la vista.

## Historial y tracklist

Cada vez que pinchas, la app apunta qué temas sonaron y a qué hora. En **Historial** tienes tus sesiones, con su fecha y hora: abre una para ver sus temas en orden.

Para **guardar el tracklist** de una sesión:

- Abre la sesión en **Historial** y pulsa **💾 Guardar tracklist** en la barra de la lista.
- O, desde cualquier vista, **≡ → Guardar tracklist de la sesión actual…** (si en esta sesión aún no ha sonado nada, guarda la última).
- O clic derecho en la sesión del árbol → **Guardar tracklist…**.

Eliges el formato:

- **Texto simple (.txt)**, el de serie: arriba la fecha de la sesión y luego una línea por tema con la hora a la que sonó y «Artista – Título». Listo para copiar y pegar en redes.
- **CSV**, para abrirlo en una hoja de cálculo: hora, deck, artista, título, BPM y tonalidad.

> **Así queda el texto simple:**<br>`Tracklist · sábado, 5 de diciembre de 2026 · 22:15`<br>`22:15  Artista – Primer tema`<br>`22:19  Otro artista – Segundo tema`

El archivo se llama con la fecha y la hora de la sesión, como las grabaciones: `Nexura-tracklist 2026-12-05 22-15.txt`. Solo lleva el artista y el título de cada tema, nunca dónde está guardado el archivo en tu ordenador.

## Añadir música

- Pulsa **＋ Añadir música** (abajo del árbol) o **Añadir** y elige **Archivos…** o **Carpeta…**.
- También puedes **arrastrar** archivos o carpetas desde el Explorador de Windows.
- Con **⚙ Ajustes → Biblioteca → Crear crates con la estructura de carpetas**, cada subcarpeta se convierte en una crate (Música › House › 2024).

La música no se copia ni se mueve: la app solo guarda dónde está cada archivo.

### El árbol de carpetas

En **CARPETAS**, despliega **Carpetas del equipo** y verás **Música, Documentos, Escritorio, Descargas y tus unidades**. Cada carpeta se despliega con **▸** (o con las flechas <kbd>←</kbd> <kbd>→</kbd>).

- **Al pulsar una carpeta, su música sale en la lista**, también la de sus subcarpetas si está marcado **Incluir subcarpetas** (hasta 5.000 archivos y 6 niveles). La columna **Carpeta** te dice en qué subcarpeta está cada tema.
- Los temas que aún no están en tu biblioteca salen **más apagados y con ◌**.
- **Arrástralos a un deck** para pincharlos sin añadirlos, o **a una crate o a Prepare** para añadirlos.
- **＋ Añadir esta carpeta a la biblioteca** importa la carpeta entera.
- **Carpetas favoritas**: clic derecho en una carpeta → **★ Añadir a favoritos**. Salen arriba del árbol con ★.

La app recuerda la última carpeta y las que tenías desplegadas. Nunca borra ni mueve archivos del disco desde aquí.

## Crates y subcrates

- **Crear una crate**: **＋ Nuevo** junto a CRATES y escribe el nombre.
- **Crear un subcrate**: clic derecho en la crate → **Nuevo subcrate…**, o arrastra una crate encima de otra.
- **Añadir temas**: arrástralos a la crate, o clic derecho en el tema → **Añadir a crate**.
- Clic derecho en una crate: **Renombrar…**, **Color**, **Mover a…**, **⇩ Importar M3U aquí (como subcrate)…**, **Ordenar crates** y **Eliminar crate**.
- **Ordenar crates** (botón ⇅): **Como se crearon**, **Por nombre (A → Z)** o **Personalizado (arrastrar)**.
- **⚙ Ajustes → Biblioteca → Mostrar pistas de los subcrates en el crate padre**: al abrir «Pico de la noche» ves también lo de sus subcrates.

Quitar un tema de una crate (<kbd>Supr</kbd>) no lo borra de tu biblioteca ni del disco.

## Smart crates

Una smart crate se llena sola con los temas que cumplen tus reglas. Pulsa **＋ Nuevo** junto a SMART CRATES:

1. Ponle un **Nombre**.
2. Elige **Cumplir todas las reglas** o **Cumplir alguna regla**.
3. Añade reglas con **+ Regla**: un campo (Título, Artista, Álbum, Género, BPM, Tonalidad, Año, Comentario, Reproducciones, Añadida (días), Origen, Valoración, Energía (IA)…), una condición (contiene, no contiene, es, no es, mayor que, menor que, entre) y un valor.

Por ejemplo: Género **contiene** «House» y BPM **entre** 120 y 126. Para cambiarla, clic derecho → **Editar reglas…**.

## Buscar en toda tu música

El buscador está encima de la lista (<kbd>Ctrl + F</kbd>). A su lado eliges dónde buscar:

- **Todo** (de serie): en **toda la biblioteca y tus carpetas favoritas (★)**, con sus subcarpetas, estés donde estés.
- **Esta carpeta**: solo en la carpeta, crate o lista abierta.

En los resultados de «Todo», la columna **Origen** te dice de qué crate o carpeta viene cada tema. Con «Todo», al cambiar de carpeta la búsqueda se mantiene; con «Esta carpeta», el buscador se limpia.

![Buscando «noche» desde la crate «Calentamiento»: aparece un tema de «Pico de la noche»](img/busqueda.jpg)

Con el botón de la lupa eliges **en qué campos** buscar: título, artista, álbum, género, comentario, BPM, tonalidad y año. Si pegas en el buscador un enlace de YouTube o de Spotify, se importa.

## Columnas y orden

- **Clic en la cabecera** de una columna: ordena (▲, ▼ y sin orden).
- **Clic derecho en la cabecera**: eliges las columnas (Carátula, Artista, BPM, Key, Duración, Valoración, Género, Álbum, Repr., Año, Energía, Comentario, Añadida…) y puedes **Restablecer columnas**.
- Arrastra el borde de una columna para cambiar su ancho; doble clic para ajustarlo solo.
- **Cada carpeta recuerda** su orden, su posición y el tema seleccionado. Si prefieres las mismas columnas en todas partes, activa **Mismas columnas en todos los crates**.

## Temas ya puestos

En todas las listas ves la marca de los temas que ya han sonado:

- **✓ en verde**: ya ha sonado **en esta sesión**.
- **✓ tenue**: ha sonado **alguna vez** (al pasar el ratón, ves la última fecha).

Otras marcas de la primera columna: **1–4** (cargado en ese deck), **○** (sin analizar), **!** (archivo no encontrado), **◌** (no está en tu biblioteca) y **▶** (vídeo de YouTube).

## Analizar

La app analiza cada tema para saber su **BPM**, su **tonalidad**, su **forma de onda**, dónde está el **«1» de cada compás**, su **estructura** y su **energía** (de 1 a 10, ⚡).

- Al añadir música se analiza sola si está activado **⚙ Ajustes → Reproducción → Analizar al importar**.
- El botón **Analizar** analiza los temas visibles que lo necesiten. El análisis va en segundo plano y no frena la música ni la onda.
- Para repetir el análisis de un tema: clic derecho → **Volver a analizar**.
- Los BPM, grids y tonalidades que corrijas a mano **se respetan siempre**.

Durante una sesión EN DIRECTO, el análisis automático espera a que termines.

## Importar colecciones y listas

Con **Importar…** (abajo del árbol) traes tu biblioteca de otro programa DJ: BPM, beatgrid, tonalidad, hot cues, loops y listas. Admite colecciones en **XML** o **NML**, bases de datos **XML**, carpetas virtuales (`.vdjfolder`), crates (`.crate`) y listas **M3U/M3U8**. Antes de importar eliges qué traer (BPM y beatgrid, tonalidad, hot cues y loops, datos del tema, listas como crates «Importado · …») y si quieres **Sobrescribir lo que ya tengo**.

### Listas de YouTube y Spotify

En **LISTAS ONLINE → ＋ Importar**:

- **Lista de YouTube…**: pega el enlace de una lista. Los vídeos se reproducen con el reproductor oficial dentro del deck. Por las condiciones de YouTube, en esos temas no hay EQ, efectos, scratch, loops, stems ni SYNC.
- **Mis listas de YouTube…** y **Buscar en YouTube…** (necesitan configurar **⚙ Ajustes → YouTube**).
- **Lista de Spotify…**: la app lee título, artista y duración de cada canción y **las busca en tu música**. No se descarga audio. Las que faltan puedes buscarlas en YouTube con **▶ Buscar en YouTube las que faltan** y crear una crate con todas.
- **Archivo M3U…**: una lista M3U como crate.

## Limpiar biblioteca

**🧹 Limpiar** (o **? → Herramientas · Limpiar biblioteca…**) revisa tu música en segundo plano:

- **Duplicados**: archivos repetidos y la misma canción en otra calidad, con propuesta de cuál conservar. Los cues, crates e historial pasan a la que conservas y las copias van a la Papelera de Windows.
- **Etiquetas**: temas sin artista o título, «Pista 01», basura de vídeos, MAYÚSCULAS… con propuestas de arreglo (también buscando en internet).
- **Calidad**: archivos de poca calidad, dañados o perdidos.
- **Historial de cambios**: todo se puede **Deshacer**, incluso días después.

## Proteger y copias de seguridad

- El candado 🔒 de la barra de la biblioteca **protege la biblioteca**: no se puede borrar ni editar nada por error durante una sesión.
- La app hace una **copia de seguridad diaria** de tu biblioteca (guarda las 14 últimas). En **⚙ Ajustes → Biblioteca → Copias de seguridad** puedes **Hacer copia ahora** o **Restaurar…** una.
- Si mueves archivos de sitio, usa **≡ → Relocalizar archivos perdidos…**.

![Ajustes → Biblioteca](img/ajustes-biblioteca.jpg){ancho=80%}
