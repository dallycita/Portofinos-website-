// @ts-check

/**
 * main.js — Punto de entrada de la aplicación.
 *
 * Su única responsabilidad es inicializar el sitio: importar los estilos y, en
 * fases posteriores, montar cada sección. No contiene lógica de negocio; esa
 * vive en los módulos de `sections/`, `components/`, `state/` y `three/`.
 *
 * @module main
 */

import './styles/main.css';
import { createSiteHeader } from './components/site-header.js';
import { createSiteFooter } from './components/site-footer.js';
import { createHeroSection } from './sections/hero.js';
import { createStatsSection } from './sections/stats.js';
import { createSecuritySection } from './sections/security.js';
import { createConnectivitySection } from './sections/connectivity.js';
import { createWarehousesSection } from './sections/warehouses.js';
import { createMap3dSection, setupMap3d } from './sections/map-3d.js';
import { createIdealSection } from './sections/ideal.js';
import { createBackingSection } from './sections/backing.js';
import { createContactSection } from './sections/contact.js';
import { setupWarehousePanel } from './components/warehouse-panel.js';
import { setupComparator } from './components/comparator.js';
import { setupFloorPlanDraw } from './animations/floor-plan-draw.js';
import { setupScrollReveals } from './animations/scroll-reveals.js';
import { setupCardTilt } from './animations/card-tilt.js';
import { query } from './utils/dom.js';

/**
 * Activa la animación de dibujo del plano de la sección de conectividad.
 * El plano del mapa 3D (respaldo estático) se deja sin animar aquí; la Fase 5
 * decidirá su comportamiento al montar la escena WebGL.
 * @returns {void}
 */
function setupConnectivityPlan() {
  const svg = /** @type {SVGSVGElement | null} */ (
    query('.connectivity .floor-plan__svg')
  );
  if (svg) {
    setupFloorPlanDraw(svg);
  }
}

/**
 * Inicializa el sitio: monta el menú, todas las secciones dentro de `<main>` y
 * el pie, y activa las animaciones que no dependen de carga diferida.
 * @returns {void}
 */
function initSite() {
  const main = query('#contenido');
  if (!main) {
    // El punto de montaje debe existir en index.html; si falta, es un error de build.
    throw new Error('No se encontró el contenedor principal #contenido.');
  }

  document.body.prepend(createSiteHeader());
  main.append(
    createHeroSection(),
    createStatsSection(),
    createSecuritySection(),
    createConnectivitySection(),
    createWarehousesSection(),
    createMap3dSection(),
    createIdealSection(),
    createBackingSection(),
    createContactSection()
  );
  document.body.append(createSiteFooter());

  // Interacción: panel lateral de ficha y comparador (ambos leen del store).
  setupWarehousePanel();
  setupComparator();

  // Animaciones: dibujo del plano, tilt de tarjetas y revelado al hacer scroll.
  setupConnectivityPlan();
  setupCardTilt();
  setupScrollReveals();

  // Mapa 3D: se carga de forma diferida al entrar en pantalla (ver su módulo).
  setupMap3d();
}

initSite();
