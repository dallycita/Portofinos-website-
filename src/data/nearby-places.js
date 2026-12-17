// @ts-check

/**
 * nearby-places.js — Destinos cercanos y ubicación del parque ("Qué hay cerca").
 *
 * ÚNICA fuente de los destinos del entorno y de la referencia geográfica usada
 * por el mapa 3D. Las COORDENADAS de los lugares públicos (Salcajá,
 * Quetzaltenango, aeropuerto) son reales, tomadas de fuentes públicas; las de
 * Cuatro Caminos y la frontera son aproximadas de referencia. La coordenada del
 * PARQUE es aproximada (sobre el Libramiento de Salcajá) y debe reemplazarse por
 * el pin exacto de Google Maps cuando el cliente lo confirme — nunca se inventa
 * un dato como definitivo. Los tiempos, descripciones y fotos siguen pendientes.
 *
 * @module data/nearby-places
 */

import { TBD } from './warehouses.js';

/**
 * Coordenada geográfica en grados decimales.
 * @typedef {{ latitude: number, longitude: number }} GeoPoint
 */

/**
 * Referencia geográfica del parque, confirmada por el cliente.
 *
 * Es el pin de Google Maps que entregó el cliente (plus code VGPJ+27, Salcajá).
 * @type {GeoPoint}
 */
export const parkLocation = { latitude: 14.8850633, longitude: -91.4693687 };

/** `true` si la coordenada del parque aún es aproximada (no el pin oficial). */
export const parkLocationIsApproximate = false;

/**
 * Un destino cercano al parque.
 * @typedef {object} NearbyPlace
 * @property {string} id - Identificador estable.
 * @property {string} name - Nombre del destino (dato real).
 * @property {string} truckTime - Tiempo en camión, o `TBD`.
 * @property {string} carTime - Tiempo en auto, o `TBD`.
 * @property {string} description - Descripción breve, o `TBD`.
 * @property {GeoPoint} coordinates - Coordenadas reales (aproximadas donde se indica).
 * @property {boolean} approximate - `true` si la coordenada es de referencia, no exacta.
 * @property {string | null} photo - Ruta de la foto, o `null` (marcador).
 */

/**
 * Destinos cercanos. Coordenadas de fuentes públicas; tiempos, descripciones y
 * fotos pendientes de confirmar.
 * @type {NearbyPlace[]}
 */
export const nearbyPlaces = [
  {
    id: 'salcaja',
    name: 'Salcajá centro',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: { latitude: 14.8796, longitude: -91.457 },
    approximate: false,
    photo: null,
  },
  {
    id: 'quetzaltenango',
    name: 'Quetzaltenango',
    truckTime: TBD,
    carTime: '≈ 20 min',
    description: TBD,
    coordinates: { latitude: 14.8446, longitude: -91.5232 },
    approximate: false,
    photo: null,
  },
  {
    id: 'cuatro-caminos',
    name: 'Cuatro Caminos (CA-1)',
    truckTime: TBD,
    carTime: '≈ 15 min',
    description: TBD,
    coordinates: { latitude: 14.905, longitude: -91.42 },
    approximate: true,
    photo: null,
  },
  {
    id: 'aeropuerto',
    name: 'Aeropuerto Los Altos',
    truckTime: TBD,
    carTime: TBD,
    description: TBD,
    coordinates: { latitude: 14.8661, longitude: -91.502 },
    approximate: false,
    photo: null,
  },
  {
    id: 'frontera-mexico',
    name: 'Frontera (Tecún Umán)',
    truckTime: TBD,
    carTime: '≈ 2 h 30 min',
    description: TBD,
    coordinates: { latitude: 14.6667, longitude: -92.1333 },
    approximate: true,
    photo: null,
  },
];
