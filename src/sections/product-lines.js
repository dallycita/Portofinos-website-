// @ts-check

/** Presentación editorial de las tipologías Sells y Logistic. */
import { createElement } from '../utils/dom.js';
import {
  legalNotice,
  productLines,
  productLinesContent as copy,
} from '../data/site-content.js';

const TITLE_ID = 'lineas-title';

/**
 * Crea la etiqueta editorial de un bloque de información.
 * @param {string} text - Texto de la etiqueta.
 * @returns {HTMLParagraphElement} Etiqueta.
 */
function createLabel(text) {
  return createElement('p', { className: 'product-lines__label', text });
}

/**
 * Crea las dos instancias de la flecha para el relevo de Solid Center.
 * @param {import('../data/site-content.js').ProductLine['action']} action - Enlace comercial.
 * @returns {HTMLAnchorElement} Enlace de la tipología.
 */
function createAction(action) {
  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  arrow.setAttribute('viewBox', '0 0 24 24');
  arrow.setAttribute('class', 'product-card__arrow');
  arrow.setAttribute('focusable', 'false');
  arrow.innerHTML =
    '<path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" ' +
    'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>';
  const relay = /** @type {SVGSVGElement} */ (arrow.cloneNode(true));
  relay.classList.add('product-card__arrow--relay');

  return createElement('a', {
    className: 'product-card__action',
    attrs: { href: action.href },
    children: [
      createElement('span', {
        className: 'product-card__action-sweep',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('span', { text: action.label }),
      createElement('span', {
        className: 'product-card__arrows',
        attrs: { 'aria-hidden': 'true' },
        children: [arrow, relay],
      }),
    ],
  });
}

/**
 * Crea una fotografía del panorama. La primera se pide de inmediato; las demás
 * esperan a que la galería las necesite, para no descargarlas todas de golpe.
 * @param {import('../data/site-content.js').GalleryPhoto} photo - Fotografía.
 * @param {number} index - Posición dentro de la galería.
 * @returns {HTMLImageElement} Fotografía del panorama.
 */
function createPhoto(photo, index) {
  const isFirst = index === 0;
  return createElement('img', {
    className: `product-card__photo${isFirst ? ' is-current' : ''}`,
    attrs: {
      ...(isFirst ? { src: photo.src } : { 'data-src': photo.src }),
      alt: photo.alt,
      width: String(photo.width),
      height: String(photo.height),
      loading: 'lazy',
      decoding: 'async',
      ...(photo.full
        ? {
            'data-full': photo.full.src,
            'data-full-width': String(photo.full.width),
            'data-full-height': String(photo.full.height),
          }
        : {}),
      ...(isFirst ? {} : { 'aria-hidden': 'true' }),
    },
  });
}

/**
 * Crea un control circular de la galería, visible siempre sobre la fotografía.
 * @param {-1 | 1} step - Sentido del recorrido (atrás o adelante).
 * @param {string} label - Etiqueta accesible del control.
 * @returns {HTMLButtonElement} Control de la galería.
 */
function createGalleryControl(step, label) {
  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  arrow.setAttribute('viewBox', '0 0 24 24');
  arrow.setAttribute('class', 'product-gallery__arrow');
  arrow.setAttribute('focusable', 'false');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML =
    (step === 1 ? '<path d="M9 5l7 7-7 7"' : '<path d="M15 5l-7 7 7 7"') +
    ' fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round"/>';

  return createElement('button', {
    className: `product-gallery__control product-gallery__control--${step === 1 ? 'next' : 'prev'}`,
    attrs: { type: 'button', 'aria-label': label, 'data-gallery-step': String(step) },
    children: [arrow],
  });
}

/**
 * Enmarca la foto sin deformarla y deja que el nombre emerja desde el marfil.
 * @param {import('../data/site-content.js').ProductLine} line - Tipología.
 * @param {string} titleId - Identificador del nombre.
 * @returns {HTMLDivElement} Composición de la fotografía y el nombre.
 */
function createPanorama(line, titleId) {
  // El marco conserva la proporción de la primera fotografía aprobada: las
  // demás se encuadran dentro de ella, sin alterar la altura del panorama.
  const { width, height } = line.photo;
  const photos = [line.photo, ...(line.gallery ?? [])];
  const hasGallery = photos.length > 1;
  return createElement('div', {
    className: 'product-card__panorama',
    children: [
      createElement('div', {
        className: `product-card__frame${hasGallery ? ' product-gallery' : ''}`,
        attrs: {
          style: `--lines-photo-ratio: ${width / height}`,
          ...(hasGallery
            ? {
                'data-gallery': line.id,
                role: 'group',
                'aria-roledescription': 'galería',
              }
            : {}),
        },
        children: [
          ...photos.map(createPhoto),
          ...(hasGallery
            ? [
                createElement('button', {
                  className: 'product-gallery__zoom',
                  attrs: {
                    type: 'button',
                    'data-gallery-zoom': '',
                    'aria-label': `Ver la fotografía completa de ${line.name}`,
                  },
                }),
                createGalleryControl(-1, `Ver la fotografía anterior de ${line.name}`),
                createGalleryControl(1, `Ver la siguiente fotografía de ${line.name}`),
              ]
            : []),
        ],
      }),
      createElement('div', {
        className: 'product-card__nameplate',
        children: [
          createElement('div', {
            className: 'product-card__name-content',
            children: [
              createLabel(copy.category),
              createElement('h3', {
                className: 'product-card__name',
                attrs: { id: titleId },
                text: `${line.name}.`,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/**
 * Agrupa la fecha con el estado de obra para mantener su alineación en móvil.
 * @param {import('../data/site-content.js').ProductLine} line - Tipología.
 * @param {number} index - Posición de la tipología.
 * @returns {HTMLDivElement} Fase y estado comercial.
 */
function createMeta(line, index) {
  const [status, delivery] = line.status.split(' · ');
  return createElement('div', {
    className: 'product-card__meta',
    children: [
      createLabel(`${String(index + 1).padStart(2, '0')} — ${line.phase}`),
      createElement('p', {
        className: 'product-card__status',
        children: [
          createElement('span', {
            className: 'product-card__status-dot',
            attrs: { 'aria-hidden': 'true' },
          }),
          createElement('span', {
            children: delivery
              ? [
                  status,
                  ' ',
                  createElement('span', {
                    className: 'product-card__delivery',
                    children: [
                      createElement('span', {
                        className: 'product-card__status-divider',
                        text: '· ',
                        attrs: { 'aria-hidden': 'true' },
                      }),
                      delivery,
                    ],
                  }),
                ]
              : [status],
          }),
        ],
      }),
    ],
  });
}

/**
 * Construye las especificaciones y sus bloques editoriales en orden de lectura.
 * @param {import('../data/site-content.js').ProductLine} line - Tipología.
 * @returns {HTMLDivElement} Información comercial y técnica.
 */
function createDetails(line) {
  return createElement('div', {
    className: 'product-card__details',
    children: [
      createElement('div', {
        className: 'product-card__metric',
        children: [
          createLabel(line.areaLabel),
          createElement('p', {
            className: 'product-card__area',
            children: [
              line.area,
              ' ',
              createElement('span', {
                className: 'product-card__unit',
                text: copy.areaUnit,
              }),
            ],
          }),
          createElement('p', {
            className: 'product-card__area-note',
            text: line.areaNote,
          }),
        ],
      }),
      createElement('div', {
        className: 'product-card__specifications',
        children: [
          createLabel(copy.specifications),
          createElement('ul', {
            className: 'product-card__points',
            attrs: { role: 'list' },
            children: line.points.map((point) =>
              createElement('li', { className: 'product-card__point', text: point })
            ),
          }),
        ],
      }),
      createElement('div', {
        className: 'product-card__ideal',
        children: [createLabel(copy.ideal), createElement('p', { text: line.idealFor })],
      }),
      createAction(line.action),
    ],
  });
}

/**
 * Crea un panorama por bodega, con el mismo marcado en todas las pantallas.
 * @param {import('../data/site-content.js').ProductLine} line - Tipología.
 * @param {number} index - Posición de la tipología.
 * @returns {HTMLElement} Panorama de la bodega.
 */
function createProductLine(line, index) {
  const titleId = `lineas-${line.id}-title`;
  return createElement('article', {
    className: 'product-card',
    attrs: { 'aria-labelledby': titleId, 'data-product-line': line.id },
    children: [
      createPanorama(line, titleId),
      createMeta(line, index),
      createDetails(line),
    ],
  });
}

/**
 * Crea la presentación general de las dos tipologías.
 * @returns {HTMLElement} Sección de líneas de producto.
 * @example
 * document.querySelector('#contenido')?.append(createProductLinesSection());
 */
export function createProductLinesSection() {
  return createElement('section', {
    className: 'product-lines',
    attrs: { id: 'lineas', 'aria-labelledby': TITLE_ID },
    children: [
      createElement('div', {
        className: 'product-lines__inner container',
        children: [
          createElement('header', {
            className: 'product-lines__header',
            children: [
              createLabel(copy.eyebrow),
              createElement('h2', {
                className: 'product-lines__title',
                attrs: { id: TITLE_ID },
                children: [
                  `${copy.title} `,
                  createElement('em', {
                    className: 'product-lines__title-accent',
                    text: copy.titleAccent,
                  }),
                ],
              }),
            ],
          }),
          createElement('div', {
            className: 'product-lines__panoramas',
            children: productLines.map(createProductLine),
          }),
          createElement('p', { className: 'product-lines__legal', text: legalNotice }),
        ],
      }),
    ],
  });
}
