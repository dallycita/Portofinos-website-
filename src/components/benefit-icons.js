// @ts-check

import lightning from '../assets/benefits/04-efficiency-icon.svg?raw';

/**
 * benefit-icons.js — Iconos de línea de los beneficios.
 *
 * Mismo lenguaje que los de las ventajas estratégicas: lienzo de 24, trazo de
 * 1.5, sin relleno y con `currentColor`, para que basten unas pocas líneas y se
 * lean igual de bien a 28 px que a 56 px.
 *
 * El icono es el mismo elemento en la fila cerrada y en la lámina desplegada:
 * no hay dos dibujos, hay uno que viaja. Por eso se crean una sola vez y se
 * mueven con una transformación, nunca se sustituyen.
 *
 * Son decorativos —el nombre del beneficio está al lado—, así que van con
 * `aria-hidden` y fuera del recorrido del teclado.
 *
 * @module components/benefit-icons
 */

/** Lado del lienzo de los iconos, en unidades del `viewBox`. */
const ICON_VIEWBOX = '0 0 24 24';

/**
 * Trazos de cada icono, por nombre.
 * @type {Record<string, string>}
 */
const ICON_PATHS = {
  // Seguridad: escudo con cheque, la lectura inmediata de acceso controlado.
  shield: `
    <path d="M12 2.8 20 5.6v6.1c0 4.4-3.2 8.2-8 9.5-4.8-1.3-8-5.1-8-9.5V5.6z" />
    <path d="m8.4 11.9 2.6 2.6 4.6-5" />
  `,
  // Logística: estantería con mercancía en dos niveles.
  racks: `
    <path d="M3 4v16m18-16v16M3 12h18M3 20h18" />
    <path d="M6 12V8.5h4V12M14 12V6.5h4V12M6 20v-4h5v4M13 20v-5h5v5" />
  `,
  // Flexibilidad: dos módulos unidos y un tercero por incorporar.
  modules: `
    <path d="M3 8h7v12H3zM10 11h7v9h-7z" />
    <path d="M17 13.5h4v6.5h-4" stroke-dasharray="2.4 2.2" />
    <path d="M6.5 8V4.5h11V8" />
  `,
};

/**
 * Nombres de icono disponibles.
 * @typedef {'shield' | 'racks' | 'modules' | 'performance'} BenefitIconName
 */

/**
 * Crea el icono de un beneficio.
 * @param {BenefitIconName | string} name - Nombre del icono (ver `ICON_PATHS`).
 * @returns {SVGSVGElement | null} El icono, o `null` si el nombre no existe.
 * @example
 * const icono = createBenefitIcon('shield');
 */
export function createBenefitIcon(name) {
  if (name === 'performance') {
    const template = document.createElement('template');
    template.innerHTML = lightning.trim();
    const svg = template.content.firstElementChild;
    if (!(svg instanceof SVGSVGElement)) return null;
    svg.setAttribute('focusable', 'false');
    return svg;
  }
  const paths = ICON_PATHS[name];
  if (!paths) {
    // Un nombre desconocido no debe romper la fila: se dibuja sin icono.
    return null;
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', ICON_VIEWBOX);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = paths;
  return svg;
}
