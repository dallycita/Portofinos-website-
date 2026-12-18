// @ts-check

/**
 * security-icons.js — Iconos delineados de las ventajas estratégicas.
 *
 * Se dibujan con `currentColor` y sin relleno para heredar el color del icono
 * de la tarjeta.
 *
 * Son decorativos: el nombre de la característica ya está en el título, así que
 * el `<svg>` se marca con `aria-hidden` y no se anuncia dos veces.
 *
 * @module components/security-icons
 */

/** Lado del lienzo de los iconos, en unidades del `viewBox`. */
const ICON_VIEWBOX = '0 0 24 24';

/**
 * Trazos de cada icono, por nombre.
 * @type {Record<string, string>}
 */
const ICON_PATHS = {
  factory: `
    <path d="M3 20v-8l6-3v3l6-3v3h2V4h3l1 8v8z" />
    <path d="M6 16h2m3 0h2m3 0h2" />
  `,
  people: `
    <circle cx="12" cy="7.5" r="2.5" />
    <circle cx="5" cy="9.5" r="2" />
    <circle cx="19" cy="9.5" r="2" />
    <path d="M7 19v-1a5 5 0 0 1 10 0v1M2 18v-1a3 3 0 0 1 3-3m17 4v-1a3 3 0 0 0-3-3" />
  `,
  truck: `
    <path d="M5 17H3V6h12v11M9 17h7m4 0h1v-5l-3-3h-3m0 3h6" />
    <circle cx="7" cy="17" r="2" />
    <circle cx="18" cy="17" r="2" />
  `,
  network: `
    <path d="m6.4 6.4 4.2 4.2m2.8 2.8 4.2 4.2m0-11.2-4.2 4.2m-2.8 2.8-4.2 4.2" />
    <circle cx="5" cy="5" r="2" />
    <circle cx="19" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="5" cy="19" r="2" />
    <circle cx="19" cy="19" r="2" />
  `,
};

/**
 * Nombres de icono disponibles.
 * @typedef {'factory' | 'people' | 'truck' | 'network'} SecurityIconName
 */

/**
 * Crea el icono de una ventaja estratégica.
 * @param {SecurityIconName | string} name - Nombre del icono (ver `ICON_PATHS`).
 * @returns {SVGSVGElement | null} El icono, o `null` si el nombre no existe.
 * @example
 * const icono = createSecurityIcon('factory');
 */
export function createSecurityIcon(name) {
  const paths = ICON_PATHS[name];
  if (!paths) {
    // Un nombre desconocido no debe romper la tarjeta: se dibuja sin icono.
    return null;
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', ICON_VIEWBOX);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.3');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = paths;
  return svg;
}
