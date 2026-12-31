// @ts-check

/**
 * contact.js — Sección "Contacto": la invitación y el formulario estructurado.
 *
 * El bloque editorial y el formulario comparten la superficie marfil.
 * CSS dispone las dos columnas del portal o las bandas de la portada móvil.
 *
 * El formulario pide nombre, teléfono y correo (el mensaje es opcional) y, al
 * enviarlo, abre WhatsApp con la consulta ya escrita hacia el número del parque.
 * NO hay backend: por eso ningún texto afirma que la consulta fue recibida, solo
 * que quedó lista para enviarse. Mientras `contact.whatsapp` esté
 * `[POR CONFIRMAR]` tampoco se finge un envío: se avisa con honestidad.
 *
 * @module sections/contact
 */

import { createElement } from '../utils/dom.js';
import { contact, contactFields, contactSection } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';
import { buildWhatsappUrl } from '../utils/whatsapp.js';
import { saveLead } from '../utils/leads.js';

/** Cantidad mínima y máxima de dígitos aceptados en un teléfono internacional. */
const PHONE_DIGITS = { min: 8, max: 15 };

/** Forma mínima de un correo: algo, arroba, dominio y extensión. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Caracteres que un teléfono puede llevar además de los dígitos. */
const PHONE_ALLOWED = /^\+?[\d\s().-]+$/;

/**
 * Indica si un texto tiene contenido real (no solo espacios).
 * @param {string} value - Texto a evaluar.
 * @returns {boolean} `true` si queda algo después de recortar espacios.
 */
function hasContent(value) {
  return value.trim().length > 0;
}

/**
 * Valida un teléfono admitiendo numeración internacional.
 * @param {string} value - Teléfono tal como lo escribió la persona.
 * @returns {boolean} `true` si el formato es razonable.
 */
function isValidPhone(value) {
  const trimmed = value.trim();
  if (!PHONE_ALLOWED.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '').length;
  return digits >= PHONE_DIGITS.min && digits <= PHONE_DIGITS.max;
}

/**
 * Valida la forma de un correo electrónico.
 * @param {string} value - Correo tal como lo escribió la persona.
 * @returns {boolean} `true` si tiene forma de correo.
 */
function isValidEmail(value) {
  return EMAIL_PATTERN.test(value.trim());
}

/**
 * Devuelve el mensaje de error de un campo, o `null` si el dato es válido.
 * @param {import('../data/site-content.js').ContactField} field - Definición del campo.
 * @param {string} value - Valor escrito.
 * @returns {string | null} Mensaje a mostrar bajo el campo, o `null`.
 */
function validateField(field, value) {
  if (field.required && !hasContent(value)) {
    return field.errorRequired ?? 'Completa este dato para continuar.';
  }
  if (!hasContent(value)) return null;
  if (field.type === 'tel' && !isValidPhone(value)) {
    return field.errorFormat ?? null;
  }
  if (field.type === 'email' && !isValidEmail(value)) {
    return field.errorFormat ?? null;
  }
  return null;
}

/**
 * Un campo montado: su definición, su control y su hueco de error.
 * @typedef {object} MountedField
 * @property {import('../data/site-content.js').ContactField} definition - Definición del campo.
 * @property {HTMLInputElement | HTMLTextAreaElement} control - Control editable.
 * @property {HTMLElement} error - Párrafo donde aparece el error.
 * @property {HTMLElement} root - Contenedor del campo.
 */

/**
 * Crea un campo del formulario: etiqueta visible, control y hueco de error.
 *
 * La etiqueta nunca se sustituye por el texto de ejemplo: sigue visible después
 * de escribir, como pide el diseño aprobado.
 * @param {import('../data/site-content.js').ContactField} definition - Definición del campo.
 * @returns {MountedField} El campo montado.
 */
