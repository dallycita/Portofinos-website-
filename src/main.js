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
import {
  createCinematicCreditsSection,
  setupCinematicCredits,
} from './sections/cinematic-credits.js';
import { createNearbySection, setupNearby } from './sections/nearby.js';
import { createPhasesSection, setupPhases } from './sections/phases.js';
import { createSecuritySection } from './sections/security.js';
import { setupSecurityJourney } from './animations/security-journey.js';
import { setupBenefitsArchitecture } from './animations/benefits-architecture.js';
import { createBenefitsSection, setupBenefits } from './sections/benefits.js';
import { createProductLinesSection } from './sections/product-lines.js';
import { createWarehousesSection, setupLogisticDrawing } from './sections/warehouses.js';
import { createContactSection } from './sections/contact.js';
import { setupWarehousePanel } from './components/warehouse-panel.js';
import { setupComparator } from './components/comparator.js';
import { setupChapterProgress } from './components/chapter-progress.js';
import { setupPreloader } from './components/preloader.js';
import { setupIntroReveal } from './components/intro-reveal.js';
import { setupSmartHeader } from './animations/smart-header.js';
import { setupAdaptiveHeader } from './animations/header-adaptive.js';
import { setupCustomCursor } from './animations/custom-cursor.js';
import { setupHeroIntro } from './animations/hero-intro.js';
import { setupHeroBackground } from './animations/hero-background.js';
import { setupHeroScrollReveal } from './animations/hero-scroll-reveal.js';
import { getActiveLenis, setupSmoothScroll } from './animations/smooth-scroll.js';
import { setupToneTransitions } from './animations/tone-transitions.js';
import { setupScrollReveals } from './animations/scroll-reveals.js';
import { setupParallax } from './animations/parallax.js';
import { setupSplitHeadings } from './animations/split-headings.js';
import { setupProductLinesReveal } from './animations/product-lines-reveal.js';
import { setupProductGallery } from './animations/product-gallery.js';
import { setupCounters } from './animations/counters.js';
import { setupMagneticButtons } from './animations/magnetic-buttons.js';
import { setupCardTilt } from './animations/card-tilt.js';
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
 * Monta el menú, las secciones y el pie en el orden narrativo: portada ·
 * fases · ubicación · seguridad · tipos de bodega · fases de obra · fichas
 * por bodega · contacto. Primero dónde está y por qué conviene, luego qué se ofrece, y al
 * final cómo pedir la visita. El recorrido 3D ya no se impone al bajar: vive en
 * su propia página y se entra desde el mapa.
 * @param {HTMLElement} main - Contenedor principal `<main>`.
 * @returns {HTMLElement} El encabezado montado (para las interacciones de barra).
 */
function mountStructure(main) {
  const header = createSiteHeader();
  document.body.prepend(header);
  main.append(
    createHeroSection(),
    createCinematicCreditsSection(),
    createNearbySection(),
    createSecuritySection(),
    createBenefitsSection(),
    createProductLinesSection(),
    createPhasesSection(),
    createWarehousesSection(),
    createContactSection()
  );
  document.body.append(createSiteFooter());
  return header;
}

/**
 * Activa cada interacción respetando su bandera en `config/features.js`.
 * @param {HTMLElement} header - Encabezado montado.
 * @param {boolean} hasSignature - La firma ya coordina la entrada de portada.
 * @param {boolean} continuousHero - La capa audiovisual permanece anclada dentro de la portada.
 * @returns {void}
 */
function setupInteractions(header, hasSignature, continuousHero) {
  // El scroll suave primero: otras animaciones se acompasan a él.
  safeRun('scroll suave', features.smoothScroll, setupSmoothScroll);
  // Fija la portada antes de que los demás efectos midan sus posiciones.
  safeRun('recorrido cinematográfico de portada', continuousHero, () =>
    setupHeroScrollReveal(header)
  );
  safeRun('créditos de las fases', true, setupCinematicCredits);
  safeRun('ventajas estrategicas', features.securityJourney, setupSecurityJourney);
  safeRun('toma de fondo de portada', features.heroBackgroundVideo, setupHeroBackground);
  safeRun('cursor personalizado', features.customCursor, setupCustomCursor);
  safeRun('transiciones de tono', features.toneTransitions, setupToneTransitions);
  safeRun('menú inteligente', features.smartHeader, () => setupSmartHeader(header));
  safeRun('barra adaptable', features.adaptiveHeader, () => setupAdaptiveHeader(header));
  safeRun('progreso por capítulos', features.chapterProgress, setupChapterProgress);

  // Fichas y comparador (leen del store compartido): base, siempre activos.
  safeRun('panel de ficha', true, setupWarehousePanel);
  safeRun('comparador', true, setupComparator);
  safeRun('qué hay cerca', true, setupNearby);
  safeRun('beneficios', true, setupBenefits);
  safeRun(
    'beneficios desplegables',
    features.benefitsArchitecture,
    setupBenefitsArchitecture
  );

  safeRun('revelado al scroll', features.scrollReveals, setupScrollReveals);
  safeRun('paralaje de la portada', features.parallax, setupParallax);
  safeRun('titulares SplitText', features.splitHeadings, setupSplitHeadings);
  safeRun(
    'entrada de portada',
    features.heroIntro && !hasSignature && !continuousHero,
    setupHeroIntro
  );
  safeRun(
    'entrada de líneas de producto',
    features.productLinesReveal,
    setupProductLinesReveal
  );
  safeRun('galería de panoramas', features.productGallery, setupProductGallery);
  safeRun('lámina de fases', true, setupPhases);
  safeRun('lámina Logistic', true, setupLogisticDrawing);
  safeRun('cifras animadas', features.animatedCounters, setupCounters);
  safeRun('botones magnéticos', features.magneticButtons, setupMagneticButtons);
  safeRun('tilt de tarjetas', features.warehouseTilt, setupCardTilt);
}

/**
 * Recalcula las medidas de ScrollTrigger cuando las fuentes terminan de cargar,
 * para que los bloques fijados partan de dimensiones correctas.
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

  const header = mountStructure(main);
  const continuousHero = features.heroScrollReveal;
  let hasSignature = false;
  safeRun('intro de marca', features.introReveal && !continuousHero, () => {
    hasSignature = setupIntroReveal(header);
  });
  safeRun(
    'preloader',
    features.preloader && !features.introReveal && !continuousHero,
    setupPreloader
  );
  setupInteractions(header, hasSignature, continuousHero);
  forceStartAtTop();
  refreshScrollOnFontsReady();
}

initSite();
