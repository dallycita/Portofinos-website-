// @ts-check

/**
 * security-journey.js — Recorrido editorial de «Ventajas estratégicas» en teléfono.
 *
 * En pantalla ancha la sección es un desfile de tarjetas sobre una foto fija y
 * no necesita nada de esto. En teléfono deja de haber tarjetas: la fotografía
 * se queda detrás de todo el recorrido y las cuatro ventajas pasan por delante
 * como las páginas de una publicación. Este módulo pone las tres cosas que no
 * puede dar el CSS solo:
 *
 * 1. El llenado de la línea dorada de cada ventaja, que dura lo que dura
 *    (2,5 s) y arranca cuando esa ventaja se deja ver de verdad.
 * 2. El movimiento muy lento de la fotografía, atado al avance real por la
 *    sección: sube hacia la zona de circulación y se acerca menos de un 9 %.
 * 3. El índice inferior, que se enciende solo según lo que se está leyendo.
 *
 * Nada de esto secuestra el scroll: el visitante sube y baja con normalidad y
 * el recorrido se deshace igual de fluido hacia arriba. Con
 * `prefers-reduced-motion` las líneas nacen llenas, la foto no se mueve y el
 * índice sigue funcionando.
 *
 * @module animations/security-journey
 */

import { prefersReducedMotion } from '../utils/environment.js';
import { scrollToTarget } from './smooth-scroll.js';

/** Ancho hasta el que manda la composición de teléfono. */
const PHONE_VIEW =
  '(max-width: 40rem), (max-width: 64rem) and (orientation: portrait), (pointer: coarse) and (max-width: 90rem)';
/** Parte de la ventaja que debe verse para dar por empezada su lectura. */
const REVEAL_RATIO = 0.25;
/** Acercamiento de la fotografía: de partida y al final del recorrido. */
const PAN_SCALE_FROM = 1.18;
const PAN_SCALE_TO = 1.28;
/** Recorrido vertical de la fotografía, en porcentaje de su propio alto. */
const PAN_SHIFT_FROM = 0;
const PAN_SHIFT_TO = -2.2;
/** Altura de lectura: la ventaja más cercana a esta línea es la que manda. */
const READING_LINE = 0.3;
/** Aire entre la barra del menú y la ventaja a la que salta el índice. */
const INDEX_CLEARANCE = 16;

/**
 * Enciende el recorrido de las ventajas estratégicas.
 *
 * Es seguro llamarla siempre: si la sección no está en la página, o si la
 * composición de teléfono no está activa, no hace nada y no deja observadores
 * sueltos.
 * @returns {void}
 * @example
 * setupSecurityJourney();
 */
