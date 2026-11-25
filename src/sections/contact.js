// @ts-check

/**
 * contact.js — Sección "Contacto": formulario y canales de contacto.
 *
 * El formulario es accesible y valida en el navegador. Como el canal de envío
 * (correo/WhatsApp) aún está `[POR CONFIRMAR]`, al enviar NO se finge un envío:
 * se muestra un aviso honesto de que el canal está en configuración. Cuando el
 * cliente confirme el correo en `data/site-content.js`, el envío podrá cablearse
 * (p. ej. a un `mailto:` o a un endpoint) desde un solo lugar.
 *
 * @module sections/contact
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { contact } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';

/**
 * Crea un campo de formulario (etiqueta + control) accesible.
 * @param {object} field - Definición del campo.
 * @param {string} field.id - Id del control (también usado por el `for` de la etiqueta).
 * @param {string} field.label - Texto de la etiqueta.
 * @param {string} field.type - Tipo del `input` (o 'textarea').
 * @param {boolean} [field.required] - Si el campo es obligatorio.
 * @param {string} [field.autocomplete] - Valor de `autocomplete` para el navegador.
 * @returns {HTMLDivElement} Grupo etiqueta + control.
 */
function createField(field) {
  const label = createElement('label', {
    className: 'contact-form__label',
    text: field.label,
    attrs: { for: field.id },
  });

  /** @type {HTMLInputElement | HTMLTextAreaElement} */
  const control =
    field.type === 'textarea'
      ? createElement('textarea', {
          className: 'contact-form__control',
          attrs: { id: field.id, name: field.id, rows: '4' },
        })
      : createElement('input', {
          className: 'contact-form__control',
          attrs: { id: field.id, name: field.id, type: field.type },
        });

  if (field.required) {
    control.required = true;
    label.append(
      createElement('span', {
        className: 'contact-form__required',
        text: ' *',
        attrs: { 'aria-hidden': 'true' },
      })
    );
  }
  if (field.autocomplete) {
    control.setAttribute('autocomplete', field.autocomplete);
  }

  return createElement('div', {
    className: 'contact-form__field',
    children: [label, control],
  });
}

/**
 * Crea el formulario de contacto con su manejo de envío.
 * @returns {HTMLFormElement} Formulario de contacto.
 */
function createContactForm() {
  const status = createElement('p', {
    className: 'contact-form__status',
    attrs: { role: 'status', 'aria-live': 'polite' },
  });

  const fields = [
    createField({
      id: 'nombre',
      label: 'Nombre',
      type: 'text',
      required: true,
      autocomplete: 'name',
    }),
    createField({
      id: 'empresa',
      label: 'Empresa',
      type: 'text',
      autocomplete: 'organization',
    }),
    createField({
      id: 'correo',
      label: 'Correo',
      type: 'email',
      required: true,
      autocomplete: 'email',
    }),
    createField({ id: 'mensaje', label: 'Mensaje', type: 'textarea', required: true }),
  ];

  const submit = createElement('button', {
    className: 'button button--primary',
    text: 'Enviar solicitud',
    attrs: { type: 'submit' },
  });

  const form = createElement('form', {
    className: 'contact-form',
    attrs: { 'aria-describedby': 'contact-form-status' },
    children: [...fields, submit, status],
  });
  status.id = 'contact-form-status';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // Mientras el canal de envío esté sin confirmar, no se simula un envío.
    if (isPending(contact.email)) {
      status.textContent =
        'El canal de contacto está en configuración. Por ahora, escríbenos y lo habilitaremos en breve.';
      status.classList.add('contact-form__status--pending');
      return;
    }
    // Cuando exista el correo confirmado, aquí se cableará el envío real.
    window.location.href = `mailto:${contact.email}`;
  });

  return form;
}

/**
 * Crea una fila de canal de contacto (etiqueta + valor o "pendiente").
 * @param {string} label - Nombre del canal (p. ej. "WhatsApp").
 * @param {string} value - Valor del canal, o el marcador de pendiente.
 * @param {string} [hrefScheme] - Esquema para enlazar el valor (p. ej. 'tel:', 'mailto:').
 * @returns {HTMLDivElement} Fila del canal.
 */
function createChannelRow(label, value, hrefScheme) {
  const term = createElement('dt', { className: 'contact-details__label', text: label });
  const detail = createElement('dd', { className: 'contact-details__value' });

  if (isPending(value)) {
    detail.append(createPendingTag());
  } else if (hrefScheme) {
    detail.append(
      createElement('a', { text: value, attrs: { href: `${hrefScheme}${value}` } })
    );
  } else {
    detail.textContent = value;
  }

  return createElement('div', {
    className: 'contact-details__row',
    children: [term, detail],
  });
}

/**
 * Crea el bloque de canales de contacto y ubicación.
 * @returns {HTMLElement} Bloque de detalles de contacto.
 */
function createContactDetails() {
  const list = createElement('dl', {
    className: 'contact-details',
    children: [
      createChannelRow('Teléfono', contact.phone, 'tel:'),
      createChannelRow('WhatsApp', contact.whatsapp, 'https://wa.me/'),
      createChannelRow('Correo', contact.email, 'mailto:'),
      createChannelRow('Ubicación', contact.addressLine),
    ],
  });

  return createElement('div', { className: 'contact__details', children: [list] });
}

/**
 * Crea la sección de contacto.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createContactSection());
 */
export function createContactSection() {
  const heading = createSectionHeading({
    eyebrow: 'Contacto',
    title: 'Solicita información del parque',
    id: 'contacto-title',
    intro:
      'Cuéntanos qué necesita tu operación y te enviamos las fichas técnicas y la disponibilidad al día.',
  });

  const layout = createElement('div', {
    className: 'contact__layout',
    children: [createContactForm(), createContactDetails()],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  return createElement('section', {
    className: 'section section--white contact',
    attrs: { id: 'contacto', 'aria-labelledby': 'contacto-title' },
    children: [inner],
  });
}
