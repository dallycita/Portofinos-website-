// @ts-check

import { createElement } from '../utils/dom.js';

const MEDIA = import.meta.env.BASE_URL;
const POSTER = `${MEDIA}images/portofino-credits-poster.webp`;
const VIDEO_FULL_HD = `${MEDIA}videos/portofino-credits-1080p-master.mp4`;
const VIDEO_QHD = `${MEDIA}videos/portofino-credits-1440p-master.mp4`;
const VIDEO_UHD = `${MEDIA}videos/portofino-credits-2160p-master.mp4`;
const UHD_VIEWPORT =
  '(min-width: 64rem) and (hover: hover) and (pointer: fine), (min-width: 96rem)';
const QHD_VIEWPORT = '(min-width: 64rem)';
const CREDIT_ENTRY = 0.2;
const VIDEO_ENTRY = 0.3;
/** Parte de la pantalla que debe estar en cuadro para que el video enfoque. */
const FOCUS_ENTRY = 0.72;


/** @returns {HTMLElement} Segunda pantalla, entre la portada y la ubicación. */
export function createCinematicCreditsSection() {
  const video = createElement('video', {
    className: 'cinematic-credits__video',
    attrs: {
      autoplay: '',
      muted: '',
      loop: '',
      playsinline: '',
      preload: 'none',
      'aria-hidden': 'true',
    },
  });
  video.muted = true;

  return createElement('section', {
    className: 'cinematic-credits',
    attrs: { id: 'fases-portofino', 'aria-label': 'Fases de Portofino' },
    children: [
      createElement('img', {
        className: 'cinematic-credits__poster',
        attrs: {
          src: POSTER,
          width: '1280',
          height: '720',
          alt: '',
          loading: 'lazy',
          decoding: 'async',
        },
      }),
      video,
      createElement('div', {
        className: 'cinematic-credits__copy container',
        children: [
          createElement('div', {
            className: 'cinematic-credits__phase cinematic-credits__phase--sells',
            children: [
              createElement('p', {
                className: 'cinematic-credits__label',
                text: 'Fase 01',
              }),
              createElement('h2', {
                className: 'cinematic-credits__name',
                text: 'Sells.',
              }),
              createElement('span', {
                className: 'cinematic-credits__line',
                attrs: { 'aria-hidden': 'true' },
              }),
            ],
          }),
          createElement('div', {
            className: 'cinematic-credits__phase cinematic-credits__phase--logistic',
            children: [
              createElement('p', {
                className: 'cinematic-credits__label',
                text: 'Fase 02 — En construcción',
              }),
              createElement('h2', {
                className: 'cinematic-credits__name',
                text: 'Logistic.',
              }),
              createElement('span', {
                className: 'cinematic-credits__line',
                attrs: { 'aria-hidden': 'true' },
              }),
              // La modalidad es un dato de Logistic, no una tipología aparte:
              // vive bajo su nombre y con el cuerpo de letra de la ficha.
              createElement('p', {
                className: 'cinematic-credits__details',
                children: [
                  createElement('span', { text: 'Entrega estimada 2027' }),
                  createElement('span', {
                    className: 'cinematic-credits__divider',
                    attrs: { 'aria-hidden': 'true' },
                  }),
                  createElement('span', {
                    className: 'cinematic-credits__mode',
                    text: 'Modalidad: renta',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Activa la entrada al ver los créditos y gestiona el video por separado. */
export function setupCinematicCredits() {
  const section = document.querySelector('.cinematic-credits');
  const copy = section?.querySelector('.cinematic-credits__copy');
  const video = section?.querySelector('.cinematic-credits__video');
  if (
    !(section instanceof HTMLElement) ||
    !copy ||
    !(video instanceof HTMLVideoElement) ||
    typeof IntersectionObserver === 'undefined'
  )
    return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;

  const syncPlayback = () => {
    if (!visible || reduced.matches || document.hidden) {
      video.pause();
      return;
    }

    if (!video.hasAttribute('src')) {
      video.poster = POSTER;
      video.src = matchMedia(UHD_VIEWPORT).matches
        ? VIDEO_UHD
        : matchMedia(QHD_VIEWPORT).matches
          ? VIDEO_QHD
          : VIDEO_FULL_HD;
    }
    if (!video.error) void video.play().catch(() => {});
  };

  video.addEventListener('playing', () =>
    section.classList.add('cinematic-credits--playing')
  );
  video.addEventListener('error', () =>
    section.classList.remove('cinematic-credits--playing')
  );
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      section.classList.remove('cinematic-credits--prepared');
      section.classList.remove('cinematic-credits--focused');
    }
    syncPlayback();
  });

  if (!reduced.matches) section.classList.add('cinematic-credits--prepared');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === copy) {
          if (entry.intersectionRatio >= CREDIT_ENTRY) {
            section.classList.add('cinematic-credits--revealed');
            observer.unobserve(copy);
          }
        } else {
          // El video entra desenfocado y solo se aclara cuando la pantalla
          // ocupa casi todo el cuadro: hasta entonces es un fondo, no una toma.
          if (entry.intersectionRatio >= FOCUS_ENTRY) {
            section.classList.add('cinematic-credits--focused');
          }
          const inView = entry.intersectionRatio >= VIDEO_ENTRY;
          if (inView === visible) continue;
          visible = inView;
          syncPlayback();
        }
      }
    },
    { threshold: [CREDIT_ENTRY, VIDEO_ENTRY, FOCUS_ENTRY] }
  );
  observer.observe(section);
  observer.observe(copy);
}
