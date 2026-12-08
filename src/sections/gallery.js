// @ts-check

/**
 * gallery.js — Sección "Galería": las vistas del parque.
 *
 * Muestra las vistas renderizadas (V-02 a V-09) con su descripción. Mientras no
 * se entreguen las imágenes, cada vista aparece como un marcador con su código;
 * cuando `image` tenga ruta, se muestra la foto real con su `alt`. Los textos
 * salen de `data/renders.js`. Incluye el aviso legal.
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
 * @returns {HTMLElement} Contenedor del medio.
 */
function createMedia(view) {
  if (view.image) {
    const image = createElement('img', {
      className: 'gallery__image',
      attrs: { src: view.image, alt: view.alt, loading: 'lazy', decoding: 'async' },
    });
    // El plano se muestra completo (contain); las fotos llenan el marco (cover).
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
 * Crea una figura de vista (medio + descripción).
 * @param {import('../data/renders.js').RenderView} view - Vista.
 * @returns {HTMLElement} Figura.
 */
function createFigure(view) {
  const caption = createElement('figcaption', {
    className: 'gallery__caption',
    children: [
      createElement('h3', { className: 'gallery__title', text: view.title }),
      createElement('p', { className: 'gallery__text', text: view.caption }),
    ],
  });
  return createElement('figure', {
    className: 'gallery__figure',
    children: [createMedia(view), caption],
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
    title: 'El parque en imágenes',
    id: 'galeria-title',
    intro:
      'Bodegas, calle de servicio, patio de maniobras y la planta de conjunto: así se ve y así opera el parque.',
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
    className: 'section section--white gallery',
    attrs: { id: 'galeria', 'aria-labelledby': 'galeria-title' },
    children: [inner],
  });
}
