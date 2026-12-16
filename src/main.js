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

// Debe ir ANTES que cualquier import de GSAP: ScrollTrigger se queda con el
// valor de history.scrollRestoration que encuentre al cargarse.
import './utils/scroll-restoration.js';
import './styles/main.css';
import { features } from './config/features.js';
import { createSiteHeader } from './components/site-header.js';
import { createSiteFooter } from './components/site-footer.js';
import { createHeroSection } from './sections/hero.js';
import { createBrandStatementSection } from './sections/brand-statement.js';
import {
  createScrollJourneySection,
  setupScrollJourney,
} from './sections/scroll-journey.js';
import { createNearbySection, setupNearby } from './sections/nearby.js';
import { createSecuritySection } from './sections/security.js';
import { createProductLinesSection } from './sections/product-lines.js';
import { createWarehousesSection } from './sections/warehouses.js';
import { createDocumentsSection } from './sections/documents.js';
import { createGallerySection } from './sections/gallery.js';
import { createIdealSection } from './sections/ideal.js';
import { createBackingSection } from './sections/backing.js';
import { createContactSection } from './sections/contact.js';
import { setupWarehousePanel } from './components/warehouse-panel.js';
import { setupComparator } from './components/comparator.js';
import { setupChapterProgress } from './components/chapter-progress.js';
import { setupPreloader } from './components/preloader.js';
import { setupIntroReveal } from './components/intro-reveal.js';
import { setupSmartHeader } from './animations/smart-header.js';
import { setupCustomCursor } from './animations/custom-cursor.js';
import { setupHeroIntro } from './animations/hero-intro.js';
import { getActiveLenis, setupSmoothScroll } from './animations/smooth-scroll.js';
import { setupToneTransitions } from './animations/tone-transitions.js';
import { setupScrollReveals } from './animations/scroll-reveals.js';
import { setupMediaReveal } from './animations/media-reveal.js';
import { setupParallax } from './animations/parallax.js';
import { setupSplitHeadings } from './animations/split-headings.js';
import { setupMissionReveal } from './animations/mission-reveal.js';
import { setupProductLinesReveal } from './animations/product-lines-reveal.js';
import { setupWarehousesReveal } from './animations/warehouses-reveal.js';
import { setupWarehousesCarousel } from './animations/warehouses-carousel.js';
import { setupCounters } from './animations/counters.js';
import { setupMagneticButtons } from './animations/magnetic-buttons.js';
import { setupCardTilt } from './animations/card-tilt.js';
import { setupHorizontalGallery } from './animations/horizontal-gallery.js';
import { setupGalleryScenes } from './animations/gallery-scenes.js';
import { setupTextFill } from './animations/text-fill.js';
import { setupRulesReveal } from './animations/rules-reveal.js';
import { setupFloatingMedia } from './animations/floating-media.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { query } from './utils/dom.js';

/**
 * Ejecuta la activación de una interacción de forma aislada: si falla, lo
 * registra y sigue con las demás, para que un efecto roto nunca tumbe el resto
 * del sitio (ver BRIEF §4.3).
 * @param {string} label - Nombre de la interacción (para el mensaje de error).
 * @param {boolean} enabled - Si la bandera de la interacción está activa.
 * @param {() => void} run - Función que activa la interacción.
 * @returns {void}
 */
function safeRun(label, enabled, run) {
  if (!enabled) {
    return;
  }
  try {
    run();
  } catch (error) {
    console.error(`La interacción "${label}" falló y se omitió:`, error);
  }
}

/**
 * Monta el menú, las secciones y el pie en el orden narrativo (inspirado en la
 * orden de interfaz del cliente (dic. 2026): portada · proyecto (cifras +
 * frase) · información estratégica · beneficios y seguridad · tipos de bodega ·
 * fichas por bodega · ideal para · respaldo · recorrido 3D · galería ·
 * documentos · contacto. Primero dónde está y por qué conviene, luego qué se
 * ofrece, y al final cómo verlo y pedir la visita.
 * @param {HTMLElement} main - Contenedor principal `<main>`.
 * @returns {HTMLElement} El encabezado montado (para las interacciones de barra).
 */
