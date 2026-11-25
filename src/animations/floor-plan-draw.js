// @ts-check

/**
 * floor-plan-draw.js — Dibuja el plano SVG al entrar en pantalla.
 *
 * Es el gesto de "detalle" del sitio: el contorno del parque, la vía interna y
 * el acceso desde la autopista se trazan con `stroke-dashoffset` cuando la
 * sección aparece. Usa `IntersectionObserver` (no secuestra el scroll). Si el
 * usuario prefiere movimiento reducido, el plano se muestra ya dibujado.
 *
 * @module animations/floor-plan-draw
 */

/** Selector de los trazos a animar dentro del plano. */
const DRAWABLE_SELECTOR = '[data-draw]';

/** Retraso base entre trazos, en milisegundos, para el efecto escalonado. */
const STAGGER_STEP_MS = 140;

/**
 * Prepara un trazo para animarse: fija el patrón de guiones igual a su longitud
 * y lo desplaza por completo, de modo que arranca "sin dibujar".
 * @param {SVGGeometryElement} path - Trazo SVG.
 * @returns {number} Longitud total del trazo (para calcular la duración).
 */
function primePath(path) {
  const length = path.getTotalLength();
  path.style.strokeDasharray = String(length);
  path.style.strokeDashoffset = String(length);
  return length;
}

/**
 * Anima el trazado de todos los trazos del plano, uno tras otro.
 * @param {SVGSVGElement} svg - El SVG del plano.
 * @returns {void}
 */
function drawPaths(svg) {
  const paths = /** @type {NodeListOf<SVGGeometryElement>} */ (
    svg.querySelectorAll(DRAWABLE_SELECTOR)
  );

  paths.forEach((path, index) => {
    primePath(path);
    // Forzar reflujo asegura que la transición parta del estado "sin dibujar".
    void path.getBoundingClientRect();
    path.style.transition = `stroke-dashoffset var(--duration-slow) var(--ease-emphasized)`;
    path.style.transitionDelay = `${index * STAGGER_STEP_MS}ms`;
    path.style.strokeDashoffset = '0';
  });
}

/**
 * Muestra el plano ya dibujado, sin animación (para movimiento reducido).
 * @param {SVGSVGElement} svg - El SVG del plano.
 * @returns {void}
 */
function showPathsInstantly(svg) {
  const paths = /** @type {NodeListOf<SVGGeometryElement>} */ (
    svg.querySelectorAll(DRAWABLE_SELECTOR)
  );
  paths.forEach((path) => {
    path.style.strokeDasharray = 'none';
    path.style.strokeDashoffset = '0';
  });
}

/**
 * Conecta la animación de dibujo a un plano SVG. El trazado ocurre una sola vez,
 * la primera vez que el plano entra en el viewport.
 * @param {SVGSVGElement} svg - El SVG del plano a animar.
 * @returns {void}
 * @example
 * const svg = document.querySelector('.floor-plan__svg');
 * if (svg) setupFloorPlanDraw(svg);
 */
export function setupFloorPlanDraw(svg) {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) {
    showPathsInstantly(svg);
    return;
  }

  // Deja los trazos "sin dibujar" hasta que la sección aparezca.
  svg.querySelectorAll(DRAWABLE_SELECTOR).forEach((node) => {
    primePath(/** @type {SVGGeometryElement} */ (node));
  });

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          drawPaths(svg);
          obs.disconnect();
        }
      }
    },
    { threshold: 0.35 }
  );

  observer.observe(svg);
}
