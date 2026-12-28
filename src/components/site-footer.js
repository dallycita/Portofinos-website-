// @ts-check

/**
 * site-footer.js — Pie de página institucional en verde profundo.
 *
 * Tres columnas (marca, ubicación y contacto), una línea divisoria y la zona
 * legal con el aviso obligatorio, los derechos de autor y el crédito del
 * desarrollador. Es el tercer momento verde del sitio y no pretende ser otra
 * sección protagonista: solo información, compacta y legible.
 *
 * Todos los textos y datos salen de `data/site-content.js`; la coordenada del
 * enlace "Cómo llegar" sale del pin confirmado en `data/nearby-places.js`.
 *
 * @module components/site-footer
 */

import { createElement } from '../utils/dom.js';
import { createPendingTag } from './pending-tag.js';
import { createBrandSymbol } from './brand-symbol.js';
import { addressLines, contact, footer, legalNotice } from '../data/site-content.js';
import { parkLocation, parkLocationIsApproximate } from '../data/nearby-places.js';
import { isPending } from '../data/warehouses.js';

/** Flecha diagonal de los enlaces que salen del sitio. */
const EXTERNAL_ARROW = '↗';

/**
 * Deja solo los dígitos de un número, como piden `tel:` y `wa.me`.
 * @param {string} value - Número en formato legible (`+502 5599 8846`).
 * @returns {string} Únicamente los dígitos (`50255998846`).
 */
function onlyDigits(value) {
  return value.replace(/\D/g, '');
}

/**
 * Arma la URL de Google Maps que abre la ruta hacia el pin del parque.
 *
 * Usa la coordenada confirmada del proyecto: nunca una búsqueda genérica de
 * Salcajá ni un punto inventado.
 * @returns {string} URL de navegación de Google Maps.
 */
function buildDirectionsUrl() {
  const url = new URL('https://www.google.com/maps/dir/');
  url.search = new URLSearchParams({
    api: '1',
    destination: `${parkLocation.latitude},${parkLocation.longitude}`,
    travelmode: 'driving',
    dir_action: 'navigate',
  }).toString();
  return url.href;
}

/**
 * Crea el encabezado pequeño en dorado de una columna.
 * @param {string} text - Título de la columna.
 * @returns {HTMLHeadingElement} Encabezado de la columna.
 */
function createColumnHeading(text) {
  return createElement('h2', { className: 'site-footer__heading', text });
}

/**
 * Crea un enlace del pie con su flecha diagonal.
 * @param {object} options - Configuración del enlace.
 * @param {string} options.label - Texto visible.
 * @param {string} options.href - Destino del enlace.
 * @param {boolean} [options.external] - `true` si abre en otra pestaña.
 * @param {string} [options.accessibleName] - Nombre accesible más explícito.
 * @returns {HTMLAnchorElement} Enlace listo para insertar.
 */
function createFooterLink({ label, href, external = false, accessibleName }) {
  /** @type {Record<string, string>} */
  const attrs = { href };
  if (external) {
    attrs.target = '_blank';
    attrs.rel = 'noopener noreferrer';
  }
  if (accessibleName) attrs['aria-label'] = accessibleName;

  return createElement('a', {
    className: 'site-footer__link',
    attrs,
    children: [
      createElement('span', { className: 'site-footer__link-label', text: label }),
      createElement('span', {
        className: 'site-footer__arrow',
        text: EXTERNAL_ARROW,
        attrs: { 'aria-hidden': 'true' },
      }),
    ],
  });
}

/**
 * Crea la primera columna: el logotipo de Portofino y su subtítulo.
 * @returns {HTMLDivElement} Columna de identidad.
 */
function createBrandColumn() {
  const symbol = createBrandSymbol();
  symbol.loading = 'lazy';
  symbol.fetchPriority = 'low';

  return createElement('div', {
    className: 'site-footer__column site-footer__column--brand',
    children: [
      createElement('p', {
        className: 'site-footer__brand-name',
        text: footer.brandName,
      }),
      createElement('p', {
        className: 'site-footer__brand-kicker',
        text: footer.brandKicker,
      }),
      createElement('div', {
        className: 'site-footer__brand-symbol-group',
        attrs: { 'aria-hidden': 'true' },
        children: [
          createElement('span', {
            className: 'site-footer__brand-symbol',
            children: [symbol],
          }),
          createElement('span', { className: 'site-footer__brand-divider' }),
        ],
      }),
    ],
  });
}

