// @ts-check

/**
 * projection.js — Proyecta coordenadas geográficas a un plano local.
 *
 * Usa una proyección equirectangular centrada en el parque: suficiente para las
 * distancias cortas del entorno (unos pocos kilómetros) y mantiene direcciones y
 * distancias relativas correctas. El norte se mapea a -Z y el este a +X, de modo
 * que, visto desde arriba, el norte queda "hacia el fondo".
 *
 * @module three/nearby-map/projection
 */

/** Metros por grado de latitud (aproximado, constante). */
const METERS_PER_DEG_LAT = 110540;
/** Metros por grado de longitud en el ecuador. */
const METERS_PER_DEG_LON = 111320;

/**
 * Proyecta un punto geográfico a metros locales respecto a un origen.
 * @param {import('../../data/nearby-places.js').GeoPoint} point - Punto a proyectar.
 * @param {import('../../data/nearby-places.js').GeoPoint} origin - Origen (el parque).
 * @returns {{ x: number, z: number }} Posición local en metros (x este, z sur).
 */
export function projectToLocalMeters(point, origin) {
  const latRad = (origin.latitude * Math.PI) / 180;
  const east =
    (point.longitude - origin.longitude) * METERS_PER_DEG_LON * Math.cos(latRad);
  const north = (point.latitude - origin.latitude) * METERS_PER_DEG_LAT;
  return { x: east, z: -north };
}

/**
 * Distancia aproximada entre dos puntos geográficos, en kilómetros.
 * @param {import('../../data/nearby-places.js').GeoPoint} a - Primer punto.
 * @param {import('../../data/nearby-places.js').GeoPoint} b - Segundo punto.
 * @returns {number} Distancia en kilómetros.
 */
export function distanceKm(a, b) {
  const local = projectToLocalMeters(b, a);
  return Math.hypot(local.x, local.z) / 1000;
}
