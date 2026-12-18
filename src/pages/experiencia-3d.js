// @ts-check

/**
 * experiencia-3d.js — Entrada de la página de experiencia 3D a pantalla completa.
 *
 * Monta el mapa 3D libre (girar, acercar, seleccionar bodega y abrir su ficha),
 * reutilizando el orquestador de la escena y los paneles de ficha y comparador
 * del resto del sitio. Es una página aparte para que la portada cargue rápido y
 * la exploración libre viva aquí (ver BRIEF §4.2). Sin WebGL muestra un aviso y
 * un enlace de regreso.
 *
 * @module pages/experiencia-3d
 */

import '../styles/main.css';
import '../styles/pages/experiencia-3d.css';
import { createElement, query } from '../utils/dom.js';
import { setupWarehousePanel } from '../components/warehouse-panel.js';
import { setupComparator } from '../components/comparator.js';
import { setupMapControls } from '../components/map-controls.js';
import { setupCustomCursor } from '../animations/custom-cursor.js';
import { setupMagneticButtons } from '../animations/magnetic-buttons.js';
import { applyButtonLayers, createButton } from '../components/button.js';
import { features } from '../config/features.js';
import { legalNotice } from '../data/site-content.js';
import { isWebglAvailable } from '../utils/webgl.js';

/**
 * Crea la barra superior de la página (marca, regreso y agendar visita).
 * @returns {HTMLElement} Encabezado de la página.
 */
function createBar() {
  const brand = createElement('a', {
    className: 'experience__brand',
    attrs: { href: '../', 'aria-label': 'Parque Industrial Portofino' },
    children: [
      createElement('span', { className: 'experience__brand-name', text: 'Portofino' }),
      createElement('span', {
        className: 'experience__brand-kicker',
        text: 'Experiencia 3D',
      }),
    ],
  });

  const back = createElement('a', {
    className: 'experience__back',
    text: '← Volver al sitio',
    attrs: { href: '../' },
  });
  const schedule = applyButtonLayers(
    createElement('a', {
      className: 'button button--primary experience__schedule',
      attrs: { href: '../#contacto' },
    }),
    'Agendar visita'
  );

  return createElement('header', {
    className: 'experience__bar',
    children: [
      brand,
      createElement('div', {
        className: 'experience__tools',
        children: [back, schedule],
      }),
    ],
  });
}

/**
 * Crea el aviso para navegadores sin WebGL.
 * @returns {HTMLElement} Aviso con enlace de regreso.
 */
function createNoWebglNotice() {
  return createElement('div', {
    className: 'experience__notice',
    children: [
      createElement('p', {
        className: 'experience__notice-text',
        text: 'Tu navegador no puede mostrar la experiencia 3D. Puedes ver el plano del parque en el sitio.',
      }),
      createButton({ label: 'Volver al sitio', href: '../' }),
    ],
  });
}

/**
 * Inicializa la página de experiencia 3D.
 * @returns {Promise<void>}
 */
async function initExperience() {
  const root = query('#experiencia');
  if (!(root instanceof HTMLElement)) {
    throw new Error('No se encontró el contenedor #experiencia.');
  }

  root.append(createBar());

  if (features.customCursor) {
    setupCustomCursor();
  }
  if (features.magneticButtons) {
    setupMagneticButtons();
  }

  if (!isWebglAvailable()) {
    root.append(createNoWebglNotice());
    return;
  }

  const host = createElement('div', { className: 'experience__map' });
  const hint = createElement('p', {
    className: 'experience__hint',
    text: 'Arrastra para girar · Rueda para acercar · Clic en una bodega para ver su ficha.',
  });
  const legal = createElement('p', { className: 'experience__legal', text: legalNotice });
  root.append(host, hint, legal);

  // Las fichas y el comparador funcionan igual que en la portada (mismo store).
  setupWarehousePanel();
  setupComparator();

  const { createSiteMap3d } = await import('../three/site-map-3d/index.js');
  const controller = await createSiteMap3d(host);
  controller.start();
  setupMapControls({ host, controller, fullscreenTarget: root });
}

initExperience().catch((error) => {
  console.error('No se pudo iniciar la experiencia 3D:', error);
});
