// @ts-check

/**
 * webgl.js — Detección de soporte de WebGL.
 *
 * El mapa 3D solo debe inicializarse si el navegador puede renderizar WebGL;
 * de lo contrario se conserva el plano estático como alternativa.
 *
 * @module utils/webgl
 */

/**
 * Indica si el navegador soporta WebGL.
 * @returns {boolean} `true` si hay un contexto WebGL disponible.
 * @example
 * if (isWebglAvailable()) { await mountMap3d(); }
 */
export function isWebglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(context);
  } catch {
    // Algunos navegadores lanzan al pedir el contexto; eso cuenta como "no disponible".
    return false;
  }
}
