# Problemas frecuentes

## La onda va detrás (o delante) del sonido

El golpe del bombo no pasa por la línea del cabezal justo cuando suena.

1. Ve a **⚙ Ajustes → Audio → Desfase de la onda (ms)**.
2. Si el golpe pasa por la línea **antes** de sonar, **súbelo (+)**; si pasa **después**, **bájalo (−)**.
3. Mejor aún: pon un tema a sonar y pulsa **Calibrar de oído…**. La onda destella en cada beat; ajusta con −10 / +10 hasta que el destello y el bombo coincidan y pulsa **Listo**.

Lo tienes explicado en el capítulo «La onda».

## Cortes de audio o chasquidos

- Mira la pastilla **CPU %** de la barra superior. Si está en rojo o al pasar el ratón ves **Cortes de audio**, el equipo va justo.
- Sube la latencia: **⚙ Ajustes → Audio → Latencia → Segura**, o pulsa **Subir latencia a Segura** en el aviso.
- Activa **⚙ Ajustes → Audio → Rendimiento → Modo rendimiento**.
- Cierra otros programas pesados y, en un portátil, conéctalo a la corriente.
- No separes stems ni analices cientos de temas mientras pinchas: déjalo para antes de la sesión.

## Todo suena con eco o con reverb

Suele pasar con auriculares o tarjetas con **sonido envolvente** activado en Windows. La app ya no abre dos salidas al mismo dispositivo; si te sigue pasando, desactiva el sonido envolvente en Windows o elige **Solo master estéreo** en **⚙ Ajustes → Audio → Modo de salida**.

## No oigo la preescucha en los auriculares

Mira el aviso que hay sobre el crossfader:

- «SIN SALIDA CUE: PFL no audible · activa SPLIT»: solo tienes una salida estéreo. Activa **SPLIT** (o <kbd>F6</kbd>) y conecta los auriculares a esa salida.
- Con una controladora o tarjeta de 4 salidas, comprueba que está elegida como **Dispositivo master** y el **Modo de salida** (capítulo «Audio»).

## El «1» del compás está mal

Con SYNC, los temas cuadran el golpe pero las frases no entran juntas, o los cues no caen en el bombo.

- Si la app detecta el grid desplazado, te avisa al cargar el tema: pulsa **Corregir**.
- Si el grid está bien pero el «1» no: pon el cabezal sobre el primer golpe de un compás y pulsa **1 AQUÍ** (o clic derecho en la onda → **1 aquí**).
- Si las líneas no caen en el bombo: **✎ EDITAR** y arrastra la rejilla, o afina con **◂ ▸** (1 ms).
- Si lo has estropeado: **ANÁLISIS** vuelve al grid que calculó la app.

Todo esto está en el capítulo «El grid».

## La controladora no responde

- Si sale «La controladora no responde; reconéctala o pulsa Reintentar», desconecta el cable USB, vuelve a conectarlo y pulsa **Reintentar**. La app lo reintenta sola cada 20 segundos.
- Conéctala directamente al ordenador, mejor que a través de un hub USB.
- Cierra otros programas que puedan estar usando la controladora.
- Si no tiene perfil incluido, configúrala con **➕ Añadir controladora (asistente)**.
- Abre el **Monitor MIDI** (en **⚙ Ajustes → MIDI / Controladores**) y mueve un control: si no aparece nada, Windows no está recibiendo la controladora.
- Si es una controladora que solo funciona por HID, no es compatible.

## La forma de onda se queda congelada

Si la música sigue sonando pero la onda, los relojes o los vúmetros se quedan quietos, desactiva **⚙ Ajustes → Audio → Rendimiento → Aceleración por GPU** y pulsa **Reiniciar ahora**.

## Un tema sale con «!» o no se carga

El archivo se ha movido o borrado. Usa **≡ → Relocalizar archivos perdidos…** y elige la carpeta donde está ahora.

## Cómo enviar un informe o una sugerencia

Si algo falla o tienes una idea, cuéntanoslo desde la app:

1. Pulsa **💬 SUGERENCIAS** en la barra superior (o **? → Enviar informe o sugerencia…**).
2. Elige el **Tipo**: **Error**, **Sugerencia** u **Otro**.
3. En **Mensaje**, cuenta qué estabas haciendo, qué esperabas y qué ocurrió.
4. Si quieres respuesta, pon tu **Email (opcional)**. Si usas controladora, escribe cuál en **¿Qué controladora usas?**.
5. Deja marcado **Adjuntar registro técnico** si es un error: nos ayuda mucho. Debajo ves **exactamente qué se envía**, sin rutas ni nombres de canciones.
6. Pulsa **Enviar**. Verás «Enviado. ¡Gracias!».

![El formulario de informes y sugerencias](img/sugerencias.jpg){ancho=80%}

Si no se puede enviar (por ejemplo, sin conexión), la app abre tu programa de correo con el mensaje para **contacto@nexuraia.com** y guarda el informe en un archivo para que lo adjuntes.
