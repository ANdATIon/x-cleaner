# X Cleaner (Limpiador de X)

[English](README.md) · [Türkçe](README.tr.md) · [Deutsch](README.de.md) · **Español** · [Français](README.fr.md)

Extensión de navegador (Manifest V3, pensada para Brave) que añade un pequeño panel arriba a la derecha en X. Archiva el chat abierto, marca los mensajes archivados y borra tus mensajes y publicaciones. No envía datos a ningún sitio; pulsa por ti los botones de la pantalla.

> Elige el idioma del panel (TR, EN, DE, ES, FR) en el menú junto al título; la página se recarga. Abajo están los nombres en español. La interfaz de X debe estar en **inglés o turco**.

## Lee esto primero

- **El borrado no se puede deshacer.** Archiva antes.
- **No puedes borrar los mensajes de la otra persona de su cuenta.** «Eliminar para todos» solo existe en tus mensajes (salvo en grupos que administras). Los suyos solo puedes quitarlos de tu vista.
- **X prohíbe automatizar su sitio web.** Tu cuenta puede ser limitada o suspendida; las esperas aleatorias no eliminan ese riesgo. No reduzcas la espera.
- El borrado recorriendo el chat se ha probado en el X real. **Borrar desde el archivo** y la **doble verificación** solo se han probado en un chat simulado: empieza con un límite de **1**.
- Sin garantía. Úsala bajo tu responsabilidad.

## Instalación (una vez)

1. Escribe `brave://extensions` en la barra de direcciones.
2. Activa el **Modo de desarrollador** (arriba a la derecha).
3. **Cargar descomprimida** → elige la carpeta `x-cleaner`.
4. En **Detalles**, activa **Permitir en ventanas privadas** si las usas.
5. Abre x.com (o pulsa F5). El panel aparece arriba a la derecha.

Tras actualizar: pulsa **↻** en `brave://extensions` y **F5** en la pestaña de X. No lo hagas mientras se está borrando.

## Archivo – `Archivar` (no borra nada)

Abre un chat → **Archivar** → elige:

- **Añadir solo lo nuevo al archivo**: elige el archivo antiguo `X-Archive_…html`. Lee de abajo arriba, se detiene tras 30 mensajes ya archivados y descarga un **archivo nuevo**. El antiguo se conserva.
- **Archivar todo de nuevo**: lee el chat entero.

El archivo se abre como una vista de chat. **Contiene tus mensajes privados sin cifrar.** No se guardan vídeos ni mensajes de voz.

### Marcas junto a los mensajes

- **✓ a1b2c3** – está en el archivo.
- **● nuevo a1b2c3** – no está en el archivo.

El código de seis caracteres también aparece en el archivo. La comparación usa el identificador completo de X. Para las marcas solo se guardan identificadores (sin texto) en tu equipo. Para olvidarlos: **Avanzado → Olvidar el registro de este chat**.

**Revisar todo el chat** cuenta los que faltan; **Añadir los que faltan** los añade.

## Borrar mensajes – `Borrar mensajes`

O **tus mensajes (para todos)** o **los de la otra parte (solo para ti)**; nunca ambos a la vez.

### Para que nunca se pulse «Solo yo»

En tu mensaje, **Delete** muestra **Just me** y debajo, en rojo, **Everyone**, que borra sin segundo aviso. El programa solo pulsa dos filas: **Delete** y luego **Everyone**.

1. El mensaje debe ser tuyo según dos señales distintas de la página; si no coinciden, se omite.
2. La fila debe decir exactamente **Everyone** / **Herkes**, ser única y **roja**. Si no, no se pulsa nada.
3. Cualquier clic en **Just me** / **for me** se bloquea y el borrado se detiene.
4. Al final el registro cuenta las filas realmente pulsadas.

### Primer borrado

