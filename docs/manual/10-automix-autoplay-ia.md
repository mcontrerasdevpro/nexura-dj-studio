# Automix, Autoplay y sugerencias de IA

La app puede pinchar sola de dos formas: el **Autoplay** reproduce una crate tal cual, y el **Automix** elige los temas y los mezcla con sync. Los dos no funcionan a la vez: si activas uno, se apaga el otro.

## Autoplay

El Autoplay **pincha solas las canciones de la crate abierta**, en orden o al azar. Es ideal para música de fondo, una cena o un descanso.

1. Abre la crate, la carpeta o la lista que quieras.
2. Pulsa **▶ AUTOPLAY** (barra superior) o **▶ Autoplay** (barra de la biblioteca).
3. Elige las opciones y pulsa **▶ Empezar**.

![El panel del Autoplay](img/autoplay.jpg)

| Opción | Qué puedes elegir |
|---|---|
| **Orden** | **En orden de la lista** o **Aleatorio**. |
| **Transición** | **Seguida (sin pausa)**, **Fundido** (de 1 a 12 s) o **Mezcla con sync**. |
| **Repetir al terminar** | Vuelve a empezar cuando se acaba la lista. |
| **Saltar las ya tocadas en esta sesión** | No repite lo que ya ha sonado. |

- **Siguiente »** (o <kbd>Ctrl + →</kbd>) pasa al siguiente tema y **■ Parar** lo detiene.
- <kbd>Mayús + F7</kbd> empieza o para el Autoplay.
- Mientras funciona, un indicador en la barra superior te dice por dónde va; un clic abre el panel.

## Automix

Con **✨ AUTOMIX** (o <kbd>F7</kbd>) **la IA pincha sola**: elige el siguiente tema, lo sincroniza y lo mezcla en la salida del que suena.

- Elige primero de tu lista **Prepare**, en orden. Cuando se acaba, usa las **sugerencias de la IA**.
- Activa el key lock para que las mezclas suenen bien.
- La duración de cada transición se ajusta en **⚙ Ajustes → ✨ IA → Compases de transición del Automix** (de 4 a 64; de serie, 16).

Para empezar, carga o selecciona un tema. Si no quedan temas compatibles, te avisa: «Automix: no quedan pistas compatibles. Añade pistas a Prepare.».

## Siguiente pista (IA)

En el árbol, **BIBLIOTECA → Siguiente pista (IA)** te muestra los temas que **mejor mezclan con el que suena**:

- Primero manda el **BPM** (a **±6 %** de tu tempo, o al doble o la mitad) y el **género** (el mismo o de su familia: house, deep house y tech house; techno y tech house…).
- Después cuentan la **tonalidad** y la **energía**.
- Junto a cada sugerencia ves **por qué** se sugiere, por ejemplo «mismo género · 126 BPM · 8A→9A».
- Con el selector de energía de la barra de la biblioteca eliges **Subir energía**, **Mantener energía** o **Bajar energía**.

Los temas sin analizar no se sugieren o van al final.

## Pedir un set a la IA

Pulsa **✨ Pedir set** en la barra de la biblioteca y escribe lo que quieres, por ejemplo:

- «1 hora de house 122-126 subiendo»
- «20 temas tranquilos para una cena»
- «45 minutos cañeros a 128 BPM»
- «set de 2 horas que suba y baje al final»

Pulsa **Crear set**: la app crea una crate «Set IA · …» con tu música y, si está marcado **Enviar a Prepare (para el Automix)**, la deja lista en Prepare. Con **Incluir vídeos de YouTube** también usa tus listas de YouTube.

También puedes crear un set a partir de un tema: clic derecho → **✨ Crear set desde esta pista (IA)…**. Eliges el **Número de pistas**, la **Curva de energía** (subir, ola, mantener o bajar) y si usas solo archivos locales o también YouTube.

> Todo funciona en tu ordenador: ningún dato ni pista sale de él. Para entender peticiones más complicadas puedes instalar Ollama (un programa de IA local) y elegir su modelo en **⚙ Ajustes → ✨ IA**. Sin él, la app usa su propio intérprete, que funciona igual para peticiones sencillas.
