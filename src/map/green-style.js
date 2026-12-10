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
  roadMajor: '#245649', // autopistas y primarias: verde tenue luminoso
  roadMinor: '#163f34', // vías menores, más apagadas que las mayores
  boundary: '#2f5749', // límites administrativos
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
        id: 'vias-menores',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false],
        minzoom: 11,
        layout: { 'line-cap': 'round' },
        paint: {
          'line-color': PALETTE.roadMinor,
          'line-opacity': 0.7,
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.4, 16, 2],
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
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 10, 1.6, 14, 4],
        },
      },
      {
        id: 'limites',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 4],
        paint: {
          'line-color': PALETTE.boundary,
          'line-opacity': 0.55,
          'line-dasharray': [2, 2],
          'line-width': 0.8,
        },
      },
    ],
  };
}
