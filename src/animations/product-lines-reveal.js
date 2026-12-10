// @ts-check

/**
 * product-lines-reveal.js — Entrada escalonada de las dos líneas de producto.
 *
 * Al entrar la sección en pantalla, cada tarjeta sube desde abajo con un leve
 * acercamiento (sin rebote) y la segunda arranca un poco después que la primera.
 * Ya dentro de cada tarjeta, el contenido aparece en el orden en que se lee:
 * etiqueta de fase, nombre, cifra de metraje y, por último, características y
 * acción. La fotografía de fondo lleva un paralaje muy leve, acompasado al
 * scroll, que da profundidad sin despegar la foto de las tarjetas.
 *
 * El disparo usa `IntersectionObserver` (no ScrollTrigger) y es de una sola vez:
 * los movimientos cortos de scroll no vuelven a lanzar la secuencia. Con
 * `prefers-reduced-motion` no se anima nada y todo se ve tal cual. Duraciones y
 * curvas vienen de `motion-tokens`.
 *
 * @module animations/product-lines-reveal
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

gsap.registerPlugin(ScrollTrigger);

/** Desplazamiento vertical inicial de cada tarjeta, en píxeles. */
const CARD_OFFSET_Y = 60;

/** Escala inicial de la tarjeta: apenas por debajo de su tamaño final. */
const CARD_SCALE_FROM = 0.97;

/** Retraso entre la primera tarjeta y la segunda, en segundos. */
const CARD_STAGGER = 0.18;

/** Desplazamiento vertical inicial del contenido de la tarjeta, en píxeles. */
const CONTENT_OFFSET_Y = 16;

/** Retraso entre los bloques dentro de una tarjeta, en segundos. */
const CONTENT_STAGGER = 0.07;

/** Momento en que el contenido empieza a entrar, tras su tarjeta, en segundos. */
const CONTENT_DELAY = 0.22;

/** Recorrido del paralaje de la foto, en porcentaje de su propia altura. */
const PARALLAX_SHIFT = 6;

/** Parte de la sección que debe verse para lanzar la secuencia (0 a 1). */
const VISIBILITY_THRESHOLD = 0.15;

/**
 * Bloques internos de una tarjeta, en el orden en que deben aparecer.
 * @type {string[]}
 */
const CONTENT_SELECTORS = [
  '.product-card__head',
  '.product-card__identity',
  '.product-card__metric',
  '.product-card__points',
  '.product-card__ideal',
  '.product-card__action',
];

/**
 * Reúne los bloques internos de una tarjeta que sí existen en el DOM.
 * @param {Element} card - Tarjeta de la línea de producto.
 * @returns {Element[]} Bloques en orden de aparición.
 */
function collectContent(card) {
  return CONTENT_SELECTORS.map((selector) => card.querySelector(selector)).filter(
    /** @returns {element is Element} */ (element) => element !== null
  );
}

/**
 * Deja la sección en su estado inicial, antes de que entre en pantalla.
 * @param {Element[]} cards - Tarjetas de la sección.
 * @returns {void}
 */
function setInitialState(cards) {
  gsap.set(cards, { opacity: 0, y: CARD_OFFSET_Y, scale: CARD_SCALE_FROM });
  for (const card of cards) {
    gsap.set(collectContent(card), { opacity: 0, y: CONTENT_OFFSET_Y });
  }
}

/**
 * Reproduce la entrada: primero cada tarjeta, luego su contenido.
 * @param {Element[]} cards - Tarjetas de la sección.
 * @returns {void}
 */
function playReveal(cards) {
  const timeline = gsap.timeline({ defaults: { ease: EASES.reveal } });

  cards.forEach((card, index) => {
    const start = index * CARD_STAGGER;
    timeline.to(
      card,
      { opacity: 1, y: 0, scale: 1, duration: DURATIONS.slow, clearProps: 'scale' },
      start
    );
    timeline.to(
      collectContent(card),
      {
        opacity: 1,
        y: 0,
        duration: DURATIONS.base,
        stagger: CONTENT_STAGGER,
      },
      start + CONTENT_DELAY
    );
  });
}

/**
 * Activa el paralaje muy leve de la fotografía de fondo.
 * @param {Element} section - Sección de líneas de producto.
 * @returns {void}
 */
function setupPhotoParallax(section) {
  const photo = section.querySelector('.product-lines__photo');
  if (!photo) {
    return;
  }
  gsap.fromTo(
    photo,
    { yPercent: PARALLAX_SHIFT * -1 },
    {
      yPercent: PARALLAX_SHIFT,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.5,
      },
    }
  );
}

/**
 * Activa la entrada escalonada y el paralaje de las líneas de producto.
 * @returns {void}
 * @example
 * setupProductLinesReveal();
 */
export function setupProductLinesReveal() {
  if (prefersReducedMotion()) {
    return;
  }

  const section = document.querySelector('.product-lines');
  if (!section) {
    return;
  }

  const cards = Array.from(section.querySelectorAll('.product-card'));
  if (cards.length === 0) {
    return;
  }

  setupPhotoParallax(section);

  // Sin soporte de IntersectionObserver no se oculta nada: contenido visible.
  if (typeof IntersectionObserver === 'undefined') {
    return;
  }

  setInitialState(cards);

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
        playReveal(cards);
      }
    },
    { threshold: VISIBILITY_THRESHOLD }
  );
  observer.observe(section);
}
