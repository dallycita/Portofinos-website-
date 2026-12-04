// @ts-check

/**
 * whatsapp.js — Arma enlaces de WhatsApp (wa.me) para enviar mensajes.
 *
 * Permite que un formulario abra WhatsApp con un mensaje ya escrito hacia el
 * número del parque, de modo que el lead llegue de inmediato sin backend. El
 * número debe incluir el código de país (Guatemala: 502); aquí se limpia a solo
 * dígitos, como pide `wa.me`.
 *
 * @module utils/whatsapp
 */

/**
 * Construye un enlace de WhatsApp con un mensaje prellenado.
 * @param {string} phone - Número con código de país (p. ej. "+502 4097 7741").
 * @param {string} message - Texto del mensaje a enviar.
 * @returns {string} URL de `wa.me` lista para abrir.
 * @example
 * buildWhatsappUrl('+502 4097 7741', 'Hola, quiero información'); // https://wa.me/50240977741?text=...
 */
export function buildWhatsappUrl(phone, message) {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
