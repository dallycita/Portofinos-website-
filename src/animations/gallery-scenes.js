// @ts-check

/**
 * gallery-scenes.js — Secuencia cinematográfica de la galería.
 *
 * Cada fotografía entra a pantalla completa, se sostiene un instante y se recoge
 * hacia un costado mientras su texto aparece en el otro. Los costados se
 * alternan escena a escena.
 *
 * Dos decisiones importantes:
 *
 * 1. Se anima el **recorte** (`clip-path`), no el tamaño. La fotografía ocupa
 *    siempre el escenario completo y lo que se cierra es la ventana por la que
 *    se ve, así que la imagen nunca se deforma mientras se acorta.
 * 2. La animación corre **una sola vez y solo al bajar**: se dispara con un
 *    `IntersectionObserver` que deja de observar la escena en cuanto arranca.
 *    Al terminar se limpian las propiedades que puso GSAP y manda otra vez el
 *    CSS: la escena queda quieta y responsiva, aunque se vuelva a subir.
 *
 * El disparo no usa ScrollTrigger a propósito: antes de la galería hay secciones
 * fijadas (pin) y su posición cacheada se desincroniza, con lo que la escena
 * arrancaba antes de llegar arriba. El observador mide en vivo y no se desfasa.
 *
 * El estado final vive en `styles/sections/gallery.css`. Aquí solo se fabrica el
 * estado inicial y el camino de vuelta a ese final, de modo que si este módulo
 * falla o hay `prefers-reduced-motion`, la galería se ve terminada igual.
 *
 * @module animations/gallery-scenes
 */

import { gsap } from 'gsap';
import { EASES, prefersReducedMotion } from './motion-tokens.js';
import { prepareMaskedLines, revealMaskedLines } from './line-reveal.js';

/** Escenas de la secuencia. */
const SCENE_SELECTOR = '[data-gallery-scene]';

/**
 * Recorte de partida: la fotografía ocupa toda la pantalla, sin redondeo.
 *
 * Se escribe con los cuatro lados y el redondeo explícitos para que tenga la
 * misma forma que el valor final (`inset(11% 54% 11% 3% round 14px)`): GSAP
 * interpola cadenas número a número y, si las dos no tienen la misma
 * estructura, no anima — salta directo al final.
 */
const FULL_SCREEN_CLIP = 'inset(0% 0% 0% 0% round 0px)';

/**
 * Ancho mínimo, en píxeles, para montar la secuencia. Por debajo, el CSS apila
 * foto y texto y no hay nada que fijar ni que recoger.
 */
const MIN_VIEWPORT_WIDTH = 960;

/** Tiempo que la fotografía se sostiene a pantalla completa, en segundos. */
const HOLD = 0.35;

/** Duración del recogido de la fotografía, en segundos. */
const CLIP_DURATION = 1.05;

/** Acercamiento inicial de la fotografía: le da movimiento al recogerse. */
const IMAGE_SCALE_FROM = 1.12;

/** Duración del alejamiento de la fotografía, en segundos. */
const IMAGE_DURATION = 1.35;

/** Desplazamiento vertical inicial de los textos, en píxeles. */
const TEXT_OFFSET_Y = 18;

/** Momento en que empieza a entrar el texto, en segundos. */
const TEXT_START = HOLD + 0.42;

/** Duración de cada texto secundario, en segundos. */
const TEXT_DURATION = 0.7;

/** Espera máxima por la tipografía antes de medir las líneas, en milisegundos. */
const FONT_WAIT_MS = 1200;

/**
 * Franja de disparo: la escena arranca cuando su borde superior entra en el 2%
 * más alto de la pantalla, es decir, cuando la fotografía ya la ocupa entera.
 */
const TRIGGER_MARGIN = '0px 0px -98% 0px';

/**
 * Selector de la palabra protagonista del titular. Estos títulos no llevan
 * acento en itálica, así que no encuentra nada y todas las líneas suben igual.
 */
const ACCENT_SELECTOR = '.gallery-scene__title-accent';

/**
 * Espera a que la tipografía definitiva esté lista, con un tope de tiempo.
 * Las líneas se miden al dividir el titular: un cambio de fuente posterior las
 * descuadraría.
 * @returns {Promise<void>} Se resuelve cuando se puede medir.
 */
