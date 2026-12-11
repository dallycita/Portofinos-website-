// @ts-check

/**
 * gallery-scenes.js — Secuencia cinematográfica de la galería.
 *
 * Cada fotografía entra a pantalla completa, se sostiene un instante y se recoge
 * hacia un costado mientras su texto aparece en el otro. Los costados se
 * alternan escena a escena.
 *
 * Tres decisiones importantes:
 *
 * 1. Se anima la **caja** de la fotografía (posición y tamaño), no un recorte.
 *    Al estrecharse la caja, `object-fit: cover` vuelve a encuadrar la foto en
 *    cada fotograma: el encuadre final queda centrado y bien compuesto, y la
 *    imagen nunca se deforma. Recortar con `clip-path` dejaba a la vista la
 *    rebanada del borde, que casi nunca es la parte interesante de la foto.
 * 2. La transición **la conduce el scroll**, no un reloj. Antes corría sola
 *    durante un tiempo fijo: si uno bajaba despacio, la foto se recogía a medio
 *    camino y se quedaba parada hasta que la línea de tiempo la alcanzaba, y
 *    luego daba un salto. Ahora el avance se calcula en cada fotograma a partir
 *    de dónde está la escena en pantalla, así que la foto sigue el dedo.
 *
 *    El avance **solo sube**: si se vuelve a subir, la escena se queda como
 *    quedó. Y la posición se mide en vivo, no con ScrollTrigger: antes de la
 *    galería hay secciones fijadas (pin) cuya posición cacheada se desincroniza.
 * 3. El texto entra **cuando la fotografía ya casi llegó a su sitio**, no a la
 *    vez: dos movimientos simultáneos ensucian la transición.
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
 * Ancho mínimo, en píxeles, para montar la secuencia. Por debajo, el CSS apila
 * foto y texto y no hay nada que fijar ni que recoger.
 */
const MIN_VIEWPORT_WIDTH = 960;

/** Parte del recorrido en que la fotografía se sostiene a pantalla completa. */
const HOLD = 0.45;

/** Duración del recogido de la fotografía, en segundos. */
const FRAME_DURATION = 1.15;

/** Acercamiento inicial de la fotografía: le da deriva propia al recogerse. */
const IMAGE_SCALE_FROM = 1.06;

/** Duración del asentamiento de la fotografía, en segundos. */
const IMAGE_DURATION = 1.45;

/** Desplazamiento vertical inicial de los textos, en píxeles. */
const TEXT_OFFSET_Y = 16;

/**
 * Momento en que empieza a entrar el texto: con la fotografía ya casi colocada,
 * para que los dos movimientos no se pisen.
 */
const TEXT_START = HOLD + FRAME_DURATION * 0.72;

/** Duración de cada texto secundario, en segundos. */
const TEXT_DURATION = 0.7;

/** Espera máxima por la tipografía antes de medir las líneas, en milisegundos. */
const FONT_WAIT_MS = 1200;

/**
 * Franja de disparo: la escena entra en juego cuando su borde superior llega al
 * 2% más alto de la pantalla, es decir, cuando la fotografía ya la ocupa entera.
 */
const TRIGGER_MARGIN = '0px 0px -98% 0px';

/**
 * Parte del tramo fijado que consume la transición. El resto deja la escena ya
 * compuesta un momento antes de que entre la siguiente.
 */
const DRIVE_FRACTION = 0.74;

/** Selector de la segunda idea del titular, que entra después y más lenta. */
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
 * Caja de la fotografía, en píxeles.
 * @typedef {object} MediaBox
 * @property {number} top - Distancia al borde superior del escenario.
 * @property {number} left - Distancia al borde izquierdo del escenario.
 * @property {number} width - Ancho.
 * @property {number} height - Alto.
 * @property {number} borderRadius - Redondeo de las esquinas.
 */

/**
 * Lee la caja final que el CSS dejó puesta en la fotografía.
 *
 * Se lee en píxeles para que el punto de partida (la pantalla completa) use las
 * mismas unidades: así GSAP interpola sin convertir nada por el camino.
 * @param {HTMLElement} media - Caja de la fotografía.
 * @returns {MediaBox} Caja del estado final.
 */
