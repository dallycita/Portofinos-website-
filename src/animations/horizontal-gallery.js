// @ts-check

/**
 * horizontal-gallery.js — Galería horizontal fijada de bodegas.
 *
 * En escritorio, fija la sección de bodegas y desplaza las tarjetas en
 * horizontal a medida que se hace scroll. En táctil, pantallas angostas o con
 * movimiento reducido no se activa: queda la cuadrícula vertical normal. Si las
 * tarjetas no desbordan, tampoco se activa. Su falla no afecta al resto.
 *
 * @module animations/horizontal-gallery
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { allowsPointerMotion } from '../utils/environment.js';

gsap.registerPlugin(ScrollTrigger);

/** Ancho mínimo de ventana (px) para activar el desplazamiento horizontal. */
const MIN_VIEWPORT = 1024;

/**
 * Activa la galería horizontal si las condiciones lo permiten.
 * @returns {void}
 * @example
 * setupHorizontalGallery();
 */
export function setupHorizontalGallery() {
  if (!allowsPointerMotion() || window.innerWidth < MIN_VIEWPORT) {
    return;
  }

  const sectionNode = document.querySelector('.warehouses');
  const trackNode = document.querySelector('.warehouses__grid');
  if (!(sectionNode instanceof HTMLElement) || !(trackNode instanceof HTMLElement)) {
    return;
  }
  const section = sectionNode;
  const track = trackNode;

  section.classList.add('warehouses--horizontal');

  /**
   * Distancia que debe recorrer el track en horizontal (0 si no desborda).
   * @returns {number} Distancia en píxeles.
   */
  function getDistance() {
    const container = track.parentElement;
    const visibleWidth = container ? container.clientWidth : section.clientWidth;
    return Math.max(0, track.scrollWidth - visibleWidth);
  }

  if (getDistance() === 0) {
    // No hay desbordamiento: la cuadrícula normal es suficiente.
    section.classList.remove('warehouses--horizontal');
    return;
  }

  gsap.to(track, {
    x: () => -getDistance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${getDistance()}`,
      scrub: true,
      pin: true,
      invalidateOnRefresh: true,
    },
  });
}
