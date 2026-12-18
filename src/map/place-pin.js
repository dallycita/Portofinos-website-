// @ts-check

/**
 * place-pin.js — Marcador de lugar del mapa del entorno.
 *
 * Es el icono original del parque y de sus destinos, en un solo lugar: lo usan
 * tanto el mapa general (`entorno-map.js`) como el explorador de tiempos
 * (`route-explorer.js`), para que ambos dibujen exactamente el mismo pin.
 *
 * @module map/place-pin
 */

/**
 * Silueta del marcador en forma de gota (pin), como en la referencia.
 * El cuerpo toma el color del CSS con `currentColor`; el hueco central va en el
 * verde profundo del mapa para que el pin se lea sobre cualquier fondo.
 */
const PIN_SVG = `<svg viewBox="0 0 24 32" focusable="false" aria-hidden="true"><path fill="currentColor" d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.37 18.63 0 12 0Z"/><circle cx="12" cy="12" r="4.4" fill="#09291f"/></svg>`;

/**
 * Crea un marcador con su punto interior animable.
 *
 * MapLibre controla la posición del elemento raíz con `transform: translate`, así
 * que la animación de escala/opacidad vive en un punto interior (`__dot`) para no
 * pelear con ese transform.
 * @param {string} variant - Sufijo de variante ('park' | 'dest').
 * @param {string} name - Nombre accesible del lugar.
 * @param {number} [delayMs] - Retardo de aparición en ms (oleada geográfica).
 * @returns {HTMLDivElement} Elemento raíz del marcador.
 * @example
 * const pin = createPin('dest', 'Totonicapán');
 */
export function createPin(variant, name, delayMs = 0) {
  const pin = document.createElement('div');
  pin.className = `entorno-pin entorno-pin--${variant}`;
  pin.setAttribute('aria-label', name);
  const shape = document.createElement('span');
  shape.className = 'entorno-pin__dot';
  pin.style.setProperty('--reveal-delay', `${delayMs}ms`);
  shape.innerHTML = PIN_SVG;
  pin.append(shape);
  return pin;
}
