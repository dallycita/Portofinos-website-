// @ts-check

/**
 * nearby-places.js — Destinos cercanos para la sección "Qué hay cerca".
 *
 * ÚNICA fuente de los destinos del entorno. Los NOMBRES son reales (lugares
 * públicos conocidos); los tiempos de traslado, descripciones, coordenadas y
 * fotos aún NO están confirmados y se marcan con `TBD` o `null`. La capa de
 * presentación muestra la etiqueta de pendiente en vez de inventar un valor.
 * Las coordenadas se usarán para situar los pines en el mapa 3D cuando existan.
 *
 * @module data/nearby-places
 */

import { TBD } from './warehouses.js';

/**
 * Coordenada geográfica, o `null` mientras no se confirme.
 * @typedef {{ latitude: number, longitude: number } | null} GeoPoint
 */

/**
 * Un destino cercano al parque.
 * @typedef {object} NearbyPlace
 * @property {string} id - Identificador estable.
 * @property {string} name - Nombre del destino (dato real).
 * @property {string} truckTime - Tiempo en camión, o `TBD`.
 * @property {string} carTime - Tiempo en auto, o `TBD`.
 * @property {string} description - Descripción breve, o `TBD`.
 * @property {GeoPoint} coordinates - Coordenadas para el mapa, o `null`.
 * @property {string | null} photo - Ruta de la foto, o `null` (marcador).
 */

/**
 * Destinos cercanos sugeridos. Nombres reales; el resto pendiente de confirmar.
 * @type {NearbyPlace[]}
 */
export const nearbyPlaces = [
  {
    id: 'salcaja',
    name: 'Salcajá centro',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: null,
    photo: null,
  },
  {
    id: 'quetzaltenango',
    name: 'Quetzaltenango',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: null,
    photo: null,
  },
  {
    id: 'cuatro-caminos',
    name: 'Cuatro Caminos',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: null,
    photo: null,
  },
  {
    id: 'frontera-mexico',
    name: 'Frontera con México',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: null,
    photo: null,
  },
  {
    id: 'aeropuerto',
    name: 'Aeropuerto',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: null,
    photo: null,
  },
];
