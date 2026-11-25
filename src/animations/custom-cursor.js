// @ts-check

/**
 * custom-cursor.js — Cursor personalizado sutil (punto + anillo champán).
 *
 * El punto sigue al cursor al instante y el anillo lo persigue con un leve
 * retraso. Sobre elementos interactivos el anillo crece; sobre las tarjetas de
 * bodega muestra "Ver ficha" y sobre el 3D "Explorar". Solo se activa con puntero
 * fino y sin preferencia de movimiento reducido; en campos de formulario sigue
 * visible el cursor del sistema. Si algo falla, no afecta al resto del sitio.
 *
 * @module animations/custom-cursor
 */

import { gsap } from 'gsap';
import { allowsPointerMotion } from '../utils/environment.js';

/** Selector de elementos que hacen crecer el anillo (sin etiqueta). */
const INTERACTIVE_SELECTOR = 'a, button, input, textarea, select, [data-cursor]';

/** Zonas con etiqueta de cursor: selector → texto a mostrar. */
const LABELED_ZONES = [
  { selector: '.warehouse-card', label: 'Ver ficha' },
  { selector: '.scroll-journey, .map-3d__stage, .experience__map', label: 'Explorar' },
];

/**
 * Determina la etiqueta del cursor para el elemento bajo el puntero, si aplica.
 * @param {Element} element - Elemento objetivo.
 * @returns {string} Etiqueta, o cadena vacía si no corresponde.
 */
function labelFor(element) {
  for (const zone of LABELED_ZONES) {
    if (element.closest(zone.selector)) {
      return zone.label;
    }
  }
  return '';
}

/**
 * Activa el cursor personalizado.
 * @returns {void}
 * @example
 * setupCustomCursor();
 */
export function setupCustomCursor() {
  if (!allowsPointerMotion()) {
    return;
  }

  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  const label = document.createElement('span');
  label.className = 'cursor-ring__label';
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.append(label);
  document.body.append(dot, ring);
  document.body.classList.add('has-custom-cursor');

  const moveDotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
  const moveDotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });
  const moveRingX = gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
  const moveRingY = gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });

  window.addEventListener('pointermove', (event) => {
    moveDotX(event.clientX);
    moveDotY(event.clientY);
    moveRingX(event.clientX);
    moveRingY(event.clientY);

    const target = /** @type {Element | null} */ (event.target);
    const interactive = target?.closest(INTERACTIVE_SELECTOR);
    ring.classList.toggle('cursor-ring--active', Boolean(interactive));
    label.textContent = target ? labelFor(target) : '';
    ring.classList.toggle('cursor-ring--labeled', label.textContent !== '');
  });

  // Oculta el cursor al salir de la ventana para que no quede "pegado".
  document.addEventListener('mouseleave', () => {
    dot.style.opacity = '0';
    ring.style.opacity = '0';
  });
  document.addEventListener('mouseenter', () => {
    dot.style.opacity = '';
    ring.style.opacity = '';
  });
}
