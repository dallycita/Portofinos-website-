// @ts-check

/**
 * security-icons.js — Iconos de línea de las características de seguridad.
 *
 * Cada icono es un trazo sencillo que dibuja lo que nombra la tarjeta (recinto
 * cerrado, garita de control, perímetro con parqueo). Se dibujan con
 * `currentColor` y sin relleno, para que hereden el color de la tarjeta.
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
  // Recinto cerrado: un perímetro continuo con las bodegas dentro.
  enclosure: `
    <rect x="2.75" y="4.75" width="18.5" height="14.5" rx="1.5" />
    <path d="M6.25 16.25v-4.1l3-2.1 3 2.1v4.1" />
    <path d="M14.75 16.25v-3.1h3.75v3.1" />
  `,
  // Garita de control: caseta a un costado y brazo de barrera sobre la vía.
  gate: `
    <path d="M2.75 19.25h18.5" />
    <rect x="3.25" y="9.75" width="5.5" height="6.5" rx="1" />
    <path d="M6 9.75V7.5" />
    <path d="M10.75 16.25v-5" />
    <path d="M10.75 11.75h9.5" />
    <path d="M13.75 11.75v2M16.75 11.75v2" />
  `,
  // Perímetro controlado con las plazas de parqueo adentro.
  perimeter: `
    <rect
      x="2.75"
      y="4.75"
      width="18.5"
      height="14.5"
      rx="1.5"
      stroke-dasharray="2.8 2.4"
    />
    <path d="M6.75 10.75h10.5" />
    <path d="M7.5 10.75v4.75M12 10.75v4.75M16.5 10.75v4.75" />
  `,
};

/**
 * Nombres de icono disponibles.
 * @typedef {'enclosure' | 'gate' | 'perimeter'} SecurityIconName
 */

/**
 * Crea el icono de una característica de seguridad.
 * @param {SecurityIconName | string} name - Nombre del icono (ver `ICON_PATHS`).
 * @returns {SVGSVGElement | null} El icono, o `null` si el nombre no existe.
 * @example
 * const icono = createSecurityIcon('gate');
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
