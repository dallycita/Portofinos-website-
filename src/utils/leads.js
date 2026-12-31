// @ts-check

/**
 * leads.js — Apunta cada consulta del formulario en la hoja de cálculo.
 *
 * El sitio no tiene servidor. La hoja de cálculo del parque hace de libreta:
 * un Apps Script publicado como aplicación web recibe la consulta y escribe
 * una fila. Así, aunque la persona cierre WhatsApp sin enviar el mensaje, su
 * dato no se pierde.
 *
 * El envío es «dispara y olvida» (`sendBeacon`): no espera respuesta ni
 * retrasa la apertura de WhatsApp, que debe ocurrir dentro del mismo clic o
 * el navegador la bloquea por emergente. Si la libreta falla, la persona no
 * se entera: su consulta sigue su camino por WhatsApp.
 *
 * @module utils/leads
 */

import { leadsInbox } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';

/** Tipo de contenido que evita la petición previa de CORS. */
const BEACON_TYPE = 'text/plain;charset=utf-8';

/**
 * Una consulta tal como se guarda en la hoja.
 * @typedef {object} Lead
 * @property {string} nombre - Nombre de quien escribe.
 * @property {string} telefono - Teléfono que dejó.
 * @property {string} correo - Correo que dejó.
 * @property {string} mensaje - Consulta libre, si la escribió.
 */

/**
 * Apunta una consulta en la hoja de cálculo del parque.
 *
 * Nunca lanza: si no hay dirección configurada, o el navegador no puede
 * enviar, simplemente no apunta nada.
 * @param {Lead} lead - Datos del formulario ya validados.
 * @returns {boolean} `true` si el navegador aceptó enviar el apunte.
 * @example
 * saveLead({ nombre: 'Ana', telefono: '5599 8846', correo: 'a@b.com', mensaje: '' });
 */
export function saveLead(lead) {
  const endpoint = leadsInbox.endpoint;
  if (!endpoint || isPending(endpoint)) return false;

  const payload = JSON.stringify({
    fecha: new Date().toISOString(),
    nombre: lead.nombre.trim(),
    telefono: lead.telefono.trim(),
    correo: lead.correo.trim(),
    mensaje: lead.mensaje.trim(),
    origen: window.location.href,
  });

  try {
    if (typeof navigator.sendBeacon === 'function') {
      return navigator.sendBeacon(endpoint, new Blob([payload], { type: BEACON_TYPE }));
    }
    // Navegadores sin sendBeacon: petición normal que sobrevive al cambio de
    // página, también sin esperar respuesta.
    void fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': BEACON_TYPE },
      body: payload,
    }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
