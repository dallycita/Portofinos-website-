// @ts-check

/**
 * scroll-restoration.js — La página siempre empieza arriba del todo.
 *
 * El navegador restaura por su cuenta la posición de scroll al recargar, y eso
 * dejaba la página a mitad o al final. Además de ser desconcertante, las
 * secciones que quedaban por encima nunca llegaban a cruzar su disparador, así
 * que sus entradas (las cifras incluidas) no se reproducían nunca.
 *
 * Este módulo se importa EL PRIMERO en `main.js`, antes que GSAP, y el orden
 * importa: al cargarse, ScrollTrigger se queda con el valor que encuentre en
 * `history.scrollRestoration` y lo vuelve a poner cada vez que recalcula. Si se
 * cambiara después, ScrollTrigger lo pisaría con el valor viejo.
 *
 * Recargar lleva SIEMPRE a la portada, incluso si la barra de direcciones
 * arrastra un ancla de una navegación anterior: el ancla se borra de la URL
 * antes de que el navegador pueda saltar a ella. Hacer clic en un enlace del
 * menú sigue llevando a su sección, porque eso lo resuelve el scroll suave, no
 * el ancla de la URL.
 *
 * @module utils/scroll-restoration
 */

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

// El ancla se borra sin dejar entrada en el historial: si no, al construirse las
// secciones el navegador saltaría a ella.
if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

window.scrollTo(0, 0);
