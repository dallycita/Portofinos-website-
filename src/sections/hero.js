// @ts-check

/**
 * hero.js — Sección de portada (primera pantalla).
 *
 * Monta un solo recurso audiovisual detrás del titular y la ficha comercial.
 *
 * @module sections/hero
 */

import { createElement } from '../utils/dom.js';
import { createButton } from '../components/button.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';
import { hero } from '../data/site-content.js';

/**
 * Crea la capa audiovisual. El primer fotograma sirve de póster del propio video.
 * @returns {HTMLDivElement} Contenedor del fondo de portada.
 */
function createMedia() {
  const media = createElement('div', { className: 'hero__media' });

  if (hero.video) {
    const video = createElement('video', {
      className: 'hero__video',
      attrs: {
        'data-src': hero.video,
        'data-src-tablet': hero.videoTablet,
        'data-src-mobile': hero.videoMobile,
        'aria-label': hero.imageAlt,
        ...(hero.image ? { poster: hero.image } : {}),
        id: 'hero-video',
        autoplay: '',
        loop: '',
        muted: '',
        playsinline: '',
        preload: 'none',
      },
    });
    video.defaultMuted = true;
    video.muted = true;
    media.append(video);
  } else if (hero.image) {
    media.append(
      createElement('img', {
        className: 'hero__image',
        attrs: {
          src: hero.image,
          alt: hero.imageAlt,
          fetchpriority: 'high',
          decoding: 'async',
        },
      })
    );
  }

  return media;
}

/**
 * Crea el bloque de contenido de la portada: titular grande (con un acento en
 * itálica) y, debajo, un panel esmerilado con las etiquetas, el texto y las dos
 * acciones, al estilo de las portadas editoriales de referencia.
 * @returns {HTMLDivElement} Contenido de la portada.
 */
function createContent() {
  // Titular: primera parte en grotesca pesada + acento en serif itálica.
  const title = createElement('h1', {
    className: 'hero__title',
    text: `${hero.title} `,
    attrs: { id: 'hero-title' },
  });
  title.append(
    createElement('span', {
      className: 'hero__title-accent',
      text: hero.titleAccent,
    })
  );

  // Dos etiquetas (qué y dónde), como en la referencia.
  const labels = createElement('div', {
    className: 'hero__labels',
    children: [
      createElement('p', { className: 'eyebrow hero__eyebrow', text: hero.eyebrow }),
      createElement('p', {
        className: 'eyebrow hero__eyebrow-alt',
        text: hero.eyebrowAlt,
      }),
    ],
  });

  const lead = createElement('p', { className: 'hero__lead', text: hero.lead });

  const actions = createElement('div', {
    className: 'hero__actions',
    children: [
      createButton({ label: hero.primaryCta, variant: 'primary', href: '#bodegas' }),
      createButton({ label: hero.secondaryCta, variant: 'secondary', href: '#contacto' }),
    ],
  });

  const panel = createElement('div', {
    className: 'hero__panel',
    children: [labels, lead, actions],
  });

  return createElement('div', { className: 'hero__content', children: [title, panel] });
}

/**
 * Crea la sección de portada completa.
 * @returns {HTMLElement} Elemento `<section>` de la portada.
 * @example
 * document.querySelector('#contenido')?.append(createHeroSection());
 */
export function createHeroSection() {
  const inner = createElement('div', {
    className: 'hero__inner container',
    children: [createContent()],
  });

  /** @type {HTMLElement[]} */
  const children = [createMedia()];

  // Sin foto, el plano del parque en champán tenue llena la pantalla como motivo
  // de marca (detalle), en vez de dejar un vacío. Con foto, no se dibuja.
  if (!hero.image && !hero.video) {
    const decor = createElement('div', {
      className: 'hero__decor',
      attrs: { 'aria-hidden': 'true' },
    });
    decor.innerHTML = buildFloorPlanMarkup('hero');
    children.push(decor);
  }

  const foreground = createElement('div', {
    className: 'hero__foreground',
    children: [inner],
  });

  if (hero.video) {
    foreground.append(
      createElement('button', {
        className: 'hero__playback',
        attrs: { 'aria-controls': 'hero-video', type: 'button', hidden: '' },
      })
    );
  }

  // Coordenadas como detalle editorial (aproximadas, decorativas).
  const coords = createElement('div', {
    className: 'hero__coords',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('span', { text: '14.88° N' }),
      createElement('span', { text: '91.46° O' }),
    ],
  });
  foreground.append(coords);
  children.push(foreground);

  return createElement('section', {
    className: 'hero',
    attrs: { id: 'inicio', 'aria-labelledby': 'hero-title' },
    children,
  });
}
