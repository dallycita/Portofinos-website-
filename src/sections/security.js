// @ts-check

/**
 * security.js — Sección «Ventajas estratégicas», como recorrido vertical.
 *
 * Composición en tres capas, al estilo de la referencia: una fotografía que se
 * mantiene a la vista mientras se recorre la sección, el titular fijo a la
 * derecha, y a la izquierda las tarjetas de características que desfilan en
 * zigzag, una saliendo por arriba mientras entra la siguiente.
 *
 * El recorrido es puro CSS (`position: sticky`): va atado al scroll real del
 * usuario, funciona igual hacia arriba y se suelta solo al terminar la sección,
 * sin animación automática que pueda desfasarse. El fundido de entrada de cada
 * tarjeta lo pone `animations/scroll-reveals`.
 *
 * El encabezado NO usa `components/section-heading`: aquí el titular convive
 * con la foto durante todo el recorrido, así que se compone aparte (filete
 * largo con la etiqueta al extremo, titular contenido) para no repetir el
 * mismo bloque de encabezado que abre todas las demás secciones.
 *
 * Las ventajas estratégicas se leen de `data/site-content.js`.
 *
 * @module sections/security
 */

import { createElement } from '../utils/dom.js';
import { createSecurityIcon } from '../components/security-icons.js';
import { securityFeatures } from '../data/site-content.js';

/** Fotografía de fondo de la entrada del complejo logístico. */
const BACKDROP_IMAGE = `${import.meta.env.BASE_URL}images/entrada-complejo-logistico.webp`;

/** Identificador del titular, al que apunta `aria-labelledby` de la sección. */
const TITLE_ID = 'seguridad-title';

/** Raíz de los identificadores de cada ventaja, a los que salta el índice. */
const ADVANTAGE_ID = 'ventaja-';

/**
 * Crea una tarjeta de ventaja estratégica.
 *
 * Al desfilar una tras otra las características sí se leen como recorrido, así
 * que cada una lleva su número de orden (decorativo: el orden ya lo da el `ol`)
 * y el icono que dibuja lo que nombra el título.
 * @param {import('../data/site-content.js').SecurityFeature} feature - Característica.
 * @param {number} index - Posición en la lista, desde cero.
 * @returns {HTMLLIElement} Tarjeta de la característica.
 */
function createFeatureCard(feature, index) {
  const number = createElement('span', {
    className: 'security-card__index',
    attrs: { 'aria-hidden': 'true' },
    text: String(index + 1).padStart(2, '0'),
  });

  const icon = createSecurityIcon(feature.icon);
  const iconSlot = createElement('span', {
    className: 'security-card__icon',
    children: icon ? [icon] : [],
  });

  const header = createElement('div', {
    className: 'security-card__header',
    children: [iconSlot, number],
  });

  // La línea dorada solo entra en la composición de teléfono: es la que marca
  // el paso de una ventaja a la siguiente en el recorrido editorial.
  const rule = createElement('span', {
    className: 'security-card__rule',
    attrs: { 'aria-hidden': 'true' },
    children: [createElement('span', { className: 'security-card__rule-fill' })],
  });

  const title = createElement('h3', {
    className: 'security-card__title',
    text: feature.title,
  });
  const description = createElement('p', {
    className: 'security-card__description',
    text: feature.description,
  });

  return /** @type {HTMLLIElement} */ (
    createElement('li', {
      className: 'security-card',
      attrs: { id: `${ADVANTAGE_ID}${index + 1}` },
      children: [header, rule, title, description],
    })
  );
}

/**
 * Crea el encabezado propio de la sección: filete con la etiqueta al extremo,
 * titular y entradilla, alineados al margen derecho.
 * @returns {HTMLElement} Bloque de encabezado.
 */
function createSecurityHeader() {
  const eyebrow = createElement('p', {
    className: 'eyebrow security__eyebrow',
    children: [
      createElement('span', {
        className: 'security__eyebrow-rule',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('span', { text: 'Ventajas estratégicas' }),
    ],
  });

  const title = createElement('h2', {
    className: 'security__title',
    attrs: { id: TITLE_ID },
    text: 'Un entorno que impulsa ',
  });
  title.append(
    createElement('em', {
      className: 'security__title-accent',
      text: 'tu crecimiento.',
    })
  );

  const lead = createElement('p', {
    className: 'security__lead',
    text: 'Ubicación, talento y conectividad en un entorno industrial con alta proyección de desarrollo.',
  });

  return createElement('header', {
    className: 'security__header',
    children: [eyebrow, title, lead],
  });
}

/**
 * Crea el índice del recorrido: cuatro accesos con su filete, su número y su
 * nombre corto.
 *
 * Solo se ve en teléfono, donde el recorrido es vertical y continuo; en
 * pantalla ancha las ventajas se leen de un vistazo y el índice sobra.
 * @returns {HTMLElement} Índice del recorrido.
 */
function createSecurityIndex() {
  const items = securityFeatures.map((feature, index) =>
    createElement('li', {
      className: 'security-index__item',
      children: [
        createElement('a', {
          className: 'security-index__link',
          attrs: {
            href: `#${ADVANTAGE_ID}${index + 1}`,
            'data-security-step': String(index),
          },
          children: [
            createElement('span', {
              className: 'security-index__rule',
              attrs: { 'aria-hidden': 'true' },
            }),
            createElement('span', {
              className: 'security-index__number',
              text: String(index + 1).padStart(2, '0'),
            }),
            createElement('span', {
              className: 'security-index__name',
              text: feature.short,
            }),
          ],
        }),
      ],
    })
  );

  return createElement('nav', {
    className: 'security__index',
    attrs: { 'aria-label': 'Ventajas estratégicas' },
    children: [createElement('ol', { className: 'security-index', children: items })],
  });
}

/**
 * Crea la sección de ventajas estratégicas.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createSecuritySection());
 */
export function createSecuritySection() {
  // La foto es decorativa: el texto de la sección ya cuenta lo que muestra.
  const photo = createElement('img', {
    className: 'security__photo',
    attrs: {
      src: BACKDROP_IMAGE,
      alt: '',
      loading: 'lazy',
      decoding: 'async',
    },
  });
  // El telón vive dentro de una capa del alto exacto del recorrido: así el
  // `sticky` no puede seguir pegado más allá del final de la sección y colarse
  // sobre la siguiente (lo que pasaba al sacarlo del flujo con margen negativo).
  const backdrop = createElement('div', {
    className: 'security__backdrop',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('div', {
        className: 'security__backdrop-sticky',
        children: [photo],
      }),
    ],
  });

  // El titular va primero en el DOM (es el encabezado de la sección); la
  // cuadrícula lo coloca a la derecha sin alterar ese orden de lectura.
  const aside = createElement('div', {
    className: 'security__aside',
    children: [createSecurityHeader()],
  });
  const list = createElement('ol', {
    className: 'security__cards',
    children: securityFeatures.map(createFeatureCard),
  });
  const stage = createElement('div', {
    className: 'security__stage container',
    children: [aside, list, createSecurityIndex()],
  });
  // Telón y escenario comparten celda: la capa mide lo que mide el recorrido.
  const layers = createElement('div', {
    className: 'security__layers',
    children: [backdrop, stage],
  });

  return createElement('section', {
    className: 'security',
    attrs: { id: 'seguridad', 'aria-labelledby': TITLE_ID },
    children: [layers],
  });
}
