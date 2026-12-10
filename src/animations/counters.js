// @ts-check

/**
 * counters.js — Cifras que cuentan hacia su valor al entrar en pantalla.
 *
 * Anima las cifras de la banda plata desde cero hasta su valor final, con el
 * mismo formato (separador de miles y decimales) que tienen en los datos. Las
 * cifras no numéricas (p. ej. "Directo") se dejan intactas. Con movimiento
 * reducido no se anima: la cifra se muestra de una vez.
 *
 * @module animations/counters
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(ScrollTrigger);

/** Selector de las cifras a animar. */
const COUNTER_SELECTOR = '.stats__value';

/** Duración del conteo, en segundos: pausado para que la cifra se lea subir. */
const COUNT_DURATION_SECONDS = 1.8;

/** Parte de la pantalla a partir de la cual la cifra ya se considera vista. */
const REVEAL_RATIO = 0.9;

/**
 * Indica si la cifra ya está a la vista (o ha quedado atrás) al arrancar.
 *
 * Si la página se abre a mitad de recorrido (un enlace con ancla, por ejemplo),
 * la cifra nunca cruzaría su disparador y se quedaría congelada en cero.
 * @param {HTMLElement} element - Elemento con la cifra.
 * @returns {boolean} `true` si ya no tiene sentido esperar al scroll.
 */
function isAlreadyInView(element) {
  return element.getBoundingClientRect().top < window.innerHeight * REVEAL_RATIO;
}

/**
 * Anima una cifra desde cero hasta su valor, respetando su formato original.
 * @param {HTMLElement} element - Elemento con la cifra como texto.
 * @returns {void}
 */
function animateCounter(element) {
  const originalText = element.textContent ?? '';
  const target = Number.parseFloat(originalText.replace(/,/g, ''));
  if (!Number.isFinite(target)) {
    return; // Cifras no numéricas (p. ej. "Directo") se quedan como están.
  }

  const decimals = originalText.includes('.')
    ? (originalText.split('.')[1] ?? '').length
    : 0;
  // El separador de miles solo se usa si la cifra original ya lo traía: así un
  // año como 2027 no se convierte en "2,027" y un metraje como 4,960 lo conserva.
  const formatter = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: originalText.includes(','),
  });

  // Ya a la vista al arrancar: se deja su valor final, sin animar desde cero.
  if (isAlreadyInView(element)) {
    return;
  }

  const state = { value: 0 };
  element.textContent = formatter.format(0);

  ScrollTrigger.create({
    trigger: element,
    start: 'top 90%',
    once: true,
    onEnter: () => {
      gsap.to(state, {
        value: target,
        duration: COUNT_DURATION_SECONDS,
        ease: 'power1.out',
        onUpdate: () => {
          element.textContent = formatter.format(state.value);
        },
      });
    },
  });
}

/**
 * Activa el contador animado en todas las cifras de la banda.
 * @returns {void}
 * @example
 * setupCounters();
 */
export function setupCounters() {
  const counters = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(COUNTER_SELECTOR))
  );
  if (prefersReducedMotion()) {
    return; // Las cifras ya están en su valor final en el HTML.
  }
  counters.forEach(animateCounter);
}
