// @ts-check

/**
 * contact.js — Sección "Contacto": formulario y canales de contacto.
 *
 * El formulario pide lo mínimo (nombre, teléfono y correo) y, al enviarlo, abre
 * WhatsApp con el mensaje ya escrito hacia el número del parque, para que el
 * lead llegue de inmediato sin backend. Mientras el número de WhatsApp esté
 * `[POR CONFIRMAR]`, NO se finge un envío: se muestra un aviso honesto. Basta
 * confirmar `contact.whatsapp` en `data/site-content.js` para activarlo.
 *
 * @module sections/contact
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { contact } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';
import { buildWhatsappUrl } from '../utils/whatsapp.js';

/**
 * Crea un campo de formulario (etiqueta + control) accesible.
 * @param {object} field - Definición del campo.
 * @param {string} field.id - Id del control (también usado por el `for` de la etiqueta).
 * @param {string} field.label - Texto de la etiqueta.
 * @param {string} field.type - Tipo del `input` (o 'textarea').
 * @param {boolean} [field.required] - Si el campo es obligatorio.
 * @param {string} [field.autocomplete] - Valor de `autocomplete` para el navegador.
 * @param {string} [field.placeholder] - Texto de ejemplo dentro del control.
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
  if (field.placeholder) {
    control.setAttribute('placeholder', field.placeholder);
  }

  return createElement('div', {
    className: 'contact-form__field',
    children: [label, control],
  });
}

/**
 * Arma el texto del lead que se envía por WhatsApp.
 * @param {{ nombre: string, telefono: string, correo: string, mensaje: string }} lead - Datos.
 * @returns {string} Mensaje listo para WhatsApp.
 */
function buildLeadMessage(lead) {
  const lines = [
    'Hola, quiero información sobre las bodegas del Parque Industrial Portofino.',
    '',
    `Nombre: ${lead.nombre}`,
    `Teléfono: ${lead.telefono}`,
    `Correo: ${lead.correo}`,
  ];
  if (lead.mensaje.trim()) {
    lines.push('', lead.mensaje.trim());
  }
  return lines.join('\n');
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

  const nombre = createField({
    id: 'nombre',
    label: 'Nombre',
    type: 'text',
    required: true,
    autocomplete: 'name',
  });
  const telefono = createField({
    id: 'telefono',
    label: 'Teléfono',
    type: 'tel',
    required: true,
    autocomplete: 'tel',
    placeholder: '+502 0000 0000',
  });
  const correo = createField({
    id: 'correo',
    label: 'Correo',
    type: 'email',
    required: true,
    autocomplete: 'email',
  });
  const mensaje = createField({
    id: 'mensaje',
    label: 'Mensaje (opcional)',
    type: 'textarea',
    placeholder: '¿Qué bodega o metraje te interesa?',
  });

  // El envío es por WhatsApp (entrega inmediata, sin backend). El botón dice lo
  // que hace; si aún no hay número, invita a enviar y se avisa al intentar.
  const whatsappReady = !isPending(contact.whatsapp);
  const submit = createElement('button', {
    className: 'button button--primary',
    text: whatsappReady ? 'Enviar por WhatsApp' : 'Enviar solicitud',
    attrs: { type: 'submit' },
  });

  const form = createElement('form', {
    className: 'contact-form',
    attrs: { 'aria-describedby': 'contact-form-status' },
    children: [nombre, telefono, correo, mensaje, submit, status],
  });
  status.id = 'contact-form-status';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Mientras el número de WhatsApp esté sin confirmar, no se finge un envío.
    if (isPending(contact.whatsapp)) {
      status.textContent =
        'El canal de contacto está en configuración. En breve quedará activo el envío directo.';
      status.classList.add('contact-form__status--pending');
      return;
    }

    const data = new FormData(form);
    const url = buildWhatsappUrl(
      contact.whatsapp,
      buildLeadMessage({
        nombre: String(data.get('nombre') ?? ''),
        telefono: String(data.get('telefono') ?? ''),
        correo: String(data.get('correo') ?? ''),
        mensaje: String(data.get('mensaje') ?? ''),
      })
    );
    window.open(url, '_blank', 'noopener');
    status.classList.remove('contact-form__status--pending');
    status.textContent =
      'Te abrimos WhatsApp con tu solicitud lista para enviar. Te contactamos enseguida.';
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
    title: 'Déjanos tus datos y te contactamos',
    id: 'contacto-title',
    intro:
      'Déjanos tu nombre, teléfono y correo. Al enviar, tu solicitud llega directo por WhatsApp y te contactamos con la disponibilidad y las fichas técnicas.',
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
