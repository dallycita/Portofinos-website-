// @ts-check

/**
 * ideal.js — Sección "Ideal para" como acordeón con diagrama sincronizado.
 *
 * Dos columnas: a la izquierda el diagrama isométrico de la nave con un
 * marcador por perfil; a la derecha los perfiles numerados. Solo uno está
 * abierto a la vez y su marcador queda resaltado. Al cargar abre el primero.
 *
 * El acordeón es contenido, no adorno: se maneja con teclado, cada cabecera es
 * un `<button>` real con `aria-expanded`, y el movimiento (300 ms) lo hace el
 * CSS, de modo que la sección funciona aunque falle cualquier animación. Los
 * marcadores del diagrama son un atajo con el ratón, no el único camino.
 *
 * Lee los perfiles de `data/site-content.js`.
 *
 * @module sections/ideal
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createIsoDiagram } from '../components/iso-diagram.js';
import { idealProfiles } from '../data/site-content.js';

/** Clase que marca el paso abierto. */
const ACTIVE_CLASS = 'is-active';

/**
 * Crea un paso del acordeón.
 * @param {import('../data/site-content.js').IdealProfile} profile - Perfil.
 * @param {number} index - Posición (0..n-1) para numerar y enlazar.
 * @returns {HTMLLIElement} Paso de la lista.
 */
function createStep(profile, index) {
  const panelId = `ideal-paso-${index + 1}`;
  const number = createElement('span', {
    className: 'ideal-step__number data-figure--condensed',
    text: String(index + 1).padStart(2, '0'),
    attrs: { 'aria-hidden': 'true' },
  });
  const title = createElement('span', {
    className: 'ideal-step__title',
    text: profile.title,
  });

  const head = createElement('button', {
    className: 'ideal-step__head',
    children: [number, title],
    attrs: {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      'data-step-head': String(index),
    },
  });

  const panel = createElement('div', {
    className: 'ideal-step__panel',
    attrs: { id: panelId },
    children: [
      createElement('p', {
        className: 'ideal-step__desc',
        text: profile.description,
      }),
    ],
  });

  return /** @type {HTMLLIElement} */ (
    createElement('li', {
      className: 'ideal-step',
      children: [head, panel],
    })
  );
}

/**
 * Deja abierto un solo paso y resalta su marcador.
 * @param {HTMLElement} section - Sección que contiene pasos y diagrama.
 * @param {number} activeIndex - Paso que queda abierto.
 * @returns {void}
 */
function openStep(section, activeIndex) {
  const steps = Array.from(section.querySelectorAll('.ideal-step'));
  steps.forEach((step, index) => {
    const isActive = index === activeIndex;
    step.classList.toggle(ACTIVE_CLASS, isActive);
    step
      .querySelector('.ideal-step__head')
      ?.setAttribute('aria-expanded', String(isActive));
  });

  const markers = Array.from(section.querySelectorAll('[data-step-marker]'));
  markers.forEach((marker, index) => {
    marker.classList.toggle(ACTIVE_CLASS, index === activeIndex);
  });
}

/**
 * Conecta cabeceras y marcadores con el estado del acordeón.
 * @param {HTMLElement} section - Sección montada.
 * @returns {void}
 */
function setupSteps(section) {
  section.addEventListener('click', (event) => {
    const target = /** @type {Element} */ (event.target);
    const control = target.closest('[data-step-head], [data-step-marker]');
    if (!control) {
      return;
    }
    const raw =
      control.getAttribute('data-step-head') ?? control.getAttribute('data-step-marker');
    openStep(section, Number(raw));
  });

  openStep(section, 0);
}

/**
 * Crea la sección "Ideal para".
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createIdealSection());
 */
export function createIdealSection() {
  const heading = createSectionHeading({
    eyebrow: 'Ideal para',
    title: 'Pensado para operaciones que',
    titleAccent: 'no pueden detenerse',
    id: 'ideal-para-title',
  });

  const diagram = createElement('div', {
    className: 'ideal__diagram',
    children: [createIsoDiagram(idealProfiles.length)],
  });

  const steps = createElement('ul', {
    className: 'ideal-steps',
    children: idealProfiles.map(createStep),
  });

  const section = createElement('section', {
    className: 'section section--white ideal',
    attrs: { id: 'ideal-para', 'aria-labelledby': 'ideal-para-title' },
    children: [
      createElement('div', {
        className: 'container',
        children: [
          heading,
          createElement('div', {
            className: 'ideal__grid',
            children: [diagram, steps],
          }),
        ],
      }),
    ],
  });

  setupSteps(section);
  return section;
}
