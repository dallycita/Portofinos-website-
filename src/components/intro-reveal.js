// @ts-check

/**
 * intro-reveal.js — Firma arquitectónica de Portofino.
 *
 * Construye el logotipo bajo dos máscaras. La P de la navegación ocupa primero su
 * lugar en el arte maestro y viaja directamente de allí a su posición en la barra
 * mientras sube el telón. El nombre se completa al llegar la P y la portada entra
 * en la misma línea de tiempo.
 *
 * @module components/intro-reveal
 */

import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { addHeroIntro, whenHeroFontsReady } from '../animations/hero-intro.js';
import { features } from '../config/features.js';
import { createElement } from '../utils/dom.js';
import { popPageInert, pushPageInert } from '../utils/page-inert.js';
import { BRAND_LOGO_SOURCE } from './brand-symbol.js';
import { PRELOADER_DONE_EVENT, PRELOADING_CLASS } from './preloader.js';

gsap.registerPlugin(CustomEase);

const SIGNATURE_EASE = CustomEase.create('portofino-signature', '0.76,0,0.24,1');

/** Clave que se puede borrar durante desarrollo para repetir la firma. */
const SESSION_KEY = 'portofino:signature-intro';

/** Tope que incluye la descarga de recursos y la secuencia completa, en ms. */
const SAFETY_TIMEOUT_MS = 5200;

/** Inicio y fin de cada fase de la línea de tiempo, en segundos. */
const TIMING = {
  symbol: [0, 0.65],
  wordmark: [0.15, 0.9],
  ruleIn: [0.2, 0.9],
  // El logotipo queda completo durante 0.85 s antes de la reducción.
  ruleOut: [1.78, 2.2],
  reduction: [1.75, 2.4],
  flight: [2.25, 3.4],
  curtain: [2.25, 3.4],
  background: [2.2, 3.6],
  title: 2.7,
  panel: 2.9,
  brandNameDuration: 0.24,
  brandKickerDelay: 0.08,
};

/**
 * Consulta la marca de sesión. Sin almacenamiento, se omite la introducción
 * para que no se repita en cada visita.
 * @returns {boolean} Si la firma debe omitirse.
 */
function alreadySeen() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return true;
  }
}

/**
 * Construye el telón y los soportes de las dos partes del logotipo.
 * @returns {{
 *   overlay: HTMLDivElement, curtain: HTMLDivElement, origin: HTMLSpanElement,
 *   flight: HTMLDivElement, wordmark: HTMLImageElement, wordmarkMask: HTMLDivElement,
 *   rule: HTMLSpanElement
 * }} Piezas de la introducción.
 */
function createSignature() {
  const curtain = createElement('div', { className: 'intro-reveal__curtain' });
  const wordmark = createElement('img', {
    className: 'intro-reveal__wordmark',
    attrs: { src: BRAND_LOGO_SOURCE, alt: '' },
  });
  const wordmarkMask = createElement('div', {
    className: 'intro-reveal__wordmark-mask',
    children: [wordmark],
  });
  const origin = createElement('span', { className: 'intro-reveal__origin' });
  const rule = createElement('span', { className: 'intro-reveal__rule' });
  const stage = createElement('div', {
    className: 'intro-reveal__stage',
    children: [wordmarkMask, origin, rule],
  });
  const flight = createElement('div', { className: 'intro-reveal__flight' });
  const overlay = createElement('div', {
    className: 'intro-reveal',
    attrs: { 'aria-hidden': 'true', 'data-lenis-prevent': '' },
    children: [curtain, stage, flight],
  });
  return { overlay, curtain, origin, flight, wordmark, wordmarkMask, rule };
}

/**
 * Integra la firma en la primera visita de la sesión.
 * @param {HTMLElement} header - Cabecera ya montada, con la posición real de la P.
 * @returns {boolean} Si la firma tomó el control de la entrada de portada.
 * @example
 * const header = document.querySelector('header');
 * if (header) setupIntroReveal(header);
 */
