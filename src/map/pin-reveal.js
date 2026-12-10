// @ts-check

/**
 * pin-reveal.js — Oleadas geográficas para la aparición de los marcadores.
 *
 * Calcula el retardo de aparición de cada pin en función de su distancia real al
 * punto central (el parque), de modo que la animación se expanda desde el centro
 * hacia fuera —como una red que se activa— en vez de aparecer al azar o en barrido
 * lineal. Los pines a distancias parecidas reciben retardos parecidos, así que los
 * cercanos entre sí se encienden casi a la vez (efecto de oleada). Es una función
 * pura: solo hace cuentas con coordenadas; no toca el DOM ni el mapa.
 *
 * @module map/pin-reveal
 */

/**
 * Duración total aproximada de la secuencia de oleadas, en milisegundos.
 * Se mantiene corta para que la activación encadene con el aterrizaje de la
 * cámara (ver `map/entorno-map.js`) y no se sienta como un efecto aparte.
 */
const SEQUENCE_MS = 2600;

/**
 * Distancia plana entre dos coordenadas en grados (euclídea).
 * A escala regional basta y evita trigonometría; solo se usa para ordenar oleadas.
 * @param {{ longitude: number, latitude: number }} a - Primer punto.
 * @param {{ longitude: number, latitude: number }} b - Segundo punto.
 * @returns {number} Distancia en grados.
 */
function flatDistance(a, b) {
  return Math.hypot(a.longitude - b.longitude, a.latitude - b.latitude);
}

/**
 * Asigna a cada punto un retardo de aparición proporcional a su distancia al centro.
 * @param {{ longitude: number, latitude: number }} center - Punto central (el parque).
 * @param {ReadonlyArray<{ longitude: number, latitude: number }>} points - Destinos.
 * @returns {number[]} Retardo en ms para cada punto, en el mismo orden de `points`.
 * @example
 * const delays = computeWaveDelays(park, places.map((p) => p.coordinates));
 */
export function computeWaveDelays(center, points) {
  const distances = points.map((point) => flatDistance(center, point));
  const maxDistance = Math.max(...distances, Number.EPSILON);
  // El retardo crece con la raíz de la distancia: las primeras oleadas se separan
  // más y las lejanas se agrupan, igual que en la referencia.
  return distances.map((distance) =>
    Math.round(Math.sqrt(distance / maxDistance) * SEQUENCE_MS)
  );
}

/** Retardo (ms) tras el cual el parque central termina de aparecer y empieza su pulso. */
export const CENTER_REVEAL_MS = 200;