function createField(definition) {
  const label = createElement('label', {
    className: 'contact-form__label',
    text: definition.label,
    attrs: { for: definition.id },
  });

  const errorId = `${definition.id}-error`;
  /** @type {Record<string, string>} */
  const attrs = {
    id: definition.id,
    name: definition.id,
    placeholder: definition.placeholder,
    'aria-describedby': errorId,
  };
  if (definition.autocomplete) attrs.autocomplete = definition.autocomplete;

  const control =
    definition.type === 'textarea'
      ? createElement('textarea', {
          className: 'contact-form__control contact-form__control--message',
          attrs: { ...attrs, rows: '4' },
        })
      : createElement('input', {
          className: 'contact-form__control',
          attrs: { ...attrs, type: definition.type },
        });

  if (definition.required) control.required = true;

  const error = createElement('p', {
    className: 'contact-form__error',
    attrs: { id: errorId },
  });

  const modifier = definition.wide ? ' contact-form__field--wide' : '';
  const root = createElement('div', {
    className: `contact-form__field${modifier}`,
    children: [label, control, error],
  });

  return { definition, control, error, root };
}

/**
 * Muestra u oculta el error de un campo, sin alterar lo que ya se escribió.
 * @param {MountedField} field - Campo montado.
 * @param {string | null} message - Mensaje a mostrar, o `null` para limpiarlo.
 * @returns {void}
 */
function showFieldError(field, message) {
  field.error.textContent = message ?? '';
  field.root.classList.toggle('contact-form__field--invalid', Boolean(message));
  if (message) {
    field.control.setAttribute('aria-invalid', 'true');
  } else {
    field.control.removeAttribute('aria-invalid');
  }
}

/**
 * Arma el texto de la consulta que se envía por WhatsApp.
 * @param {Record<string, string>} values - Valores del formulario por id de campo.
 * @returns {string} Mensaje listo para WhatsApp.
 */
function buildLeadMessage(values) {
  // El teléfono NO va en el mensaje: WhatsApp ya muestra el número de quien
  // escribe. El correo sí, porque no se ve y el asesor lo necesita para
  // mandar fichas y planos.
  const lines = [
    `${contactSection.messageGreeting} ${values.nombre.trim()}.`,
    contactSection.messageIntro,
    '',
    `${contactSection.messageEmailLabel}: ${values.correo.trim()}`,
  ];
  if (hasContent(values.mensaje)) {
    lines.push(`${contactSection.messageQueryLabel}: ${values.mensaje.trim()}`);
  }
  return lines.join('\n');
}

/**
 * Crea la flecha dorada del botón de envío.
 * @returns {SVGSVGElement} Flecha horizontal hacia la derecha.
 */
function createSubmitArrow() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('contact-form__arrow');
  svg.innerHTML =
    '<path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" ' +
    'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>';
  return svg;
}

/**
 * Crea el botón de envío (Classic Submit): verde, texto centrado y flecha
 * dorada que se releva al pasar el cursor.
 * @returns {HTMLButtonElement} Botón de envío.
 */
