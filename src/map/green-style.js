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
  roadMajor: '#49987f', // vías principales: trazo fino verde-menta tenue
  roadMinor: '#285646', // vías menores, aún más apagadas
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
          'line-opacity': ['match', ['get', 'class'], ['motorway', 'trunk'], 0.9, 0.65],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.3, 10, 0.8, 14, 1.8],
        },
      },
    ],
  };
}