1. Archiva.
2. Escribe `test` en el chat.
3. **Ensayo (no borra)**: enmarca en amarillo la fila que pulsaría. Si está en **Everyone**, responde **Sí**.
4. Con **Como máximo** en **1**, pulsa **Borrar** dos veces. `test` debe desaparecer.
5. Después 10, y luego vacío (todos).

El ensayo se exige una vez por pestaña nueva y tras cada actualización.

### Desde dónde empezar

- Desde el último hacia atrás / desde el primero hacia delante.
- Desde la posición en pantalla, hacia atrás / delante.
- **Empezar en código (opcional)**.
- **Continuar**: se selecciona solo tras un borrado.

X no permite saltar a un mensaje; el programa se desplaza hasta él. Los mensajes sin **Everyone** se intentan una vez y después se omiten.

### Borrar desde el archivo, por código

La lista de lo que hay que borrar sale de tu archivo.

1. Elige **Del archivo: del código a antiguos** o **Del archivo: del código a nuevos**.
2. **Elegir archivo**.
3. Escribe el código inicial (vacío = desde el más nuevo / antiguo).
4. Indica la cantidad. **Contar** muestra cuántos hay sin tocar el chat.
5. Pulsa **Borrar** dos veces.

Solo toca **los mensajes de esa lista**, omite los que ya no existen y descarga un **archivo nuevo** donde los borrados salen tachados con **Este mensaje fue borrado**. El límite de X (500 cada 15 minutos) sigue vigente. Solo se registran los borrados hechos con la versión 0.16.0 o posterior. Permite las descargas múltiples si se pregunta.

## Doble verificación – `Doble verificación` (no borra nada)

Sección **Archivo** → **Doble verificación** → elige el archivo. Cada mensaje se busca en el chat (✓) y luego se recorre otra vez (✓✓). Los borrados salen como **⌫** y no cuentan como problema; los marcados como borrados que siguen ahí salen en rojo. En chats largos tarda minutos; mantén la pestaña delante.

## Para no borrar lo que no es

- Solo borra desde el punto inicial, en la dirección elegida y **en orden**. Si te desplazas, vuelve a su sitio o se detiene.
- No toca los mensajes que envíes mientras trabaja.
- **Detener** o cambiar de chat protege también el mensaje con el menú abierto.
- El texto de confirmación dice dónde empezará. Léelo antes del segundo clic.
- El intervalo de fechas solo funciona con «desde el primero» y «desde el último». Sin fecha legible no se toca.

## Borrar publicaciones – `Publicaciones`

1. En la pestaña **Publicaciones** elige una fecha.
2. Pulsa **Abrir anteriores en la búsqueda**.
3. Tras recargar, elige la fecha otra vez, límite **1**, pulsa **Borrar** dos veces. Escribe tu usuario si está vacío.
4. El enlace **abrir** del registro debe decir que la página no existe.

El perfil solo muestra unas 3200 publicaciones; para las anteriores usa la búsqueda.

## Esperas y pausas

- Espera aleatoria (2 – 2,5 s por defecto) tras cada borrado.
- Pausas opcionales, p. ej. 5 minutos cada 40 borrados.
- Si X pide esperar, el programa espera; tras tres pausas sin permiso se detiene.
- X envía su contador con las peticiones de borrado (en publicaciones se han visto 50 por periodo). El panel lo muestra y espera. Solo se leen las cabeceras de respuesta de esas peticiones.

## Pruebas

Usan un chat simulado y nunca contactan con X:

```
python -m http.server 8765 --bind 127.0.0.1
```

Abre `http://localhost:8765/test/safety.html`.

## Si algo falla

**Avanzado → Inspeccionar (no borra)** genera un informe sin texto de mensajes, usuarios ni identificadores. Adjúntalo a un issue. Mantén la pestaña de X delante y no tapes por completo la ventana.

## Licencia

Copyright © 2026 ANdATIon. [GNU AGPL-3.0](LICENSE): puedes usarlo, modificarlo y distribuirlo; si lo distribuyes u ofreces como servicio en red, debes publicar el código con la misma licencia.
