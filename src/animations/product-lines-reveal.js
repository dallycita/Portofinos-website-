// @ts-check

/** Revelado cinematográfico de cada panorama al entrar en pantalla. */
import { gsap } from 'gsap';
import { EASES, prefersReducedMotion } from './motion-tokens.js';

/**
 * Coordina la fotografía, el nombre y los bloques de información.
 * @param {HTMLElement} card - Panorama que acaba de entrar en el viewport.
 * @param {number} pace - Factor de duración según la pantalla.
 * @param {IntersectionObserver} rules - Observa los bloques que contienen líneas.
 * @returns {void}
 */
function revealPanorama(card, pace, rules) {
  const frame = card.querySelector('.product-card__frame');
  const photo = card.querySelector('.product-card__photo');
  const name = card.querySelector('.product-card__name-content');
  const meta = card.querySelector('.product-card__meta');
  const points = card.querySelector('.product-card__points');
  const details = card.querySelectorAll(
    '.product-card__metric, .product-card__specifications, .product-card__ideal'
  );
  const action = card.querySelector('.product-card__action');

  if (!frame || !photo || !name || !meta || !points || !details.length || !action) return;

  // Si se llega con Tab durante el revelado, el enlace y su foco se ven completos.
  const timeline = gsap.timeline({
    defaults: { ease: EASES.reveal },
    onComplete: () => card.removeEventListener('focusin', finish),
  });
  const finish = () => {
    timeline.progress(1);
    rules.unobserve(meta);
    rules.unobserve(points);
    meta.classList.remove('is-drawing-rules');
    points.classList.remove('is-drawing-rules');
  };
  card.addEventListener('focusin', finish, { once: true });

  timeline
    .fromTo(
      frame,
      { clipPath: 'inset(0% 100% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.12 * pace, clearProps: 'clipPath' },
      0
    )
    .from(
      photo,
      {
        scale: pace < 0.85 ? 1.02 : 1.036,
        duration: 1.5 * pace,
        clearProps: 'transform',
      },
      0
    )
    .from(
      name,
      { y: 18, opacity: 0, duration: 0.75 * pace, clearProps: 'transform,opacity' },
      0.34 * pace
    )
    .from(
      meta,
      { y: 9, opacity: 0, duration: 0.64 * pace, clearProps: 'transform,opacity' },
      0.56 * pace
    )
    .call(() => rules.observe(meta), [], 0.56 * pace)
    .from(
      details,
      { y: 12, opacity: 0, duration: 0.71 * pace, clearProps: 'transform,opacity' },
      0.69 * pace
    )
    .call(() => rules.observe(points), [], 0.69 * pace)
    .from(
      action,
      { opacity: 0, duration: 0.55 * pace, clearProps: 'opacity' },
      0.92 * pace
    );
}

/**
 * Activa cada panorama una vez. La página parte con todos sus contenidos visibles.
 * @returns {void}
 * @example
 * setupProductLinesReveal();
 */
export function setupProductLinesReveal() {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;

  const frames = document.querySelectorAll('#lineas .product-card__frame');
  const pace = matchMedia('(min-width: 64rem) and (height > 30rem) and (hover: hover)')
    .matches
    ? 1
    : matchMedia('(min-width: 42rem) and (height > 30rem)').matches
      ? 0.91
      : 0.8;

  const rules = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        rules.unobserve(target);
        if (!prefersReducedMotion()) target.classList.add('is-drawing-rules');
      }
    },
    { threshold: 0.2 }
  );

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const card = target.closest('.product-card');
        if (
          card instanceof HTMLElement &&
          !card.matches(':focus-within') &&
          !prefersReducedMotion()
        ) {
          revealPanorama(card, pace, rules);
        }
      }
    },
    { threshold: 0.05 }
  );

  frames.forEach((frame) => observer.observe(frame));
}
