// @ts-check

/**
 * hero-intro.js — Entrada cinematográfica de la portada (una sola vez, al cargar).
 *
 * El titular asciende línea por línea desde su máscara y la itálica de cierre
 * ("se conecta") entra después y más lenta, para que remate la frase; la ficha
 * de datos la sigue con un leve desplazamiento. Es un único momento de
 * movimiento al inicio, no efectos dispersos.
 *
 * El titular se divide en líneas solo cuando la tipografía definitiva ya está
 * cargada: las fuentes llegan con `display: swap`, y dividir antes mediría las
 * líneas con la tipografía de respaldo. Mientras tanto el titular se mantiene
 * oculto, nunca con la fuente equivocada a la vista. Y en la primera visita
 * espera a que el preloader se retire: la entrada se ve, no se gasta detrás
 * del telón.
 *
 * Con `prefers-reduced-motion` no se anima: todo se ve de inmediato.
 *
 * @module animations/hero-intro
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES } from './motion-tokens.js';
import { prepareMaskedLines, revealMaskedLines } from './line-reveal.js';
import { PRELOADER_DONE_EVENT, PRELOADING_CLASS } from '../components/preloader.js';
import { prefersReducedMotion } from '../utils/environment.js';

/** Itálica de cierre del titular: entra después que el resto. */
const ACCENT_SELECTOR = '.hero__title-accent';

/** Máscara con aire extra: el titular lleva interlineado muy cerrado y halo. */
const HERO_MASK_CLASS = 'split-mask split-mask--hero';

/** Espera máxima por la tipografía antes de animar igual, en milisegundos. */
const FONT_WAIT_MS = 900;

/** Espera máxima por el preloader antes de animar igual, en milisegundos. */
const CURTAIN_WAIT_MS = 2400;

/** Desplazamiento inicial de la ficha de datos, en píxeles. */
const PANEL_OFFSET_Y = 26;

/** Momento en que entra la ficha, en segundos desde el inicio de la secuencia. */
const PANEL_START = 0.28;

/** Botones de acción de la portada. */
const ACTION_SELECTOR = '.hero__actions .button';

/** Desplazamiento inicial de cada botón, en píxeles. */
const ACTION_OFFSET_Y = 18;

/** Retraso entre un botón y el siguiente, en segundos. */
const ACTION_STAGGER = 0.1;

/** Momento en que entran los botones, en segundos: después de la ficha. */
const ACTION_START = PANEL_START + 0.3;

/**
 * Espera a que la tipografía esté lista, sin colgarse si tarda demasiado.
 * @returns {Promise<void>} Se resuelve con las fuentes listas o al vencer la espera.
 */
function whenFontsReady() {
  const fontsReady = document.fonts.ready.then(() => undefined);
  const deadline = new Promise((resolve) => {
    window.setTimeout(resolve, FONT_WAIT_MS);
  });
  return /** @type {Promise<void>} */ (Promise.race([fontsReady, deadline]));
}

/**
 * Espera a que el preloader se retire, para que la entrada no corra tapada.
 * Si no hay preloader (visita repetida, movimiento reducido o apagado por
 * bandera), resuelve de inmediato.
 * @returns {Promise<void>} Se resuelve con el telón levantado o al vencer la espera.
 */
function whenCurtainUp() {
  if (!document.body.classList.contains(PRELOADING_CLASS)) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    document.addEventListener(PRELOADER_DONE_EVENT, () => resolve(), { once: true });
    // Red de seguridad: si el preloader fallara, la portada entra igual.
    window.setTimeout(resolve, CURTAIN_WAIT_MS);
  });
}

/**
 * Reproduce la entrada de la portada.
 * @returns {void}
 * @example
 * setupHeroIntro();
 */
export function setupHeroIntro() {
  if (prefersReducedMotion()) {
    return;
  }
  const title = /** @type {HTMLElement | null} */ (
    document.querySelector('.hero__title')
  );
  const panel = document.querySelector('.hero__panel');
  if (!title && !panel) {
    return;
  }
  const actions = Array.from(document.querySelectorAll(ACTION_SELECTOR));

  // Estado inicial sincrónico: nada parpadea mientras se espera la tipografía.
  if (title) {
    gsap.set(title, { autoAlpha: 0 });
  }
  if (panel) {
    gsap.set(panel, { autoAlpha: 0, y: PANEL_OFFSET_Y });
  }
  // Los botones entran después de la ficha, uno tras otro: cierran la secuencia
  // y señalan dónde seguir.
  if (actions.length > 0) {
    gsap.set(actions, { autoAlpha: 0, y: ACTION_OFFSET_Y });
  }

  Promise.all([whenFontsReady(), whenCurtainUp()]).then(() => {
    const timeline = gsap.timeline();

    if (title) {
      const groups = prepareMaskedLines(title, ACCENT_SELECTOR, HERO_MASK_CLASS);
      // Las líneas ya están escondidas bajo su máscara: el titular puede verse.
      gsap.set(title, { autoAlpha: 1 });
      revealMaskedLines(timeline, groups, 0);
    }

    if (panel) {
      timeline.to(
        panel,
        {
          autoAlpha: 1,
          y: 0,
          duration: DURATIONS.slow,
          ease: EASES.reveal,
        },
        PANEL_START
      );
    }

    if (actions.length > 0) {
      timeline.to(
        actions,
        {
          autoAlpha: 1,
          y: 0,
          duration: DURATIONS.base,
          ease: EASES.reveal,
          stagger: ACTION_STAGGER,
        },
        ACTION_START
      );
    }
  });
}
