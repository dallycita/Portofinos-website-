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
 * oculto. En la primera visita, la firma incorpora esta misma entrada a su
 * línea de tiempo. Fuera de la firma, la portada puede entrar por su cuenta.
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
import { features } from '../config/features.js';

/** Itálica de cierre del titular: entra después que el resto. */
const ACCENT_SELECTOR = '.hero__title-accent';

/** Máscara con aire extra: el titular lleva interlineado muy cerrado y halo. */
const HERO_MASK_CLASS = 'split-mask split-mask--hero';

/** Espera máxima por la tipografía antes de animar igual, en milisegundos. */
const FONT_WAIT_MS = 900;

/** Espera máxima por el preloader antes de animar igual, en milisegundos. */
const CURTAIN_WAIT_MS = 2400;

/**
 * En teléfono la portada tiene otra composición y otra entrada: los bloques
 * aparecen enteros, escalonados, desde el CSS (ver `hero.css`). Esta secuencia
 * —titular partido en líneas con máscara— es la de escritorio y tablet.
 */
const PHONE_VIEWPORT = '(max-width: 40rem)';

/**
 * Indica si la portada debe usar la entrada de teléfono.
 * @returns {boolean} `true` en teléfono.
 */
function isPhone() {
  return window.matchMedia(PHONE_VIEWPORT).matches;
}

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
 * @example
 * await whenHeroFontsReady();
 */
export function whenHeroFontsReady() {
  return new Promise((resolve) => {
    const deadline = window.setTimeout(resolve, FONT_WAIT_MS);
    document.fonts.ready.then(() => {
      window.clearTimeout(deadline);
      resolve(undefined);
    });
  });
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
    const resume = () => {
      window.clearTimeout(deadline);
      document.removeEventListener(PRELOADER_DONE_EVENT, resume);
      resolve(undefined);
    };
    const deadline = window.setTimeout(resume, CURTAIN_WAIT_MS);
    document.addEventListener(PRELOADER_DONE_EVENT, resume, { once: true });
  });
}

/**
 * Añade el titular, la ficha y los botones a una línea de tiempo existente.
 * @param {gsap.core.Timeline} timeline - Secuencia que recibe la entrada.
 * @param {number} [start=0] - Inicio de la entrada del titular, en segundos.
 * @param {number} [pace=1] - Velocidad relativa de la entrada.
 * @param {number} [panelStart=start + PANEL_START] - Inicio de la ficha en la secuencia.
 * @returns {void}
 * @example
 * addHeroIntro(timeline, 2.1, 1.3, 2.3);
 */
export function addHeroIntro(
  timeline,
  start = 0,
  pace = 1,
  panelStart = start + PANEL_START
) {
  if (isPhone()) return;
  const title = /** @type {HTMLElement | null} */ (
    document.querySelector('.hero__title')
  );
  const panel = document.querySelector('.hero__panel');
  const actions = Array.from(document.querySelectorAll(ACTION_SELECTOR));

  if (title) {
    const groups = prepareMaskedLines(
      title,
      ACCENT_SELECTOR,
      HERO_MASK_CLASS,
      features.heroScrollReveal
    );
    gsap.set(title, { visibility: 'hidden' });
    timeline.set(title, { clearProps: 'visibility' }, start);
    const lines = gsap.timeline();
    revealMaskedLines(lines, groups);
    timeline.add(lines.timeScale(pace), start);
  }

  if (panel) {
    gsap.set(panel, { autoAlpha: 0, y: PANEL_OFFSET_Y });
    timeline.to(
      panel,
      { autoAlpha: 1, y: 0, duration: DURATIONS.slow / pace, ease: EASES.reveal },
      panelStart
    );
  }

  if (actions.length > 0) {
    gsap.set(actions, { autoAlpha: 0, y: ACTION_OFFSET_Y });
    timeline.to(
      actions,
      {
        autoAlpha: 1,
        y: 0,
        duration: DURATIONS.base / pace,
        ease: EASES.reveal,
        stagger: ACTION_STAGGER / pace,
      },
      panelStart + (ACTION_START - PANEL_START) / pace
    );
  }
}

/**
 * Reproduce la entrada de portada cuando la firma de marca no se monta.
 * @returns {void}
 * @example
 * setupHeroIntro();
 */
export function setupHeroIntro() {
  const content = document.querySelector('.hero__content');
  if (!content || prefersReducedMotion() || isPhone()) {
    return;
  }
  content.classList.add('hero__content--preparing');
  Promise.all([whenHeroFontsReady(), whenCurtainUp()])
    .then(() => addHeroIntro(gsap.timeline()))
    .catch((error) => console.error('No se pudo animar la entrada de portada:', error))
    .finally(() => content.classList.remove('hero__content--preparing'));
}
