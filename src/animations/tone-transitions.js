// @ts-check

/**
 * tone-transitions.js — Interpola el fondo entre tonos según la sección visible.
 *
 * Coloca una capa fija detrás del contenido y, cuando cada sección clara entra
 * en pantalla, lleva ese fondo a un tono distinto (claro → cálido → frío), de
 * modo que el sitio "juega con los shades" sin cortes. Las secciones fuertes
 * (verde, plata, 3D, pie) son opacas y tapan la capa, así que no se tocan. Con
 * `prefers-reduced-motion` no se anima: la capa se fija en el tono base.
 *
 * @module animations/tone-transitions
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATIONS } from './motion-tokens.js';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Secuencia de secciones claras y su tono objetivo. El tono es el nombre de una
 * variable CSS de `tokens.css`.
 * @type {Array<{ selector: string, tone: string }>}
 */
const TONE_SEQUENCE = [
  { selector: '.brand-statement', tone: '--color-surface' },
  { selector: '#conectividad', tone: '--color-white' },
  { selector: '#seguridad', tone: '--tone-warm' },
  { selector: '#bodegas', tone: '--tone-cool' },
  { selector: '#ideal-para', tone: '--tone-warm' },
  { selector: '#contacto', tone: '--color-white' },
];

/**
 * Resuelve el valor de color de una variable CSS a un color concreto.
 * @param {string} variableName - Nombre de la variable (p. ej. '--tone-warm').
 * @returns {string} Color resuelto (p. ej. '#efeae1').
 */
function resolveColor(variableName) {
  return getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
}

/**
 * Activa las transiciones de tono del fondo.
 * @returns {void}
 * @example
 * setupToneTransitions();
 */
export function setupToneTransitions() {
  const tone = document.createElement('div');
  tone.className = 'page-tone';
  tone.setAttribute('aria-hidden', 'true');
  document.body.prepend(tone);
  document.body.classList.add('has-tone-layer');

  const baseColor = resolveColor('--color-surface');
  tone.style.backgroundColor = baseColor;

  const reduced = prefersReducedMotion();

  for (const step of TONE_SEQUENCE) {
    const section = document.querySelector(step.selector);
    if (!(section instanceof HTMLElement)) {
      continue;
    }
    // La sección se vuelve transparente para dejar ver la capa de tono.
    section.classList.add('is-tone-managed');

    if (reduced) {
      continue;
    }

    const color = resolveColor(step.tone);
    ScrollTrigger.create({
      trigger: section,
      start: 'top 60%',
      end: 'bottom 40%',
      onEnter: () => gsap.to(tone, { backgroundColor: color, duration: DURATIONS.slow }),
      onEnterBack: () =>
        gsap.to(tone, { backgroundColor: color, duration: DURATIONS.slow }),
    });
  }
}
