// @ts-check

/**
 * intro-reveal.js — Intro de marca: el logo se arma con partículas doradas.
 *
 * Sustituye al preloader anterior. Al entrar al sitio se levanta un telón verde
 * a pantalla completa; de él emergen partículas doradas que se concentran y van
 * construyendo el logo de Portofino. Cuando la figura está armada, un reflejo
 * la recorre de izquierda a derecha, el relevo pasa a la imagen nítida del logo
 * y todo se va con un zoom y una dispersión suave que descubre la portada.
 *
 * Reglas que respeta, sin excepción:
 * - Solo una vez por sesión (`sessionStorage`).
 * - Con `prefers-reduced-motion` no se muestra nada: la portada aparece directa.
 * - Sin WebGL, tampoco: el telón nunca se queda atascado tapando el sitio.
 * - Nunca bloquea. El sitio se monta debajo y hay un tope de tiempo que retira
 *   el telón pase lo que pase.
 *
 * Al retirarse avisa con `PRELOADER_DONE_EVENT`, el mismo evento que ya espera
 * la entrada de la portada (ver `animations/hero-intro`).
 *
 * @module components/intro-reveal
 */

import { gsap } from 'gsap';
import { prefersReducedMotion } from '../utils/environment.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { PRELOADER_DONE_EVENT, PRELOADING_CLASS } from './preloader.js';

/** Clave de sesión: la intro de marca se ve una sola vez por visita. */
const SESSION_KEY = 'portofino:intro-revealed';

/** Texto alternativo del logo, para quien no ve la animación. */
const LOGO_ALT = 'Portofino · Parques Logísticos';

/** Ruta del logo nítido que releva a las partículas. */
const LOGO_SOURCE = '/images/logo-portofino.webp';

/** Ancho del logo: proporción del ancho de la ventana, con tope en píxeles. */
const LOGO_WIDTH_RATIO = 0.56;

/** Ancho máximo del logo en pantalla, en píxeles. */
const LOGO_MAX_WIDTH = 760;

/** Ancho mínimo del logo en pantalla, en píxeles. */
const LOGO_MIN_WIDTH = 260;

/** Partículas en pantallas de escritorio. */
const PARTICLES_DESKTOP = 14000;

/** Partículas en pantallas pequeñas: menos carga, misma lectura. */
const PARTICLES_MOBILE = 6500;

/** Ancho a partir del cual se considera escritorio, en píxeles. */
const DESKTOP_BREAKPOINT = 820;

/** Tope de seguridad: el telón se retira pase lo que pase, en milisegundos. */
const SAFETY_TIMEOUT_MS = 6000;

/**
 * Decide el ancho con que se dibuja el logo en esta pantalla.
 * @returns {number} Ancho del logo, en píxeles CSS.
 */
function measureLogoWidth() {
  const ideal = window.innerWidth * LOGO_WIDTH_RATIO;
  return Math.max(LOGO_MIN_WIDTH, Math.min(LOGO_MAX_WIDTH, ideal));
}

/**
 * Decide cuántas partículas sembrar según el tamaño de la pantalla.
 * @returns {number} Número de partículas.
 */
function measureParticleCount() {
  return window.innerWidth >= DESKTOP_BREAKPOINT ? PARTICLES_DESKTOP : PARTICLES_MOBILE;
}

/**
 * Lee si la intro ya se mostró en esta sesión.
 * @returns {boolean} `true` si ya se vio.
 */
function alreadySeen() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    // Sin sessionStorage la intro podría repetirse; no es crítico.
    return false;
  }
}

/**
 * Marca la intro como vista en esta sesión.
 * @returns {void}
 */
function markSeen() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Sin sessionStorage no se puede recordar; se deja pasar.
  }
}

/**
 * Construye el telón: lienzo de partículas, logo nítido y halo de luz.
 * @param {number} logoWidth - Ancho del logo, en píxeles CSS.
 * @returns {{ overlay: HTMLElement, canvas: HTMLCanvasElement, logo: HTMLImageElement }}
 *   Elementos del telón, ya insertados en el documento.
 */
function buildOverlay(logoWidth) {
  const canvas = document.createElement('canvas');
  canvas.className = 'intro-reveal__canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const logo = document.createElement('img');
  logo.className = 'intro-reveal__logo';
  logo.src = LOGO_SOURCE;
  logo.alt = LOGO_ALT;
  logo.decoding = 'async';
  logo.style.width = `${logoWidth}px`;

  const glow = document.createElement('span');
  glow.className = 'intro-reveal__glow';
  glow.setAttribute('aria-hidden', 'true');

  const overlay = document.createElement('div');
  overlay.className = 'intro-reveal';
  overlay.setAttribute('role', 'presentation');
  overlay.append(glow, canvas, logo);

  document.body.append(overlay);
  document.body.classList.add(PRELOADING_CLASS);

  return { overlay, canvas, logo };
}

/**
 * Monta la secuencia de animación sobre la nube de partículas ya cargada.
 *
 * La línea de tiempo encadena las fases de la intro: concentración, armado del
 * logo, reflejo, relevo al logo nítido y salida con zoom y dispersión.
 * @param {object} params - Piezas de la intro.
 * @param {import('../three/intro/logo-particles.js').LogoParticles} params.particles - Nube.
 * @param {HTMLElement} params.overlay - Telón.
 * @param {HTMLImageElement} params.logo - Logo nítido.
 * @param {() => void} params.finish - Qué hacer al terminar.
 * @returns {gsap.core.Timeline} Línea de tiempo en marcha.
 */
