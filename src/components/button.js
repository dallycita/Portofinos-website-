// @ts-check

/**
 * button.js — Botón/enlace de acción reutilizable.
 *
 * Produce un elemento consistente para las llamadas a la acción del sitio.
 * Si recibe `href`, genera un `<a>` real (navegación); si recibe `onClick`,
 * genera un `<button>` real. Así el HTML queda semántico y accesible.
 *
 * El interior va en capas para poder animarse: un relleno que barre de abajo
 * arriba y dos filas de letras (la visible y su relevo) dentro de una máscara,
 * de modo que al pasar el cursor el rótulo se cambia letra por letra. Esas capas
 * son decorativas (`aria-hidden`); el nombre accesible lo da una copia del texto
 * fuera de pantalla, para que ningún lector de pantalla deletree el rótulo.
 *
 * @module components/button
 */

import { createElement } from '../utils/dom.js';

/**
 * Crea una fila de letras, cada una con su índice para escalonar el relevo.
 * @param {string} label - Texto del botón.
 * @param {string} [modifier] - Modificador BEM de la fila (p. ej. 'ghost').
 * @returns {HTMLElement} Fila de letras.
 */
function createLetterRow(label, modifier) {
  const className = modifier
    ? `button__letters button__letters--${modifier}`
    : 'button__letters';
  return createElement('span', {
    className,
    children: Array.from(label, (character, index) =>
      createElement('span', {
        className: 'button__letter',
        text: character,
        attrs: { style: `--letter-index: ${index}` },
      })
    ),
  });
}

/**
 * Crea el interior animado del botón: relleno, rótulo enmascarado y el texto
 * accesible.
 * @param {string} label - Texto del botón.
 * @returns {HTMLElement[]} Capas del botón, en orden de pintado.
 */
function createButtonLayers(label) {
  return [
    createElement('span', {
      className: 'button__fill',
      attrs: { 'aria-hidden': 'true' },
    }),
    createElement('span', {
      className: 'button__label',
      attrs: { 'aria-hidden': 'true' },
      children: [createLetterRow(label), createLetterRow(label, 'ghost')],
    }),
    createElement('span', { className: 'visually-hidden', text: label }),
  ];
}

/**
 * Monta las capas animadas dentro de un botón ya construido.
 *
 * Existe para los botones que no pueden salir de `createButton` porque necesitan
 * clases o atributos propios (el de la cabecera, el envío del formulario, el del
 * comparador). Así todos comparten exactamente el mismo interior y el mismo
 * comportamiento, sin duplicar el marcado.
 * @template {HTMLElement} TButton
 * @param {TButton} element - Elemento con clase `.button` y sin contenido útil.
 * @param {string} label - Texto visible del botón.
 * @returns {TButton} El mismo elemento, ya con sus capas.
 * @example
 * applyButtonLayers(submitButton, 'Enviar por WhatsApp');
 */
export function applyButtonLayers(element, label) {
  element.replaceChildren(...createButtonLayers(label));
  return element;
}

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
    return createElement('a', {
      className,
      attrs,
      children: createButtonLayers(options.label),
    });
  }

  const button = createElement('button', {
    className,
    attrs: { ...attrs, type: 'button' },
    children: createButtonLayers(options.label),
  });

  if (options.onClick) {
    button.addEventListener('click', options.onClick);
  }

  return button;
}
