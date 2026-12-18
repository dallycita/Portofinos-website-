# Portada cinematográfica de Portofino

La P y el nombre Portofino aparecen juntos desde el inicio. El menú y Agendar visita utilizan los nodos existentes de la cabecera. Al bajar, la barra recupera su fondo y la línea descriptiva, mientras el bloque comercial completo entra por debajo. La portada entrega el scroll directamente al masterplan.

## Implementación

- `src/animations/hero-scroll-reveal.js` coordina la cabecera, el desplazamiento del encuadre, y el bloque comercial desde una línea de tiempo de ScrollTrigger. El pin dura el equivalente a 1,48 alturas de pantalla en escritorio y 1,18 en móvil. El video dispone de un margen vertical del 9 % y 5,5 % de la altura, respectivamente, para cubrir el escenario durante el desplazamiento. El paralaje anterior de la portada cede su lugar a esta misma línea de tiempo.
- `src/sections/hero.js` y `src/animations/hero-background.js` reutilizan la imagen de respaldo y la toma frontal del MP4 original. La versión web H.264 de 1440 × 810 dura 7,2 segundos, pesa 1,7 MB y cambia de dirección gradualmente al cerrar el bucle. El montaje original se conserva. El scroll no modifica el tiempo de reproducción. La toma se pausa al salir casi por completo del encuadre o cambiar de pestaña.
- `src/components/site-header.js`, `src/styles/components/site-header.css` y `src/animations/smart-header.js` conservan los controles y destinos de la navegación. En pantallas estrechas se mantiene Agendar visita durante la portada y se reserva espacio para que la P y el nombre puedan crecer sin invadir el icono.
- `src/styles/sections/hero.css` reserva un tramo de video debajo de la ficha y limita a ese tramo el degradado negro. Conserva la composición del titular, la ficha y los botones.
- `src/main.js` activa esta entrada en lugar de la firma inicial y de la animación tipográfica anterior cuando está habilitado el recorrido continuo. En movimiento reducido se presenta la composición comercial completa con la imagen de respaldo.

## Referencias y alcance

En Nakagawa se observó en Chromium que el video permanece enmarcado mientras el contenido avanza. Portofino toma esa diferencia de ritmo y añade una traslación leve al fondo, limitada al mismo encuadre. [Nakagawa](https://nakagawa-corp.com/)

La composición de controles en la entrada sigue la descripción escrita de ANKRĀ en el brief. El adjunto disponible contenía el texto del brief. El masterplan conserva su propia secuencia.

[Capturas de revisión](hero-cinematografico-revision.jpg)