export function setupIntroReveal(header) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const destination = header.querySelector('.site-header__brand-mark');
  const symbol = destination?.querySelector('.brand-symbol');
  const brandName = header.querySelector('.site-header__brand-name');
  const brandKicker = header.querySelector('.site-header__brand-kicker');
  const brandDivider = header.querySelector('.site-header__brand-divider');
  const heroMedia = document.querySelector('.hero__media');
  if (
    motion.matches ||
    alreadySeen() ||
    !destination ||
    !brandName ||
    !brandKicker ||
    !brandDivider ||
    !(symbol instanceof HTMLImageElement)
  ) {
    return false;
  }

  const { overlay, curtain, origin, flight, wordmark, wordmarkMask, rule } =
    createSignature();
  document.body.append(overlay);
  document.body.classList.add(PRELOADING_CLASS);
  document.documentElement.classList.add('has-signature-intro');
  pushPageInert();

  const context = gsap.context(() => {}, overlay);
  const listeners = new AbortController();
  let finished = false;

  /**
   * Devuelve la misma P a su soporte y libera la página en el mismo fotograma.
   * @returns {void}
   */
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    window.clearTimeout(safety);
    listeners.abort();
    context.revert();
    destination.append(symbol);
    overlay.remove();
    document.documentElement.classList.remove('has-signature-intro');
    document.body.classList.remove(PRELOADING_CLASS);
    popPageInert();
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // La página se puede usar aunque el navegador restrinja sessionStorage.
    }
    document.dispatchEvent(new CustomEvent(PRELOADER_DONE_EVENT));
  };

  const safety = window.setTimeout(finish, SAFETY_TIMEOUT_MS);
  const options = { signal: listeners.signal };
  motion.addEventListener('change', finish, options);
  window.addEventListener('resize', finish, options);
  window.addEventListener('pagehide', finish, options);
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        finish();
      }
    },
    options
  );

  Promise.all([symbol.decode(), wordmark.decode(), whenHeroFontsReady()])
    .then(() => {
      if (finished) {
        return;
      }
      const from = origin.getBoundingClientRect();
      const to = destination.getBoundingClientRect();
      if (!from.width || !to.width) {
        finish();
        return;
      }

      flight.append(symbol);
      context.add(() => {
        gsap.set(flight, { x: from.left, y: from.top, width: from.width });
        gsap.set([brandName, brandKicker, brandDivider], { opacity: 0, y: 3 });
        const timeline = gsap.timeline({ onComplete: finish, paused: true });

        timeline
          .addLabel('revelado', TIMING.symbol[0])
          .addLabel('logotipo', TIMING.wordmark[0])
          .addLabel('linea', TIMING.ruleIn[0])
          .addLabel('reduccion', TIMING.reduction[0])
          .addLabel('traslado', TIMING.flight[0])
          .addLabel('cortina', TIMING.curtain[0])
          .addLabel('fondo', TIMING.background[0])
          .addLabel('portada', TIMING.title)
          .addLabel('ficha', TIMING.panel)
          .addLabel('completar marca', TIMING.flight[1])
          .fromTo(
            flight,
            { opacity: 0, y: from.top + 5 },
            {
              opacity: 1,
              y: from.top,
              duration: TIMING.symbol[1] - TIMING.symbol[0],
              ease: 'power2.out',
            },
            'revelado'
          )
          .fromTo(
            wordmarkMask,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: TIMING.wordmark[1] - TIMING.wordmark[0],
              ease: SIGNATURE_EASE,
            },
            'logotipo'
          )
          .fromTo(
            rule,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: TIMING.ruleIn[1] - TIMING.ruleIn[0],
              ease: SIGNATURE_EASE,
            },
            'linea'
          )
          .to(
            rule,
            {
              clipPath: 'inset(0 0 0 100%)',
              duration: TIMING.ruleOut[1] - TIMING.ruleOut[0],
              ease: 'power2.inOut',
            },
            TIMING.ruleOut[0]
          )
          .to(
            wordmarkMask,
            {
              clipPath: 'inset(0 100% 0 0)',
              duration: TIMING.reduction[1] - TIMING.reduction[0],
              ease: SIGNATURE_EASE,
            },
            'reduccion'
          )
          .to(
            flight,
            {
              x: to.left,
              y: to.top,
              scale: to.width / from.width,
              duration: TIMING.flight[1] - TIMING.flight[0],
              ease: SIGNATURE_EASE,
            },
            'traslado'
          )
          .fromTo(
            curtain,
            { clipPath: 'inset(0 0 0% 0)' },
            {
              clipPath: 'inset(0 0 100% 0)',
              duration: TIMING.curtain[1] - TIMING.curtain[0],
              ease: SIGNATURE_EASE,
            },
            'cortina'
          )
          // La P se integra en la palabra en cuanto termina su recorrido.
          .call(() => destination.append(symbol), [], 'completar marca')
          .to(
            [brandName, brandKicker, brandDivider],
            {
              opacity: 1,
              y: 0,
              duration: TIMING.brandNameDuration,
              stagger: (index) => (index === 1 ? TIMING.brandKickerDelay : 0),
              ease: 'power2.out',
            },
            'completar marca'
          );

        if (heroMedia) {
          timeline.fromTo(
            heroMedia,
            { scale: 1.035 },
            {
              scale: 1,
              duration: TIMING.background[1] - TIMING.background[0],
              ease: 'power2.out',
            },
            'fondo'
          );
        }
        if (features.heroIntro) {
          addHeroIntro(timeline, timeline.labels.portada, 1.4, timeline.labels.ficha);
        }
        timeline.play();
      });
    })
    .catch(finish);

  return true;
}
