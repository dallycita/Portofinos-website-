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
import { warehouses } from '../data/warehouses.js';
import { projectDocuments, legalNotice } from '../data/site-content.js';

/**
 * Crea una fila de documento: nombre + descarga o estado "en preparación".
 * El estado va discreto (no una alerta): comunica que el dossier existe y se
 * entrega conforme avanza la obra, lo que para una empresa genera confianza.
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
    action.append(
      createElement('span', { className: 'documents__status', text: 'En preparación' })
    );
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
    title: 'Toda la información para decidir con',
    titleAccent: 'confianza',
    id: 'documentos-title',
    intro:
      'Fichas técnicas por bodega, planos acotados y material del proyecto. El dossier completo se habilita para descarga conforme avanza la obra.',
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

  // Dos columnas: a la izquierda el encabezado y el aviso; a la derecha el
  // listado del dossier. Así deja de leerse como una lista de pendientes.
  const aside = createElement('div', {
    className: 'documents__aside',
    children: [heading, legal],
  });
  const layout = createElement('div', {
    className: 'documents__layout',
    children: [aside, list],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [layout],
  });

  return createElement('section', {
    className: 'section section--surface documents',
    attrs: { id: 'documentos', 'aria-labelledby': 'documentos-title' },
    children: [inner],
  });
}
