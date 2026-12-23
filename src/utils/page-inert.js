// @ts-check

/**
 * page-inert.js — Vuelve inerte el resto de la página mientras hay un diálogo.
 *
 * Marca el menú, el contenido y el pie con el atributo `inert` para que, con un
 * diálogo abierto (panel de ficha o comparador), ni el teclado ni los lectores
 * de pantalla alcancen el fondo. Usa un contador por si llegara a haber más de
 * un diálogo abierto, de modo que solo se reactiva al cerrarse el último.
 *
 * @module utils/page-inert
 */

/** Selectores de las regiones de la página que deben volverse inertes. */
const PAGE_REGION_SELECTORS = ['.site-header', '#contenido', '.site-footer'];

/** Cuántos diálogos han pedido inertar la página. */
let openDialogCount = 0;

/** @type {string[]} Regiones que el diálogo abierto pidió dejar activas. */
let keptRegions = [];

/**
 * Aplica o quita `inert` en las regiones de fondo de la página.
 * @param {boolean} isInert - `true` para volverlas inertes.
 * @returns {void}
 */
function applyInert(isInert) {
  for (const selector of PAGE_REGION_SELECTORS) {
    if (isInert && keptRegions.includes(selector)) continue;
    const region = document.querySelector(selector);
    if (region) {
      region.toggleAttribute('inert', isInert);
    }
  }
}

/**
 * Registra la apertura de un diálogo e inerta el fondo si es el primero.
 *
 * `keep` sirve para el diálogo que vive dentro de una de esas regiones: el menú
 * móvil se despliega bajo la barra, y su botón de cierre está en la barra, así
 * que inertarla dejaría el menú sin salida.
 *
 * @param {object} [options] - Opciones.
 * @param {string[]} [options.keep] - Selectores de regiones que siguen activas.
 * @returns {void}
 */
export function pushPageInert({ keep = [] } = {}) {
  openDialogCount += 1;
  if (openDialogCount === 1) {
    keptRegions = keep;
    applyInert(true);
  }
}

/**
 * Registra el cierre de un diálogo y reactiva el fondo si era el último.
 * @returns {void}
 */
export function popPageInert() {
  openDialogCount = Math.max(0, openDialogCount - 1);
  if (openDialogCount === 0) {
    applyInert(false);
    keptRegions = [];
  }
}
