// @ts-check

/**
 * floor-plan-svg.js — Plano esquemático del parque en SVG.
 *
 * Genera el marcado del plano (contorno, vía interna, patio, garita, acceso y
 * autopista). Los bloques de bodega se generan desde `data/warehouses.js` para
 * mantenerlos en sincronía con los datos. Lo usan la sección de conectividad
 * (con animación de dibujo) y el respaldo estático del mapa 3D.
 *
 * @module components/floor-plan-svg
 */

import { warehouses } from '../data/warehouses.js';

/**
 * Posición de cada bloque de bodega en el plano (coordenadas del viewBox).
 * El orden coincide con el de `warehouses`.
 * @type {Array<{ x: number, y: number, width: number, height: number }>}
 */
const BLOCK_SLOTS = [
  { x: 80, y: 100, width: 150, height: 96 },
  { x: 250, y: 100, width: 150, height: 96 },
  { x: 420, y: 100, width: 150, height: 96 },
  { x: 590, y: 100, width: 150, height: 96 },
];

/**
 * Construye el marcado de los bloques de bodega a partir de los datos.
 * @returns {string} Marcado SVG de los bloques y sus etiquetas.
 */
function buildBlocks() {
  return warehouses
    .map((warehouse, index) => {
      const slot = BLOCK_SLOTS[index];
      if (!slot) {
        return '';
      }
      const isAvailable = warehouse.status === 'available';
      const blockClass = isAvailable
        ? 'floor-plan__block floor-plan__block--available'
        : 'floor-plan__block';
      const textX = slot.x + slot.width / 2;
      const textY = slot.y + slot.height / 2 + 6;
      return `
        <rect data-draw class="${blockClass}" x="${slot.x}" y="${slot.y}"
          width="${slot.width}" height="${slot.height}" rx="6" />
        <text class="floor-plan__block-label" x="${textX}" y="${textY}"
          text-anchor="middle">${warehouse.number}</text>`;
    })
    .join('');
}

/**
 * Construye el marcado SVG del plano esquemático del parque.
 * El SVG es contenido estático (no datos del usuario), por eso se arma como
 * cadena; los números de bodega sí provienen de los datos.
 * @param {string} instanceId - Sufijo único para los `id` internos del SVG.
 *   Es obligatorio porque el plano aparece en más de una sección y los `id`
 *   referenciados por `aria-labelledby` no pueden repetirse en el documento.
 * @returns {string} Marcado SVG del plano.
 * @example
 * container.innerHTML = buildFloorPlanMarkup('conectividad');
 */
export function buildFloorPlanMarkup(instanceId) {
  const titleId = `floor-plan-title-${instanceId}`;
  const descId = `floor-plan-desc-${instanceId}`;

  return `
    <svg class="floor-plan__svg" viewBox="0 0 820 520" role="img"
      aria-labelledby="${titleId} ${descId}">
      <title id="${titleId}">Plano esquemático del Parque Industrial Portofino</title>
      <desc id="${descId}">
        Cuatro bodegas alineadas dentro de un perímetro cerrado, con una vía interna de
        doble sentido al frente, un patio de maniobras y una garita de acceso conectada
        directamente al Libramiento de Salcajá.
      </desc>

      <!-- Perímetro del parque -->
      <rect data-draw class="floor-plan__perimeter" x="50" y="60" width="720"
        height="320" rx="12" />

      ${buildBlocks()}

      <!-- Vía interna de doble sentido (dos trazos paralelos) -->
      <line data-draw class="floor-plan__road" x1="80" y1="250" x2="740" y2="250" />
      <line data-draw class="floor-plan__road" x1="80" y1="262" x2="740" y2="262" />

      <!-- Patio de maniobras -->
      <rect data-draw class="floor-plan__patio" x="100" y="296" width="200"
        height="66" rx="4" />
      <text class="floor-plan__label" x="200" y="333" text-anchor="middle">Patio de maniobras</text>

      <!-- Parqueo de clientes -->
      <rect data-draw class="floor-plan__patio" x="560" y="296" width="150"
        height="66" rx="4" />
      <text class="floor-plan__label" x="635" y="333" text-anchor="middle">Parqueo</text>

      <!-- Acceso desde la autopista hasta la vía interna, pasando por la garita -->
      <path data-draw class="floor-plan__access" d="M150 470 L150 380 L150 268" />
      <rect data-draw class="floor-plan__gate" x="132" y="372" width="36" height="16" rx="2" />
      <text class="floor-plan__label" x="195" y="400" text-anchor="start">Garita</text>

      <!-- Libramiento de Salcajá (dos carriles) -->
      <line data-draw class="floor-plan__highway" x1="20" y1="474" x2="800" y2="474" />
      <line data-draw class="floor-plan__highway" x1="20" y1="490" x2="800" y2="490" />
      <text class="floor-plan__label floor-plan__label--highway" x="410" y="510"
        text-anchor="middle">LIBRAMIENTO DE SALCAJÁ</text>
    </svg>`;
}
