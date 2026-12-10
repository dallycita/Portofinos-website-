// @ts-check

/**
 * mission-reveal.js — Entrada escalonada de la sección de misión.
 *
 * Secuencia la aparición de la sección "Misión" al entrar en pantalla, al estilo
 * de la referencia: primero la foto, luego el párrafo de apoyo y por último las
 * cifras una tras otra (su conteo lo hace `counters.js`, y la cita a dos tonos la
 * revela `split-headings.js`; aquí solo se orquestan los bloques que esos módulos
 * no tocan). Con `prefers-reduced-motion` no se anima nada y todo se ve tal cual.
 * Duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/mission-reveal
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

gsap.registerPlugin(ScrollTrigger);

/** Desplazamiento vertical inicial de los bloques, en píxeles. */
const REVEAL_OFFSET_Y = 20;
/** Retraso entre cifras consecutivas, en segundos. */
const STAT_STAGGER = 0.08;

/**
 * Activa la entrada escalonada de la sección de misión.
 * @returns {void}
 * @example
 * setupMissionReveal();
 */
export function setupMissionReveal() {
  if (prefersReducedMotion()) {
    return;
  }

  const section = document.querySelector('.brand-statement');
  if (!section) {
    return;
  }

  const media = section.querySelector('.brand-statement__media');
  const support = section.querySelector('.brand-statement__support');
  const stats = /** @type {HTMLElement[]} */ (
    Array.from(section.querySelectorAll('.brand-statement__stat'))
  );

  // Estado inicial: ligeramente abajo y transparentes.
  gsap.set([media, support, ...stats].filter(Boolean), {
    opacity: 0,
    y: REVEAL_OFFSET_Y,
  });

  ScrollTrigger.create({
    trigger: section,
    start: 'top 75%',
    once: true,
    onEnter: () => {
      const timeline = gsap.timeline({ defaults: { ease: EASES.emphasized } });
      timeline
        .to(media, { opacity: 1, y: 0, duration: DURATIONS.slow }, 0)
        .to(support, { opacity: 1, y: 0, duration: DURATIONS.slow }, 0.2)
        .to(
          stats,
          { opacity: 1, y: 0, duration: DURATIONS.base, stagger: STAT_STAGGER },
          0.3
        );
    },
  });
}
