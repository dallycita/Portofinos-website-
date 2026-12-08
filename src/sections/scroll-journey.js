// @ts-check

/**
 * scroll-journey.js — Sección "El recorrido": del acceso hasta el andén.
 *
 * Presenta el recorrido por el parque como un plano fijo (la planta de conjunto
 * real) acompañado de las etapas numeradas: ingreso, garita, patio, vía interna y
 * andén. El plano se mantiene a la vista (sticky) mientras se leen las etapas. Es
 * una secuencia real, por eso va numerada. Los textos salen de `data/`.
 *
 * @module sections/scroll-journey
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { journeyStages } from '../data/site-content.js';

/** Ruta del plano de conjunto (ya adaptado al nombre Portofino). */
const PLAN_IMAGE = '/images/galeria-planta-conjunto.webp';

/**
 * Crea una etapa del recorrido (número + título + texto).
 * @param {import('../data/site-content.js').JourneyStage} stage - Etapa.
 * @param {number} index - Posición (0..n-1) para numerar.
 * @returns {HTMLLIElement} Etapa del recorrido.
 */
function createStep(stage, index) {
  const number = createElement('span', {
    className: 'journey__step-number data-figure--condensed',
    text: String(index + 1).padStart(2, '0'),
  });
  const body = createElement('div', {
    className: 'journey__step-body',
    children: [
      createElement('h3', { className: 'journey__step-title', text: stage.title }),
      createElement('p', { className: 'journey__step-text', text: stage.text }),
    ],
  });
  return createElement('li', {
    className: 'journey__step',
    children: [number, body],
  });
}

/**
 * Crea la sección del recorrido.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createScrollJourneySection());
 */
export function createScrollJourneySection() {
  const heading = createSectionHeading({
    eyebrow: 'El recorrido',
    title: 'Del acceso en la autopista hasta',
    titleAccent: 'tu andén',
    id: 'recorrido-title',
    intro:
      'Un único ingreso desde la autopista, garita de control, vía interna de doble sentido y patio de maniobras conducen hasta la puerta de cada bodega.',
  });

  const media = createElement('figure', {
    className: 'journey__media',
    children: [
      createElement('img', {
        className: 'journey__plan',
        attrs: {
          src: PLAN_IMAGE,
          alt: 'Plano de conjunto del Parque Industrial Portofino: bodegas, vía interna, patio de maniobras, garita y acceso a la Autopista Los Altos.',
          loading: 'lazy',
          decoding: 'async',
        },
      }),
    ],
  });

  const steps = createElement('ol', {
    className: 'journey__steps',
    children: journeyStages.map(createStep),
  });

  const layout = createElement('div', {
    className: 'journey__layout',
    children: [media, steps],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  return createElement('section', {
    className: 'section section--surface scroll-journey',
    attrs: { id: 'recorrido', 'aria-labelledby': 'recorrido-title' },
    children: [inner],
  });
}

/**
 * El recorrido es estático y accesible: no requiere activación. Se conserva la
 * firma por compatibilidad con el arranque en `main.js`.
 * @returns {void}
 */
export function setupScrollJourney() {}
