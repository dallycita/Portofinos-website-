// @ts-check

/**
 * header-adaptive.js — La barra de teléfono se adapta al fondo que la cruza.
 *
 * En teléfono la barra acompaña todo el recorrido, así que pasa por superficies
 * muy distintas: el video de la portada, los marfiles y los verdes. En vez de
 * fijarle un color, se mira la superficie que queda justo debajo y se clasifica
 * en tres tonos —portada, claro y oscuro—; el CSS resuelve el acabado de cada
 * uno. Así una sección nueva queda cubierta sin tocar este módulo.
 *
 * También compacta la barra al empezar a bajar: un solo gesto, discreto, que no
 * mueve nada del documento porque la barra es fija.
 *
 * Fuera del teléfono no hace nada: la barra de escritorio no cambia.
 *
 * @module animations/header-adaptive
 */

/** Ancho máximo en el que la barra es la de teléfono. */
const PHONE_VIEWPORT = '(max-width: 40rem)';

/** Desplazamiento a partir del cual la barra se compacta, en píxeles. */
const COMPACT_AFTER = 24;

/** Luminancia a partir de la cual una superficie se considera clara. */
const LIGHT_LUMINANCE = 0.45;

/** Opacidad mínima para dar un fondo por propio y no seguir subiendo. */
const OPAQUE_ENOUGH = 0.5;

/** Superficies que la barra puede cruzar. */
const SURFACES = '#contenido > section, .site-footer';

/**
 * Lee el color de fondo efectivo de un elemento.
 *
 * Un fondo transparente no dice nada: en ese caso se sigue subiendo por los
 * ancestros hasta encontrar uno que pinte de verdad.
 *
 * @param {Element} element - Elemento de partida.
 * @returns {[number, number, number] | null} Componentes rojo, verde y azul.
 */
function effectiveBackground(element) {
  /** @type {Element | null} */
  let node = element;
  while (node) {
    const color = getComputedStyle(node).backgroundColor;
    const parts = color.match(/[\d.]+/g);
    if (parts && parts.length >= 3) {
      const alpha = parts.length > 3 ? Number(parts[3]) : 1;
      if (alpha >= OPAQUE_ENOUGH) {
        return [Number(parts[0]), Number(parts[1]), Number(parts[2])];
      }
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Calcula la luminancia relativa de un color, para saber si es claro u oscuro.
 * @param {[number, number, number]} rgb - Componentes de 0 a 255.
 * @returns {number} Luminancia de 0 (negro) a 1 (blanco).
 */
function luminance([red, green, blue]) {
  /** @param {number} value */
  const channel = (value) => {
    const ratio = value / 255;
    return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

/**
 * Activa la adaptación de la barra en teléfono.
 * @param {HTMLElement} header - Elemento `<header>` de la barra.
 * @returns {void}
 * @example
 * setupAdaptiveHeader(document.querySelector('.site-header'));
 */
export function setupAdaptiveHeader(header) {
  const phone = window.matchMedia(PHONE_VIEWPORT);
  let ticking = false;
  /** @type {string} */
  let currentTone = '';
  let currentEdge = 0;

  /**
   * Decide el tono de la superficie que cruza el borde inferior de la barra.
   * @returns {string} `hero`, `light` o `dark`.
   */
  function toneUnderHeader() {
    const bar = header.querySelector('.site-header__bar') ?? header;
    const edge = bar.getBoundingClientRect().bottom;
    for (const surface of document.querySelectorAll(SURFACES)) {
      const box = surface.getBoundingClientRect();
      if (box.top > edge || box.bottom < edge) continue;
      if (surface.id === 'inicio') return 'hero';
      const background = effectiveBackground(surface);
      if (!background) continue;
      return luminance(background) > LIGHT_LUMINANCE ? 'light' : 'dark';
    }
    return currentTone || 'hero';
  }

  /**
   * Aplica compactación y tono. Solo escribe cuando algo cambia.
   * @returns {void}
   */
  function update() {
    ticking = false;
    if (!phone.matches) {
      header.classList.remove('site-header--compact');
      header.removeAttribute('data-tone');
      currentTone = '';
      return;
    }
    header.classList.toggle('site-header--compact', window.scrollY > COMPACT_AFTER);

    // El menú cuelga del borde inferior de la barra, que cambia al compactarse.
    const bar = header.querySelector('.site-header__bar') ?? header;
    const edge = Math.round(bar.getBoundingClientRect().bottom);
    if (edge !== currentEdge) {
      currentEdge = edge;
      document.documentElement.style.setProperty('--phone-nav-bottom', `${edge}px`);
    }

    const tone = toneUnderHeader();
    if (tone === currentTone) return;
    currentTone = tone;
    header.setAttribute('data-tone', tone);
  }

  /**
   * Agenda una medición para el próximo fotograma.
   * @returns {void}
   */
  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  phone.addEventListener('change', update);

  // La primera medición puede caer en un instante en que la barra todavía no
  // tiene su caja definitiva (tipografías por llegar, telón sin levantar). El
  // observador la corrige en cuanto se asienta, sin esperar a un scroll.
  const bar = header.querySelector('.site-header__bar');
  if (bar && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(schedule).observe(bar);
  }
}