function whenFontsReady() {
  if (!document.fonts) {
    return Promise.resolve();
  }
  return Promise.race([
    document.fonts.ready.then(() => undefined),
    new Promise((resolve) => window.setTimeout(resolve, FONT_WAIT_MS)),
  ]).then(() => undefined);
}

/**
 * Lee el recorte final que el CSS dejó puesto en la fotografía.
 * @param {HTMLElement} media - Contenedor de la fotografía.
 * @returns {string} Valor de `clip-path` del estado final.
 */
function readFinalClip(media) {
  return window.getComputedStyle(media).clipPath;
}

/**
 * Arma la línea de tiempo de una escena, ya en su estado inicial.
 * @param {object} parts - Piezas de la escena.
 * @param {HTMLElement} parts.media - Contenedor de la fotografía.
 * @param {HTMLElement} parts.image - La fotografía.
 * @param {HTMLElement} parts.code - Código de vista.
 * @param {HTMLElement} parts.title - Titular de la vista.
 * @param {HTMLElement} parts.caption - Descripción de la vista.
 * @param {string} parts.finalClip - Recorte del estado final.
 * @returns {gsap.core.Timeline} Línea de tiempo en pausa.
 */
function buildSceneTimeline({ media, image, code, title, caption, finalClip }) {
  const lines = prepareMaskedLines(title, ACCENT_SELECTOR, 'split-mask');

  gsap.set(image, { scale: IMAGE_SCALE_FROM });
  gsap.set([code, caption], { opacity: 0, y: TEXT_OFFSET_Y });

  const timeline = gsap.timeline({
    paused: true,
    onComplete() {
      // Devuelve el mando al CSS: la escena queda quieta y sigue siendo
      // responsiva si cambia el tamaño de la ventana.
      gsap.set(media, { clearProps: 'clipPath,willChange' });
      gsap.set(image, { clearProps: 'transform' });
      gsap.set([code, caption], { clearProps: 'opacity,transform' });
    },
  });

  // `fromTo` fija el punto de partida en la línea de tiempo en vez de leerlo del
  // DOM: el navegador resume `inset(0% 0% 0% 0% round 0px)` como `inset(0%)` y
  // GSAP ya no reconocería las dos cadenas como la misma forma.
  timeline.fromTo(
    media,
    { clipPath: FULL_SCREEN_CLIP },
    { clipPath: finalClip, duration: CLIP_DURATION, ease: EASES.emphasized },
    HOLD
  );
  timeline.to(
    image,
    { scale: 1, duration: IMAGE_DURATION, ease: EASES.emphasized },
    HOLD
  );
  timeline.to(
    code,
    { opacity: 1, y: 0, duration: TEXT_DURATION, ease: EASES.standard },
    TEXT_START
  );
  revealMaskedLines(timeline, lines, TEXT_START + 0.1);
  timeline.to(
    caption,
    { opacity: 1, y: 0, duration: TEXT_DURATION, ease: EASES.standard },
    TEXT_START + 0.26
  );

  return timeline;
}

/**
 * Monta una escena: estado inicial y disparo único al llegar arriba.
 * @param {HTMLElement} scene - Escena de la galería.
 * @returns {void}
 */
function setupScene(scene) {
  const media = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__media')
  );
  const image = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__image')
  );
  const code = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__code')
  );
  const title = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__title')
  );
  const caption = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__caption')
  );
  if (!media || !image || !code || !title || !caption) {
    return;
  }

  // Si la escena ya pasó la franja de disparo (recarga a media página), se deja
  // el estado final del CSS: la animación es solo al bajar, y una sola vez.
  if (scene.getBoundingClientRect().top <= 0) {
    return;
  }

  const timeline = buildSceneTimeline({
    media,
    image,
    code,
    title,
    caption,
    finalClip: readFinalClip(media),
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          observer.disconnect();
          timeline.play();
        }
      }
    },
    { rootMargin: TRIGGER_MARGIN, threshold: 0 }
  );
  observer.observe(scene);
}

/**
 * Activa la secuencia de la galería.
 * @returns {void}
 * @example
 * setupGalleryScenes();
 */
export function setupGalleryScenes() {
  if (
    prefersReducedMotion() ||
    typeof IntersectionObserver === 'undefined' ||
    window.innerWidth < MIN_VIEWPORT_WIDTH
  ) {
    return;
  }

  const scenes = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(SCENE_SELECTOR))
  );
  if (scenes.length === 0) {
    return;
  }

  whenFontsReady().then(() => {
    scenes.forEach(setupScene);
  });
}
