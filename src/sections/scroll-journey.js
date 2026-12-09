// @ts-check

/**
 * scroll-journey.js — Sección del recorrido 3D guiado por scroll.
 *
 * Pieza interactiva, ubicada tras las bodegas: una escena fijada (pin) por la que
 * la cámara avanza con el scroll mientras aparece el texto de cada etapa del
 * recorrido (del acceso en la autopista hasta el andén). El 3D se carga con
 * `import()` cuando la sección se acerca, solo con WebGL y sin movimiento
 * reducido; si no, se muestra el plano estático y las etapas como una lista
 * legible (respaldo accesible). Los textos vienen de `data/site-content.js`.
 *
 * @module sections/scroll-journey
 */

import { createElement, query } from '../utils/dom.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';
import { journeyStages } from '../data/site-content.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { prefersReducedMotion } from '../utils/environment.js';

/**
 * Crea el texto de una etapa (número, título y descripción).
 * @param {import('../data/site-content.js').JourneyStage} stage - Etapa.
 * @param {number} index - Posición (0..n-1) para numerar.
 * @returns {HTMLElement} Artículo de la etapa.
 */
function createCaption(stage, index) {
  const number = createElement('span', {
    className: 'scroll-journey__caption-number data-figure--condensed',
    text: String(index + 1).padStart(2, '0'),
  });
  const title = createElement('h3', {
    className: 'scroll-journey__caption-title',
    text: stage.title,
  });
  const text = createElement('p', {
    className: 'scroll-journey__caption-text',
    text: stage.text,
  });
  return createElement('article', {
    className: 'scroll-journey__caption',
    attrs: { 'data-stage': String(index) },
    children: [number, title, text],
  });
}

/**
 * Crea el respaldo estático: plano del parque y las etapas como lista.
 * @returns {HTMLElement} Contenedor del respaldo.
 */
function createFallback() {
  const plan = createElement('div', { className: 'scroll-journey__plan' });
  plan.innerHTML = buildFloorPlanMarkup('recorrido');

  const list = createElement('ol', {
    className: 'scroll-journey__list',
    children: journeyStages.map((stage, index) =>
      createElement('li', {
        className: 'scroll-journey__list-item',
        children: [
          createElement('span', {
            className: 'scroll-journey__list-number data-figure--condensed',
            text: String(index + 1).padStart(2, '0'),
          }),
          createElement('div', {
            children: [
              createElement('h3', {
                className: 'scroll-journey__caption-title',
                text: stage.title,
              }),
              createElement('p', {
                className: 'scroll-journey__caption-text',
                text: stage.text,
              }),
            ],
          }),
        ],
      })
    ),
  });

  return createElement('div', {
    className: 'scroll-journey__fallback',
    children: [plan, list],
  });
}

/**
 * Crea la sección del recorrido.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createScrollJourneySection());
 */
export function createScrollJourneySection() {
  const eyebrow = createElement('p', {
    className: 'eyebrow scroll-journey__eyebrow',
    text: 'El recorrido',
  });

  const captions = createElement('div', {
    className: 'scroll-journey__captions',
    children: journeyStages.map(createCaption),
  });

  const host = createElement('div', {
    className: 'scroll-journey__canvas',
    attrs: { 'aria-hidden': 'true' },
  });

  const overlay = createElement('div', {
    className: 'scroll-journey__overlay container',
    children: [eyebrow, captions],
  });

  const stage = createElement('div', {
    className: 'scroll-journey__stage',
    children: [host, overlay],
  });

  return createElement('section', {
    className: 'scroll-journey',
    attrs: { id: 'recorrido', 'aria-label': 'Recorrido por el parque' },
    children: [stage, createFallback()],
  });
}

/**
 * Activa el recorrido 3D guiado por scroll. Debe llamarse tras montar la sección.
 * @returns {void}
 * @example
 * setupScrollJourney();
 */
export function setupScrollJourney() {
  const section = /** @type {HTMLElement | null} */ (query('.scroll-journey'));
  const stage = /** @type {HTMLElement | null} */ (query('.scroll-journey__stage'));
  const host = /** @type {HTMLElement | null} */ (query('.scroll-journey__canvas'));
  if (!section || !stage || !host) {
    return;
  }

  // Sin WebGL o con movimiento reducido: respaldo estático con las etapas.
  if (prefersReducedMotion() || !isWebglAvailable()) {
    section.classList.add('scroll-journey--static');
    return;
  }

  const captions = /** @type {HTMLElement[]} */ (
    Array.from(section.querySelectorAll('.scroll-journey__caption'))
  );
  const stageKeys = journeyStages.map((stage) => stage.key);

  /**
   * Marca activa la etapa indicada y desmarca las demás.
   * @param {number} index - Índice de la etapa activa.
   * @returns {void}
   */
  function setActiveCaption(index) {
    captions.forEach((caption, captionIndex) => {
      caption.classList.toggle('scroll-journey__caption--active', captionIndex === index);
    });
  }

  let state = /** @type {'idle' | 'loading' | 'ready'} */ ('idle');

  const observer = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || state !== 'idle') {
        return;
      }
      state = 'loading';
      section.classList.add('scroll-journey--live');
      try {
        const { createScrollJourney } = await import('../three/site-map-3d/journey.js');
        await createScrollJourney({
          host,
          trigger: section,
          pinTarget: stage,
          stageKeys,
          onActiveChange: setActiveCaption,
        });
        state = 'ready';
      } catch (error) {
        // Si falla, se vuelve al respaldo estático y no se reintenta.
        console.error('No se pudo iniciar el recorrido 3D:', error);
        section.classList.remove('scroll-journey--live');
        section.classList.add('scroll-journey--static');
        state = 'idle';
        observer.disconnect();
      }
    },
    { rootMargin: '200px' }
  );

  observer.observe(section);
}
