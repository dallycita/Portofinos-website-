// @ts-check

/**
 * warehouses-reveal.js — Entrada en cascada del catálogo de bodegas.
 *
 * Al entrar la sección en pantalla, el resumen y el aviso aparecen tras el
 * titular (del que ya se encarga `split-headings`), y luego las tarjetas entran
 * una a una: suben, se funden y pierden un leve desenfoque inicial, mientras su
 * render hace un acercamiento muy lento. Dentro de cada tarjeta, el número sube
 * desde su máscara, la insignia de estado entra con un leve desplazamiento
 * lateral y el panel de datos cierra la secuencia.
 *
 * El disparo usa `IntersectionObserver` y es de una sola vez: terminada la
 * secuencia nada vuelve a moverse. Con `prefers-reduced-motion` no se anima nada
 * y todo se ve tal cual. Duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/warehouses-reveal
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

/** Desplazamiento vertical inicial de cada tarjeta, en píxeles. */
const CARD_OFFSET_Y = 40;

/** Desenfoque inicial de la tarjeta, en píxeles. */
const CARD_BLUR = 6;

/** Retraso entre tarjetas consecutivas, en segundos. */
const CARD_STAGGER = 0.12;

/** Acercamiento inicial del render, que se deshace al entrar. */
const PHOTO_SCALE_FROM = 1.08;

/** Duración del acercamiento del render, en segundos: muy lento. */
const PHOTO_ZOOM_DURATION = 1.4;

/** Desplazamiento lateral inicial de la insignia de estado, en píxeles. */
const STATUS_OFFSET_X = -10;

/** Retraso del texto de apoyo respecto al titular, en segundos. */
const SUPPORT_DELAY = 0.18;

/** Parte de la sección que debe verse para lanzar la secuencia (0 a 1). */
const VISIBILITY_THRESHOLD = 0.12;

/**
 * Deja la sección en su estado inicial, antes de que entre en pantalla.
 * @param {Element[]} support - Bloques de texto que acompañan al titular.
 * @param {Element[]} cards - Tarjetas de bodega.
 * @returns {void}
 */
function setInitialState(support, cards) {
  gsap.set(support, { opacity: 0, y: 18 });
  gsap.set(cards, { opacity: 0, y: CARD_OFFSET_Y, filter: `blur(${CARD_BLUR}px)` });

  for (const card of cards) {
    gsap.set(card.querySelector('.warehouse-card__photo'), {
      scale: PHOTO_SCALE_FROM,
    });
    gsap.set(card.querySelector('.warehouse-card__number-value'), { yPercent: 110 });
    gsap.set(card.querySelector('.warehouse-card__status'), {
      opacity: 0,
      x: STATUS_OFFSET_X,
    });
    gsap.set(card.querySelector('.warehouse-card__panel'), { opacity: 0, y: 14 });
  }
}

/**
 * Añade a la línea de tiempo la entrada del contenido de una tarjeta.
 * @param {gsap.core.Timeline} timeline - Línea de tiempo de la secuencia.
 * @param {Element} card - Tarjeta de bodega.
 * @param {number} start - Momento en que entra la tarjeta, en segundos.
 * @returns {void}
 */
function revealCardContent(timeline, card, start) {
  timeline.to(
    card.querySelector('.warehouse-card__photo'),
    { scale: 1, duration: PHOTO_ZOOM_DURATION, ease: 'none' },
    start
  );
  timeline.to(
    card.querySelector('.warehouse-card__status'),
    { opacity: 1, x: 0, duration: DURATIONS.base },
    start + 0.14
  );
  timeline.to(
    card.querySelector('.warehouse-card__number-value'),
    { yPercent: 0, duration: DURATIONS.slow },
    start + 0.18
  );
  timeline.to(
    card.querySelector('.warehouse-card__panel'),
    { opacity: 1, y: 0, duration: DURATIONS.base },
    start + 0.26
  );
}

/**
 * Reproduce la secuencia completa de la sección.
 * @param {Element[]} support - Bloques de texto que acompañan al titular.
 * @param {Element[]} cards - Tarjetas de bodega.
 * @returns {void}
 */
function playReveal(support, cards) {
  const timeline = gsap.timeline({ defaults: { ease: EASES.reveal } });

  timeline.to(
    support,
    { opacity: 1, y: 0, duration: DURATIONS.slow, stagger: 0.08 },
    SUPPORT_DELAY
  );

  cards.forEach((card, index) => {
    const start = SUPPORT_DELAY + 0.2 + index * CARD_STAGGER;
    timeline.to(
      card,
      {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: DURATIONS.slow,
        // El filtro se retira al terminar: no deja capa de composición abierta.
        clearProps: 'filter',
      },
      start
    );
    revealCardContent(timeline, card, start);
  });
}

/**
 * Activa la entrada en cascada del catálogo de bodegas.
 * @returns {void}
 * @example
 * setupWarehousesReveal();
 */
export function setupWarehousesReveal() {
  if (prefersReducedMotion()) {
    return;
  }

  const section = document.querySelector('.warehouses');
  if (!section) {
    return;
  }

  const cards = Array.from(section.querySelectorAll('.warehouse-card'));
  if (cards.length === 0) {
    return;
  }

  const support = /** @type {Element[]} */ (
    [
      section.querySelector('.section-heading__intro'),
      section.querySelector('.warehouses__summary'),
    ].filter(Boolean)
  );

  // Sin soporte de IntersectionObserver no se oculta nada: contenido visible.
  if (typeof IntersectionObserver === 'undefined') {
    return;
  }

  setInitialState(support, cards);

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Si la página se abrió por debajo de la sección, esta nunca llegará a
        // cruzarse: se reproduce igual para que no quede escondida.
        const alreadyPassed = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !alreadyPassed) {
          continue;
        }
        // Una sola vez por visita: se deja de observar antes de animar.
        observer.disconnect();
        playReveal(support, cards);
      }
    },
    { threshold: VISIBILITY_THRESHOLD }
  );
  observer.observe(section);
}
