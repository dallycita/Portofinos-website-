// @ts-check

/**
 * green-style.js — Estilo de mapa oscuro en el verde de la marca (MapLibre GL).
 *
 * Define un estilo propio sobre las teselas vectoriales gratuitas de OpenFreeMap
 * (esquema OpenMapTiles, sin clave) para que el mapa luzca en nuestro verde
 * profundo —como la referencia de Agrobex— en vez del mapa claro por defecto:
 * fondo verde, agua más oscura, red vial y límites en un verde apenas luminoso.
 * A propósito NO se dibujan etiquetas de lugares: el mapa queda como puro trazado
 * (líneas) para no competir con el texto de la izquierda, y solo los marcadores del
 * parque y sus destinos —con su propia etiqueta— nombran lo importante, a la
 * derecha. Los colores salen de `tokens.css`; aquí se repiten como literales porque
 * un estilo de MapLibre es JSON puro y no lee variables CSS.
 *
 * @module map/green-style
 */

/** Teselas vectoriales (TileJSON) de OpenFreeMap. */
const VECTOR_TILES_URL = 'https://tiles.openfreemap.org/planet';
/** Tipografías de OpenFreeMap (se mantienen por si el estilo añade texto). */
const GLYPHS_URL = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/** Paleta del mapa, derivada de los tokens verdes de la marca. */
const PALETTE = {
  base: '#09291f', // --color-green-deep: fondo del mapa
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
        paint: { 'fill-color': PALETTE.farmland, 'fill-opacity': 0.5 },
      },
      {
        id: 'bosque',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'wood'],
        paint: { 'fill-color': PALETTE.wood, 'fill-opacity': 0.6 },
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
        paint: { 'fill-color': PALETTE.urban, 'fill-opacity': 0.72 },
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
        paint: { 'fill-color': PALETTE.park, 'fill-opacity': 0.45 },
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
        minzoom: 8,
        paint: {
          'line-color': PALETTE.waterway,
          'line-opacity': 0.6,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.3, 14, 1.2],
        },
      },
      {
        id: 'edificios',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        paint: { 'fill-color': PALETTE.building, 'fill-opacity': 0.55 },
      },
      {
        id: 'limites',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 6],
        paint: {
          'line-color': PALETTE.boundary,
          'line-opacity': 0.45,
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
        minzoom: 9,
        paint: {
          'line-color': PALETTE.rail,
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.25, 15, 0.8],
        },
      },
      {
        id: 'vias-menores',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false],
        minzoom: 10,
        layout: { 'line-cap': 'round' },
        paint: {
          'line-color': PALETTE.roadMinor,
          'line-opacity': 0.7,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.2, 16, 0.9],
        },
      },
      {
        // Vías principales: trazo fino, sin halo, para un mapa delicado como la referencia.
        id: 'vias-mayores',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'match',
          ['get', 'class'],
          ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'],
          true,
          false,
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': PALETTE.roadMajor,
          // Las primarias/terciarias algo más tenues que autopistas y troncales.
          'line-opacity': ['match', ['get', 'class'], ['motorway', 'trunk'], 1, 0.78],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.35, 10, 0.9, 14, 2],
        },
      },
    ],
  };
}
