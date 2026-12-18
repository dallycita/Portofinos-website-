// @ts-check

/**
 * hero-background.js — Reproduce el recorrido de portada al levantar el telón.
 *
 * El primer fotograma se carga como imagen. El navegador pide la toma solo
 * cuando puede mostrarla y la pausa al salir de la portada o cambiar de pestaña.
 *
 * @module animations/hero-background
 */

import { PRELOADER_DONE_EVENT, PRELOADING_CLASS } from '../components/preloader.js';

/** Fracción de la portada que debe verse para reproducir la toma. */
const VISIBLE_FRACTION = 0.05;

/**
 * Arranca el fondo de portada cuando se puede ver y admite movimiento.
 * @returns {void}
 * @example
 * setupHeroBackground();
 */
export function setupHeroBackground() {
  const hero = document.querySelector('.hero');
  const video = hero?.querySelector('.hero__video');
  const playback = hero?.querySelector('.hero__playback');
  if (
    !(video instanceof HTMLVideoElement) ||
    !(playback instanceof HTMLButtonElement) ||
    !video.dataset.src ||
    !hero
  ) {
    return;
  }

  const source = video.dataset.src;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isVisible = false;
  let pausedByVisitor = false;

  /**
   * Sincroniza la reproducción con el telón, la visibilidad y la preferencia.
   * @returns {void}
   */
  const syncPlayback = () => {
    if (
      !isVisible ||
      pausedByVisitor ||
      document.hidden ||
      reducedMotion.matches ||
      document.body.classList.contains(PRELOADING_CLASS)
    ) {
      video.pause();
      return;
    }
    if (video.error) {
      return;
    }
    if (!video.getAttribute('src')) {
      video.src = source;
    }
    // Si el dispositivo bloquea la reproducción, la imagen queda disponible.
    video.play().catch(() => {});
  };

  /**
   * Actualiza el control con la siguiente acción disponible para el visitante.
   * @returns {void}
   */
  const updatePlaybackControl = () => {
    const label = pausedByVisitor
      ? 'Reanudar recorrido de portada'
      : 'Pausar recorrido de portada';
    playback.textContent = pausedByVisitor ? '▶' : 'Ⅱ';
    playback.setAttribute('aria-label', label);
    playback.title = label;
  };

  video.addEventListener('playing', () => {
    video.classList.add('hero__video--playing');
    updatePlaybackControl();
    playback.hidden = false;
  });
  video.addEventListener('pause', updatePlaybackControl);
  video.addEventListener('ended', updatePlaybackControl);
  video.addEventListener('error', () => {
    video.classList.remove('hero__video--playing');
    playback.hidden = true;
  });

  playback.addEventListener('click', () => {
    pausedByVisitor = !pausedByVisitor;
    updatePlaybackControl();
    syncPlayback();
  });

  const observer = new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting && entry.intersectionRatio >= VISIBLE_FRACTION;
      syncPlayback();
    },
    { threshold: VISIBLE_FRACTION }
  );
  observer.observe(hero);
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  if (document.body.classList.contains(PRELOADING_CLASS)) {
    document.addEventListener(PRELOADER_DONE_EVENT, syncPlayback, { once: true });
  }
}
