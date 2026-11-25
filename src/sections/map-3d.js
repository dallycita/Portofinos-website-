// @ts-check

/**
 * map-3d.js — Sección del mapa 3D interactivo.
 *
 * Construye el cascarón (uno de los tres momentos verdes del sitio) con el plano
 * esquemático como respaldo estático. El mapa WebGL (Three.js) se carga con
 * `import()` dinámico cuando la sección entra en pantalla, solo si el navegador
 * soporta WebGL y el usuario no prefiere movimiento reducido; si no, se conserva
 * el plano estático. El render se pausa al salir de pantalla para ahorrar recursos.
 *
 * @module sections/map-3d
 */

import { createElement, query } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createButton } from '../components/button.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';
import { isWebglAvailable } from '../utils/webgl.js';

/**
 * Crea la sección del mapa 3D (cascarón con host del lienzo y respaldo estático).
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createMap3dSection());
 */
export function createMap3dSection() {
  const heading = createSectionHeading({
    eyebrow: 'Experiencia 3D',
    title: 'Explora el parque en tres dimensiones',
    id: 'mapa-3d-title',
    onDark: true,
    intro:
      'Recorre el parque guiado por el scroll aquí mismo; para girar, acercar y seleccionar bodegas libremente, abre la experiencia 3D completa.',
  });

  // Host donde se monta el lienzo WebGL (vacío mientras el mapa libre viva aparte).
  const canvasHost = createElement('div', { className: 'map-3d__canvas' });

  // Respaldo estático: plano del parque como adelanto.
  const fallback = createElement('div', { className: 'map-3d__fallback' });
  fallback.innerHTML = buildFloorPlanMarkup('mapa-3d');

  const stage = createElement('div', {
    className: 'map-3d__stage',
    attrs: { 'data-map-3d-stage': '' },
    children: [canvasHost, fallback],
  });

  const actions = createElement('div', {
    className: 'map-3d__actions',
    children: [
      createButton({
        label: 'Ver el recorrido guiado',
        variant: 'secondary',
        href: '#recorrido',
      }),
    ],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, stage, actions],
  });

  return createElement('section', {
    className: 'section section--green map-3d',
    attrs: { id: 'mapa-3d', 'aria-labelledby': 'mapa-3d-title' },
    children: [inner],
  });
}

/**
 * Activa la carga diferida del mapa 3D. Debe llamarse después de montar la
 * sección en el documento.
 * @returns {void}
 * @example
 * setupMap3d();
 */
export function setupMap3d() {
  const stage = /** @type {HTMLElement | null} */ (query('[data-map-3d-stage]'));
  const host = /** @type {HTMLElement | null} */ (query('.map-3d__canvas'));
  if (!stage || !host) {
    return;
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Sin WebGL o con movimiento reducido: se conserva el plano estático.
  if (prefersReducedMotion || !isWebglAvailable()) {
    return;
  }

  /** @type {'idle' | 'loading' | 'ready'} */
  let state = 'idle';
  /** @type {import('../three/site-map-3d/index.js').SiteMap3dController | null} */
  let controller = null;

  const observer = new IntersectionObserver(
    async (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (state === 'ready' && controller) {
            controller.start();
          } else if (state === 'idle') {
            state = 'loading';
            // Mostrar el host (con tamaño) antes de medirlo al inicializar.
            stage.classList.add('map-3d__stage--live');
            try {
              const { createSiteMap3d } = await import('../three/site-map-3d/index.js');
              controller = await createSiteMap3d(host);
              controller.start();
              state = 'ready';
            } catch (error) {
              // Si algo falla, se vuelve al plano estático y no se reintenta.
              console.error('No se pudo iniciar el mapa 3D:', error);
              stage.classList.remove('map-3d__stage--live');
              state = 'idle';
              observer.disconnect();
            }
          }
        } else if (state === 'ready' && controller) {
          controller.stop();
        }
      }
    },
    { threshold: 0.2 }
  );

  observer.observe(stage);
}
