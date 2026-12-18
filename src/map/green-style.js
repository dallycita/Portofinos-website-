// @ts-check

/**
 * green-style.js — Estilo de mapa oscuro en el verde de la marca (MapLibre GL).
 *
 * Define un estilo propio sobre las teselas vectoriales gratuitas de OpenFreeMap
 * (esquema OpenMapTiles, sin clave) para que el mapa luzca en nuestro verde
 * profundo —como la referencia de Agrobex— en vez del mapa claro por defecto:
 * fondo verde, agua más oscura, red vial y límites en un verde apenas luminoso.
 * Los trazos y sus etiquetas ganan opacidad a medida que aumenta el zoom. La
 * red principal se distingue primero y deja paso a las conexiones y los nombres.
 *
 * @module map/green-style
 */

/** Teselas vectoriales (TileJSON) de OpenFreeMap. */
const VECTOR_TILES_URL = 'https://tiles.openfreemap.org/planet';
/** Tipografías de OpenFreeMap, para las etiquetas del mapa. */
const GLYPHS_URL = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/** Tipografía de las etiquetas. Es la única que sirve OpenFreeMap. */
const LABEL_FONT = ['Noto Sans Regular'];

/** Tipografía de las etiquetas destacadas (municipios). */
const LABEL_FONT_BOLD = ['Noto Sans Bold'];

/**
 * Nombre de un elemento, en español cuando existe.
 *
 * Las teselas traen el nombre en varios idiomas; se prefiere el español y se
 * cae al alfabeto latino y al nombre local, para que nunca quede una etiqueta
 * vacía.
 * @type {import('maplibre-gl').ExpressionSpecification}
 */
const LABEL_NAME = [
  'coalesce',
  ['get', 'name:es'],
  ['get', 'name:latin'],
  ['get', 'name'],
];

/** Paleta del mapa, derivada de los tokens verdes de la marca. */
const PALETTE = {
  base: '#09291f', // --color-green-deep: fondo del mapa
  label: '#c8b08a', // --color-champagne: nombres de lugares, solo sobre verde
  labelRoad: '#8cc4ac', // nombres de carreteras: menta, como su trazo
  labelHalo: '#062018', // halo oscuro: lo que hace legible el texto sobre el mapa
  water: '#051813', // agua, un paso más oscura que la tierra
  waterway: '#13514a', // ríos y cauces, trazo fino
  wood: '#0d3528', // masas verdes (bosque)
  farmland: '#0b3024', // cultivos y pastos: textura de fondo
  urban: '#164834', // manchas urbanas (residencial): dan cuerpo al mapa
  industrial: '#133f2f', // suelo industrial y comercial
  park: '#0e3b2b', // parques y áreas verdes urbanas
  building: '#1a4d3a', // huella de edificios (solo de cerca)
  roadMajor: '#55a88d', // vías principales: trazo fino verde-menta
  roadMinor: '#2b5c4b', // vías menores, más apagadas
  rail: '#22463a', // ferrocarril, muy tenue
  boundary: '#2f6052', // límites administrativos
};

/** Clases de OpenMapTiles que forman la red principal. */
const MAIN_ROADS = ['motorway', 'trunk', 'primary'];

/**
 * Funde una capa durante un tramo del zoom, con entrada y salida suaves.
 * @param {number} start
 * @param {number} end
 * @param {number} opacity
 * @param {number} [initial]
 * @returns {import('maplibre-gl').ExpressionSpecification}
 */
function zoomReveal(start, end, opacity, initial = 0) {
  return [
    'interpolate',
    ['cubic-bezier', 0.35, 0, 0.55, 1],
    ['zoom'],
    start,
    initial,
    end,
    opacity,
  ];
}

/**
 * Construye el estilo de mapa verde oscuro de Portofino.
 * @returns {import('maplibre-gl').StyleSpecification} Estilo listo para `new Map({ style })`.
 * @example
 * const map = new maplibregl.Map({ container, style: createGreenStyle() });
 */