function readFinalBox(media) {
  const styles = window.getComputedStyle(media);
  return {
    top: parseFloat(styles.top),
    left: parseFloat(styles.left),
    width: parseFloat(styles.width),
    height: parseFloat(styles.height),
    borderRadius: parseFloat(styles.borderTopLeftRadius),
  };
}

/**
 * Arma la línea de tiempo de una escena, ya en su estado inicial.
 * @param {object} parts - Piezas de la escena.
 * @param {HTMLElement} parts.stage - Escenario (define la pantalla completa).
 * @param {HTMLElement} parts.media - Caja de la fotografía.
 * @param {HTMLElement} parts.image - La fotografía.
 * @param {HTMLElement} parts.code - Código de vista.
 * @param {HTMLElement} parts.title - Titular de la vista.
 * @param {HTMLElement} parts.caption - Descripción de la vista.
 * @returns {gsap.core.Timeline} Línea de tiempo en pausa.
 */
function buildSceneTimeline({ stage, media, image, code, title, caption }) {
  const finalBox = readFinalBox(media);
  const lines = prepareMaskedLines(title, ACCENT_SELECTOR, 'split-mask');

  gsap.set(image, { scale: IMAGE_SCALE_FROM });
  gsap.set([code, caption], { opacity: 0, y: TEXT_OFFSET_Y });

  const timeline = gsap.timeline({
    paused: true,
    onComplete() {
      // Devuelve el mando al CSS: la escena queda quieta y sigue siendo
      // responsiva si cambia el tamaño de la ventana.
      gsap.set(media, { clearProps: 'top,left,width,height,borderRadius' });
      gsap.set(image, { clearProps: 'transform' });
      gsap.set([code, caption], { clearProps: 'opacity,transform' });
    },
  });

  timeline.fromTo(
    media,
    {
      top: 0,
      left: 0,
      width: stage.clientWidth,
      height: stage.clientHeight,
      borderRadius: 0,
    },
    { ...finalBox, duration: FRAME_DURATION, ease: EASES.reveal },
    HOLD
  );
  timeline.to(image, { scale: 1, duration: IMAGE_DURATION, ease: EASES.reveal }, HOLD);
  timeline.to(
    code,
    { opacity: 1, y: 0, duration: TEXT_DURATION, ease: EASES.standard },
    TEXT_START
  );
  revealMaskedLines(timeline, lines, TEXT_START + 0.08);
  timeline.to(
    caption,
    { opacity: 1, y: 0, duration: TEXT_DURATION, ease: EASES.standard },
    TEXT_START + 0.3
  );

  return timeline;
}

/**
 * Monta una escena: estado inicial y disparo único al llegar arriba.
 * @param {HTMLElement} scene - Escena de la galería.
 * @returns {void}
 */
function setupScene(scene) {
  const stage = /** @type {HTMLElement | null} */ (
    scene.querySelector('.gallery-scene__stage')
  );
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
  if (!stage || !media || !image || !code || !title || !caption) {
    return;
  }

  // Si la escena ya pasó la franja de disparo (recarga a media página), se deja
  // el estado final del CSS: la animación es solo al bajar, y una sola vez.
  if (scene.getBoundingClientRect().top <= 0) {
    return;
  }

  const sceneStage = stage;
  /**
   * Alto del escenario fijado, medido en vivo por si cambia la ventana.
   * @returns {number} Alto en píxeles.
   */
  const stageHeight = () => sceneStage.offsetHeight;

  const timeline = buildSceneTimeline({ stage, media, image, code, title, caption });

  /**
   * Lleva la línea de tiempo al punto que marca el scroll. Nunca retrocede.
   * @returns {void}
   */
  function followScroll() {
    const travel = (scene.offsetHeight - stageHeight()) * DRIVE_FRACTION;
    const scrolled = -scene.getBoundingClientRect().top;
    const progress = Math.min(1, Math.max(0, scrolled / travel));
    if (progress > timeline.progress()) {
      timeline.progress(progress);
    }
    if (progress >= 1) {
      gsap.ticker.remove(followScroll);
      // `progress(1)` no dispara onComplete: se devuelve el mando al CSS aquí.
      timeline.eventCallback('onComplete')?.();
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          observer.disconnect();
          gsap.ticker.add(followScroll);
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
