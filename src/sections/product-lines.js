// @ts-check

/**
 * product-lines.js — Sección "Líneas de producto" (Fase 1 Sells y Fase 2 Logistic).
 *
 * Presenta las dos líneas de bodegas del parque como productos distintos: Sells
 * (Fase 1, módulos pequeños) y Logistic (Fase 2, naves grandes), con su rango de
 * metraje, estado y características clave.
 *
 * La composición sigue a la referencia: una fotografía del parque al fondo y dos
 * tarjetas grandes, escalonadas en vertical, que se apoyan sobre ella con el
 * borde superior translúcido para que no parezcan bloques pegados encima. La
 * entrada y el paralaje los pone `animations/product-lines-reveal`.
 *
 * El encabezado NO usa `components/section-heading`: aquí el titular convive con
 * la foto y comparte fila con la entradilla, así que se compone aparte para no
 * repetir el mismo bloque que abre las demás secciones.
 *
 * Lee los datos de `data/site-content.js`.
 *
 * @module sections/product-lines
 */

import { createElement } from '../utils/dom.js';
import { productLines } from '../data/site-content.js';

/** Fotografía de fondo: la bodega en operación, que es lo que se ofrece. */
const BACKDROP_IMAGE = '/images/galeria-bodega-02-operacion.webp';

/** Identificador del titular, al que apunta `aria-labelledby` de la sección. */
const TITLE_ID = 'lineas-title';

/** Aspa decorativa que abre cada etiqueta, como en la referencia. */
const CROSS_GLYPH = '✕';

/**
 * Crea la etiqueta superior de una tarjeta: aspa, número de orden y fase.
 * @param {string} phase - Nombre de la fase (p. ej. "Fase 1").
 * @param {number} index - Posición en la lista, desde cero.
 * @returns {HTMLElement} Etiqueta de la tarjeta.
 */
function createCardEyebrow(phase, index) {
  const order = String(index + 1).padStart(2, '0');
  return createElement('p', {
    className: 'product-card__eyebrow',
    children: [
      createElement('span', {
        className: 'product-card__cross',
        attrs: { 'aria-hidden': 'true' },
        text: CROSS_GLYPH,
      }),
      createElement('span', { text: `${order} — ${phase}` }),
    ],
  });
}

/**
 * Crea la tarjeta de una línea de producto.
 * @param {import('../data/site-content.js').ProductLine} line - Línea de producto.
 * @param {number} index - Posición en la lista, desde cero.
 * @returns {HTMLElement} Tarjeta de la línea.
 */
function createLineCard(line, index) {
  // Aro decorativo de la esquina: puro adorno, no se anuncia.
  const ring = createElement('span', {
    className: 'product-card__ring',
    attrs: { 'aria-hidden': 'true' },
  });
  const head = createElement('div', {
    className: 'product-card__head',
    children: [createCardEyebrow(line.phase, index), ring],
  });

  const name = createElement('h3', { className: 'product-card__name', text: line.name });
  const status = createElement('span', {
    className: 'product-card__status',
    text: line.status,
  });
  const identity = createElement('div', {
    className: 'product-card__identity',
    children: [name, status],
  });

  // Metraje como cifra protagonista: es el argumento que distingue cada línea.
  const metric = createElement('div', {
    className: 'product-card__metric',
    children: [
      createElement('span', {
        className: 'product-card__area data-figure--condensed',
        text: line.area,
      }),
      createElement('span', {
        className: 'product-card__area-note',
        text: line.areaNote,
      }),
    ],
  });

  const points = createElement('ul', {
    className: 'product-card__points',
    children: line.points.map((point) =>
      createElement('li', { className: 'product-card__point', text: point })
    ),
  });

  const ideal = createElement('p', {
    className: 'product-card__ideal',
    text: `Ideal para: ${line.idealFor}`,
  });

  const isLogistic = line.id === 'logistic';
  const action = createElement('a', {
    className: 'product-card__action',
    attrs: { href: isLogistic ? '#bodegas' : '#contacto' },
    children: [
      createElement('span', {
        text: isLogistic ? `Ver bodegas ${line.name}` : `Consultar bodegas ${line.name}`,
      }),
      createElement('span', {
        className: 'product-card__arrow',
        attrs: { 'aria-hidden': 'true' },
        text: '→',
      }),
    ],
  });

  // La línea Logistic (Fase 2) es el foco del sitio: tarjeta en verde profundo.
  const modifier = isLogistic ? ' product-card--flagship' : '';

  return createElement('article', {
    className: `product-card${modifier}`,
    children: [head, identity, metric, points, ideal, action],
  });
}

/**
 * Crea el encabezado propio de la sección: etiqueta arriba y, debajo, el titular
 * a la izquierda con la entradilla alineada a su pie, en la columna derecha.
 * @returns {HTMLElement} Bloque de encabezado.
 */
function createProductLinesHeader() {
  const eyebrow = createElement('p', {
    className: 'product-lines__eyebrow',
    children: [
      createElement('span', {
        className: 'product-lines__cross',
        attrs: { 'aria-hidden': 'true' },
        text: CROSS_GLYPH,
      }),
      createElement('span', { text: 'Líneas de producto' }),
    ],
  });

  const title = createElement('h2', {
    className: 'product-lines__title',
    attrs: { id: TITLE_ID },
    text: 'Dos tipos de bodega para ',
  });
  title.append(
    createElement('em', {
      className: 'product-lines__title-accent',
      text: 'cada operación',
    })
  );

  const lead = createElement('p', {
    className: 'product-lines__lead',
    text: 'Sells, para operaciones ágiles desde 335 m²; Logistic, para distribución a gran escala hasta 4,960.50 m².',
  });

  return createElement('header', {
    className: 'product-lines__header',
    children: [
      eyebrow,
      createElement('div', {
        className: 'product-lines__header-row',
        children: [title, lead],
      }),
    ],
  });
}

/**
 * Crea la sección de líneas de producto.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createProductLinesSection());
 */
export function createProductLinesSection() {
  // La foto es decorativa: el texto de la sección ya cuenta lo que muestra.
  const photo = createElement('img', {
    className: 'product-lines__photo',
    attrs: {
      src: BACKDROP_IMAGE,
      alt: '',
      loading: 'lazy',
      decoding: 'async',
    },
  });
  const backdrop = createElement('div', {
    className: 'product-lines__backdrop',
    attrs: { 'aria-hidden': 'true' },
    children: [photo],
  });

  const grid = createElement('div', {
    className: 'product-lines__grid',
    children: productLines.map(createLineCard),
  });

  // El encabezado va sobre fondo limpio y la foto arranca con las tarjetas:
  // sobre el cielo de la fotografía el titular verde no se leía.
  const header = createElement('div', {
    className: 'product-lines__header-band container',
    children: [createProductLinesHeader()],
  });
  const stage = createElement('div', {
    className: 'product-lines__stage container',
    children: [grid],
  });

  return createElement('section', {
    className: 'product-lines',
    attrs: { id: 'lineas', 'aria-labelledby': TITLE_ID },
    children: [header, backdrop, stage],
  });
}
