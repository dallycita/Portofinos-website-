// @ts-check

/**
 * pending-tag.js — Etiqueta para datos aún no confirmados por el cliente.
 *
 * Cuando un dato viene como marcador `[POR CONFIRMAR]` desde `data/`, la capa
 * de presentación muestra esta etiqueta en lugar de inventar un valor. Mantiene
 * un solo estilo y texto para todos los datos pendientes del sitio.
 *
 * @module components/pending-tag
 */

import { createElement } from '../utils/dom.js';

/** Texto visible para el usuario cuando un dato está pendiente. */
const PENDING_LABEL = 'Por confirmar';

/**
 * Crea la etiqueta de "dato pendiente".
 * @returns {HTMLSpanElement} Etiqueta visual de dato pendiente.
 * @example
 * cell.append(isPending(value) ? createPendingTag() : document.createTextNode(value));
 */
export function createPendingTag() {
  return createElement('span', {
    className: 'pending-tag',
    text: PENDING_LABEL,
    attrs: { title: 'Dato pendiente de confirmación' },
  });
}
