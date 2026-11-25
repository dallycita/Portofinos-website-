// @ts-check

/**
 * documents.js — Sección "Documentos y condiciones".
 *
 * Lista la ficha técnica de cada bodega (generada desde `warehouses`) y los
 * documentos del proyecto. Mientras un documento no exista, se muestra con el
 * estado "Por confirmar" en vez de un enlace falso; cuando tenga archivo, se
 * ofrece su descarga. Incluye el aviso legal.
 *
 * @module sections/documents
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { warehouses } from '../data/warehouses.js';
import { projectDocuments, legalNotice } from '../data/site-content.js';

/**
 * Crea una fila de documento: nombre + descarga o etiqueta de pendiente.
 * @param {string} title - Nombre del documento.
 * @param {string | null} url - Ruta del archivo, o `null` si no existe.
 * @returns {HTMLLIElement} Fila del documento.
 */
function createDocumentRow(title, url) {
  const name = createElement('span', { className: 'documents__name', text: title });

  const action = createElement('span', { className: 'documents__action' });
  if (url) {
    action.append(
      createElement('a', {
        className: 'documents__download',
        text: 'Descargar PDF',
        attrs: { href: url, download: '' },
      })
    );
  } else {
    action.append(createPendingTag());
  }

  return createElement('li', {
    className: 'documents__item',
    children: [name, action],
  });
}

/**
 * Crea la sección de documentos y condiciones.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createDocumentsSection());
 */
export function createDocumentsSection() {
  const heading = createSectionHeading({
    eyebrow: 'Documentos y condiciones',
    title: 'Toda la información para decidir con confianza',
    id: 'documentos-title',
    intro:
      'Fichas técnicas por bodega y documentos del proyecto. Se habilitan para descarga conforme el cliente los confirma.',
  });

  // Ficha técnica por bodega (aún sin archivo) + documentos del proyecto.
  const warehouseDocs = warehouses.map((warehouse) =>
    createDocumentRow(`Ficha técnica — ${warehouse.name}`, null)
  );
  const projectDocs = projectDocuments.map((document) =>
    createDocumentRow(document.title, document.url)
  );

  const list = createElement('ul', {
    className: 'documents__list',
    children: [...warehouseDocs, ...projectDocs],
  });

  const legal = createElement('p', { className: 'documents__legal', text: legalNotice });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, list, legal],
  });

  return createElement('section', {
    className: 'section section--surface documents',
    attrs: { id: 'documentos', 'aria-labelledby': 'documentos-title' },
    children: [inner],
  });
}
