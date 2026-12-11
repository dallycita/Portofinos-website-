// @ts-check

/**
 * gallery.js — Sección "El parque en imágenes".
 *
 * Los renders se presentan como una secuencia: cada fotografía entra a pantalla
 * completa y, al quedar fija, se recoge hacia un costado mientras su texto
 * aparece en el otro. Los lados se alternan foto a foto. El plano de conjunto no
 * entra en la secuencia: es un dibujo técnico y se muestra completo al cierre,
 * sin recorte.
 *
 * Aquí solo se construye el marcado y el estado final (foto al costado, texto
 * legible). El movimiento lo añade `animations/gallery-scenes.js`, de modo que
 * sin JavaScript o con `prefers-reduced-motion` la sección ya se lee bien.
 *
 * Los datos salen de `data/renders.js`.
 *
 * @module sections/gallery
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { galleryViews } from '../data/renders.js';
import { legalNotice } from '../data/site-content.js';

/**
 * Decide a qué costado se recoge la fotografía de una escena.
 * @param {number} index - Posición de la escena en la secuencia.
 * @returns {'left' | 'right'} Costado donde queda la fotografía.
 */
function sideForIndex(index) {
  return index % 2 === 0 ? 'left' : 'right';
}

/** Separador con el que los títulos de `data/renders.js` parten en dos ideas. */
const TITLE_SEPARATOR = ' · ';

/**
 * Crea el titular de una escena.
 *
 * Los títulos del catálogo vienen en dos partes separadas por un punto medio
 * ("Calle de servicio · bodegas en operación"). La segunda parte se compone en
 * itálica **dentro de la misma frase**, sin salto de línea: la itálica sola
 * marca el énfasis, como en una cita editorial, así que el punto medio sobra y
 * se omite — colgaba al final del renglón. El dato no cambia: solo cambia cómo
 * se compone.
 * @param {string} title - Título completo de la vista.
 * @returns {HTMLElement} Titular con su énfasis en itálica.
 */
function createSceneTitle(title) {
  const separatorIndex = title.indexOf(TITLE_SEPARATOR);
  if (separatorIndex === -1) {
    return createElement('h3', { className: 'gallery-scene__title', text: title });
  }

  const lead = title.slice(0, separatorIndex);
  const accent = title.slice(separatorIndex + TITLE_SEPARATOR.length);
  return createElement('h3', {
    className: 'gallery-scene__title',
    children: [
      document.createTextNode(`${lead} `),
      createElement('span', { className: 'gallery-scene__title-accent', text: accent }),
    ],
  });
}

/**
 * Crea el panel de texto de una escena.
 * @param {import('../data/renders.js').RenderView} view - Vista.
 * @returns {HTMLElement} Panel con código, título y descripción.
 */
function createScenePanel(view) {
  return createElement('div', {
    className: 'gallery-scene__panel',
    children: [
      createElement('p', { className: 'gallery-scene__code', text: view.code }),
      createSceneTitle(view.title),
      createElement('p', { className: 'gallery-scene__caption', text: view.caption }),
    ],
  });
}

/**
 * Crea una escena a pantalla completa con su fotografía y su texto.
 * @param {import('../data/renders.js').RenderView} view - Vista con imagen.
 * @param {number} index - Posición en la secuencia (decide el costado).
 * @returns {HTMLElement} Escena.
 */
function createScene(view, index) {
  const side = sideForIndex(index);

  const image = createElement('img', {
    className: 'gallery-scene__image',
    attrs: {
      src: /** @type {string} */ (view.image),
      alt: view.alt,
      // La primera escena puede entrar en pantalla pronto: se carga antes.
      loading: index === 0 ? 'eager' : 'lazy',
      decoding: 'async',
    },
  });

  const media = createElement('div', {
    className: 'gallery-scene__media',
    children: [image],
  });

  const stage = createElement('div', {
    className: 'gallery-scene__stage',
    children: [media, createScenePanel(view)],
  });

  return createElement('article', {
    className: `gallery-scene gallery-scene--${side}`,
    attrs: { 'data-gallery-scene': side },
    children: [stage],
  });
}

/**
 * Crea la figura de cierre con el plano de conjunto, completo y sin recorte.
 * @param {import('../data/renders.js').RenderView} view - Vista del plano.
 * @returns {HTMLElement} Figura del plano.
 */
function createPlanFigure(view) {
  const image = createElement('img', {
    className: 'gallery__image',
    attrs: {
      src: /** @type {string} */ (view.image),
      alt: view.alt,
      loading: 'lazy',
      decoding: 'async',
    },
  });

  const caption = createElement('figcaption', {
    className: 'gallery__overlay',
    children: [
      createElement('h3', { className: 'gallery__title', text: view.title }),
      createElement('p', { className: 'gallery__text', text: view.caption }),
    ],
  });

  return createElement('figure', {
    className: 'gallery__figure gallery__figure--plan',
    children: [
      createElement('div', {
        className: 'gallery__media gallery__media--wide',
        children: [image],
      }),
      caption,
    ],
  });
}

/**
 * Crea la sección de galería.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createGallerySection());
 */
export function createGallerySection() {
  const heading = createSectionHeading({
    eyebrow: 'Galería',
    title: 'El parque en',
    titleAccent: 'imágenes',
    id: 'galeria-title',
    intro:
      'Bodegas, calle de servicio, patio de maniobras y la planta de conjunto: así se ve y así opera el parque.',
    onDark: true,
  });

  // Las fotografías van a la secuencia; el plano (wide) se reserva al cierre.
  const photoViews = galleryViews.filter((view) => view.image && !view.wide);
  const planView = galleryViews.find((view) => view.image && view.wide);

  const scenes = createElement('div', {
    className: 'gallery__scenes',
    children: photoViews.map(createScene),
  });

  /** @type {HTMLElement[]} */
  const closing = [];
  if (planView) {
    closing.push(createPlanFigure(planView));
  }
  closing.push(createElement('p', { className: 'gallery__legal', text: legalNotice }));

  return createElement('section', {
    className: 'section section--green gallery',
    attrs: { id: 'galeria', 'aria-labelledby': 'galeria-title' },
    children: [
      createElement('div', { className: 'container', children: [heading] }),
      scenes,
      createElement('div', { className: 'container', children: closing }),
    ],
  });
}
