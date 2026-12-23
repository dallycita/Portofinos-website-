// @ts-check

/**
 * hero-background.js — Reproduce el recorrido de portada al levantar el telón.
 *
 * El primer fotograma se carga como póster. El navegador pide la toma solo
 * cuando puede mostrarla y la pausa al salir de la portada o cambiar de pestaña.
 *
 * @module animations/hero-background
 */

import { PRELOADER_DONE_EVENT, PRELOADING_CLASS } from '../components/preloader.js';

const MOBILE_VIDEO = '(max-width: 40rem), (max-height: 35rem) and (pointer: coarse)';
const TABLET_VIDEO = '(max-width: 64rem)';

/**
 * Arranca el fondo de portada cuando se puede ver y admite movimiento.
 * @returns {void}
 * @example
 * setupHeroBackground();
 */
export function setupHeroBackground() {
  const video = document.querySelector('.hero__video');
  const playback = document.querySelector('.hero__playback');
  if (
    !(video instanceof HTMLVideoElement) ||
    !(playback instanceof HTMLButtonElement) ||
    !video.dataset.src
  ) {
    return;
  }

  const { src: desktopSource, srcTablet, srcMobile } = video.dataset;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isVisible = false;
  let pausedByVisitor = false;
  let posterReady = !video.poster;

  /**
   * Sincroniza la reproducción con el telón, la visibilidad y la preferencia.
   * @returns {void}
   */
  const syncPlayback = () => {
    if (
      !posterReady ||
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
      const source = window.matchMedia(MOBILE_VIDEO).matches
        ? srcMobile
        : window.matchMedia(TABLET_VIDEO).matches
          ? srcTablet
          : desktopSource;
      video.src = source || desktopSource || '';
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
    updatePlaybackControl();
    playback.hidden = false;
  });
  video.addEventListener('pause', updatePlaybackControl);
  video.addEventListener('ended', updatePlaybackControl);
  video.addEventListener('error', () => {
    playback.hidden = true;
  });

  playback.addEventListener('click', () => {
    pausedByVisitor = !pausedByVisitor;
    updatePlaybackControl();
    syncPlayback();
  });

  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video);

  if (!posterReady) {
    const poster = new Image();
    poster.fetchPriority = 'high';
    poster.src = video.poster;
    const startWhenReady = () => {
      posterReady = true;
      syncPlayback();
    };
    void poster.decode().then(startWhenReady, startWhenReady);
  }

  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  if (document.body.classList.contains(PRELOADING_CLASS)) {
    document.addEventListener(PRELOADER_DONE_EVENT, syncPlayback, { once: true });
  }
}
