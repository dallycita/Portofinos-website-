// @ts-check

/**
 * button.js — Botón/enlace de acción reutilizable.
 *
 * Produce un elemento consistente para las llamadas a la acción del sitio.
 * Si recibe `href`, genera un `<a>` real (navegación); si recibe `onClick`,
 * genera un `<button>` real. Así el HTML queda semántico y accesible.
 *
 * @module components/button
 */

import { createElement } from '../utils/dom.js';

/**
 * Variante visual del botón.
 * - 'primary': relleno ámbar con texto oscuro. SOLO para la acción principal.
 * - 'secondary': borde champán sobre fondo verde (va dentro de bloques verdes).
 * @typedef {'primary' | 'secondary'} ButtonVariant
 */

/**
 * Configuración de un botón de acción.
 * @typedef {object} ButtonOptions
 * @property {string} label - Texto visible del botón.
 * @property {ButtonVariant} [variant] - Variante visual (por defecto 'primary').
 * @property {string} [href] - Destino si el botón es un enlace.
 * @property {() => void} [onClick] - Manejador si el botón es un `<button>`.
 * @property {string} [ariaLabel] - Etiqueta accesible si el texto no basta.
 */

/**
 * Crea un botón de acción como `<a>` (si hay `href`) o `<button>` (si hay `onClick`).
 * @param {ButtonOptions} options - Configuración del botón.
 * @returns {HTMLAnchorElement | HTMLButtonElement} El elemento del botón.
 * @example
 * const cta = createButton({ label: 'Ver bodega disponible', href: '#bodegas' });
 */
export function createButton(options) {
  const variant = options.variant ?? 'primary';
  const className = `button button--${variant}`;

  /** @type {Record<string, string>} */
  const attrs = {};
  if (options.ariaLabel) {
    attrs['aria-label'] = options.ariaLabel;
  }

  if (options.href) {
    attrs.href = options.href;
    return createElement('a', { className, text: options.label, attrs });
  }

  const button = createElement('button', {
    className,
    text: options.label,
    attrs: { ...attrs, type: 'button' },
  });

  if (options.onClick) {
    button.addEventListener('click', options.onClick);
  }

  return button;
}
