// @ts-check

/**
 * build-travel-routes.mjs — Descarga las geometrías viales del explorador.
 *
 * Se ejecuta A MANO, una sola vez (o cuando cambie un destino), nunca en el
 * navegador: `node scripts/build-travel-routes.mjs`. Pide a OSRM la ruta real
 * en carretera desde Portofino hasta cada destino aprobado, la simplifica y la
 * guarda en `src/data/map/tiempos-rutas.json`.
 *
 * Los TIEMPOS que calcula OSRM se imprimen solo como control: los que se
 * publican son los comerciales de `src/data/travel-times.js`.
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { parkLocation } from '../src/data/nearby-places.js';
import { travelDestinations } from '../src/data/travel-times.js';

/** Servicio público de enrutamiento sobre datos de OpenStreetMap. */
const OSRM = 'https://routing.openstreetmap.de/routed-car/route/v1/driving';
/** Pausa entre peticiones, por respeto al servicio público. */
const PAUSE_MS = 900;
/** Tolerancia de simplificación en grados (~13 m): la vía no pierde su forma. */
const TOLERANCE_DEG = 0.00012;

/**
 * Coordenadas de cada destino, verificadas en Nominatim (OpenStreetMap).
 * No se inventan: si un destino cambia, se vuelve a consultar y se anota aquí.
 * @type {Record<string, [number, number]>}
 */
const DESTINATION_COORDINATES = {
  quetzaltenango: [-91.5232, 14.8446],
  'cuatro-caminos': [-91.42, 14.905],
  totonicapan: [-91.3599703, 14.911838],
  'san-marcos': [-91.7943267, 14.9643813],
  retalhuleu: [-91.6780651, 14.5359621],
  huehuetenango: [-91.4723295, 15.3184301],
  'tecun-uman': [-92.1405697, 14.6778855],
  guatemala: [-90.5132836, 14.6416142],
};

/**
 * Simplifica una polilínea con Douglas-Peucker.
 * @param {Array<[number, number]>} points - Puntos lon/lat.
 * @param {number} tolerance - Tolerancia en grados.
 * @returns {Array<[number, number]>} Puntos conservados.
 */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  let index = 0;
  let maxDistance = 0;
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const dx = bx - ax;
  const dy = by - ay;
  const denominator = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i];
    const distance = Math.abs(dy * px - dx * py + bx * ay - by * ax) / denominator;
    if (distance > maxDistance) {
      maxDistance = distance;
      index = i;
    }
  }
  if (maxDistance <= tolerance) return [points[0], points[points.length - 1]];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance),
  ];
}

/** @param {number} value @returns {number} */
const round = (value) => Math.round(value * 1e6) / 1e6;

const park = /** @type {[number, number]} */ ([
  parkLocation.longitude,
  parkLocation.latitude,
]);
/** @type {{ park: [number, number], routes: Record<string, object> }} */
const output = { park, routes: {} };

for (const destination of travelDestinations) {
  const end = DESTINATION_COORDINATES[destination.id];
  if (!end) throw new Error(`Falta la coordenada de ${destination.id}`);
  const url =
    `${OSRM}/${park[0]},${park[1]};${end[0]},${end[1]}` +
    '?overview=full&geometries=geojson&alternatives=false&steps=false';
  const response = await fetch(url);
  const body = await response.json();
  if (body.code !== 'Ok') throw new Error(`${destination.id}: ${body.code}`);
  const route = body.routes[0];
  const points = simplify(route.geometry.coordinates, TOLERANCE_DEG).map(([lon, lat]) => [
    round(lon),
    round(lat),
  ]);
  output.routes[destination.id] = { end: [round(end[0]), round(end[1])], points };
  console.log(
    destination.id.padEnd(16),
    'km',
    (route.distance / 1000).toFixed(1).padStart(6),
    '| OSRM',
    String(Math.round(route.duration / 60)).padStart(4),
    'min | publicado',
    String(destination.minutes).padStart(4),
    'min'
  );
  await new Promise((wait) => setTimeout(wait, PAUSE_MS));
}

const target = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../src/data/map/tiempos-rutas.json'
);
writeFileSync(target, JSON.stringify(output));
console.log('escrito', target);
