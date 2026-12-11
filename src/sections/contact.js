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

import { applyButtonLayers } from '../components/button.js';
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
  const submit = applyButtonLayers(
    createElement('button', {
      className: 'button button--primary',
      attrs: { type: 'submit' },
    }),
    whatsappReady ? 'Enviar por WhatsApp' : 'Enviar solicitud'
  );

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

/** Íconos de línea para cada canal de contacto. */
const CHANNEL_ICONS = {
  phone:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  whatsapp:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 21l1.6-4.6A8 8 0 1 1 8 20z"/><path d="M8.5 9c.3 2.5 3.9 6.1 6.4 6.4l1.4-1.6 2 .9-.2 1.8c-3.5.8-8.9-4.6-8.1-8.1L11.8 8l.9 2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 22s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
};

/**
 * Deja solo los dígitos de un número (para enlaces `tel:` y `wa.me`).
 * @param {string} value - Número con símbolos y espacios.
 * @returns {string} Solo los dígitos.
 */
function onlyDigits(value) {
  return value.replace(/\D/g, '');
}

/**
 * Crea una fila de canal: ícono + etiqueta sobre el valor (o "pendiente").
 * @param {keyof typeof CHANNEL_ICONS} icon - Ícono del canal.
 * @param {string} label - Nombre del canal (p. ej. "WhatsApp").
 * @param {string} value - Valor a mostrar, o el marcador de pendiente.
 * @param {string | null} href - Enlace del valor, o `null` si no enlaza.
 * @returns {HTMLDivElement} Fila del canal.
 */
function createChannelRow(icon, label, value, href) {
  const iconEl = createElement('span', {
    className: 'contact-channel__icon',
    attrs: { 'aria-hidden': 'true' },
  });
  iconEl.innerHTML = CHANNEL_ICONS[icon];

  const labelEl = createElement('span', {
    className: 'contact-channel__label',
    text: label,
  });

  let valueEl;
  if (isPending(value)) {
    valueEl = createElement('span', { className: 'contact-channel__value' });
    valueEl.append(createPendingTag());
  } else if (href) {
    valueEl = createElement('a', {
      className: 'contact-channel__value',
      text: value,
      attrs: { href },
    });
  } else {
    valueEl = createElement('span', { className: 'contact-channel__value', text: value });
  }

  const body = createElement('div', {
    className: 'contact-channel__body',
    children: [labelEl, valueEl],
  });

  return createElement('div', {
    className: 'contact-channel',
    children: [iconEl, body],
  });
}

/**
 * Crea el bloque de canales de contacto y ubicación.
 * @returns {HTMLElement} Bloque de detalles de contacto.
 */
function createContactDetails() {
  const title = createElement('h3', {
    className: 'contact__channels-title',
    text: 'O escríbenos directo',
  });

  const phoneHref = isPending(contact.phone) ? null : `tel:${onlyDigits(contact.phone)}`;
  const waHref = isPending(contact.whatsapp)
    ? null
    : `https://wa.me/${onlyDigits(contact.whatsapp)}`;
  const mailHref = isPending(contact.email) ? null : `mailto:${contact.email}`;

  const channels = createElement('div', {
    className: 'contact-channels',
    children: [
      createChannelRow('phone', 'Teléfono', contact.phone, phoneHref),
      createChannelRow('whatsapp', 'WhatsApp', contact.whatsapp, waHref),
      createChannelRow('mail', 'Correo', contact.email, mailHref),
      createChannelRow('pin', 'Ubicación', contact.addressLine, null),
    ],
  });

  return createElement('div', {
    className: 'contact__details',
    children: [title, channels],
  });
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
    title: 'Déjanos tus datos y te',
    titleAccent: 'contactamos',
    id: 'contacto-title',
    intro:
      'Déjanos tu nombre, teléfono y correo. Al enviar, tu solicitud llega directo por WhatsApp y te contactamos con la disponibilidad y las fichas técnicas.',
    onDark: true,
  });

  // El formulario vive en una tarjeta clara que resalta sobre el verde.
  const formCard = createElement('div', {
    className: 'contact__form-card',
    children: [createContactForm()],
  });

  const layout = createElement('div', {
    className: 'contact__layout',
    children: [formCard, createContactDetails()],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  return createElement('section', {
    className: 'section section--green contact',
    attrs: { id: 'contacto', 'aria-labelledby': 'contacto-title' },
    children: [inner],
  });
}
