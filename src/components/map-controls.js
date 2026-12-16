// @ts-check

/**
 * map-controls.js — Controles mínimos del mapa 3D.
 *
 * Una columna discreta de botones sobre el lienzo: acercar, alejar, girar a
 * izquierda o derecha, volver a la vista general y pantalla completa. Son
 * botones reales, con etiqueta accesible y foco visible, porque arrastrar y
 * usar la rueda no es una opción para quien navega con teclado.
 *
 * Los iconos son de línea (trazo de 1.5 px, estilo Lucide) y van dibujados en
 * línea: no se carga una librería de iconos para seis trazos.
 *
 * @module components/map-controls
 */

import { createElement } from '../utils/dom.js';

/** Cuánto acerca un toque del botón de acercar (fracción de la distancia). */
const ZOOM_STEP_IN = 0.78;

/** Cuánto aleja un toque del botón de alejar. */
const ZOOM_STEP_OUT = 1 / ZOOM_STEP_IN;

/** Cuánto gira la vista con cada toque, en radianes (unos 25°). */
const ORBIT_STEP = Math.PI / 7;

/**
 * Trazos de cada icono, en una caja de 24×24 (estilo Lucide).
 * @type {Record<string, string[]>}
 */
const ICON_PATHS = {
  zoomIn: [
    'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z',
    'M21 21l-4.3-4.3',
    'M8 11h6',
    'M11 8v6',
  ],
  zoomOut: ['M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z', 'M21 21l-4.3-4.3', 'M8 11h6'],
  rotateLeft: ['M3 12a9 9 0 1 0 2.6-6.4', 'M3 4v5h5'],
  rotateRight: ['M21 12a9 9 0 1 1-2.6-6.4', 'M21 4v5h-5'],
  overview: ['M3 9l6-3 6 3 6-3v12l-6 3-6-3-6 3V9Z', 'M9 6v12', 'M15 9v12'],
  fullscreen: ['M8 3H3v5', 'M21 8V3h-5', 'M16 21h5v-5', 'M3 16v5h5'],
};

/**
 * Dibuja un icono de línea.
 * @param {keyof typeof ICON_PATHS} name - Nombre del icono.
 * @returns {SVGSVGElement} Icono listo para insertar en un botón.
 */
function createIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('map-controls__icon');

  for (const definition of ICON_PATHS[name]) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', definition);
    svg.append(path);
  }
  return svg;
}

/**
 * Crea un botón de la barra.
 * @param {keyof typeof ICON_PATHS} icon - Icono a mostrar.
 * @param {string} label - Etiqueta accesible, en español.
 * @param {() => void} onPress - Acción del botón.
 * @returns {HTMLButtonElement} Botón listo.
 */
function createControl(icon, label, onPress) {
  const button = createElement('button', {
    className: 'map-controls__button',
    attrs: { type: 'button', 'aria-label': label, title: label },
    children: [createIcon(icon)],
  });
  button.addEventListener('click', onPress);
  return /** @type {HTMLButtonElement} */ (button);
}

/**
 * Monta los controles del mapa sobre el lienzo.
 * @param {object} params - Dependencias.
 * @param {HTMLElement} params.host - Contenedor del mapa (posicionado).
 * @param {import('../three/site-map-3d/index.js').SiteMap3dController} params.controller -
 *   Controlador del mapa, que mueve la cámara.
 * @param {HTMLElement} [params.fullscreenTarget] - Elemento a poner a pantalla
 *   completa. Por omisión, el propio contenedor del mapa.
 * @returns {{ dispose: () => void }} Controlador con limpieza.
 * @example
 * const controls = setupMapControls({ host, controller });
 */
export function setupMapControls({ host, controller, fullscreenTarget }) {
  const target = fullscreenTarget ?? host;

  /**
   * Entra o sale de pantalla completa, si el navegador lo permite.
   * @returns {void}
   */
  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void target.requestFullscreen?.();
  }

  const buttons = [
    createControl('zoomIn', 'Acercar', () => controller.zoomBy(ZOOM_STEP_IN)),
    createControl('zoomOut', 'Alejar', () => controller.zoomBy(ZOOM_STEP_OUT)),
    createControl('rotateLeft', 'Girar a la izquierda', () =>
      controller.orbitBy(-ORBIT_STEP)
    ),
    createControl('rotateRight', 'Girar a la derecha', () =>
      controller.orbitBy(ORBIT_STEP)
    ),
    createControl('overview', 'Vista general del parque', () => controller.resetView()),
  ];

  if (document.fullscreenEnabled) {
    buttons.push(createControl('fullscreen', 'Pantalla completa', toggleFullscreen));
  }

  const panel = createElement('div', {
    className: 'map-controls',
    attrs: { role: 'group', 'aria-label': 'Controles de la vista 3D' },
    children: buttons,
  });
  host.append(panel);

  return {
    dispose() {
      panel.remove();
    },
  };
}
