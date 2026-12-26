// @ts-check

/**
 * phases.js — Lámina de las dos fases del parque.
 *
 * Una página de respiro después de la presentación de Sells y Logistic: fondo
 * marfil, dos columnas simétricas y una sola palabra en cada una. Las
 * fotografías son el contenido; no hay descripciones, botones ni flechas.
 *
 * La entrada reutiliza el movimiento de la casa: el rótulo asoma desde abajo,
 * el filete dorado se dibuja de izquierda a derecha y la fotografía se descubre
 * con el mismo barrido y el mismo acercamiento del panorama de las tipologías.
 *
 * @module sections/phases
 */

import { createElement } from '../utils/dom.js';
import { projectPhases } from '../data/site-content.js';

/** Parte visible que debe entrar en cuadro para disparar la entrada. */
const REVEAL_RATIO = 0.22;

/**
 * Crea la columna de una fase: rótulo, filete y fotografía.
 * @param {import('../data/site-content.js').ProjectPhase} phase - Fase que mostrar.
 * @param {number} index - Posición en la lámina, para escalonar la entrada.
 * @returns {HTMLElement} Columna lista para insertar.
 */
function createPhase(phase, index) {
  const photo = createElement('img', {
    className: 'phases__photo',
    attrs: {
      src: phase.photo.src,
      alt: phase.photo.alt,
      width: String(phase.photo.width),
      height: String(phase.photo.height),
      loading: 'lazy',
      decoding: 'async',
    },
  });

  return createElement('li', {
    className: 'phases__item',
    attrs: { style: `--phase-index:${index}` },
    children: [
      createElement('h2', { className: 'phases__title', text: phase.title }),
      createElement('span', {
        className: 'phases__line',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('figure', { className: 'phases__frame', children: [photo] }),
    ],
  });
}

/**
 * Crea la sección de las dos fases.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * main.append(createPhasesSection());
 */
export function createPhasesSection() {
  return createElement('section', {
    className: 'section phases',
    attrs: { id: 'fases', 'aria-label': 'Fase 1 y Fase 2' },
    children: [
      createElement('div', {
        className: 'container',
        children: [
          createElement('ol', {
            className: 'phases__list',
            children: projectPhases.map(createPhase),
          }),
        ],
      }),
    ],
  });
}

/**
 * Enciende la entrada de la lámina cuando asoma en pantalla.
 *
 * El movimiento se prepara solo si hay permiso para animar; si no, la lámina
 * nace visible y quieta. Una vez descubierta se queda así: no se repite al
 * volver a pasar.
 * @returns {void}
 * @example
 * setupPhases();
 */
export function setupPhases() {
  const section = document.querySelector('.phases');
  if (!(section instanceof HTMLElement) || typeof IntersectionObserver === 'undefined') {
    return;
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  section.classList.add('phases--prepared');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < REVEAL_RATIO) continue;
        section.classList.add('phases--revealed');
        observer.disconnect();
      }
    },
    { threshold: REVEAL_RATIO }
  );
  observer.observe(section);
}
