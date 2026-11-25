// @ts-check

/**
 * floating-media.js — Medio flotante que sigue al cursor en una lista.
 *
 * Al pasar el cursor por los ítems de una lista, aparece un recuadro que sigue
 * al puntero con un leve retraso, mostrando una etiqueta del ítem. Mientras no
 * existan fotos definitivas, el recuadro es un marcador con el nombre del perfil
 * (no se inventa imagen). Solo con puntero fino y sin movimiento reducido.
 *
 * @module animations/floating-media
 */

import { gsap } from 'gsap';
import { allowsPointerMotion } from '../utils/environment.js';

/**
 * Activa el medio flotante para los ítems de un contenedor.
 * @param {string} [containerSelector] - Selector del contenedor de la lista.
 * @param {string} [itemSelector] - Selector de cada ítem (debe tener `data-media-label`).
 * @returns {void}
 * @example
 * setupFloatingMedia('.ideal-list', '.ideal-list__item');
 */
export function setupFloatingMedia(
  containerSelector = '.ideal-list',
  itemSelector = '.ideal-list__item'
) {
  if (!allowsPointerMotion()) {
    return;
  }

  const container = document.querySelector(containerSelector);
  if (!(container instanceof HTMLElement)) {
    return;
  }

  const media = document.createElement('div');
  media.className = 'floating-media';
  media.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'floating-media__label';
  media.append(label);
  document.body.append(media);

  const moveX = gsap.quickTo(media, 'x', { duration: 0.4, ease: 'power3.out' });
  const moveY = gsap.quickTo(media, 'y', { duration: 0.4, ease: 'power3.out' });

  container.addEventListener('pointermove', (event) => {
    moveX(event.clientX);
    moveY(event.clientY);
  });

  const items = /** @type {HTMLElement[]} */ (
    Array.from(container.querySelectorAll(itemSelector))
  );
  for (const item of items) {
    item.addEventListener('pointerenter', () => {
      label.textContent = item.dataset.mediaLabel ?? '';
      media.classList.add('floating-media--visible');
    });
  }

  container.addEventListener('pointerleave', () => {
    media.classList.remove('floating-media--visible');
  });
}
