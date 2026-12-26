// @ts-check

/**
 * features.js — Interruptores de las interacciones del sitio.
 *
 * Cada efecto vive en su propio módulo y se enciende o apaga desde aquí, en un
 * solo lugar (ver BRIEF §4.1–4.3). Si una interacción da problemas, se pone en
 * `false` sin tocar su módulo ni el resto del sitio. Los efectos aún no
 * construidos quedan en `false` hasta que su módulo exista.
 *
 * @module config/features
 */

/**
 * Banderas de las interacciones.
 * @typedef {object} FeatureFlags
 * @property {boolean} smoothScroll - Scroll suave con Lenis.
 * @property {boolean} toneTransitions - Interpolación del fondo entre tonos por sección.
 * @property {boolean} heroIntro - Entrada cinematográfica de la portada al cargar.
 * @property {boolean} heroBackgroundVideo - Toma de fondo del patio al entrar en portada.
 * @property {boolean} heroScrollReveal - Portada continua con video y navegación coordinados por scroll.
 * @property {boolean} parallax - Paralaje sutil de la foto de portada.
 * @property {boolean} splitHeadings - Titulares que suben desde una máscara (SplitText).
 * @property {boolean} productLinesReveal - Entrada escalonada de las líneas de producto.
 * @property {boolean} productGallery - Galería fotográfica del panorama de cada tipología.
 * @property {boolean} warehousesReveal - Entrada en cascada del catálogo de bodegas.
 * @property {boolean} warehousesCarousel - Arrastre horizontal del catálogo de bodegas.
 * @property {boolean} animatedCounters - Cifras que cuentan hacia su valor.
 * @property {boolean} magneticButtons - Botones de acción con atracción sutil al cursor.
 * @property {boolean} chapterProgress - Indicador de progreso por capítulos.
 * @property {boolean} smartHeader - Menú que se oculta al bajar y se translúcida al hacer scroll.
 * @property {boolean} adaptiveHeader - En teléfono, la barra se compacta y toma el tono del fondo.
 * @property {boolean} fullscreenMenu - Menú a pantalla completa con enlaces numerados.
 * @property {boolean} warehouseTilt - Inclinación sutil de las tarjetas de bodega.
 * @property {boolean} scrollReveals - Revelado de bloques al entrar en pantalla.
 * @property {boolean} floorPlanDraw - Dibujo del plano SVG al entrar en pantalla.
 * @property {boolean} map3d - Mapa 3D del parque.
 * @property {boolean} customCursor - Cursor personalizado.
 * @property {boolean} preloader - Preloader breve de primera visita.
 * @property {boolean} introReveal - Firma arquitectónica con la P compartida con el menú.
 * @property {boolean} horizontalGallery - Galería horizontal de bodegas.
 * @property {boolean} flipFichas - La ficha se expande desde la tarjeta (GSAP Flip).
 * @property {boolean} scrollJourney3d - Recorrido 3D guiado por scroll.
 * @property {boolean} nearbyMap3d - Mapa 3D "Qué hay cerca" (aún no implementado).
 * @property {boolean} travelTimeCascade - Recorrido de las cifras de tiempo:
 *   la del mapa sube hasta su valor al llegar la ruta. Apagado, se escribe entera.
 * @property {boolean} securityJourney - Recorrido editorial de las ventajas en teléfono.
 * @property {boolean} benefitsArchitecture - Beneficios desplegables con lámina arquitectónica.
 */

/**
 * Configuración activa de interacciones.
 * @type {FeatureFlags}
 */
export const features = {
  smoothScroll: true,
  toneTransitions: true,
  heroIntro: true,
  heroBackgroundVideo: true,
  heroScrollReveal: true,
  parallax: true,
  splitHeadings: true,
  productLinesReveal: true,
  productGallery: true,
  warehousesReveal: true,
  warehousesCarousel: true,
  animatedCounters: true,
  magneticButtons: true,
  // Desactivado: la referencia no lleva navegación numerada lateral en la portada.
  chapterProgress: false,
  smartHeader: true,
  adaptiveHeader: true,
  fullscreenMenu: true,
  warehouseTilt: true,
  scrollReveals: true,
  floorPlanDraw: true,
  // En la portada, el recorrido guiado es la única escena 3D (una sola carga).
  // El mapa libre vivirá en /experiencia-3d; por eso map3d queda apagado aquí.
  map3d: false,
  // Recorrido 3D guiado por scroll (WebGL con respaldo estático accesible).
  scrollJourney3d: true,
  customCursor: true,
  // Relevado por la intro de marca (introReveal): un solo telón al entrar.
  preloader: false,
  introReveal: true,
  // Desactivada: el catálogo de bodegas se mueve en horizontal por sí mismo
  // (ver warehousesCarousel), no fijando la sección al scroll vertical.
  horizontalGallery: false,
  flipFichas: true,
  nearbyMap3d: true,
  travelTimeCascade: true,
  securityJourney: true,
  benefitsArchitecture: true,
};
