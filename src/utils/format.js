// @ts-check

/**
 * format.js — Funciones puras de formato de datos para la presentación.
 *
 * Mantiene el formato de cifras en un solo lugar para que todas las secciones
 * muestren los metrajes igual (separador de miles con coma y dos decimales,
 * como en el brief: "1,146.50 m²").
 *
 * @module utils/format
 */

/** Símbolo de metros cuadrados, como constante para no repetir el literal. */
const SQUARE_METERS_SYMBOL = 'm²';

/**
 * Formateador de números con separador de miles (coma) y dos decimales.
 * Se usa 'en-US' a propósito porque produce el formato aprobado en el brief
 * (coma para miles, punto para decimales): "4,960.50".
 * @type {Intl.NumberFormat}
 */
const areaFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formatea un área en metros cuadrados para mostrarla.
 * @param {number} squareMeters - Área en metros cuadrados.
 * @returns {string} Área formateada, p. ej. "1,146.50 m²".
 * @example
 * formatSquareMeters(1146.5); // "1,146.50 m²"
 */
export function formatSquareMeters(squareMeters) {
  return `${areaFormatter.format(squareMeters)} ${SQUARE_METERS_SYMBOL}`;
}