function createSubmitButton() {
  const relay = createSubmitArrow();
  relay.classList.add('contact-form__arrow--relay');

  return createElement('button', {
    className: 'contact-form__submit',
    attrs: { type: 'submit' },
    children: [
      createElement('span', {
        className: 'contact-form__submit-sweep',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('span', {
        className: 'contact-form__submit-label',
        text: contactSection.submitLabel,
      }),
      createElement('span', {
        className: 'contact-form__arrows',
        attrs: { 'aria-hidden': 'true' },
        children: [createSubmitArrow(), relay],
      }),
    ],
  });
}

/**
 * Crea el formulario estructurado con su validación y su envío por WhatsApp.
 * @returns {HTMLFormElement} Formulario de contacto.
 */
function createContactForm() {
  const heading = createElement('p', {
    className: 'contact-form__heading',
    text: contactSection.formHeading,
  });

  const fields = contactFields.map(createField);

  const grid = createElement('div', {
    className: 'contact-form__grid',
    children: fields.map((field) => field.root),
  });

  const note = createElement('p', {
    className: 'contact-form__note',
    text: contactSection.note,
  });

  // Si se guardan nombre, teléfono y correo, hay que decirlo.
  const privacy = createElement('p', {
    className: 'contact-form__note contact-form__note--privacy',
    text: contactSection.privacyNote,
  });

  const status = createElement('p', {
    className: 'contact-form__status',
    attrs: { id: 'contacto-form-status', role: 'status', 'aria-live': 'polite' },
  });

  // `novalidate` deja que los mensajes se muestren bajo cada campo en vez de en
  // los globos del navegador; los atributos nativos siguen puestos para la
  // accesibilidad y el autocompletado.
  const form = createElement('form', {
    className: 'contact-form',
    attrs: { novalidate: '', 'aria-describedby': 'contacto-form-status' },
    children: [heading, grid, createSubmitButton(), note, privacy, status],
  });

  /**
   * Limpia el estado publicado bajo el formulario.
   * @returns {void}
   */
  function clearStatus() {
    status.replaceChildren();
    status.classList.remove('contact-form__status--alert');
  }

  /**
   * Publica un aviso bajo el formulario.
   * @param {string} message - Texto del aviso.
   * @param {boolean} [alert] - `true` si pide atención (error o bloqueo).
   * @returns {void}
   */
  function setStatus(message, alert = false) {
    status.textContent = message;
    status.classList.toggle('contact-form__status--alert', alert);
  }

  // Los errores aparecen al enviar, nunca al salir de un campo: un mensaje que
  // brota al perder el foco empuja el contenido justo cuando el dedo va hacia
  // el botón y le hace fallar el toque. Una vez marcado, el campo sí se corrige
  // en vivo mientras se escribe.
  for (const field of fields) {
    field.control.addEventListener('input', () => {
      if (!field.root.classList.contains('contact-form__field--invalid')) return;
      showFieldError(field, validateField(field.definition, field.control.value));
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearStatus();

    /** @type {MountedField[]} */
    const invalid = [];
    for (const field of fields) {
      const message = validateField(field.definition, field.control.value);
      showFieldError(field, message);
      if (message) invalid.push(field);
    }

    if (invalid.length > 0) {
      setStatus(contactSection.statusInvalid, true);
      invalid[0].control.focus();
      return;
    }

    // Sin número confirmado no se finge un envío.
    if (isPending(contact.whatsapp)) {
      setStatus(contactSection.statusPending, true);
      return;
    }

    /** @type {Record<string, string>} */
    const values = {};
    for (const field of fields) values[field.definition.id] = field.control.value;

    // Se apunta en la libreta ANTES de abrir WhatsApp, para no perder la
    // consulta de quien se arrepienta y cierre la conversación sin enviarla.
    // No bloquea: la ventana de WhatsApp debe abrirse dentro de este mismo
    // clic o el navegador la toma por emergente.
    saveLead({
      nombre: values.nombre,
      telefono: values.telefono,
      correo: values.correo,
      mensaje: values.mensaje ?? '',
    });

    const url = buildWhatsappUrl(contact.whatsapp, buildLeadMessage(values));
    const opened = window.open(url, '_blank', 'noopener');

    if (opened) {
      setStatus(contactSection.statusOpened);
      return;
    }

    // Si el navegador bloquea la ventana, se deja un enlace real: nunca se
    // afirma que la consulta salió.
    setStatus(contactSection.statusBlocked, true);
    status.append(
      ' ',
      createElement('a', {
        className: 'contact-form__status-link',
        text: contactSection.statusBlockedLink,
        attrs: { href: url, target: '_blank', rel: 'noopener noreferrer' },
      })
    );
  });

  return form;
}

/**
 * Crea el encabezado editorial de la columna verde.
 * @returns {HTMLDivElement} Bloque editorial.
 */
function createEditorial() {
  const title = createElement('h2', {
    className: 'contact__title',
    text: `${contactSection.titleLead} `,
    attrs: { id: 'contacto-title' },
  });
  title.append(
    createElement('span', {
      className: 'contact__title-accent',
      text: contactSection.titleAccent,
    })
  );

  return createElement('div', {
    className: 'contact__editorial',
    children: [
      createElement('p', {
        className: 'eyebrow contact__eyebrow',
        text: contactSection.eyebrow,
      }),
      title,
      createElement('span', {
        className: 'contact__rule',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('p', { className: 'contact__lead', text: contactSection.lead }),
    ],
  });
}

/**
 * Crea la sección de contacto.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createContactSection());
 */
export function createContactSection() {
  const formArea = createElement('div', {
    className: 'contact__form-area',
    children: [createContactForm()],
  });

  const canvas = createElement('div', {
    className: 'contact__canvas',
    children: [createEditorial(), formArea],
  });

  return createElement('section', {
    className: 'contact',
    attrs: { id: 'contacto', 'aria-labelledby': 'contacto-title' },
    children: [canvas],
  });
}
