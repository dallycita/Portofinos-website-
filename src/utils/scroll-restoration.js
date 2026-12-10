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
 * Un enlace con ancla sí debe llevar a su sección: en ese caso no se toca.
 *
 * @module utils/scroll-restoration
 */

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

if (!window.location.hash) {
  window.scrollTo(0, 0);
}
