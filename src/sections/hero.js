// @ts-check

/**
 * hero.js — Sección de portada (primera pantalla).
 *
 * Construye la portada aprobada: foto a pantalla completa (`object-fit: cover`,
 * con un zoom lento muy sutil tipo Ken Burns) y, superpuesto, un panel verde
 * sólido con línea superior champán, etiqueta, titular, texto y dos botones.
 * Si aún no hay foto (`hero.image === null`), el panel se apoya sobre el verde
 * de marca, que se ve intencional. Todo el contenido viene de `data/`.
 *
 * @module sections/hero
 */

import { createElement } from '../utils/dom.js';
import { createButton } from '../components/button.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';
import { hero } from '../data/site-content.js';

/**
 * Crea la capa de medio (foto o verde de marca) de la portada.
 * @returns {HTMLDivElement} Contenedor de la imagen de fondo.
 */
function createMedia() {
  const media = createElement('div', { className: 'hero__media' });

  // Solo se inserta la foto si el cliente ya la entregó; nunca una inventada.
  if (hero.image) {
    const image = createElement('img', {
      className: 'hero__image',
      attrs: {
        src: hero.image,
        alt: hero.imageAlt,
        fetchpriority: 'high',
        decoding: 'async',
      },
    });
    media.append(image);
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

  const children = [createMedia()];

  // Sin foto, el plano del parque en champán tenue llena la pantalla como motivo
  // de marca (detalle), en vez de dejar un vacío. Con foto, no se dibuja.
  if (!hero.image) {
    const decor = createElement('div', {
      className: 'hero__decor',
      attrs: { 'aria-hidden': 'true' },
    });
    decor.innerHTML = buildFloorPlanMarkup('hero');
    children.push(decor);
  }

  children.push(inner);

  // Coordenadas como detalle editorial (aproximadas, decorativas).
  const coords = createElement('div', {
    className: 'hero__coords',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('span', { text: '14.88° N' }),
      createElement('span', { text: '91.46° O' }),
    ],
  });
  children.push(coords);

  // Pista de scroll: invita a seguir bajando (decorativa).
  const cue = createElement('div', {
    className: 'hero__cue',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('span', { className: 'hero__cue-text', text: 'Desliza' }),
      createElement('span', { className: 'hero__cue-line' }),
    ],
  });
  children.push(cue);

  return createElement('section', {
    className: 'hero',
    attrs: { id: 'inicio', 'aria-labelledby': 'hero-title' },
    children,
  });
}
