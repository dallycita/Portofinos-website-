// @ts-check

/**
 * dom.js — Utilidades pequeñas y puras para construir nodos del DOM.
 *
 * Centraliza la creación de elementos para que los módulos de sección se lean
 * de forma declarativa, sin repetir `document.createElement` y asignaciones
 * sueltas. No contiene lógica de la aplicación.
 *
 * @module utils/dom
 */

/**
 * Opciones para crear un elemento.
 * @typedef {object} CreateElementOptions
 * @property {string} [className] - Clases CSS separadas por espacio.
 * @property {string} [text] - Texto a insertar como contenido (se escapa solo).
 * @property {Record<string, string>} [attrs] - Atributos HTML (incluye `aria-*`, `data-*`).
 * @property {Array<Node | string>} [children] - Hijos a agregar en orden.
 */

/**
 * Crea un elemento HTML con clases, texto, atributos e hijos.
 * @template {keyof HTMLElementTagNameMap} TagName
 * @param {TagName} tag - Nombre de la etiqueta (p. ej. 'section', 'button').
 * @param {CreateElementOptions} [options] - Configuración del elemento.
 * @returns {HTMLElementTagNameMap[TagName]} El elemento creado.
 * @example
 * const title = createElement('h2', { className: 'card__title', text: 'Bodega 03' });
 */
export function createElement(tag, options = {}) {
  const element = document.createElement(tag);

  if (options.className) {
    element.className = options.className;
  }

  if (options.text !== undefined) {
    element.textContent = options.text;
  }

  if (options.attrs) {
    for (const [name, value] of Object.entries(options.attrs)) {
      element.setAttribute(name, value);
    }
  }

  if (options.children) {
    for (const child of options.children) {
      element.append(child);
    }
  }

  return element;
}

/**
 * Elige el primer elemento que coincide con un selector dentro de un contexto.
 * @param {string} selector - Selector CSS.
 * @param {ParentNode} [context] - Nodo donde buscar (por defecto, el documento).
 * @returns {Element | null} El elemento encontrado, o `null`.
 */
export function query(selector, context = document) {
  return context.querySelector(selector);
}