export function setupSecurityJourney() {
  const found = document.querySelector('#seguridad');
  if (!(found instanceof HTMLElement)) return;
  const section = found;

  const backdrop = section.querySelector('.security__photo');
  const cards = /** @type {HTMLElement[]} */ (
    Array.from(section.querySelectorAll('.security-card'))
  );
  const steps = /** @type {HTMLAnchorElement[]} */ (
    Array.from(section.querySelectorAll('[data-security-step]'))
  );
  if (cards.length === 0) return;

  const phone = window.matchMedia(PHONE_VIEW);
  /** @type {IntersectionObserver | null} */
  let watcher = null;
  let panning = 0;
  let active = -1;
  /** Ventajas que ahora mismo se ven; de ellas sale la activa. */
  const onScreen = new Set();

  /**
   * Marca en el índice la ventaja que se está leyendo.
   * @param {number} index - Posición de la ventaja, desde cero.
   * @returns {void}
   */
  function markStep(index) {
    if (index === active) return;
    active = index;
    steps.forEach((step, position) => {
      const current = position === index;
      step.classList.toggle('security-index__link--active', current);
      if (current) step.setAttribute('aria-current', 'true');
      else step.removeAttribute('aria-current');
    });
  }

  /**
   * Coloca la fotografía según lo avanzado del recorrido.
   *
   * Se lee una sola medida por fotograma y se escriben dos variables: el
   * navegador compone el resto sin volver a calcular la página.
   * @returns {void}
   */
  /**
   * Elige la ventaja que se está leyendo: la más cercana a la línea de lectura.
   * @returns {void}
   */
  function refreshStep() {
    if (onScreen.size === 0) return;
    const line = window.innerHeight * READING_LINE;
    let closest = active;
    let best = Infinity;
    for (const card of onScreen) {
      const distance = Math.abs(card.getBoundingClientRect().top - line);
      if (distance < best) {
        best = distance;
        closest = cards.indexOf(card);
      }
    }
    markStep(closest);
  }

  function pan() {
    panning = 0;
    if (!(backdrop instanceof HTMLElement)) return;
    const bounds = section.getBoundingClientRect();
    const travel = bounds.height - window.innerHeight;
    const progress = travel > 0 ? Math.min(1, Math.max(0, -bounds.top / travel)) : 0;
    backdrop.style.setProperty(
      '--security-pan-scale',
      String(PAN_SCALE_FROM + (PAN_SCALE_TO - PAN_SCALE_FROM) * progress)
    );
    backdrop.style.setProperty(
      '--security-pan-shift',
      `${PAN_SHIFT_FROM + (PAN_SHIFT_TO - PAN_SHIFT_FROM) * progress}%`
    );
  }

  /** Un solo cálculo por fotograma, pida quien pida el movimiento. */
  function requestPan() {
    if (panning) return;
    panning = requestAnimationFrame(pan);
  }

  /** Cada movimiento del scroll mueve la foto y repasa el índice. */
  function onScroll() {
    requestPan();
    refreshStep();
  }

  /** Devuelve la fotografía a su encuadre de partida. */
  function restPan() {
    if (!(backdrop instanceof HTMLElement)) return;
    backdrop.style.removeProperty('--security-pan-scale');
    backdrop.style.removeProperty('--security-pan-shift');
  }

  /**
   * Arranca el recorrido: revelado de cada ventaja, línea dorada e índice.
   * @returns {void}
   */
  function start() {
    if (watcher) return;
    const reduced = prefersReducedMotion();
    watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = /** @type {HTMLElement} */ (entry.target);
          if (entry.isIntersecting) {
            onScreen.add(card);
            // Una sola vez: la línea no vuelve a empezar por un roce del scroll.
            card.classList.add('security-card--read');
          } else {
            onScreen.delete(card);
          }
        }
        refreshStep();
      },
      { threshold: REVEAL_RATIO }
    );
    for (const card of cards) watcher.observe(card);
    section.classList.add('security--journey');
    if (reduced) {
      // Sin movimiento: las líneas nacen llenas y los textos ya están puestos.
      for (const card of cards) card.classList.add('security-card--read');
      markStep(0);
      return;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    requestPan();
  }

  /** Apaga el recorrido y deja la sección como la encuentra el escritorio. */
  function stop() {
    watcher?.disconnect();
    watcher = null;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    cancelAnimationFrame(panning);
    panning = 0;
    onScreen.clear();
    section.classList.remove('security--journey');
    restPan();
  }

  /** Enciende o apaga el recorrido según la composición en curso. */
  function apply() {
    if (phone.matches) start();
    else stop();
  }

  // El índice acompaña al scroll, no lo sustituye: lleva al visitante a la
  // ventaja y le deja seguir bajando desde ahí.
  for (const step of steps) {
    step.addEventListener('click', (event) => {
      const target = step.getAttribute('href');
      if (!target) return;
      event.preventDefault();
      const bar = document.querySelector('.site-header__bar');
      const clearance =
        (bar instanceof HTMLElement ? bar.getBoundingClientRect().bottom : 0) +
        INDEX_CLEARANCE;
      scrollToTarget(target, -clearance);
    });
  }

  phone.addEventListener('change', apply);
  apply();
}
