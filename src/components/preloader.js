// @ts-check

/**
 * preloader.js — Preloader breve de primera visita.
 *
 * Dibuja el contorno del parque en champán (DrawSVG) mientras un contador Fira
 * va de 0 a 100, y luego se desvanece. Solo aparece en la primera visita de la
 * sesión (`sessionStorage`), dura como máximo 1.5 s y nunca bloquea: el sitio se
 * construye debajo. Con `prefers-reduced-motion` no se muestra.
 *
 * Al retirarse avisa con el evento `PRELOADER_DONE_EVENT`, para que la entrada
 * de la portada no se reproduzca tapada por el telón (ver `hero-intro`).
 *
 * @module components/preloader
 */

import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { buildFloorPlanMarkup } from './floor-plan-svg.js';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(DrawSVGPlugin);

/**
 * Evento que anuncia que el telón ya se retiró y la portada está a la vista.
 * Lo comparten la firma de marca y el preloader alternativo.
 * @type {string}
 */
export const PRELOADER_DONE_EVENT = 'portofino:preloader-done';

/** Clase que marca que el telón está puesto (la pone y quita este módulo). */
export const PRELOADING_CLASS = 'is-preloading';

/** Clave de sesión para no repetir el preloader en la misma visita. */
const SESSION_KEY = 'portofino:preloaded';

/** Duración del dibujo, en segundos (dentro del tope de 1.5 s). */
const DRAW_DURATION = 1.1;

/** Tope de seguridad: el preloader se retira pase lo que pase, en ms. */
const SAFETY_TIMEOUT_MS = 1600;

/**
 * Muestra el preloader de primera visita, si corresponde.
 * @returns {void}
 * @example
 * setupPreloader();
 */
export function setupPreloader() {
  let alreadyShown = false;
  try {
    alreadyShown = sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    // Si sessionStorage no está disponible, simplemente no se marca.
    alreadyShown = false;
  }
  if (alreadyShown || prefersReducedMotion()) {
    return;
  }

  const counter = document.createElement('span');
  counter.className = 'preloader__counter data-figure';
  counter.textContent = '0';

  const plan = document.createElement('div');
  plan.className = 'preloader__plan';
  plan.innerHTML = buildFloorPlanMarkup('preloader');

  const overlay = document.createElement('div');
  overlay.className = 'preloader';
  overlay.append(plan, counter);
  document.body.append(overlay);
  document.body.classList.add(PRELOADING_CLASS);

  let removed = false;
  /**
   * Retira el preloader y restaura el scroll (una sola vez).
   * @returns {void}
   */
  function remove() {
    if (removed) {
      return;
    }
    removed = true;
    document.body.classList.remove(PRELOADING_CLASS);
    overlay.remove();
    document.dispatchEvent(new CustomEvent(PRELOADER_DONE_EVENT));
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Sin sessionStorage, el preloader podría repetirse; no es crítico.
    }
  }

  // Red de seguridad: nunca dejar el preloader más de ~1.5 s.
  const safety = window.setTimeout(remove, SAFETY_TIMEOUT_MS);

  const drawables = plan.querySelectorAll('[data-draw]');
  const progress = { value: 0 };

  gsap
    .timeline({
      onComplete: () => {
        window.clearTimeout(safety);
        gsap.to(overlay, {
          autoAlpha: 0,
          duration: 0.4,
          ease: 'power2.out',
          onComplete: remove,
        });
      },
    })
    .from(drawables, { drawSVG: '0%', duration: DRAW_DURATION, ease: 'power1.inOut' }, 0)
    .to(
      progress,
      {
        value: 100,
        duration: DRAW_DURATION,
        ease: 'power1.inOut',
        onUpdate: () => {
          counter.textContent = String(Math.round(progress.value));
        },
      },
      0
    );
}
