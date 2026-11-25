// @ts-check

/**
 * config.js — Configuración del mapa 3D.
 *
 * Reúne en un solo lugar la fuente del modelo, la paleta (leída de `tokens.css`
 * para no duplicar los colores) y los límites de cámara. Para reemplazar el
 * modelo procedural por un `.glb` del arquitecto, basta cambiar `MODEL_SOURCE`
 * por `{ type: 'gltf', url: '/models/portofino.glb' }`.
 *
 * @module three/site-map-3d/config
 */

/**
 * Fuente del modelo del parque.
 * @typedef {{ type: 'procedural' } | { type: 'gltf', url: string }} ModelSource
 */

/**
 * Fuente del modelo actual. ÚNICA línea a cambiar para usar un `.glb`.
 * @type {ModelSource}
 */
export const MODEL_SOURCE = { type: 'procedural' };

/**
 * Ruta del decodificador DRACO (para modelos `.glb` comprimidos). Se usa solo
 * cuando `MODEL_SOURCE.type === 'gltf'`. Apunta al decodificador oficial servido
 * por jsDelivr; si se prefiere servir local, copiar los archivos a `public/draco/`
 * y cambiar esta ruta a `/draco/`.
 * @type {string}
 */
export const DRACO_DECODER_PATH =
  'https://cdn.jsdelivr.net/npm/three@0.171.0/examples/jsm/libs/draco/';

/**
 * Lee un color declarado en `tokens.css` y lo devuelve como entero hexadecimal
 * para Three.js. Mantiene la paleta como única fuente de verdad.
 * @param {string} variableName - Nombre de la variable CSS (p. ej. '--color-green').
 * @param {number} fallback - Color de respaldo si no se puede leer.
 * @returns {number} Color como entero (p. ej. 0x103d2f).
 */
function readCssColor(variableName, fallback) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(variableName)
    .trim();
  const match = /^#?([0-9a-fA-F]{6})$/.exec(raw);
  return match ? Number.parseInt(match[1], 16) : fallback;
}

/**
 * Paleta del mapa 3D, derivada de los tokens del sitio.
 * @returns {{
 *   green: number, greenDeep: number, silver: number, champagne: number,
 *   amber: number, surface: number, ink: number
 * }} Colores como enteros hexadecimales.
 */
export function getPalette() {
  return {
    green: readCssColor('--color-green', 0x103d2f),
    greenDeep: readCssColor('--color-green-deep', 0x09291f),
    silver: readCssColor('--color-silver', 0xc2c7c5),
    champagne: readCssColor('--color-champagne', 0xc8b08a),
    amber: readCssColor('--color-amber', 0xd4a23c),
    surface: readCssColor('--color-surface', 0xf4f6f5),
    ink: readCssColor('--color-ink', 0x262d2a),
  };
}

/**
 * Límites de la cámara orbital, para que la vista siga siendo legible y sobria.
 * @type {{ minDistance: number, maxDistance: number, maxPolarAngle: number }}
 */
export const CAMERA_LIMITS = {
  minDistance: 90,
  maxDistance: 320,
  // Un poco menos de PI/2 evita que la cámara pase por debajo del suelo.
  maxPolarAngle: Math.PI / 2 - 0.08,
};

/** Profundidad fija del "shed" al derivar el ancho desde el área (aspecto). */
export const WAREHOUSE_ASPECT = 1.4;
