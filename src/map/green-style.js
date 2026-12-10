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
  water: '#061c16', // agua, un paso más oscura que la tierra
  wood: '#0d3528', // masas verdes (bosque) apenas marcadas
  roadGlow: '#2c7a63', // halo difuso bajo las vías (sensación de luz)
  roadMajor: '#6fc6a7', // autopistas y primarias: verde luminoso
  roadMinor: '#2d6252', // vías menores, más apagadas
  rail: '#234a3e', // ferrocarril, muy tenue
  boundary: '#356b58', // límites administrativos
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
      {
        id: 'agua',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': PALETTE.water },
      },
      {
        id: 'bosque',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'wood'],
        paint: { 'fill-color': PALETTE.wood, 'fill-opacity': 0.5 },
      },
      {
        id: 'limites',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 6],
        paint: {
          'line-color': PALETTE.boundary,
          'line-opacity': 0.5,
          'line-dasharray': [2, 2],
          'line-width': 0.8,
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
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 15, 1.4],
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
          'line-opacity': 0.75,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.3, 16, 2.2],
        },
      },
      {
        // Halo difuso bajo las vías mayores: les da la sensación de estar iluminadas.
        id: 'vias-glow',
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
          'line-color': PALETTE.roadGlow,
          'line-blur': ['interpolate', ['linear'], ['zoom'], 6, 2, 12, 8],
          'line-opacity': 0.5,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2, 10, 6, 14, 14],
        },
      },
      {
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
          'line-opacity': ['match', ['get', 'class'], ['motorway', 'trunk'], 1, 0.8],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 10, 1.8, 14, 4.5],
        },
      },
    ],
  };
}
