// @ts-check

/**
 * smooth-scroll.js — Scroll suave con Lenis, integrado con ScrollTrigger.
 *
 * Mantiene el scroll nativo (no rompe `position: sticky`) y sincroniza a Lenis
 * con el reloj de GSAP para que ScrollTrigger quede perfectamente acompasado.
 * Se desactiva con `prefers-reduced-motion`: en ese caso el scroll queda nativo.
 * Expone la instancia activa para que el menú pueda desplazar con suavidad a las
 * anclas internas.
 *
 * @module animations/smooth-scroll
 */

import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(ScrollTrigger);

/** Instancia de Lenis activa, o `null` si el scroll suave está desactivado. */
let activeLenis = /** @type {Lenis | null} */ (null);

/**
 * Devuelve la instancia de Lenis en uso, si el scroll suave está activo.
 * @returns {Lenis | null} La instancia activa, o `null`.
 * @example
 * getActiveLenis()?.scrollTo(0, { immediate: true });
 */
export function getActiveLenis() {
  return activeLenis;
}

/**
 * Inicializa el scroll suave. Es idempotente: si ya hay una instancia, la devuelve.
 * @returns {Lenis | null} La instancia de Lenis, o `null` con movimiento reducido.
 * @example
 * const lenis = setupSmoothScroll();
 */
export function setupSmoothScroll() {
  if (activeLenis) {
    return activeLenis;
  }
  if (prefersReducedMotion()) {
    return null;
  }

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  // Un solo reloj (el de GSAP) mueve a Lenis: evita dos bucles de animación.
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  activeLenis = lenis;
  return lenis;
}

/**
 * Devuelve la instancia de Lenis activa, si existe.
 * @returns {Lenis | null} Instancia activa o `null`.
 */
export function getLenis() {
  return activeLenis;
}

/**
 * Desplaza suavemente hasta un elemento objetivo; si no hay Lenis, usa el salto nativo.
 * @param {string} targetSelector - Selector del destino (p. ej. '#bodegas').
 * @param {number} [offset] - Compensación en píxeles (p. ej. para el menú fijo).
 * @returns {void}
 */
export function scrollToTarget(targetSelector, offset = 0) {
  if (activeLenis) {
    activeLenis.scrollTo(targetSelector, { offset });
    return;
  }
  const target = document.querySelector(targetSelector);
  if (target) {
    target.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
}
