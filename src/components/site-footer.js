// @ts-check

/**
 * site-footer.js — Pie de página en verde profundo.
 *
 * Reúne la marca, los datos de ubicación y contacto, el aviso legal obligatorio
 * y el crédito del desarrollador (hoy `[POR CONFIRMAR]`). Es el tercer momento
 * verde del sitio. Lee todo de `data/site-content.js`.
 *
 * @module components/site-footer
 */

import { createElement } from '../utils/dom.js';
import { createPendingTag } from './pending-tag.js';
import { footer, contact, location, legalNotice } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';

/**
 * Crea el bloque de marca del pie.
 * @returns {HTMLDivElement} Bloque de marca.
 */
function createBrandBlock() {
  const name = createElement('p', {
    className: 'site-footer__brand-name',
    text: 'Portofino',
  });
  const kicker = createElement('p', {
    className: 'site-footer__brand-kicker',
    text: 'Parque Industrial · Salcajá, Quetzaltenango',
  });
  return createElement('div', {
    className: 'site-footer__brand',
    children: [name, kicker],
  });
}

/**
 * Crea un dato del pie, mostrando la etiqueta de pendiente si aún no se confirma.
 * @param {string} labelText - Nombre del dato.
 * @param {string} value - Valor del dato o el marcador de pendiente.
 * @returns {HTMLDivElement} Fila del dato.
 */
function createFooterDatum(labelText, value) {
  const label = createElement('dt', { className: 'site-footer__label', text: labelText });
  const detail = createElement('dd', { className: 'site-footer__value' });
  if (isPending(value)) {
    detail.append(createPendingTag());
  } else {
    detail.textContent = value;
  }
  return createElement('div', {
    className: 'site-footer__datum',
    children: [label, detail],
  });
}

/**
 * Crea el pie de página completo.
 * @returns {HTMLElement} Elemento `<footer>`.
 * @example
 * document.body.append(createSiteFooter());
 */
export function createSiteFooter() {
  const details = createElement('dl', {
    className: 'site-footer__details',
    children: [
      createFooterDatum('Ubicación', location.locality),
      createFooterDatum('Teléfono', contact.phone),
      createFooterDatum('Correo', contact.email),
    ],
  });

  const top = createElement('div', {
    className: 'site-footer__top',
    children: [createBrandBlock(), details],
  });

  const legal = createElement('p', {
    className: 'site-footer__legal',
    text: legalNotice,
  });

  // Línea de créditos: año + desarrollador (pendiente de confirmar).
  const credits = createElement('p', { className: 'site-footer__credits' });
  credits.append(`© ${footer.year} Parque Industrial Portofino · Desarrolla: `);
  credits.append(
    isPending(footer.developer)
      ? createPendingTag()
      : document.createTextNode(footer.developer)
  );

  const inner = createElement('div', {
    className: 'site-footer__inner container',
    children: [top, legal, credits],
  });

  return createElement('footer', {
    className: 'site-footer',
    children: [inner],
  });
}