/**
 * Crea la segunda columna: la dirección del parque y el enlace a Google Maps.
 *
 * Si el pin del parque todavía fuera aproximado no se enlaza nada, para no
 * mandar a nadie a un punto sin confirmar.
 * @returns {HTMLDivElement} Columna de ubicación.
 */
function createLocationColumn() {
  const address = createElement('address', {
    className: 'site-footer__address',
    children: addressLines.map((line) =>
      createElement('span', { className: 'site-footer__address-line', text: line })
    ),
  });

  /** @type {Array<Node>} */
  const children = [createColumnHeading(footer.locationHeading), address];

  if (!parkLocationIsApproximate) {
    children.push(
      createFooterLink({
        label: footer.directionsLabel,
        href: buildDirectionsUrl(),
        external: true,
        accessibleName: `${footer.directionsLabel} — abrir la ruta en Google Maps`,
      })
    );
  }

  return createElement('div', {
    className: 'site-footer__column site-footer__column--location',
    children,
  });
}

/**
 * Crea un dato de contacto enlazado, o su etiqueta de pendiente.
 * @param {object} options - Configuración del dato.
 * @param {string} options.value - Valor visible (teléfono o correo).
 * @param {string} options.href - Destino (`tel:` o `mailto:`).
 * @param {string} [options.modifier] - Sufijo BEM extra para el enlace.
 * @returns {HTMLLIElement} Fila del dato.
 */
function createContactItem({ value, href, modifier }) {
  const item = createElement('li', { className: 'site-footer__contact-item' });

  if (isPending(value)) {
    item.append(createPendingTag());
    return item;
  }

  const className = modifier
    ? `site-footer__contact-link site-footer__contact-link--${modifier}`
    : 'site-footer__contact-link';
  item.append(createElement('a', { className, text: value, attrs: { href } }));
  return item;
}

/**
 * Crea la tercera columna: teléfono, correo y WhatsApp.
 * @returns {HTMLDivElement} Columna de contacto.
 */
function createContactColumn() {
  const items = createElement('ul', {
    className: 'site-footer__contact',
    children: [
      createContactItem({
        value: contact.phone,
        href: `tel:+${onlyDigits(contact.phone)}`,
      }),
      createContactItem({
        value: contact.email,
        href: `mailto:${contact.email}`,
        modifier: 'email',
      }),
    ],
  });

  /** @type {Array<Node>} */
  const children = [createColumnHeading(footer.contactHeading), items];

  if (!isPending(contact.whatsapp)) {
    children.push(
      createFooterLink({
        label: footer.whatsappLabel,
        href: `https://wa.me/${onlyDigits(contact.whatsapp)}`,
        external: true,
        accessibleName: 'Escribir por WhatsApp al equipo comercial',
      })
    );
  }

  return createElement('div', {
    className: 'site-footer__column site-footer__column--contact',
    children,
  });
}

/**
 * Crea la zona legal: aviso obligatorio, derechos de autor y crédito.
 * @returns {HTMLDivElement} Bloque legal del pie.
 */
function createLegalBlock() {
  const legal = createElement('p', {
    className: 'site-footer__legal',
    text: legalNotice,
  });

  const copyright = createElement('p', {
    className: 'site-footer__copyright',
    text: `© ${footer.year} ${footer.holder}`,
  });

  const credit = createElement('p', { className: 'site-footer__credit' });
  credit.append(`${footer.developerLabel} `);
  credit.append(
    isPending(footer.developer)
      ? createPendingTag()
      : createElement('span', {
          className: 'site-footer__credit-name',
          text: footer.developer,
        })
  );

  const meta = createElement('div', {
    className: 'site-footer__meta',
    children: [copyright, credit],
  });

  return createElement('div', {
    className: 'site-footer__legal-zone',
    children: [legal, meta],
  });
}

/**
 * Crea el pie de página completo.
 * @returns {HTMLElement} Elemento `<footer>`.
 * @example
 * document.body.append(createSiteFooter());
 */
export function createSiteFooter() {
  const columns = createElement('div', {
    className: 'site-footer__columns',
    children: [createBrandColumn(), createLocationColumn(), createContactColumn()],
  });

  const divider = createElement('hr', { className: 'site-footer__divider' });

  const inner = createElement('div', {
    className: 'site-footer__inner container',
    children: [columns, divider, createLegalBlock()],
  });

  return createElement('footer', {
    className: 'site-footer',
    children: [inner],
  });
}
