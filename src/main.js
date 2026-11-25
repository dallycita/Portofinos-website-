// @ts-check

/**
 * main.js — Punto de entrada de la aplicación.
 *
 * Monta el menú, las secciones (en orden narrativo) y el pie, y luego activa
 * cada interacción solo si su bandera en `config/features.js` lo permite. Así,
 * apagar un efecto es cambiar un `false` y su ausencia nunca rompe el resto.
 *
 * @module main
 */

import './styles/main.css';
import { features } from './config/features.js';
import { createSiteHeader } from './components/site-header.js';
import { createSiteFooter } from './components/site-footer.js';
import { createHeroSection } from './sections/hero.js';
import { createStatsSection } from './sections/stats.js';
import { createBrandStatementSection } from './sections/brand-statement.js';
import {
  createScrollJourneySection,
  setupScrollJourney,
} from './sections/scroll-journey.js';
import { createSecuritySection } from './sections/security.js';
import { createConnectivitySection } from './sections/connectivity.js';
import { createNearbySection } from './sections/nearby.js';
import { createWarehousesSection } from './sections/warehouses.js';
import { createMap3dSection, setupMap3d } from './sections/map-3d.js';
import { createIdealSection } from './sections/ideal.js';
import { createBackingSection } from './sections/backing.js';
import { createDocumentsSection } from './sections/documents.js';
import { createContactSection } from './sections/contact.js';
import { setupWarehousePanel } from './components/warehouse-panel.js';
import { setupComparator } from './components/comparator.js';
import { setupChapterProgress } from './components/chapter-progress.js';
import { setupPreloader } from './components/preloader.js';
import { setupSmartHeader } from './animations/smart-header.js';
import { setupCustomCursor } from './animations/custom-cursor.js';
import { setupSmoothScroll } from './animations/smooth-scroll.js';
import { setupToneTransitions } from './animations/tone-transitions.js';
import { setupFloorPlanDraw } from './animations/floor-plan-draw.js';
import { setupScrollReveals } from './animations/scroll-reveals.js';
import { setupSplitHeadings } from './animations/split-headings.js';
import { setupCounters } from './animations/counters.js';
import { setupMagneticButtons } from './animations/magnetic-buttons.js';
import { setupCardTilt } from './animations/card-tilt.js';
import { setupHorizontalGallery } from './animations/horizontal-gallery.js';
import { setupFloatingMedia } from './animations/floating-media.js';
import { query } from './utils/dom.js';

/**
 * Activa la animación de dibujo del plano de la sección de conectividad.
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
 * Monta el menú, las secciones (orden narrativo 01–05) y el pie.
 * @param {HTMLElement} main - Contenedor principal `<main>`.
 * @returns {HTMLElement} El encabezado montado (para las interacciones de barra).
 */
function mountStructure(main) {
  const header = createSiteHeader();
  document.body.prepend(header);
  main.append(
    createHeroSection(),
    createStatsSection(),
    createBrandStatementSection(),
    createScrollJourneySection(),
    createConnectivitySection(),
    createNearbySection(),
    createSecuritySection(),
    createWarehousesSection(),
    createMap3dSection(),
    createIdealSection(),
    createBackingSection(),
    createDocumentsSection(),
    createContactSection()
  );
  document.body.append(createSiteFooter());
  return header;
}

/**
 * Activa cada interacción respetando su bandera en `config/features.js`.
 * @param {HTMLElement} header - Encabezado montado.
 * @returns {void}
 */
function setupInteractions(header) {
  // El scroll suave primero: otras animaciones se acompasan a él.
  if (features.smoothScroll) {
    setupSmoothScroll();
  }
  if (features.customCursor) {
    setupCustomCursor();
  }
  if (features.toneTransitions) {
    setupToneTransitions();
  }
  if (features.smartHeader) {
    setupSmartHeader(header);
  }
  if (features.chapterProgress) {
    setupChapterProgress();
  }

  // Fichas y comparador (leen del store compartido).
  setupWarehousePanel();
  setupComparator();

  if (features.floorPlanDraw) {
    setupConnectivityPlan();
  }
  if (features.scrollReveals) {
    setupScrollReveals();
  }
  if (features.splitHeadings) {
    setupSplitHeadings();
  }
  if (features.animatedCounters) {
    setupCounters();
  }
  if (features.magneticButtons) {
    setupMagneticButtons();
  }
  if (features.warehouseTilt) {
    setupCardTilt();
  }
  if (features.horizontalGallery) {
    setupHorizontalGallery();
  }
  if (features.idealFloatingImage) {
    setupFloatingMedia();
  }
  if (features.scrollJourney3d) {
    setupScrollJourney();
  }
  if (features.map3d) {
    setupMap3d();
  }
}

/**
 * Inicializa el sitio: estructura primero, interacciones después.
 * @returns {void}
 */
function initSite() {
  const main = query('#contenido');
  if (!(main instanceof HTMLElement)) {
    // El punto de montaje debe existir en index.html; si falta, es un error de build.
    throw new Error('No se encontró el contenedor principal #contenido.');
  }

  // El preloader (primera visita) se muestra antes de montar; el sitio se
  // construye debajo y nunca queda bloqueado.
  if (features.preloader) {
    setupPreloader();
  }

  const header = mountStructure(main);
  setupInteractions(header);
}

initSite();
