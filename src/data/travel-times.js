// @ts-check

/**
 * travel-times.js — Tiempos aproximados de traslado desde Portofino.
 *
 * ÚNICA fuente de los destinos y los tiempos del explorador de conectividad.
 * Los tiempos son los que entregó el cliente como referencia comercial: no son
 * información de tráfico en tiempo real ni los que calcula el motor de rutas.
 * El orden de la lista también es el aprobado y se respeta tal cual.
 *
 * Las GEOMETRÍAS de cada ruta (las carreteras reales que se dibujan en el mapa)
 * no viven aquí: están en `data/map/tiempos-rutas.json`, descargadas una sola
 * vez de OSRM sobre OpenStreetMap. Ver el README de esa carpeta.
 *
 * @module data/travel-times
 */

/**
 * Un destino del explorador de tiempos.
 * @typedef {object} TravelDestination
 * @property {string} id - Identificador estable; es la clave en `tiempos-rutas.json`.
 * @property {string} name - Nombre del destino, tal como lo aprobó el cliente.
 * @property {number} minutes - Tiempo aproximado en vehículo, en minutos.
 */

/**
 * Destinos estratégicos, en el orden aprobado por el cliente.
 * @type {TravelDestination[]}
 */
export const travelDestinations = [
  { id: 'quetzaltenango', name: 'Quetzaltenango centro', minutes: 20 },
  { id: 'cuatro-caminos', name: 'Cuatro Caminos (CA-1)', minutes: 15 },
  { id: 'totonicapan', name: 'Totonicapán', minutes: 30 },
  { id: 'san-marcos', name: 'San Marcos', minutes: 80 },
  { id: 'retalhuleu', name: 'Retalhuleu', minutes: 75 },
  { id: 'huehuetenango', name: 'Huehuetenango', minutes: 90 },
  { id: 'tecun-uman', name: 'Frontera con México (Tecún Umán)', minutes: 150 },
  { id: 'guatemala', name: 'Ciudad de Guatemala', minutes: 210 },
];

/** Destino que el explorador muestra al abrirse. */
export const DEFAULT_TRAVEL_DESTINATION_ID = 'quetzaltenango';

/** Aviso obligatorio junto a los tiempos. */
export const TRAVEL_TIME_NOTE =
  'Tiempos aproximados. Pueden variar según las condiciones de circulación.';

/** Minutos que tiene una hora; evita el número suelto en el formateo. */
const MINUTES_PER_HOUR = 60;

/**
 * Parte un tiempo en las piezas con las que se compone tipográficamente.
 *
 * El explorador escribe la cifra en grande y la unidad pequeña, así que no
 * sirve una sola cadena: hace falta cada número con su unidad.
 * @param {number} minutes - Tiempo total en minutos.
 * @returns {Array<{ value: string, unit: string }>} Piezas en orden de lectura.
 * @example
 * splitTravelTime(80); // [{ value: '1', unit: 'h' }, { value: '20', unit: 'min.' }]
 */
export function splitTravelTime(minutes) {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  /** @type {Array<{ value: string, unit: string }>} */
  const parts = [];
  if (hours > 0) {
    parts.push({ value: String(hours), unit: 'h' });
  }
  if (rest > 0 || hours === 0) {
    parts.push({ value: String(rest), unit: 'min.' });
  }
  return parts;
}

/** El destino más lejano marca el 100 % de las líneas del selector. */
const LONGEST_TRIP_MINUTES = Math.max(
  ...travelDestinations.map((destination) => destination.minutes)
);

/**
 * Largo relativo de la línea de un destino, en porcentaje.
 *
 * El selector dibuja junto a cada destino una línea proporcional a su tiempo,
 * todas desde el mismo origen: así se lee de un vistazo qué tan cerca está
 * cada mercado. El más lejano ocupa el 100 %.
 * @param {number} minutes - Tiempo del destino en minutos.
 * @returns {number} Porcentaje del largo máximo, con dos decimales.
 * @example
 * travelLengthPercent(20); // 9.52
 */
export function travelLengthPercent(minutes) {
  return Math.round((minutes / LONGEST_TRIP_MINUTES) * 10000) / 100;
}

/**
 * Escribe un tiempo en una sola línea, como lo aprobó el cliente.
 * @param {number} minutes - Tiempo total en minutos.
 * @returns {string} Tiempo legible (`20 min.`, `1 h 20 min.`).
 * @example
 * formatTravelTime(150); // '2 h 30 min.'
 */
export function formatTravelTime(minutes) {
  return splitTravelTime(minutes)
    .map(({ value, unit }) => `${value} ${unit}`)
    .join(' ');
}
