// @ts-check

/**
 * map-3d.js — Sección del mapa 3D interactivo (cascarón).
 *
 * En esta fase construye el cascarón de la sección (uno de los tres momentos
 * verdes del sitio) con el plano esquemático como respaldo estático dentro del
 * escenario. La Fase 5 montará la escena WebGL de Three.js en `data-map-3d-stage`
 * mediante `import()` dinámico cuando la sección entre en pantalla, y usará este
 * mismo plano como alternativa si WebGL no está disponible o el usuario prefiere
 * movimiento reducido.
 *
 * @module sections/map-3d
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';

/**
 * Crea la sección del mapa 3D.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createMap3dSection());
 */
export function createMap3dSection() {
  const heading = createSectionHeading({
    eyebrow: 'Mapa 3D',
    title: 'Recorre el parque antes de visitarlo',
    id: 'mapa-3d-title',
    onDark: true,
    intro:
      'Una vista tridimensional del parque y sus bodegas. Selecciona una bodega para ver su ubicación y su estado.',
  });

  const stage = createElement('div', {
    className: 'map-3d__stage',
    attrs: { 'data-map-3d-stage': '' },
  });
  // Respaldo estático: se muestra desde ya y permanece si no hay WebGL.
  stage.innerHTML = buildFloorPlanMarkup('mapa-3d');

  const inner = createElement('div', {
    className: 'container',
    children: [heading, stage],
  });

  return createElement('section', {
    className: 'section section--green map-3d',
    attrs: { id: 'mapa-3d', 'aria-labelledby': 'mapa-3d-title' },
    children: [inner],
  });
}
