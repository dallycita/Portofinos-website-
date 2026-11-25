// @ts-check

/**
 * chapter-progress.js — Indicador de progreso por capítulos (01–05).
 *
 * Un riel fino a la derecha con los capítulos numerados; el activo se resalta
 * según la sección visible (con `IntersectionObserver`) y al hacer clic se
 * desplaza con suavidad hacia su sección. Es el hilo narrativo del sitio
 * (ver BRIEF §4.2). Se oculta en pantallas pequeñas por espacio.
 *
 * @module components/chapter-progress
 */

import { createElement } from '../utils/dom.js';
import { chapters } from '../data/site-content.js';
import { scrollToTarget } from '../animations/smooth-scroll.js';

/**
 * Monta el indicador de capítulos y lo sincroniza con el scroll.
 * @returns {void}
 * @example
 * setupChapterProgress();
 */
export function setupChapterProgress() {
  /** @type {Map<string, HTMLButtonElement>} */
  const buttonsByTarget = new Map();

  const items = chapters.map((chapter) => {
    const number = createElement('span', {
      className: 'chapter-progress__number data-figure--condensed',
      text: chapter.number,
    });
    const label = createElement('span', {
      className: 'chapter-progress__label',
      text: chapter.label,
    });
    const button = createElement('button', {
      className: 'chapter-progress__link',
      attrs: {
        type: 'button',
        'aria-label': `Capítulo ${chapter.number}: ${chapter.label}`,
      },
      children: [number, label],
    });
    button.addEventListener('click', () => scrollToTarget(`#${chapter.targetId}`, -80));
    buttonsByTarget.set(chapter.targetId, button);
    return createElement('li', {
      className: 'chapter-progress__item',
      children: [button],
    });
  });

  const nav = createElement('nav', {
    className: 'chapter-progress',
    attrs: { 'aria-label': 'Progreso por capítulos' },
    children: [
      createElement('ol', { className: 'chapter-progress__list', children: items }),
    ],
  });
  document.body.append(nav);

  // Resalta el capítulo cuya sección ocupa el centro de la pantalla.
  const sections = chapters
    .map((chapter) => document.getElementById(chapter.targetId))
    .filter((section) => section !== null);

  /**
   * Marca un capítulo como activo y desmarca los demás.
   * @param {string} targetId - Id de la sección activa.
   * @returns {void}
   */
  function setActive(targetId) {
    for (const [id, button] of buttonsByTarget) {
      const isActive = id === targetId;
      button.classList.toggle('chapter-progress__link--active', isActive);
      button.setAttribute('aria-current', isActive ? 'true' : 'false');
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) {
        setActive(visible.target.id);
      }
    },
    { rootMargin: '-40% 0px -40% 0px', threshold: [0, 0.25, 0.5, 1] }
  );

  sections.forEach((section) => observer.observe(section));
}