export function createGreenStyle() {
  return {
    version: 8,
    name: 'Portofino Verde',
    glyphs: GLYPHS_URL,
    sources: {
      openmaptiles: { type: 'vector', url: VECTOR_TILES_URL },
    },
    layers: [
      { id: 'fondo', type: 'background', paint: { 'background-color': PALETTE.base } },
      // --- Texturas de suelo: dan cuerpo y detalle al mapa (sobre todo en el
      // valle, donde están los puntos importantes). Bajo el panel quedan atenuadas
      // por el velo, así que no compiten con el texto.
      {
        id: 'suelo-agricola',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['farmland', 'grass'], true, false],
        paint: {
          'fill-color': PALETTE.farmland,
          'fill-opacity': zoomReveal(8.2, 10.1, 0.5, 0.12),
        },
      },
      {
        id: 'bosque',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'wood'],
        paint: {
          'fill-color': PALETTE.wood,
          'fill-opacity': zoomReveal(7.8, 9.6, 0.6, 0.24),
        },
      },
      {
        id: 'suelo-urbano',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: [
          'match',
          ['get', 'class'],
          ['residential', 'suburb', 'neighbourhood'],
          true,
          false,
        ],
        paint: {
          'fill-color': PALETTE.urban,
          'fill-opacity': zoomReveal(8.7, 10.4, 0.72),
        },
      },
      {
        id: 'suelo-industrial',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: [
          'match',
          ['get', 'class'],
          ['industrial', 'commercial', 'retail'],
          true,
          false,
        ],
        paint: { 'fill-color': PALETTE.industrial, 'fill-opacity': 0.7 },
      },
      {
        id: 'parques',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': PALETTE.park, 'fill-opacity': zoomReveal(9.5, 11, 0.45) },
      },
      {
        id: 'agua',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': PALETTE.water },
      },
      {
        id: 'rios',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        minzoom: 7,
        paint: {
          'line-color': PALETTE.waterway,
          'line-opacity': zoomReveal(8, 9.4, 0.6),
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.3, 14, 1.2],
        },
      },
      {
        id: 'edificios',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        paint: {
          'fill-color': PALETTE.building,
          'fill-opacity': zoomReveal(13, 14.2, 0.55),
        },
      },
      {
        id: 'limites',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 6],
        paint: {
          'line-color': PALETTE.boundary,
          'line-opacity': zoomReveal(7.5, 8.8, 0.45, 0.19),
          'line-dasharray': [2, 2],
          'line-width': 0.6,
        },
      },
      {
        id: 'ferrocarril',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'rail'],
        minzoom: 8,
        paint: {
          'line-color': PALETTE.rail,
          'line-opacity': zoomReveal(9, 10.2, 0.85),
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.25, 15, 0.8],
        },
      },
      {
        id: 'vias-menores',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false],
        minzoom: 9,
        layout: { 'line-cap': 'round' },
        paint: {
          'line-color': PALETTE.roadMinor,
          'line-opacity': zoomReveal(9.5, 10.8, 0.7),
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.2, 16, 0.9],
        },
      },
      {
        id: 'vias-secundarias',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], ['secondary', 'tertiary'], true, false],
        minzoom: 7,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': PALETTE.roadMajor,
          'line-opacity': zoomReveal(8.25, 9.8, 0.78),
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.45, 10, 0.9, 14, 2],
        },
      },
      {
        id: 'vias-mayores',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], MAIN_ROADS, true, false],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': PALETTE.roadMajor,
          'line-opacity': zoomReveal(7.6, 8.75, 1, 0.14),
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            7.5,
            0.5,
            10,
            1.16,
            14,
            2.2,
          ],
        },
      },
      // Los nombres se funden después de que sus vías ya se distinguen.
      {
        id: 'etiquetas-vias-principales',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        filter: ['match', ['get', 'class'], MAIN_ROADS, true, false],
        minzoom: 9,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', LABEL_NAME, ['get', 'ref']],
          'text-font': LABEL_FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 9.6, 10, 16, 12],
          'text-letter-spacing': 0.04,
          'symbol-spacing': 290,
          'text-max-angle': 32,
        },
        paint: {
          'text-color': PALETTE.labelRoad,
          'text-opacity': zoomReveal(9.55, 10.45, 0.85),
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.4,
        },
      },
      {
        id: 'etiquetas-vias',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        filter: ['match', ['get', 'class'], MAIN_ROADS, false, true],
        minzoom: 11,
        layout: {
          'symbol-placement': 'line',
          'text-field': LABEL_NAME,
          'text-font': LABEL_FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 12, 9, 16, 12],
          'text-letter-spacing': 0.04,
          'symbol-spacing': 260,
          'text-max-angle': 32,
        },
        paint: {
          'text-color': PALETTE.labelRoad,
          'text-opacity': zoomReveal(11.75, 13, 1),
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.4,
        },
      },
      {
        // Aldeas, caseríos y barrios: el detalle fino del valle.
        id: 'etiquetas-poblados',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 10,
        filter: [
          'match',
          ['get', 'class'],
          ['village', 'hamlet', 'suburb', 'neighbourhood'],
          true,
          false,
        ],
        layout: {
          'text-field': LABEL_NAME,
          'text-font': LABEL_FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 11, 9.5, 16, 13],
          'text-letter-spacing': 0.06,
          'text-max-width': 8,
        },
        paint: {
          'text-color': PALETTE.label,
          'text-opacity': zoomReveal(10.65, 11.85, 0.82),
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.4,
        },
      },
      {
        // Municipios y ciudades: en versales, que es como se leen en un mapa.
        id: 'etiquetas-municipios',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 7,
        filter: ['match', ['get', 'class'], ['city', 'town'], true, false],
        layout: {
          'text-field': LABEL_NAME,
          'text-font': LABEL_FONT_BOLD,
          'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 14, 15],
          'text-letter-spacing': 0.1,
          'text-transform': 'uppercase',
          'text-max-width': 9,
        },
        paint: {
          'text-color': PALETTE.label,
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.6,
          'text-opacity': zoomReveal(8.35, 9.65, 1),
        },
      },
    ],
  };
}
