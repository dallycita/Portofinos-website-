# Masterplan aéreo de Portofino

La experiencia vive en la portada, entre el hero y la misión. Una misma línea de tiempo conecta la vista frontal de Castelli, el ascenso editorial, la vista aérea, los dos acercamientos y la salida. GSAP y ScrollTrigger ya formaban parte del sitio.

## Archivos

| Archivo                                                    | Contenido                                                                                                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/sections/masterplan.js`                               | Frente, video y poster, perímetros SVG, indicadores e información comercial.                                                                            |
| `src/data/masterplan.js`                                   | Encuadre utilizable, siluetas, anclajes y focos en coordenadas del MP4.                                                                                 |
| `src/animations/masterplan-scroll.js`                      | Coreografía reversible, cámara, máscaras, trazos y progreso.                                                                                            |
| `src/animations/masterplan-video.js`                       | Carga y reproducción según visibilidad, con pausa fuera de pantalla.                                                                                    |
| `src/styles/sections/masterplan.css`                       | Composición editorial y ajustes responsive.                                                                                                             |
| `public/videos/portofino-masterplan-aereo.mp4`             | Copia web de `Portofino_vista_previa.mp4`, H.264 a 1600 × 900, 30 fps, 16 segundos y 2,2 MB. Se movió el índice MP4 al inicio sin recodificar el video. |
| `public/images/portofino-masterplan-{frente,aereo}-*.webp` | Dos anchos de la vista frontal de Castelli y del poster extraído del primer fotograma.                                                                  |
| `docs/masterplan-revision.jpg`                             | Capturas de Chromium para revisar el ascenso y los encuadres.                                                                                           |

## Coordenadas y animación

- `MASTERPLAN_IMAGE` define la región visible de revisión dentro de los 1600 × 900 píxeles del video. El encuadre deja fuera las franjas periféricas que contienen marcas. Se conservan ambas naves y la autopista.
- `MASTERPLAN_PHASES` contiene las siluetas y los anclajes medidos sobre el video. La foto original y la anotada sirvieron para contrastar la disposición. Los contornos identifican visualmente las naves. Para usar límites técnicos se debe validar el plano oficial.
- `MASTERPLAN_CAMERA` define la posición, escala y tramo de scroll de cada enfoque, con variantes para pantallas verticales. `SCROLL_DISTANCE` configura el recorrido, de 400 % de la altura del escenario en escritorio y 335 % en pantallas verticales, contando el escenario visible. `SCRUB_SECONDS` controla la suavización de 0,7 segundos.
- El MP4 se reproduce en bucle, de forma independiente al scroll. Se comprobó la estabilidad de las dos naves comparando sus regiones a lo largo de los 480 fotogramas. El tráfico cambia al volver del último al primer fotograma, con el terreno y la infraestructura estables.
- Con movimiento reducido se mantiene una vista aérea estática del mismo encuadre con ambas fases y todo el contenido comercial. En pantallas verticales muy estrechas, los bordes exteriores pueden quedar fuera del encuadre general.

## Revisión previa a publicación

Se usó `Showroom Castelli bajo el sol.png` para la vista de frente y la imagen lateral como referencia. El MP4 solo contiene perspectiva aérea. El ascenso es una transición editorial mediante máscara y movimiento coordinado entre esas perspectivas. El montaje conserva ambos archivos fuente.

El video entregado contiene marcas de Dreamina en el archivo. El encuadre de revisión las deja fuera de pantalla. Antes de publicar, confirmar que las condiciones del recurso permiten ese encuadre o sustituirlo por una exportación autorizada sin marca. El rótulo «Visualización del proyecto» identifica el carácter representativo de la imagen.