function buildSequence({ particles, overlay, logo, finish }) {
  const { uniforms } = particles;

  const timeline = gsap.timeline({ onComplete: finish });

  // 1. El telón entra: fondo verde con su luz ambiental.
  timeline.fromTo(
    overlay,
    { opacity: 0 },
    { opacity: 1, duration: 0.35, ease: 'power2.out' },
    0
  );

  // 2. El polvo dorado aparece en suspensión antes de empezar a viajar.
  timeline.to(uniforms.uAppear, { value: 1, duration: 0.5, ease: 'power2.out' }, 0.1);

  // 3. Las partículas se concentran y arman el logo, de izquierda a derecha.
  timeline.to(
    uniforms.uProgress,
    { value: 1, duration: 2.0, ease: 'power1.inOut' },
    0.35
  );

  // 4. El reflejo recorre el logo ya armado.
  timeline.fromTo(
    uniforms.uShine,
    { value: -1.4 },
    { value: 1.4, duration: 0.9, ease: 'sine.inOut' },
    1.85
  );

  // 5. Relevo: las partículas ceden y entra el logo nítido, en el mismo sitio.
  timeline.to(uniforms.uOpacity, { value: 0, duration: 0.5, ease: 'power2.in' }, 2.5);
  timeline.fromTo(
    logo,
    { opacity: 0, scale: 1.015 },
    { opacity: 1, scale: 1, duration: 0.55, ease: 'power2.out' },
    2.45
  );

  // 6. Salida: zoom corto, dispersión de las partículas que quedan y telón fuera.
  timeline.to(uniforms.uDisperse, { value: 1, duration: 0.8, ease: 'power2.in' }, 3.0);
  timeline.to(logo, { scale: 1.45, opacity: 0, duration: 0.8, ease: 'power3.in' }, 3.1);
  timeline.to(overlay, { opacity: 0, duration: 0.55, ease: 'power2.inOut' }, 3.35);

  return timeline;
}

/**
 * Muestra la intro de marca, si corresponde.
 *
 * Es asíncrona porque la escena WebGL y la silueta del logo se cargan bajo
 * demanda: así la portada no paga su peso cuando la intro no se va a ver.
 * @returns {void}
 * @example
 * setupIntroReveal();
 */
export function setupIntroReveal() {
  if (alreadySeen() || prefersReducedMotion() || !isWebglAvailable()) {
    return;
  }

  const logoWidth = measureLogoWidth();
  const { overlay, canvas, logo } = buildOverlay(logoWidth);

  let removed = false;
  /** @type {(() => void) | null} */
  let cleanup = null;

  /**
   * Retira el telón y devuelve el sitio al usuario (una sola vez).
   * @returns {void}
   */
  function remove() {
    if (removed) {
      return;
    }
    removed = true;
    cleanup?.();
    document.body.classList.remove(PRELOADING_CLASS);
    overlay.remove();
    markSeen();
    document.dispatchEvent(new CustomEvent(PRELOADER_DONE_EVENT));
  }

  // Red de seguridad: si algo falla a media carga, el sitio no queda tapado.
  const safety = window.setTimeout(remove, SAFETY_TIMEOUT_MS);

  /**
   * Finaliza la intro: limpia el temporizador y retira el telón.
   * @returns {void}
   */
  function finish() {
    window.clearTimeout(safety);
    remove();
  }

  Promise.all([
    import('../three/intro/intro-scene.js'),
    import('../three/intro/logo-particles.js'),
  ])
    .then(async ([{ createIntroScene }, { createLogoParticles }]) => {
      if (removed) {
        return;
      }

      const introScene = createIntroScene(canvas);
      const particles = await createLogoParticles({
        logoWidth,
        particleCount: measureParticleCount(),
        pixelRatio: introScene.pixelRatio,
      });

      if (removed) {
        particles.dispose();
        introScene.dispose();
        return;
      }

      introScene.scene.add(particles.object);

      const clock = new (await import('three')).Clock();
      let frameId = 0;

      /**
       * Un fotograma: adelanta el reloj del shader y dibuja.
       * @returns {void}
       */
      function renderFrame() {
        particles.uniforms.uTime.value = clock.getElapsedTime();
        introScene.render();
        frameId = requestAnimationFrame(renderFrame);
      }

      /**
       * Reajusta el lienzo si la ventana cambia a media intro.
       * @returns {void}
       */
      function handleResize() {
        introScene.resize();
      }

      window.addEventListener('resize', handleResize);
      frameId = requestAnimationFrame(renderFrame);

      const sequence = buildSequence({ particles, overlay, logo, finish });

      cleanup = () => {
        sequence.kill();
        cancelAnimationFrame(frameId);
        window.removeEventListener('resize', handleResize);
        particles.dispose();
        introScene.dispose();
      };
    })
    .catch(() => {
      // Si la intro no puede cargarse, el sitio se muestra sin ella.
      finish();
    });
}
