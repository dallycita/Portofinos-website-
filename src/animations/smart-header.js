// @ts-check

/**
 * smart-header.js — Comportamiento inteligente de la barra superior.
 *
 * Al bajar, la barra se oculta para dar protagonismo al contenido; al subir,
 * reaparece. Tras salir de la portada, pasa a un fondo translúcido con desenfoque.
 * Usa un único cálculo por fotograma (requestAnimationFrame) para no recalcular
 * en cada evento de scroll.
 *
 * @module animations/smart-header
 */

/** Desplazamiento (px) a partir del cual la barra se vuelve translúcida. */
const TRANSLUCENT_AFTER = 80;
/** Desplazamiento mínimo (px) para empezar a ocultar la barra al bajar. */
const HIDE_AFTER = 200;

/** En teléfono la barra acompaña todo el recorrido: nunca se retira. */
const PHONE_VIEWPORT = '(max-width: 40rem)';

/**
 * Activa el comportamiento inteligente de la barra superior.
 * @param {HTMLElement} header - Elemento `<header>` de la barra.
 * @returns {void}
 * @example
 * const header = createSiteHeader();
 * document.body.prepend(header);
 * setupSmartHeader(header);
 */
export function setupSmartHeader(header) {
  let lastScrollY = window.scrollY;
  let ticking = false;

  /**
   * Aplica las clases según la posición y la dirección del scroll.
   * @returns {void}
   */
  function update() {
    const currentY = window.scrollY;

    header.classList.toggle('site-header--scrolled', currentY > TRANSLUCENT_AFTER);

    const isScrollingDown = currentY > lastScrollY;
    // No ocultar con el menú abierto ni cerca del tope de la página.
    const menuOpen = document.querySelector('.site-menu--open') !== null;
    const keepVisible =
      menuOpen ||
      header.classList.contains('site-header--over-hero') ||
      window.matchMedia(PHONE_VIEWPORT).matches;
    if (currentY > HIDE_AFTER && isScrollingDown && !keepVisible) {
      header.classList.add('site-header--hidden');
    } else if (keepVisible || !isScrollingDown) {
      header.classList.remove('site-header--hidden');
    }

    lastScrollY = currentY;
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}
