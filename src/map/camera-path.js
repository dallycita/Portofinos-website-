// @ts-check

/**
 * camera-path.js — Matemática común de los recorridos de cámara del mapa.
 *
 * Reúne lo que comparten el recorrido general de conectividad y el explorador
 * de tiempos: interpolación, curvas de aceleración, recorrido de una geometría
 * por longitud acumulada y aplicación de una cámara al mapa. Aquí no hay
 * coreografía: cada recorrido decide la suya con estas piezas.
 *
 * @module map/camera-path
 */

import maplibregl from 'maplibre-gl';

/** @typedef {[number, number]} Coordinate */
/** @typedef {{ top: number, right: number, bottom: number, left: number }} Padding */
/** @typedef {{ center: Coordinate, zoom: number, pitch: number, bearing: number, pad: Padding }} Camera */

/**
 * Interpola linealmente entre dos números.
 * @param {number} from - Valor inicial.
 * @param {number} to - Valor final.
 * @param {number} t - Avance entre 0 y 1.
 * @returns {number} Valor intermedio.
 */
export const lerp = (from, to, t) => from + (to - from) * t;

/**
 * Recorta un valor al rango 0–1.
 * @param {number} value - Valor a recortar.
 * @returns {number} Valor dentro de 0–1.
 */
export const clamp = (value) => Math.max(0, Math.min(1, value));

/**
 * Curva suave en ambos extremos (arranca y frena sin tirón).
 * @param {number} t - Avance entre 0 y 1.
 * @returns {number} Avance suavizado.
 */
export const ease = (t) => t * t * (3 - 2 * t);

/**
 * Curva que arranca decidida y frena al llegar: los cierres no se arrastran.
 * @param {number} t - Avance entre 0 y 1.
 * @returns {number} Avance suavizado.
 */
export const easeOut = (t) => 1 - (1 - t) ** 3;

/**
 * Convierte un progreso global en el progreso local de un tramo.
 * @param {number} p - Progreso global.
 * @param {number} from - Inicio del tramo.
 * @param {number} to - Final del tramo.
 * @returns {number} Progreso dentro del tramo, entre 0 y 1.
 * @example
 * phase(0.5, 0.4, 0.6); // 0.5
 */
export const phase = (p, from, to) => clamp((p - from) / (to - from));

/**
 * Interpola entre dos coordenadas geográficas.
 * @param {Coordinate} from - Coordenada inicial.
 * @param {Coordinate} to - Coordenada final.
 * @param {number} t - Avance entre 0 y 1.
 * @returns {Coordinate} Coordenada intermedia.
 */
export function mixCoordinates(from, to, t) {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
}

/**
 * Interpola entre dos cámaras, márgenes incluidos.
 * @param {Camera} from - Cámara inicial.
 * @param {Camera} to - Cámara final.
 * @param {number} t - Avance entre 0 y 1.
 * @returns {Camera} Cámara intermedia.
 */
export function mixCamera(from, to, t) {
  return {
    center: mixCoordinates(from.center, to.center, t),
    zoom: lerp(from.zoom, to.zoom, t),
    pitch: lerp(from.pitch, to.pitch, t),
    bearing: lerp(from.bearing, to.bearing, t),
    pad: {
      top: lerp(from.pad.top, to.pad.top, t),
      right: lerp(from.pad.right, to.pad.right, t),
      bottom: lerp(from.pad.bottom, to.pad.bottom, t),
      left: lerp(from.pad.left, to.pad.left, t),
    },
  };
}

/**
 * Coloca la cámara en el mapa sin animación propia de MapLibre.
 *
 * El recorrido ya interpola fotograma a fotograma: un `flyTo` por fotograma
 * pelearía con él.
 * @param {import('maplibre-gl').Map} map - Mapa.
 * @param {Camera} camera - Cámara de este instante.
 * @returns {void}
 */
export function applyCamera(map, { pad, ...camera }) {
  map.jumpTo({ ...camera, padding: pad });
}

/**
 * Lee la cámara actual del mapa.
 * @param {import('maplibre-gl').Map} map - Mapa.
 * @returns {Camera} Cámara actual, con sus márgenes.
 */
export function readCamera(map) {
  const center = map.getCenter();
  const padding = map.getPadding();
  return {
    center: [center.lng, center.lat],
    zoom: map.getZoom(),
    pitch: map.getPitch(),
    bearing: map.getBearing(),
    pad: {
      top: padding.top,
      right: padding.right,
      bottom: padding.bottom,
      left: padding.left,
    },
  };
}

/**
 * Geometría recorrible por longitud: convierte una fracción 0–1 en un punto.
 * @typedef {object} RoutePath
 * @property {Coordinate[]} coordinates - Puntos de la geometría.
 * @property {number} length - Longitud total en unidades de Mercator.
 * @property {number[]} distances - Longitud acumulada hasta cada punto.
 * @property {(fraction: number) => Coordinate} pointAt - Punto a esa fracción.
 */

/**
 * Prepara una geometría para recorrerla por longitud acumulada.
 *
 * Mide en coordenadas de Mercator (no en grados) para que el avance del trazo
 * sea constante en pantalla y no se acelere al cambiar de latitud.
 * @param {Coordinate[]} coordinates - Puntos de la vía, en orden.
 * @returns {RoutePath} Geometría preparada.
 * @example
 * const path = createRoutePath(coordinates);
 * path.pointAt(0.5); // punto a mitad de camino
 */
export function createRoutePath(coordinates) {
  const projected = coordinates.map((coordinate) =>
    maplibregl.MercatorCoordinate.fromLngLat(coordinate)
  );
  const distances = [0];
  for (let i = 1; i < projected.length; i += 1) {
    const from = projected[i - 1];
    const to = projected[i];
    distances.push(distances[i - 1] + Math.hypot(to.x - from.x, to.y - from.y));
  }
  const length = distances[distances.length - 1];

  /** @param {number} fraction @returns {Coordinate} */
  function pointAt(fraction) {
    const distance = clamp(fraction) * length;
    let lower = 0;
    let upper = distances.length - 1;
    while (upper - lower > 1) {
      const middle = Math.floor((lower + upper) / 2);
      if (distances[middle] <= distance) lower = middle;
      else upper = middle;
    }
    return mixCoordinates(
      coordinates[lower],
      coordinates[upper],
      phase(distance, distances[lower], distances[upper])
    );
  }

  return { coordinates, length, distances, pointAt };
}