function mountStructure(main) {
  const header = createSiteHeader();
  document.body.prepend(header);
  main.append(
    createHeroSection(),
    createBrandStatementSection(),
    createNearbySection(),
    createSecuritySection(),
    createProductLinesSection(),
    createWarehousesSection(),
    createIdealSection(),
    createBackingSection(),
    createScrollJourneySection(),
    createGallerySection(),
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
  safeRun('scroll suave', features.smoothScroll, setupSmoothScroll);
  safeRun('cursor personalizado', features.customCursor, setupCustomCursor);
  safeRun('transiciones de tono', features.toneTransitions, setupToneTransitions);
  safeRun('menú inteligente', features.smartHeader, () => setupSmartHeader(header));
  safeRun('progreso por capítulos', features.chapterProgress, setupChapterProgress);

  // Fichas y comparador (leen del store compartido): base, siempre activos.
  safeRun('panel de ficha', true, setupWarehousePanel);
  safeRun('comparador', true, setupComparator);
  safeRun('qué hay cerca', true, setupNearby);

  safeRun('revelado al scroll', features.scrollReveals, setupScrollReveals);
  safeRun('revelado de imágenes', features.mediaReveal, setupMediaReveal);
  safeRun('paralaje de portada', features.parallax, setupParallax);
  safeRun('titulares SplitText', features.splitHeadings, setupSplitHeadings);
  // Tras SplitText (que anima el titular): la portada entra como una secuencia.
  safeRun('entrada de portada', features.heroIntro, setupHeroIntro);
  safeRun('entrada de misión', features.missionReveal, setupMissionReveal);
  safeRun(
    'entrada de líneas de producto',
    features.productLinesReveal,
    setupProductLinesReveal
  );
  safeRun('entrada de bodegas', features.warehousesReveal, setupWarehousesReveal);
  safeRun('arrastre de bodegas', features.warehousesCarousel, setupWarehousesCarousel);
  safeRun('cifras animadas', features.animatedCounters, setupCounters);
  safeRun('botones magnéticos', features.magneticButtons, setupMagneticButtons);
  safeRun('tilt de tarjetas', features.warehouseTilt, setupCardTilt);
  safeRun('galería horizontal', features.horizontalGallery, setupHorizontalGallery);
  safeRun('secuencia de galería', features.galleryScenes, setupGalleryScenes);
  safeRun('llenado de la cita', features.textFill, setupTextFill);
  safeRun('trazado de líneas', features.rulesReveal, setupRulesReveal);
  safeRun('medio flotante', features.idealFloatingImage, setupFloatingMedia);
  safeRun('recorrido 3D', features.scrollJourney3d, setupScrollJourney);
}

/**
 * Recalcula las medidas de ScrollTrigger cuando las fuentes terminan de cargar,
 * para que los `pin` (recorrido, galería) partan de dimensiones correctas.
 * @returns {void}
 */
function refreshScrollOnFontsReady() {
  if (!document.fonts?.ready) {
    return;
  }
  document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
}

/**
 * Asegura que la página arranca arriba del todo, ya montada.
 *
 * No basta con poner `history.scrollRestoration` en manual: ScrollTrigger
 * guarda su propia memoria de scroll para recolocar los pines al recalcular, y
 * es ella la que devolvía la página al punto donde estaba antes de recargar.
 * Además Lenis lleva su propio desplazamiento, así que hay que pararlo también.
 * @returns {void}
 */
function forceStartAtTop() {
  ScrollTrigger.clearScrollMemory('manual');
  const lenis = getActiveLenis();
  lenis?.scrollTo(0, { immediate: true });
  window.scrollTo(0, 0);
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

  // El telón de entrada (primera visita) se levanta antes de montar; el sitio
  // se construye debajo y nunca queda bloqueado. La intro de marca y el
  // preloader son alternativas: nunca deben verse los dos.
  safeRun('intro de marca', features.introReveal, setupIntroReveal);
  safeRun('preloader', features.preloader && !features.introReveal, setupPreloader);

  const header = mountStructure(main);
  setupInteractions(header);
  forceStartAtTop();
  refreshScrollOnFontsReady();
}

initSite();
