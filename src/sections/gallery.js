// @ts-check

/**
 * gallery.js — Sección "El parque en imágenes".
 *
 * Presenta los renders oficiales como una galería editorial sobre verde profundo:
 * una imagen destacada a lo ancho, una retícula de vistas y el plano de conjunto
 * como cierre. Cada imagen lleva su título superpuesto y revela la descripción al
 * pasar el cursor. Los datos salen de `data/renders.js`.
 *
 * @module sections/gallery
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { galleryViews } from '../data/renders.js';
import { legalNotice } from '../data/site-content.js';

/**
 * Crea el medio de una vista: la imagen real o un marcador con su código.
 * @param {import('../data/renders.js').RenderView} view - Vista.
 * @param {boolean} eager - Si debe cargarse de inmediato (imagen destacada).
 * @returns {HTMLElement} Contenedor del medio.
 */
function createMedia(view, eager) {
  if (view.image) {
    const image = createElement('img', {
      className: 'gallery__image',
      attrs: {
        src: view.image,
        alt: view.alt,
        loading: eager ? 'eager' : 'lazy',
        decoding: 'async',
      },
    });
    const mediaClass = view.wide
      ? 'gallery__media gallery__media--wide'
      : 'gallery__media';
    return createElement('div', { className: mediaClass, children: [image] });
  }

  // Marcador hasta que se entregue la imagen (no se inventa ninguna foto).
  const code = createElement('span', { className: 'gallery__code', text: view.code });
  const note = createElement('span', {
    className: 'gallery__pending',
    text: 'Imagen por confirmar',
  });
  return createElement('div', {
    className: 'gallery__media gallery__media--placeholder',
    children: [code, note],
  });
}

/**
 * Crea una figura de vista con su rótulo superpuesto.
 * @param {import('../data/renders.js').RenderView} view - Vista.
 * @param {number} index - Posición (0 = destacada).
 * @returns {HTMLElement} Figura.
 */
function createFigure(view, index) {
  const isFeature = index === 0;
  const overlay = createElement('figcaption', {
    className: 'gallery__overlay',
    children: [
      createElement('h3', { className: 'gallery__title', text: view.title }),
      createElement('p', { className: 'gallery__text', text: view.caption }),
    ],
  });

  const modifiers = ['gallery__figure'];
  if (isFeature) {
    modifiers.push('gallery__figure--feature');
  }
  if (view.wide) {
    modifiers.push('gallery__figure--plan');
  }

  return createElement('figure', {
    className: modifiers.join(' '),
    children: [createMedia(view, isFeature), overlay],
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

  const grid = createElement('div', {
    className: 'gallery__grid',
    children: galleryViews.map(createFigure),
  });

  const legal = createElement('p', { className: 'gallery__legal', text: legalNotice });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, grid, legal],
  });

  return createElement('section', {
    className: 'section section--green gallery',
    attrs: { id: 'galeria', 'aria-labelledby': 'galeria-title' },
    children: [inner],
  });
}
